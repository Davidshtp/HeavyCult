import { z } from 'zod';
import type { LocalProduct } from '../../catalog/catalog.service';
import { commercialDraftSchema } from './commercial-agent.schemas';

/** The model chooses to prepare a purchase; this renders the fields still required. */
export function checkoutDataRequest(
  draft: z.infer<typeof commercialDraftSchema>,
  product: LocalProduct,
): string | null {
  const fields: string[] = [];
  const variants = product.variantes.filter((v) => v.stock > 0);
  const item = draft.items?.find((i) => i.product_id === product.id_producto);
  const variantId = item?.variant_id ?? draft.selected_variant_id;
  if (variants.length > 1 && !variants.some((v) => v.id_variante === variantId))
    fields.push('🎨 Variante o color:');
  if (!item?.quantity && !draft.selected_quantity) fields.push('📦 Cantidad:');
  if (!draft.customer?.name) fields.push('👤 Nombre:');
  if (!draft.customer?.surname) fields.push('👤 Apellido:');
  if (!draft.customer?.phone) fields.push('📱 Teléfono de quien recibe:');
  if (!draft.department_id && !draft.department_name)
    fields.push('📍 Departamento:');
  if (!draft.city_name) fields.push('🏙️ Ciudad o municipio:');
  if (!draft.address)
    fields.push(
      '🏠 Dirección completa (calle/carrera, número, barrio y casa o apartamento; incluye referencias si hacen falta):',
    );
  if (!fields.length && draft.prices_confirmed !== true) {
    const selected = variants.find((v) => v.id_variante === variantId);
    const quantity = item?.quantity ?? draft.selected_quantity;
    if (selected && quantity)
      return `Ya tengo los datos para preparar tu pedido de *${product.titulo}*.\n\n${quantity} unidad(es), variante ${selected.titulo}: *$${new Intl.NumberFormat('es-CO').format(selected.precio * quantity)} COP en total*.\n*Envío gratis y pago contraentrega.*\n\n¿Te parece bien este valor? Después te mostraré el resumen completo para que revises tus datos antes de registrar el pedido.`;
  }
  if (!fields.length) return null;
  const prices = variants
    .filter((v) => !variantId || v.id_variante === variantId)
    .map(
      (v) =>
        `• ${v.titulo}: $${new Intl.NumberFormat('es-CO').format(v.precio)} COP por unidad`,
    )
    .join('\n');
  return `¡Perfecto! Vamos a preparar tu pedido de *${product.titulo}* 📝\n\n${prices}\n\nPuedes enviarme estos datos juntos, como te resulte más cómodo. Solo falta completar:\n\n${fields.join('\n')}\n\n*Envío gratis y pago contraentrega.* Antes de registrar el pedido te mostraré el resumen y el total para que los confirmes.`;
}
