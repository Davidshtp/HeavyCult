import Link from "next/link";
import { ArrowUpRight, Link2, ShoppingBag } from "lucide-react";
import type { OrdersPage } from "@/lib/dropi-api";
import { orderDate, orderInitials, orderMoney } from "@/lib/order-display";
import { OrderStatusBadge } from "@/components/dashboard/pedidos/order-status-badge";
import type { Resource } from "./use-dashboard-overview";
import {
  OverviewEmpty,
  OverviewError,
  OverviewRowsSkeleton,
} from "./overview-states";

export function OverviewOrders({
  orders,
  connected,
  from,
  until,
}: {
  orders: Resource<OrdersPage>;
  connected: boolean;
  from: string;
  until: string;
}) {
  const items = orders.data?.items.slice(0, 5) ?? [];
  const range = orders.data?.applied_range ?? { from, until };
  return (
    <section
      aria-labelledby="overview-orders-title"
      className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/50"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] p-5">
        <div>
          <h2 id="overview-orders-title" className="text-sm font-semibold">
            Pedidos de este mes
          </h2>
          <p className="mt-1.5 text-xs text-zinc-400">
            {orderDate(range.from)} — {orderDate(range.until)}
          </p>
        </div>
        <Link
          href="/dashboard/pedidos"
          className="inline-flex items-center gap-1.5 rounded text-xs text-brand-300 hover:text-brand-200 focus-visible:outline-2 focus-visible:outline-brand-300"
        >
          Ver pedidos
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
      {orders.loading ? (
        <OverviewRowsSkeleton />
      ) : orders.error ? (
        <div className="p-5">
          <OverviewError message={orders.error} />
        </div>
      ) : !connected ? (
        <OverviewEmpty
          icon={Link2}
          title="Vincula tu cuenta de Dropi"
          description="Conecta tu cuenta para consultar tus órdenes y dar seguimiento a los envíos desde aquí."
          href="/dashboard/configuraciones/dropi"
          action="Configurar Dropi"
        />
      ) : !items.length ? (
        <OverviewEmpty
          icon={ShoppingBag}
          title="Sin pedidos en este período"
          description="Dropi no devolvió órdenes entre estas fechas. Puedes consultar otro período desde Pedidos."
          href="/dashboard/pedidos"
          action="Consultar otros pedidos"
        />
      ) : (
        <>
          <div className="divide-y divide-white/[0.06]">
            {items.map((order) => (
              <Link
                key={String(order.order_id)}
                href={`/dashboard/pedidos/${encodeURIComponent(order.order_id)}`}
                className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-4 transition-colors hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-300"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] bg-white/[0.03] text-xs font-semibold text-zinc-400 sm:flex">
                    {orderInitials(order.customer_name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-200 group-hover:text-white">
                      {order.customer_name || "Destinatario no informado"}
                    </p>
                    <p className="mt-1 truncate text-[11px] text-zinc-400">
                      #{order.order_id} · {order.city || "Ciudad no informada"}
                    </p>
                    <p className="mt-1 truncate text-[11px] text-zinc-500">
                      {order.shipping_company || "Transportadora no informada"}
                    </p>
                  </div>
                </div>
                <div className="max-w-40 space-y-1.5 text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {orderMoney(order.total, order.currency)}
                  </p>
                  <OrderStatusBadge status={order.status} />
                </div>
              </Link>
            ))}
          </div>
          <p className="border-t border-white/[0.06] px-5 py-3 text-[11px] leading-relaxed text-zinc-500">
            Vista de {items.length} de {orders.data?.items.length} pedidos
            consultados. La consulta trae hasta 20; no representa el total del
            mes.
          </p>
        </>
      )}
    </section>
  );
}
