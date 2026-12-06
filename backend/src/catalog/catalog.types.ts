export type ProductStatus = 'ACTIVE' | 'ARCHIVED' | 'DRAFT' | 'UNLISTED';

export interface OpcionProducto {
  nombre: string;
  valores: string[];
}

export interface VarianteProducto {
  id_variante: string;
  sku: string | null;
  titulo: string;
  opciones: { nombre: string; valor: string }[];
  precio: number;
  costo: number | null;
  stock: number;
}

export interface ImagenProducto {
  id: string;
  url: string;
  alt: string | null;
  ancho: number | null;
  alto: number | null;
  estado: ImageStatus | null;
}

export type ImageStatus =
  'READY' | 'PROCESSING' | 'UPLOADING' | 'UPLOADED' | 'FAILED' | 'SUBMITTED';

export interface MedioProducto {
  id: string;
  es_imagen: boolean;
  estado: ImageStatus | null;
}

export interface CatalogProduct {
  id_producto: string;
  titulo: string;
  handle: string;
  estado: ProductStatus;
  proveedor: string | null;
  tipo: string | null;
  tags: string[];
  descripcion_html: string;
  garantia: string | null;
  url_imagen: string | null;
  imagenes: ImagenProducto[];
  precio_min: number;
  precio_max: number;
  costo_min: number | null;
  stock: number;
  opciones: OpcionProducto[];
  variantes: VarianteProducto[];
  creado: string;

  es_dropi: boolean;

  id_dropi: string | null;

  sku_dropi: string | null;

  categoria: string | null;

  precio_sugerido: number | null;
}

export interface ProductosRespuesta {
  productos: CatalogProduct[];
  pagina: number;
  por_pagina: number;
  total: number;
  total_paginas: number;
  total_variantes: number;
}

export interface ResultadoProducto<T> {
  ok: boolean;
  mensaje: string;
  producto: T | null;
}

export interface ResultadoEscritura {
  ok: boolean;
  mensaje: string;
}
