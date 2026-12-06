import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { CatalogService } from '../../catalog/catalog.service';
import { ShippingService } from '../../shipping/shipping.service';
import type { StoredQuote } from '../../shipping/shipping.schemas';
import { OrdersService } from '../../orders/orders.service';
import type { AutomationQuoteInput } from './automation-checkout.schemas';

type QuoteRow = { id: string; payload: StoredQuote; expires_at: Date };
const money = (value: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 2,
  }).format(value);

@Injectable()
export class AutomationCheckoutService {
  constructor(
    private readonly db: DataSource,
    private readonly config: ConfigService,
    private readonly catalog: CatalogService,
    private readonly shipping: ShippingService,
    private readonly orders: OrdersService,
  ) {}

  private async actor(): Promise<number> {
    const id = Number(this.config.get('N8N_AUTOMATION_USER_ID'));
    if (!Number.isSafeInteger(id) || id <= 0)
      throw new ServiceUnavailableException(
        'Configura N8N_AUTOMATION_USER_ID con un administrador activo.',
      );
    const users: { id_usuario: number }[] = await this.db.query(
      "SELECT id_usuario FROM usuario WHERE id_usuario=$1 AND rol='ADMIN' AND estado='ACTIVO' AND deleted_at IS NULL",
      [id],
    );
    if (!users.length)
      throw new ServiceUnavailableException(
        'El usuario de automatización no es un administrador activo.',
      );
    return id;
  }

  private async exclusive<T>(
    conversationId: number,
    action: () => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(async (manager) => {
      const rows: { locked: boolean }[] = await manager.query(
        'SELECT pg_try_advisory_xact_lock(7242026,$1) AS locked',
        [conversationId],
      );
      if (!rows[0]?.locked)
        throw new ConflictException(
          'Hay otra operación de compra en esta conversación. Consulta su estado antes de continuar.',
        );
      return action();
    });
  }

  private async assertConversation(conversationId: number): Promise<void> {
    const rows: {
      modo: string;
      estado: string;
      id_pedido_dropi: string | null;
    }[] = await this.db.query(
      'SELECT modo,estado,id_pedido_dropi FROM conversacion WHERE id_conversacion=$1',
      [conversationId],
    );
    const row = rows[0];
    if (!row) throw new NotFoundException('Conversación no encontrada.');
    if (row.modo !== 'IA' || row.estado === 'CERRADA')
      throw new ConflictException(
        'La conversación no permite compras automáticas.',
      );
    if (row.id_pedido_dropi)
      throw new ConflictException(
        'La conversación ya tiene un pedido. Consulta su estado.',
      );
  }

  async quote(conversationId: number, input: AutomationQuoteInput) {
    return this.exclusive(conversationId, async () => {
      const userId = await this.actor();
      await this.assertConversation(conversationId);
      const previous: { id: string }[] = await this.db.query(
        "SELECT s.id FROM order_submission s JOIN shipping_quote q ON q.id=s.quote_id WHERE q.payload->'input'->>'conversation_id'=$1 LIMIT 1",
        [String(conversationId)],
      );
      if (previous.length)
        throw new ConflictException(
          'Existe un intento de pedido en esta conversación. Requiere revisión antes de preparar otra compra.',
        );
      const messages: { id_mensaje: number }[] = await this.db.query(
        "SELECT id_mensaje FROM mensaje WHERE id_conversacion=$1 AND direccion='ENTRANTE' ORDER BY id_mensaje DESC LIMIT 1",
        [conversationId],
      );
      if (messages[0]?.id_mensaje !== input.source_message_id)
        throw new ConflictException(
          'El mensaje de origen ya no es el último del cliente. Actualiza el contexto.',
        );
      const seen = new Set<string>();
      const lines: string[] = [];
      const items: StoredQuote['input']['items'] = [];
      for (const item of input.items) {
        const key = `${item.product_id}:${item.variant_id}`;
        if (seen.has(key))
          throw new BadRequestException(
            'Agrupa las cantidades de cada variante en un solo artículo.',
          );
        seen.add(key);
        const product = await this.catalog.require(item.product_id);
        const variant = product.variantes.find(
          (v) => v.id_variante === item.variant_id,
        );
        if (
          product.estado !== 'ACTIVE' ||
          !variant ||
          variant.stock < item.quantity ||
          variant.precio <= 0
        )
          throw new BadRequestException(
            'Producto o variante no disponible para esta cantidad.',
          );
        items.push({ ...item, price: variant.precio });
        lines.push(
          `• *${product.titulo}*\n  Variante: ${variant.titulo}\n  Cantidad: ${item.quantity}\n  Precio por unidad: ${money(variant.precio)}\n  Subtotal: ${money(variant.precio * item.quantity)}`,
        );
      }
      const { source_message_id, ...address } = input;
      const quote = await this.shipping.quote(
        {
          ...address,
          items,
          conversation_id: conversationId,
          cash_on_delivery: true,
        },
        userId,
      );
      const carrier = [...quote.options].sort(
        (a, b) => a.shipping_cost - b.shipping_cost || a.id - b.id,
      )[0];
      const profit =
        carrier && quote.product_cost !== null
          ? (Math.round(quote.subtotal * 100) -
              Math.round(quote.product_cost * 100) -
              Math.round(carrier.shipping_cost * 100)) /
            100
          : null;
      const canConfirm = profit !== null && profit > 0;
      const confirmation = 'Sí, confirmo';
      const summary = [
        '📝 *Revisa tu pedido antes de confirmarlo*',
        '',
        ...lines,
        '',
        '*Datos de entrega*',
        `Destinatario: ${input.customer.name} ${input.customer.surname}`,
        `Teléfono: ${input.customer.phone}`,
        `Dirección: ${input.address}`,
        `Ciudad: ${quote.destination.city_name}`,
        `Departamento: ${quote.destination.department_name}`,
        '',
        `💵 *Total a pagar al recibir: ${money(quote.subtotal)}*`,
        '🚚 Envío gratis · Pago totalmente contraentrega',
        '',
        'Revisa los productos, las variantes y tus datos de entrega. Si necesitas cambiar algo, dime qué debemos corregir antes de registrar el pedido.',
        '¿Está todo correcto y quieres que registremos tu pedido? Puedes confirmarlo con tus propias palabras.',
      ].join('\n');
      if (summary.length > 4000)
        throw new BadRequestException(
          'El resumen excede el tamaño de un mensaje. Reduce los artículos del pedido.',
        );
      await this.assertConversation(conversationId);
      await this.db.query(
        "UPDATE shipping_quote SET payload=jsonb_set(payload,'{automation}',$2::jsonb) WHERE id=$1",
        [
          quote.id,
          JSON.stringify({
            source_message_id,
            confirmation_text: confirmation,
            customer_summary: canConfirm ? summary : '',
            carrier_id: canConfirm ? carrier.id : null,
          }),
        ],
      );
      return {
        quote_id: quote.id,
        expires_at: quote.expires_at,
        status: canConfirm
          ? 'AWAITING_CUSTOMER_CONFIRMATION'
          : 'REQUIRES_HUMAN_REVIEW',
        customer: {
          total: quote.subtotal,
          currency: quote.currency,
          shipping_label: 'Envío gratis',
          payment_label: 'Pago contraentrega',
          summary: canConfirm ? summary : null,
        },
        internal: {
          product_cost: quote.product_cost,
          shipping_cost: carrier?.shipping_cost ?? null,
          estimated_profit: profit,
          carrier: carrier?.name ?? null,
        },
      };
    });
  }

