import Link from "next/link";
import { ArrowUpRight, MapPin, Package, Truck } from "lucide-react";
import type { RemoteOrder } from "@/lib/dropi-api";
import {
  orderDate,
  orderInitials,
  orderMoney,
  orderPayment,
  orderText,
} from "@/lib/order-display";
import { OrderStatusBadge } from "./order-status-badge";

export function OrdersTable({ orders }: { orders: RemoteOrder[] }) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-white/10 bg-zinc-950/40 md:block">
        <table className="w-full min-w-[860px] text-left text-sm">
          <caption className="sr-only">
            Pedidos de Dropi del período seleccionado
          </caption>
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.025] text-[10px] uppercase tracking-[0.14em] text-zinc-500">
              {[
                "Pedido",
                "Cliente",
                "Destino y envío",
                "Estado",
                "Importe",
                "",
              ].map((label, index) => (
                <th key={index} scope="col" className="px-5 py-4 font-medium">
                  {label || <span className="sr-only">Ver detalle</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {orders.map((order) => (
              <tr
                key={String(order.order_id)}
                className="group transition-colors hover:bg-brand-400/[0.04]"
              >
                <td className="px-5 py-5">
                  <Link
                    href={`/dashboard/pedidos/${encodeURIComponent(order.order_id)}`}
                    className="inline-flex items-center gap-2 font-semibold text-zinc-100 transition-colors hover:text-brand-300"
                  >
                    <span className="text-brand-300/70">#</span>
                    {order.order_id}
                  </Link>
                  <p className="mt-1.5 whitespace-nowrap text-[11px] text-zinc-500">
                    {orderDate(order.created_at)}
                  </p>
                </td>
                <td className="px-5 py-5">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[11px] font-medium text-zinc-400"
                    >
                      {orderInitials(order.customer_name)}
                    </span>
                    <div className="min-w-0">
                      <p
                        className="max-w-52 truncate font-medium text-zinc-200"
                        title={order.customer_name}
                      >
                        {orderText(order.customer_name) ??
                          "Cliente no informado"}
                      </p>
                      <p className="mt-1 text-[11px] tabular-nums text-zinc-500">
                        {orderText(order.customer_phone) ??
                          "Teléfono no informado"}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-5">
                  <p className="flex items-center gap-1.5 text-xs text-zinc-300">
                    <MapPin className="size-3 shrink-0 text-zinc-600" />
                    {orderText(order.city) ?? "Destino no informado"}
                  </p>
                  <p className="mt-1.5 max-w-48 truncate text-[11px] text-zinc-500">
                    {orderText(order.shipping_company) ??
                      "Transportadora no informada"}
                  </p>
                  {order.tracking_code && (
                    <p className="mt-1 text-[10px] text-brand-300">
                      Guía {order.tracking_code}
                    </p>
                  )}
                </td>
                <td className="px-5 py-5">
                  <OrderStatusBadge status={order.status} />
                </td>
                <td className="px-5 py-5">
                  <p className="whitespace-nowrap font-semibold tabular-nums text-zinc-100">
                    {orderMoney(order.total, order.currency)}
                  </p>
                  <p className="mt-1.5 max-w-40 text-[10px] text-zinc-500">
                    {order.currency ?? "Moneda no informada"} ·{" "}
                    {orderPayment(order.payment_method || order.rate_type)}
                  </p>
                </td>
                <td className="pl-1 pr-5">
                  <Link
                    href={`/dashboard/pedidos/${encodeURIComponent(order.order_id)}`}
                    aria-label={`Ver pedido ${order.order_id}`}
                    className="flex size-8 items-center justify-center rounded-lg border border-white/10 text-zinc-500 transition-colors hover:border-brand-400/30 hover:bg-brand-400/10 hover:text-brand-200"
                  >
                    <ArrowUpRight className="size-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 md:hidden">
        {orders.map((order) => (
          <Link
            key={String(order.order_id)}
            href={`/dashboard/pedidos/${encodeURIComponent(order.order_id)}`}
            className="space-y-4 rounded-2xl border border-white/10 bg-zinc-950/40 p-4 transition-colors hover:border-brand-400/30"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">
                  <span className="text-brand-300">#</span>
                  {order.order_id}
                </p>
                <p className="mt-1 text-[10px] text-zinc-500">
                  {orderDate(order.created_at)}
                </p>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-200">
                {orderText(order.customer_name) ?? "Cliente no informado"}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {orderText(order.customer_phone) ?? "Teléfono no informado"}
              </p>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-zinc-400">
              <span className="flex items-center gap-1">
                <MapPin className="size-3" />
                {orderText(order.city) ?? "Destino no informado"}
              </span>
              <span className="flex items-center gap-1">
                <Truck className="size-3" />
                {orderText(order.shipping_company) ??
                  "Transportadora no informada"}
              </span>
            </div>
            {order.tracking_code && (
              <p className="text-xs text-brand-200">
                Guía {order.tracking_code}
              </p>
            )}
            <div className="flex items-end justify-between gap-3 border-t border-white/[0.07] pt-3">
              <div>
                <p className="text-lg font-semibold tabular-nums">
                  {orderMoney(order.total, order.currency)}
                </p>
                <p className="mt-0.5 text-[10px] text-zinc-500">
                  {order.currency ?? "Moneda no informada"} ·{" "}
                  {orderPayment(order.payment_method || order.rate_type)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-brand-300">
                Ver pedido
                <ArrowUpRight className="size-3" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

export function OrdersEmpty() {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.01] px-6 py-16 text-center">
      <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl border border-brand-300/15 bg-brand-400/10">
        <Package className="size-6 text-brand-300" />
      </span>
      <h2 className="text-lg font-medium">No encontramos pedidos</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-zinc-500">
        Prueba con otro período o cambia la búsqueda para encontrar la orden que
        necesitas.
      </p>
      <Link
        href="/dashboard/pedidos/nuevo"
        className="mt-5 inline-flex items-center gap-1.5 text-sm text-brand-300 hover:underline"
      >
        Crear un pedido
        <ArrowUpRight className="size-4" />
      </Link>
    </div>
  );
}
