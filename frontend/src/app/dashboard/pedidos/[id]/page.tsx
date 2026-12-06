import { DropiOrderDetail } from "@/components/dashboard/pedidos/dropi-order-detail";
export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DropiOrderDetail id={id} />;
}
