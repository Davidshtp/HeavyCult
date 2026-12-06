"use client";

import Link from "next/link";
import { ArrowLeft, FileText, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTituloPagina } from "@/components/dashboard/topbar-titulo";
import { orderDate } from "@/lib/order-display";
import { useDropiOrder } from "./use-dropi-orders";
import { OrderStatusBadge } from "./order-status-badge";
import {
  OrderActivity,
  OrderCustomer,
  OrderDelivery,
  OrderExtraFields,
  OrderItems,
  OrderSection,
  OrderTotals,
} from "./order-detail-sections";

const displayedFields = [
  "order_id",
  "status",
  "customer",
  "items",
  "total",
  "currency",
  "payment_method",
  "created_at",
  "updated_at",
  "customer_name",
  "customer_phone",
  "city",
  "shipping_company",
  "tracking_code",
  "shipping_cost",
  "rate_type",
];

export function DropiOrderDetail({ id }: { id: string }) {
  const { order, busy, error, refresh } = useDropiOrder(id);
  useTituloPagina(`Pedido #${id}`);
  const extra = order
    ? Object.fromEntries(
        Object.entries(order).filter(([key]) => !displayedFields.includes(key)),
      )
    : {};
  return (
    <div className="space-y-6 [font-family:ui-sans-serif,system-ui,sans-serif]">
      <Link
        href="/dashboard/pedidos"
        className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-200"
      >
        <ArrowLeft className="size-3.5" />
        Todos los pedidos
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-300">
            Detalle de la orden
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="break-all text-2xl font-semibold tracking-tight sm:text-3xl">
              Pedido <span className="text-zinc-500">#</span>
              {id}
            </h1>
            {!busy && !error && order && (
              <OrderStatusBadge status={order.status} />
            )}
          </div>
          <p className="mt-2 text-xs text-zinc-500">
            {!busy && !error && order
              ? orderDate(order.created_at, true)
              : "Información de tu cuenta de Dropi"}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-10 text-xs"
          disabled={busy}
          onClick={refresh}
        >
          <RefreshCw className={`size-3.5 ${busy ? "animate-spin" : ""}`} />
          Actualizar pedido
        </Button>
      </header>
      {busy ? (
        <div
          role="status"
          aria-label="Cargando detalle del pedido"
          className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"
        >
          <div className="space-y-5">
            <Skeleton className="h-60 rounded-2xl" />
            <div className="grid gap-5 sm:grid-cols-2">
              <Skeleton className="h-56 rounded-2xl" />
              <Skeleton className="h-56 rounded-2xl" />
            </div>
          </div>
          <div className="space-y-5">
            <Skeleton className="h-72 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
          </div>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="space-y-4 rounded-2xl border border-rose-300/20 bg-rose-300/5 p-6"
        >
          <div className="flex items-start gap-3">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-rose-300" />
            <div>
              <h2 className="font-medium text-rose-200">
                No pudimos cargar este pedido
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                {error}
              </p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            Reintentar consulta
          </Button>
        </div>
      ) : (
        order && (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-5">
              <OrderItems order={order} />
              <div className="grid gap-5 xl:grid-cols-2">
                <OrderCustomer order={order} />
                <OrderDelivery order={order} />
              </div>
              {Object.keys(extra).length > 0 && (
                <OrderSection
                  title="Información adicional"
                  icon={<FileText className="size-4" />}
                >
                  <div className="p-5">
                    <OrderExtraFields data={extra} />
                  </div>
                </OrderSection>
              )}
            </div>
            <aside
              aria-label="Resumen y fechas del pedido"
              className="min-w-0 space-y-5 lg:sticky lg:top-6"
            >
              <OrderTotals order={order} />
              <OrderActivity order={order} />
            </aside>
          </div>
        )
      )}
    </div>
  );
}
