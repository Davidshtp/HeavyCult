import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { UnauthorizedError } from '@modelcontextprotocol/sdk/client/auth.js';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { DropiOAuthProvider, type OAuthState } from './dropi-oauth.provider';
import { normalizeResult } from './dropi-result';
import {
  DropiOrderError,
  isCoreOrderRejection,
  orderErrorMessage,
} from './dropi-order-error';
import { McpError } from '@modelcontextprotocol/sdk/types.js';

const MCP_URL = 'https://mcp.dropi.co/mcp';
const ALLOWED_TOOLS = new Set([
  'list_products',
  'list_categories',
  'list_orders',
  'get_order',
  'list_statuses',
  'list_carriers',
  'list_departments',
  'search_cities',
  'quote_shipping',
  'create_order',
  'get_customer_fingerprint_profile',
]);

@Injectable()
export class DropiService {
  constructor(
    private readonly db: DataSource,
    private readonly config: ConfigService,
  ) {}

  private key(): Buffer {
    const key = this.config.get<string>('DROPI_ENCRYPTION_KEY') ?? '';
    if (!/^[a-f\d]{64}$/i.test(key))
      throw new ServiceUnavailableException(
        'Configura DROPI_ENCRYPTION_KEY con 32 bytes en hexadecimal.',
      );
    return Buffer.from(key, 'hex');
  }
  private encrypt(data: OAuthState): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key(), iv);
    const encrypted = Buffer.concat([
      cipher.update(JSON.stringify(data), 'utf8'),
      cipher.final(),
    ]);
    return [iv, cipher.getAuthTag(), encrypted]
      .map((part) => part.toString('base64'))
      .join('.');
  }
  private decrypt(value: string): OAuthState {
    const [iv, tag, encrypted] = value
      .split('.')
      .map((part) => Buffer.from(part, 'base64'));
    const cipher = createDecipheriv('aes-256-gcm', this.key(), iv);
    cipher.setAuthTag(tag);
    return JSON.parse(
      Buffer.concat([cipher.update(encrypted), cipher.final()]).toString(
        'utf8',
      ),
    ) as OAuthState;
  }
  private callback(): string {
    const url = new URL(
      this.config.get<string>('DROPI_OAUTH_CALLBACK_URL') ??
        'http://localhost:3000/api/dropi/oauth/callback',
    );
    if (
      url.protocol !== 'https:' &&
      !(
        url.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(url.hostname)
      )
    )
      throw new ServiceUnavailableException(
        'El callback de Dropi debe usar HTTPS o localhost.',
      );
    return url.toString();
  }
  private async session<T>(
    operation: (provider: DropiOAuthProvider) => Promise<T> | T,
  ): Promise<T> {
    this.key();
    const runner = this.db.createQueryRunner();
    await runner.connect();
    let locked = false;
    let provider: DropiOAuthProvider | undefined;
    try {
      const locks = (await runner.query(
        'SELECT pg_try_advisory_lock(7142026) AS locked',
      )) as { locked: boolean }[];
      locked = locks[0]?.locked === true;
      if (!locked)
        throw new ConflictException(
          'Hay otra consulta a Dropi en curso. Intenta nuevamente en unos segundos.',
        );
      const rows = (await runner.query(
        'SELECT secret FROM dropi_connection WHERE id = 1',
      )) as { secret: string }[];
      provider = new DropiOAuthProvider(
        rows[0] ? this.decrypt(rows[0].secret) : {},
        this.callback(),
      );
      return await operation(provider);
    } finally {
      try {
        if (provider)
          await runner.query(
            'INSERT INTO dropi_connection(id,secret) VALUES(1,$1) ON CONFLICT(id) DO UPDATE SET secret=$1, updated_at=now()',
            [this.encrypt(provider.data)],
          );
      } finally {
        try {
          if (locked) await runner.query('SELECT pg_advisory_unlock(7142026)');
        } finally {
          await runner.release();
        }
      }
    }
  }
  private transport(
    provider: DropiOAuthProvider,
  ): StreamableHTTPClientTransport {
    return new StreamableHTTPClientTransport(new URL(MCP_URL), {
      authProvider: provider,
      reconnectionOptions: {
        maxRetries: 0,
        initialReconnectionDelay: 1000,
        maxReconnectionDelay: 1000,
        reconnectionDelayGrowFactor: 1,
      },
      fetch: (input, init) => {
        const url = new URL(input);
        if (
          url.protocol !== 'https:' ||
          ![
            'https://mcp.dropi.co',
            'https://oauth.dropi.co',
            'https://integrations.dropi.co',
          ].includes(url.origin)
        )
          throw new Error('Destino OAuth no permitido.');
        const signal = init?.signal
          ? AbortSignal.any([init.signal, AbortSignal.timeout(25_000)])
          : AbortSignal.timeout(25_000);
        return fetch(input, { ...init, redirect: 'error', signal });
      },
    });
  }
  status() {
    return this.session((provider) => ({
      connected: Boolean(provider.data.tokens),
      pending: Boolean(
        provider.data.attempt && provider.data.attempt.expires > Date.now(),
      ),
    }));
  }
  start(userId: number) {
    return this.session(async (provider) => {
      provider.data.attempt = {
        state: randomBytes(32).toString('hex'),
        expires: Date.now() + 600_000,
        userId,
      };
      const client = new Client({ name: 'heavycult', version: '1.0.0' });
      try {
        await client.connect(this.transport(provider));
        delete provider.data.attempt;
        return { connected: true, authorizationUrl: null };
      } catch (error) {
        if (error instanceof UnauthorizedError && provider.data.attempt?.url)
          return {
            connected: false,
            authorizationUrl: provider.data.attempt.url,
          };
        throw new BadGatewayException(
          'No fue posible iniciar OAuth con Dropi.',
        );
      } finally {
        await client.close().catch(() => undefined);
      }
    });
  }
  finish(code: string, state: string, userId: number) {
    return this.session(async (provider) => {
      const attempt = provider.data.attempt;
      if (
        !attempt ||
        attempt.expires < Date.now() ||
        attempt.state !== state ||
        attempt.userId !== userId
      )
        throw new BadRequestException(
          'La autorización expiró o no corresponde a esta sesión.',
        );
      const transport = this.transport(provider);
      try {
        await transport.finishAuth(code);
      } catch {
        throw new BadGatewayException(
          'Dropi no completó la autorización. Vuelve a conectar.',
        );
      } finally {
        delete provider.data.attempt;
        await transport.close().catch(() => undefined);
      }
      return { connected: true };
    });
  }
  disconnect() {
    return this.session((provider) => {
      delete provider.data.tokens;
      delete provider.data.attempt;
      return { connected: false };
    });
  }
  call(name: string, args: Record<string, unknown> = {}): Promise<unknown> {
    if (!ALLOWED_TOOLS.has(name))
      throw new BadRequestException('Operación Dropi no permitida.');
    let sent = false;
    let received: { value: unknown } | undefined;
    return this.session(async (provider) => {
      if (!provider.data.tokens)
        throw new ServiceUnavailableException(
          'Conecta Dropi desde Configuración → Dropi.',
        );
      const client = new Client({ name: 'heavycult', version: '1.0.0' });
      try {
        await client.connect(this.transport(provider));
        sent = true;
        const result = await client.callTool(
          { name, arguments: args },
          undefined,
          { timeout: 30_000 },
        );
        if (name === 'create_order' && result.isError === true) {
          const detail = normalizeResult(result, true);
          // A tool-level error does not guarantee that an upstream write rolled back.
          throw new DropiOrderError(
            orderErrorMessage(detail),
            true,
            detail,
            isCoreOrderRejection(detail),
          );
        }
        const value = normalizeResult(
          result,
          name === 'quote_shipping' ||
            name === 'get_customer_fingerprint_profile',
        );
        if (name === 'create_order') received = { value };
        return value;
      } catch (error) {
        if (name === 'create_order') {
          if (error instanceof DropiOrderError) throw error;
          throw new DropiOrderError(
            error instanceof HttpException || error instanceof McpError
              ? error.message
              : sent
                ? 'No se recibió una confirmación válida de Dropi. Verifica el pedido antes de reenviarlo.'
                : 'No se pudo conectar con Dropi. El pedido no se envió.',
            sent,
            error instanceof McpError
              ? { code: error.code, message: error.message }
              : null,
          );
        }
        if (error instanceof BadGatewayException) throw error;
        throw new BadGatewayException(
          'Dropi no respondió correctamente. Si estabas creando un pedido, consulta su estado antes de repetirlo.',
        );
      } finally {
        await client.close().catch(() => undefined);
      }
    }).catch((error: unknown) => {
      // A local session-cleanup failure must not discard an order confirmation.
      if (name === 'create_order' && received) return received.value;
      if (name !== 'create_order' || error instanceof DropiOrderError)
        throw error;
      throw new DropiOrderError(
        error instanceof HttpException
          ? error.message
          : 'No se pudo completar la comunicación con Dropi.',
        sent,
      );
    });
  }
}
