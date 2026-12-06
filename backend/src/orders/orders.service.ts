import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { DropiService } from '../dropi/dropi.service';
import { parseInput } from '../dropi/dropi-result';
import { DropiOrderError, orderErrorMessage } from '../dropi/dropi-order-error';
import type { StoredQuote } from '../shipping/shipping.schemas';
import { validateAutomationOrder } from './automation-order-validation';

export interface Submission {
  id: string;
  status: string;
  result: unknown;
  external_id: string | null;
  payload: Record<string, unknown>;
}

export const orderQuerySchema = z
  .object({
    from: z.iso.date(),
    until: z.iso.date(),
    start: z.coerce.number().int().nonnegative().default(0),
    result_number: z.coerce.number().int().min(1).max(100).default(20),
    status: z.string().max(100).optional(),
    text_to_search: z.string().max(120).optional(),
  })
  .refine((query) => {
    const days = (Date.parse(query.until) - Date.parse(query.from)) / 86400000;
    return days >= 0 && days <= 90;
  }, 'El rango debe ser de 0 a 90 días.');

@Injectable()
export class OrdersService {
  constructor(
    private readonly db: DataSource,
    private readonly dropi: DropiService,
  ) {}
  list(query: unknown) {
    return this.dropi.call('list_orders', parseInput(orderQuerySchema, query));
  }
  async get(id: string) {
    const detail = await this.dropi.call('get_order', {
      id: parseInput(z.string().regex(/^\d+$/), id),
    });
    const parsed = z
      .object({ created_at: z.string() })
      .passthrough()
      .safeParse(detail);
    if (!parsed.success) return detail;
    const day = parsed.data.created_at.slice(0, 10);
    if (!z.iso.date().safeParse(day).success) return detail;
    const date = new Date(`${day}T12:00:00Z`);
    const from = new Date(date.getTime() - 86400000).toISOString().slice(0, 10);
    const until = new Date(date.getTime() + 86400000)
      .toISOString()
      .slice(0, 10);
    // get_order omits shipping information that list_orders provides.
    // Only enrich from the exact order ID, never from customer/name matches.
    try {
      const page = z
        .object({
          items: z.array(
            z.object({
              order_id: z.union([z.string(), z.number()]),
              shipping_company: z.string().nullish(),
              tracking_code: z.string().nullish(),
              rate_type: z.string().nullish(),
            }),
          ),
        })
        .parse(
          await this.dropi.call('list_orders', {
            from,
            until,
            text_to_search: id,
            start: 0,
            result_number: 100,
          }),
        );
      const summary = page.items.find((item) => String(item.order_id) === id);
      const enriched = { ...parsed.data };
      for (const key of [
        'shipping_company',
        'tracking_code',
        'rate_type',
      ] as const) {
        if (!enriched[key] && summary?.[key]) enriched[key] = summary[key];
      }
      return enriched;
    } catch {
      // A supplemental lookup must not hide an otherwise available order.
      return detail;
    }
  }
  statuses() {
    return this.dropi.call('list_statuses');
  }
  async byQuote(quoteId: string, userId: number) {
    const rows: { id: string }[] = await this.db.query(
      'SELECT id FROM order_submission WHERE quote_id=$1 AND user_id=$2',
      [parseInput(z.uuid(), quoteId), userId],
    );
    if (!rows[0]) return { status: 'NOT_SUBMITTED' as const };
    return this.submission(rows[0].id, userId);
  }
  async reconcile(id: string, externalId: string, userId: number) {
    const attempt = await this.submission(id, userId);
    if (attempt.status === 'CREATED') return attempt;
    if (!attempt.can_reconcile)
      throw new BadRequestException(
        'Este intento se envió sin referencia externa. Comprueba el pedido directamente en Dropi antes de preparar otro envío; no se vinculará automáticamente por coincidencias de cliente.',
      );
    const result = await this.get(externalId);
    const reference = z.object({ shop_order_id: z.string() }).safeParse(result);
    if (!reference.success || reference.data.shop_order_id !== attempt.id)
      throw new BadRequestException(
        'Dropi no devolvió una referencia que pruebe que esta orden corresponde al intento. Revisa la orden en Dropi; no se repetirá automáticamente.',
      );
    await this.recordCreated(id, externalId, result);
    return this.submission(id, userId);
  }
  async submission(id: string, userId: number) {
    await this.db.query(
      "UPDATE order_submission SET status='UNKNOWN',updated_at=now() WHERE id=$1 AND user_id=$2 AND status='SUBMITTING' AND created_at < now()-interval '2 minutes'",
      [parseInput(z.uuid(), id), userId],
    );
    const rows: Submission[] = await this.db.query(
      'SELECT id,status,result,external_id,payload FROM order_submission WHERE id=$1 AND user_id=$2',
      [parseInput(z.uuid(), id), userId],
    );
    if (!rows[0]) throw new NotFoundException('Intento no encontrado.');
    return {
      ...rows[0],
      can_reconcile: typeof rows[0].payload.shop_order_id === 'string',
    };
  }
  async submit(
    quoteId: string,
    carrierId: number,
    total: number,
    userId: number,
    confirmationMessageId?: number,
  ) {
    const prepared = await this.db.transaction(async (manager) => {
      const quotes: { payload: StoredQuote; expires_at: Date }[] =
        await manager.query(
          'SELECT payload,expires_at FROM shipping_quote WHERE id=$1 AND user_id=$2 FOR UPDATE',
          [quoteId, userId],
        );
      const quote = quotes[0];
      if (!quote) throw new NotFoundException('Cotización no encontrada.');
      const previous: Submission[] = await manager.query(
        'SELECT id,status,result,external_id,payload FROM order_submission WHERE quote_id=$1',
        [quoteId],
      );
      if (previous[0]) return { submission: previous[0], send: false };
      await validateAutomationOrder(
        manager,
        quoteId,
        quote.payload,
        confirmationMessageId,
      );
      if (/^\d+$/.test(quote.payload.order.state.trim()))
        throw new BadRequestException(
          'Esta cotización usa un código de departamento antiguo. Vuelve a cotizar para enviar el nombre oficial a Dropi.',
        );
      if (new Date(quote.expires_at).getTime() <= Date.now())
        throw new BadRequestException(
          'La cotización expiró. Vuelve a cotizar.',
        );
      const carrier = quote.payload.carriers.find(
        (option) => option.id === carrierId,
      );
      if (
        !carrier ||
        Math.round(total * 100) !==
          Math.round(quote.payload.subtotal * 100) ||
        (quote.payload.automation &&
          carrierId !== quote.payload.automation.carrier_id)
      )
        throw new BadRequestException(
          'Confirma un total y transportadora de esta cotización.',
        );
      const id = randomUUID();
      const payload = {
        ...quote.payload.order,
        distribution_company_id: carrierId,
      };
      await manager.query(
        "INSERT INTO order_submission(id,quote_id,user_id,status,payload) VALUES($1,$2,$3,'SUBMITTING',$4)",
        [id, quoteId, userId, JSON.stringify(payload)],
      );
      return {
        submission: {
          id,
          status: 'SUBMITTING',
          result: null,
          external_id: null,
          payload,
        },
        send: true,
      };
    });
    if (!prepared.send) return prepared.submission;
    const attempt = prepared.submission;
    try {
      const result = await this.dropi.call('create_order', attempt.payload);
      const parsed = z
        .object({
          order_id: z.union([
            z.number().int().positive(),
            z.string().regex(/^\d+$/),
          ]),
        })
        .safeParse(result);
      if (!parsed.success) {
        await this.db.query(
          "UPDATE order_submission SET status='UNKNOWN',result=$2,updated_at=now() WHERE id=$1",
          [
            attempt.id,
            JSON.stringify({
              message:
                typeof result === 'string'
                  ? orderErrorMessage(result)
                  : 'Dropi respondió sin un ID de pedido verificable. Revisa el detalle antes de reenviar.',
              phase: 'response',
              response: result,
            }),
          ],
        );
      } else {
        await this.recordCreated(
          attempt.id,
          String(parsed.data.order_id),
          result,
        );
      }
    } catch (error) {
      // A timeout or malformed response cannot establish that the order was not created.
      await this.db.query(
        'UPDATE order_submission SET status=$2,result=$3,updated_at=now() WHERE id=$1',
        [
          attempt.id,
          error instanceof DropiOrderError && (!error.sent || error.rejected)
            ? 'REJECTED'
            : 'UNKNOWN',
          JSON.stringify({
            message:
              error instanceof DropiOrderError
                ? error.message
                : 'No se pudo guardar o confirmar el resultado del pedido. Verifica la orden en Dropi.',
            phase:
              error instanceof DropiOrderError && error.rejected
                ? 'rejected'
                : error instanceof DropiOrderError && !error.sent
                  ? 'before_send'
                  : 'after_send',
            response: error instanceof DropiOrderError ? error.detail : null,
          }),
        ],
      );
    }
    return this.submission(attempt.id, userId);
  }
  private async recordCreated(
    id: string,
    externalId: string,
    result: unknown,
  ): Promise<void> {
    await this.db.transaction(async (manager) => {
      await manager.query(
        "UPDATE order_submission SET status='CREATED',result=$2,external_id=$3,updated_at=now() WHERE id=$1",
        [id, JSON.stringify(result), externalId],
      );
      const quotes: { payload: StoredQuote }[] = await manager.query(
        'SELECT q.payload FROM shipping_quote q JOIN order_submission s ON s.quote_id=q.id WHERE s.id=$1',
        [id],
      );
      const conversationId = quotes[0]?.payload.input?.conversation_id;
      if (conversationId)
        await manager.query(
          "UPDATE conversacion SET id_pedido_dropi=$2,numero_pedido=$2,etapa='PEDIDO_CREADO',fecha_actualizacion=now() WHERE id_conversacion=$1",
          [conversationId, externalId],
        );
    });
  }
}
