export type RolUsuario = "ADMIN" | "EMPLEADO";
export type EstadoUsuario = "ACTIVO" | "INACTIVO" | "BLOQUEADO";

export interface Usuario {
  id_usuario: number;
  nombre: string;
  apellido: string;
  correo: string;
  telefono?: string | null;
  rol: RolUsuario;
  estado: EstadoUsuario;
  url_imagen?: string | null;
  fecha_registro: string;
  ultimo_acceso?: string | null;
  intentos_fallidos: number;
  bloqueado_hasta?: string | null;
}

export interface LoginResponse {
  message: string;
  usuario: Usuario;
}


export type PlataformaIntegracion =
  | "META_ADS"
  | "TIKTOK"
  | "WHATSAPP"
  | "SERVIENTREGA"
  | "INTER_RAPIDISIMO"
  | "COORDINADORA"
  | "ENVIA";

export interface Integracion {
  id_integracion: number;
  plataforma: PlataformaIntegracion;
  etiqueta: string;
  api_key_enmascarada: string;
  config: Record<string, string> | null;
  activo: boolean;
  fecha_creacion: string;
  ultima_prueba_ok?: boolean | null;
  mensaje_ultima_prueba?: string | null;
  fecha_ultima_prueba?: string | null;
}

export type ProductStatus =
  | "ACTIVE"
  | "ARCHIVED"
  | "DRAFT"
  | "UNLISTED";

/** Criterios de orden admitidos por el listado de productos (server-side). */
export type OrdenProductos = "titulo" | "precio" | "stock" | "creado" | "variantes";
export type DireccionOrden = "asc" | "desc";

export interface OpcionVariante {
  nombre: string;
  valor: string;
}

export interface VarianteProducto {
  id_variante: string;
  titulo: string;
  sku: string | null;
  precio: number;
  stock: number;
  costo: number | null;
  opciones: OpcionVariante[];
}

export interface OpcionProducto {
  nombre: string;
  valores: string[];
}

/** Estado de la imagen del producto. */
export type EstadoImagen =
  | "READY"
  | "PROCESSING"
  | "UPLOADING"
  | "UPLOADED"
  | "FAILED"
  | "SUBMITTED";

export interface ImagenProducto {
  id: string;
  url: string;
  alt: string | null;
  ancho: number | null;
  alto: number | null;
  estado: EstadoImagen | null;
}

export interface Producto {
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
  /** Producto importado del MCP de Dropi. */
  es_dropi: boolean;
  /** Id del producto en el catálogo de Dropi. */
  id_dropi: string | null;
  /** SKU que Dropi le asigna al producto. */
  sku_dropi: string | null;
  /** Categoría de Dropi. */
  categoria: string | null;
  /** Precio de venta sugerido por Dropi. */
  precio_sugerido: number | null;
}


export interface ProductosPagina {
  productos: Producto[];
  pagina: number;
  por_pagina: number;
  total: number;
  total_paginas: number;
  total_variantes: number;
  resumen: ResumenCatalogo;
}

export interface ResumenCatalogo {
  productos: number;
  variantes: number;
  variantes_sin_stock: number;
  unidades: number;
  /** Faceta de proveedores del catálogo completo, para poblar el filtro. */
  proveedores: string[];
}

export interface ProductoInput {
  /** Todos los campos son opcionales: el guardado es parcial. */
  titulo?: string;
  descripcion_html?: string;
  tipo?: string;
  tags?: string[];
}

export interface VarianteInput {
  id_variante: string;
  precio?: number;
}

// ------------------------------------------------------------- Envíos
// Cobertura de envíos: departamentos y municipios donde se despacha. Es solo
// geografía de referencia (nombres + relación), sin tarifas: todo pedido se
// crea contraentrega.
export interface Departamento {
  id: string;
  nombre: string;
}

export interface Municipio {
  id: string;
  departamento_id: string;
  nombre: string;
}
