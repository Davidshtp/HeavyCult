export interface ProductoInteresConversacion {
  id: string;
  variante_id?: string | null;
  titulo: string;
  variante: string | null;
  precio: number | null;
  stock?: number | null;
  moneda: string | null;
  imagen_url: string | null;
}

export interface ItemPedidoConversacion {
  producto_id: string;
  titulo: string;
  variante: string | null;
  cantidad: number;
  precio_unitario: number | null;
  moneda: string | null;
}

export interface PedidoEnProcesoConversacion {
  items: ItemPedidoConversacion[];
  metodo_pago: string | null;
  metodo_envio: string | null;
  notas_entrega: string | null;
}

export interface DatosComercialesConversacion {
  agent_draft?: unknown;
  agent_product_question?: string;
  agent_catalog?: { id: string; titulo: string }[];
  agent_candidates?: { id: string }[];
  producto_interes: ProductoInteresConversacion | null;
  presupuesto: number | null;
  moneda: string | null;
  intencion_compra: 'BAJA' | 'MEDIA' | 'ALTA' | null;
  acepta_continuar: boolean | null;
  pedido_confirmado: boolean;
  pedido_en_proceso: PedidoEnProcesoConversacion | null;
  ultima_actualizacion_por: 'IA' | 'AGENTE' | 'SISTEMA' | null;
  ultima_actualizacion_at: string | null;
}
