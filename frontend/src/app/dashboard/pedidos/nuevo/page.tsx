import { Suspense } from "react";
import { DropiCheckout } from "@/components/dashboard/pedidos/dropi-checkout";

export default function NuevoPedidoPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-8 w-52 animate-pulse rounded-lg bg-white/5" />
          <div className="h-32 animate-pulse rounded-2xl border border-white/10" />
        </div>
      }
    >
      <DropiCheckout />
    </Suspense>
  );
}