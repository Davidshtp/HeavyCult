import { randomUUID } from 'node:crypto';
import type { RemoteProduct } from '../dropi/dropi-result';
import type { CatalogProduct, VarianteProducto } from './catalog.types';

export function mapImportedProduct(
  source: RemoteProduct,
  currency: string,
): CatalogProduct & { currency: string; source_updated_at: string } {
  const variants: VarianteProducto[] = source.variations.length
    ? source.variations.map((variant) => ({
        id_variante: String(variant.id),
        titulo: variant.attributes.length
          ? variant.attributes
              .map((attribute) => `${attribute.name}: ${attribute.value}`)
              .join(' · ')
          : `Variante ${variant.id}`,
        sku: variant.sku ?? null,
        precio:
          variant.suggested_price ??
          source.suggested_price ??
          variant.sale_price ??
          source.sale_price ??
          0,
        costo: variant.sale_price ?? source.sale_price ?? null,
        stock: variant.stock ?? 0,
        opciones: variant.attributes.map((attribute) => ({
          nombre: attribute.name,
          valor: attribute.value,
        })),
      }))
    : [
        {
          id_variante: `simple:${source.id}`,
          titulo: 'Única',
          sku: source.sku ?? null,
          precio: source.suggested_price ?? source.sale_price ?? 0,
          costo: source.sale_price ?? null,
          stock: source.stock ?? 0,
          opciones: [],
        },
      ];
  const images = source.gallery
    .filter((image) => image.urlS3.startsWith('https://'))
    .map((image) => ({
      id: randomUUID(),
      url: image.urlS3,
      alt: source.name,
      ancho: null,
      alto: null,
      estado: 'READY' as const,
    }));
  return {
    id_producto: randomUUID(),
    titulo: source.name,
    handle: String(source.id),
    estado: 'ACTIVE',
    proveedor: source.supplier_id ? String(source.supplier_id) : null,
    tipo: source.categories[0] ?? null,
    tags: [],
    descripcion_html: '',
    garantia: '',
    imagenes: images,
    url_imagen: images[0]?.url ?? null,
    precio_min: Math.min(...variants.map((variant) => variant.precio)),
    precio_max: Math.max(...variants.map((variant) => variant.precio)),
    costo_min: source.sale_price ?? null,
    stock: variants.reduce((sum, variant) => sum + variant.stock, 0),
    opciones: [],
    variantes: variants,
    creado: new Date().toISOString(),
    es_dropi: true,
    id_dropi: String(source.id),
    sku_dropi: source.sku ?? null,
    categoria: source.categories[0] ?? null,
    precio_sugerido: source.suggested_price ?? null,
    currency,
    source_updated_at: new Date().toISOString(),
  };
}
