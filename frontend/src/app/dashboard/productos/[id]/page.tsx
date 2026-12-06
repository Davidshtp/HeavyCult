import { ProductoDetallePanel } from "@/components/dashboard/productos/producto-detalle-panel";

export default async function ProductoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductoDetallePanel id={id} />;
}