  async submit(conversationId: number, quoteId: string, messageId: number) {
    return this.exclusive(conversationId, async () => {
      const userId = await this.actor();
      const rows: QuoteRow[] = await this.db.query(
        'SELECT id,payload,expires_at FROM shipping_quote WHERE id=$1 AND user_id=$2',
        [quoteId, userId],
      );
      const quote = rows[0];
      if (
        !quote?.payload.automation ||
        quote.payload.input.conversation_id !== conversationId
      )
        throw new NotFoundException(
          'Cotización de automatización no encontrada en esta conversación.',
        );
      const automation = quote.payload.automation;
      if (!automation.carrier_id)
        throw new ConflictException('Esta venta requiere revisión humana.');
      const attempts: { id: string }[] = await this.db.query(
        'SELECT id FROM order_submission WHERE quote_id=$1',
        [quoteId],
      );
      if (!attempts.length) {
        let cost = 0;
        for (const item of quote.payload.input.items) {
          const product = await this.catalog.require(item.product_id);
          const variant = product.variantes.find(
            (v) => v.id_variante === item.variant_id,
          );
          if (
            product.estado !== 'ACTIVE' ||
            !variant ||
            variant.stock < item.quantity ||
            variant.precio !== item.price ||
            variant.costo === null
          )
            throw new ConflictException(
              'El producto cambió o no está disponible. Revisa y vuelve a cotizar.',
            );
          cost += Math.round(variant.costo * 100) * item.quantity;
        }
        if (cost !== Math.round((quote.payload.product_cost ?? -1) * 100))
          throw new ConflictException(
            'El costo cambió. Revisa y vuelve a cotizar.',
          );
      }
      const result = await this.orders.submit(
        quoteId,
        automation.carrier_id,
        quote.payload.subtotal,
        userId,
        messageId,
      );
      return {
        submission_id: result.id,
        status: result.status,
        order_id: result.external_id,
      };
    });
  }

  async status(conversationId: number) {
    const userId = await this.actor();
    const rows: { id: string; status: string; external_id: string | null }[] =
      await this.db.query(
        "SELECT s.id,s.status,s.external_id FROM order_submission s JOIN shipping_quote q ON q.id=s.quote_id WHERE q.user_id=$1 AND q.payload->'input'->>'conversation_id'=$2 ORDER BY s.created_at DESC LIMIT 1",
        [userId, String(conversationId)],
      );
    if (!rows[0]) return { status: 'NO_ATTEMPT', order_id: null };
    const result = await this.orders.submission(rows[0].id, userId);
    return {
      submission_id: result.id,
      status: result.status,
      order_id: result.external_id,
    };
  }
}
