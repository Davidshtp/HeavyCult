import { ConflictException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { StoredQuote } from '../shipping/shipping.schemas';
import { matchesOrderConfirmation } from './order-confirmation';

/** Validate persisted WhatsApp evidence, never an LLM-provided confirmation boolean. */
export async function validateAutomationOrder(
  manager: EntityManager,
  quoteId: string,
  quote: StoredQuote,
  messageId?: number,
): Promise<void> {
  const automation = quote.automation;
  if (!automation) return;
  const conversationId = quote.input.conversation_id;
  if (
    !conversationId ||
    !messageId ||
    !automation.carrier_id ||
    !quote.input.cash_on_delivery
  )
    throw new ConflictException(
      'Falta la confirmación del cliente para esta cotización.',
    );
  const conversations: {
    modo: string;
    estado: string;
    id_pedido_dropi: string | null;
  }[] = await manager.query(
    'SELECT modo,estado,id_pedido_dropi FROM conversacion WHERE id_conversacion=$1 FOR UPDATE',
    [conversationId],
  );
  const conversation = conversations[0];
  if (
    !conversation ||
    conversation.modo !== 'IA' ||
    conversation.estado === 'CERRADA' ||
    conversation.id_pedido_dropi
  )
    throw new ConflictException(
      'La conversación no permite crear otro pedido automático.',
    );
  const attempts: { id: string }[] = await manager.query(
    "SELECT s.id FROM order_submission s JOIN shipping_quote q ON q.id=s.quote_id WHERE q.payload->'input'->>'conversation_id'=$1 LIMIT 1",
    [String(conversationId)],
  );
  if (attempts.length)
    throw new ConflictException(
      'Ya existe un intento. Verifica su resultado antes de continuar.',
    );
  const latestQuotes: { id: string }[] = await manager.query(
    "SELECT id FROM shipping_quote WHERE payload->'input'->>'conversation_id'=$1 AND payload ? 'automation' ORDER BY created_at DESC,id DESC LIMIT 1",
    [String(conversationId)],
  );
  if (latestQuotes[0]?.id !== quoteId)
    throw new ConflictException(
      'Existe una cotización más reciente. Confirma su resumen.',
    );
  const incoming: { id_mensaje: number; contenido: string | null }[] =
    await manager.query(
      "SELECT id_mensaje,contenido FROM mensaje WHERE id_conversacion=$1 AND direccion='ENTRANTE' ORDER BY id_mensaje DESC LIMIT 2",
      [conversationId],
    );
  if (
    incoming[0]?.id_mensaje !== messageId ||
    incoming[1]?.id_mensaje !== automation.source_message_id ||
    !matchesOrderConfirmation(
      incoming[0].contenido,
      automation.confirmation_text,
    )
  )
    throw new ConflictException(
      'La confirmación no corresponde al resumen vigente. Vuelve a preparar y confirmar la compra.',
    );
  const summaries: {
    contenido: string | null;
    origen: string;
    estado: string;
  }[] = await manager.query(
    "SELECT contenido,origen,estado FROM mensaje WHERE id_conversacion=$1 AND direccion='SALIENTE' AND id_mensaje>$2 AND id_mensaje<$3 ORDER BY id_mensaje DESC LIMIT 1",
    [conversationId, automation.source_message_id, messageId],
  );
  if (
    summaries[0]?.contenido !== automation.customer_summary ||
    summaries[0]?.origen !== 'IA' ||
    !['ENVIADO', 'ENTREGADO', 'LEIDO'].includes(summaries[0]?.estado)
  )
    throw new ConflictException(
      'El último mensaje enviado debe ser el resumen exacto del pedido antes de la confirmación.',
    );
  const carrier = quote.carriers.find(
    (item) => item.id === automation.carrier_id,
  );
  if (
    !carrier ||
    quote.product_cost === null ||
    Math.round(quote.subtotal * 100) -
      Math.round(quote.product_cost * 100) -
      Math.round(carrier.shipping_cost * 100) <=
      0
  )
    throw new ConflictException('La rentabilidad requiere revisión humana.');
}
