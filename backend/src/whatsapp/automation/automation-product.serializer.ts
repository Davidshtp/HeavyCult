import type { LocalProduct } from '../../catalog/catalog.service';

/** Customer-facing catalog facts. Supplier costs are intentionally excluded. */
export function serializeAutomationProduct(product: LocalProduct) {
  const available = product.variantes.filter((variant) => variant.stock > 0);
  return {
    id: product.id_producto,
    titulo: product.titulo,
    descripcion: product.descripcion_html,
    description_available: Boolean(
      product.descripcion_html.replace(/<[^>]*>/g, '').trim(),
    ),
    garantia: product.garantia,
    warranty_available: Boolean(
      product.garantia?.replace(/<[^>]*>/g, '').trim(),
    ),
    knowledge: {
      action: 'knowledge',
      sections: ['description', 'warranty'],
      description_characters: product.descripcion_html.length,
      warranty_characters: product.garantia?.length ?? 0,
      notice:
        'La descripción visible puede estar recortada. Consulta knowledge para leer el contenido editorial completo por páginas.',
    },
    categoria: product.categoria,
    tags: product.tags,
    opciones: product.opciones.map((option) => ({
      nombre: option.nombre,
      valores: option.valores.filter((value) =>
        available.some((variant) =>
          variant.opciones.some(
            (choice) =>
              choice.nombre === option.nombre && choice.valor === value,
          ),
        ),
      ),
    })),
    has_images: Boolean(product.url_imagen || product.imagenes.length),
    image_count: new Set([
      ...product.imagenes.map((image) => image.url),
      ...(product.url_imagen ? [product.url_imagen] : []),
    ]).size,
    precio_min: product.precio_min,
    precio_max: product.precio_max,
    stock: product.stock,
    moneda: product.currency,
    stock_actualizado_at: product.source_updated_at,
    origen: 'CATALOGO_LOCAL',
    requiere_cotizacion: true,
    unavailable_variants: product.variantes
      .filter((variant) => variant.stock <= 0)
      .map((variant) => variant.titulo),
    variantes: available.map((variant) => ({
      id: variant.id_variante,
      titulo: variant.titulo,
      opciones: variant.opciones,
      precio: variant.precio,
      stock: variant.stock,
    })),
  };
}
