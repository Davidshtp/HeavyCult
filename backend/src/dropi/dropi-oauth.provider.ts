import type { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
import type {
  OAuthClientInformationMixed,
  OAuthClientMetadata,
  OAuthTokens,
} from '@modelcontextprotocol/sdk/shared/auth.js';

export interface OAuthState {
  registration?: OAuthClientInformationMixed;
  tokens?: OAuthTokens;
  attempt?: {
    state: string;
    verifier?: string;
    url?: string;
    expires: number;
    userId: number;
  };
}

export class DropiOAuthProvider implements OAuthClientProvider {
  constructor(
    readonly data: OAuthState,
    readonly redirectUrl: string,
  ) {}
  get clientMetadata(): OAuthClientMetadata & { application_type: 'native' } {
    return {
      client_name: 'HeavyCult ERP',
      application_type: 'native',
      redirect_uris: [this.redirectUrl],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    };
  }
  clientInformation(): OAuthClientInformationMixed | undefined {
    return this.data.registration;
  }
  saveClientInformation(value: OAuthClientInformationMixed): void {
    this.data.registration = value;
  }
  tokens(): OAuthTokens | undefined {
    return this.data.tokens;
  }
  saveTokens(value: OAuthTokens): void {
    this.data.tokens = value;
  }
  state(): string {
    if (!this.data.attempt)
      throw new Error('Se requiere iniciar autorización.');
    return this.data.attempt.state;
  }
  redirectToAuthorization(url: URL): void {
    if (
      !this.data.attempt ||
      url.protocol !== 'https:' ||
      !['https://oauth.dropi.co', 'https://mcp.dropi.co'].includes(url.origin)
    )
      throw new Error('Se requiere reconectar Dropi.');
    url.searchParams.set('state', this.state());
    this.data.attempt.url = url.toString();
  }
  saveCodeVerifier(value: string): void {
    if (!this.data.attempt) throw new Error('No hay autorización pendiente.');
    this.data.attempt.verifier = value;
  }
  codeVerifier(): string {
    if (!this.data.attempt?.verifier) throw new Error('No hay PKCE pendiente.');
    return this.data.attempt.verifier;
  }
  invalidateCredentials(
    scope: 'all' | 'client' | 'tokens' | 'verifier' | 'discovery',
  ): void {
    if (scope === 'all' || scope === 'client') delete this.data.registration;
    if (scope === 'all' || scope === 'tokens') delete this.data.tokens;
    if ((scope === 'all' || scope === 'verifier') && this.data.attempt)
      delete this.data.attempt.verifier;
  }
}
