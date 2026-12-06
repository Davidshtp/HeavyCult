"use client";

import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useTituloPagina } from "@/components/dashboard/topbar-titulo";
import { orderDate } from "@/lib/order-display";
import { useDropiOrders } from "./use-dropi-orders";
import { OrdersEmpty, OrdersTable } from "./orders-table";

export function DropiOrdersPanel() {
  const c = useDropiOrders();
  useTituloPagina("Pedidos · Dropi");
  const items = c.page?.items ?? [];
  return (
    <div className="space-y-6 [font-family:ui-sans-serif,system-ui,sans-serif]">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-300">
            <ShoppingBag className="size-3.5" />
            Gestión de ventas
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Pedidos<span className="text-brand-400">.</span>
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Consulta y sigue las órdenes de tu cuenta de Dropi.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10 text-xs"
            disabled={c.busy}
            onClick={c.refresh}
          >
            <RefreshCw className={`size-3.5 ${c.busy ? "animate-spin" : ""}`} />
            Actualizar
          </Button>
          <Link
            href="/dashboard/pedidos/nuevo"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-400 px-4 text-xs font-semibold text-zinc-950 transition-colors hover:bg-brand-300"
          >
            <Plus className="size-4" />
            Nuevo pedido
          </Link>
        </div>
      </header>
      <section
        aria-label="Filtrar pedidos"
        className="rounded-2xl border border-white/10 bg-zinc-950/50"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!c.busy) c.apply();
          }}
          className="grid items-end gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_155px_155px_auto] lg:p-5"
        >
          <label className="flex min-w-0 flex-col gap-3 text-xs sm:col-span-2 lg:col-span-1">
            <span className="text-zinc-400">Buscar un pedido</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-zinc-600" />
              <Input
                className="h-10 pl-10 text-sm"
                maxLength={120}
                value={c.search}
                onChange={(e) => c.setSearch(e.target.value)}
                placeholder="Número, nombre del cliente o guía"
              />
            </div>
          </label>
          <label className="flex min-w-0 flex-col gap-3 text-xs">
            <span className="text-zinc-400">Desde</span>
            <Input
              required
              className="h-10 min-w-0 text-xs [color-scheme:dark]"
              type="date"
              value={c.from}
              onChange={(e) => c.setFrom(e.target.value)}
            />
          </label>
          <label className="flex min-w-0 flex-col gap-3 text-xs">
            <span className="text-zinc-400">Hasta</span>
            <Input
              required
              className="h-10 min-w-0 text-xs [color-scheme:dark]"
              type="date"
              min={c.from}
              value={c.until}
              onChange={(e) => c.setUntil(e.target.value)}
            />
          </label>
          <Button
            type="submit"
            className="h-10 text-xs sm:col-span-2 lg:col-span-1"
            disabled={c.busy}
          >
            Buscar
            <ArrowRight className="size-3.5" />
          </Button>
        </form>
        {c.filterError && (
          <p role="alert" className="px-5 pb-4 text-xs text-amber-200">
            {c.filterError}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3 lg:px-5">
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: "Este mes", days: undefined },
              { label: "Últimos 7 días", days: 7 },
              { label: "Últimos 30 días", days: 30 },
            ].map((range) => (
              <button
                key={range.label}
                type="button"
                disabled={c.busy}
                onClick={() => c.quickRange(range.days)}
                className="rounded-md bg-white/[0.04] px-2.5 py-1.5 text-[10px] text-zinc-400 transition-colors hover:bg-brand-400/10 hover:text-brand-200 disabled:opacity-40"
              >
                {range.label}
              </button>
            ))}
          </div>
          <span className="text-[10px] text-zinc-600">
            Hasta 90 días por consulta
          </span>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-xs text-zinc-400">
          {c.busy ? (
            "Consultando pedidos…"
          ) : c.error ? (
            "Consulta sin completar"
          ) : (
            <>
              <span className="font-semibold text-zinc-200">
                {items.length}
              </span>{" "}
              {items.length === 1
                ? "pedido en esta página"
                : "pedidos en esta página"}
            </>
          )}
        </p>
        <p className="text-[11px] text-zinc-500">
          {orderDate(c.page?.applied_range?.from ?? c.filters.from)}
          <span className="mx-2 text-zinc-700">—</span>
          {orderDate(c.page?.applied_range?.until ?? c.filters.until)}
        </p>
      </div>
      {c.error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-4 rounded-2xl border border-rose-300/20 bg-rose-300/5 p-6"
        >
          <TriangleAlert className="size-5 text-rose-300" />
          <p className="min-w-0 flex-1 text-sm text-rose-200">{c.error}</p>
          <Button type="button" variant="outline" size="sm" onClick={c.refresh}>
            Reintentar
          </Button>
        </div>
      ) : c.busy ? (
        <div
          role="status"
          aria-label="Cargando pedidos"
          className="overflow-hidden rounded-2xl border border-white/10 p-5"
        >
          <Skeleton className="mb-5 h-5 w-2/3" />
          {[0, 1, 2, 3, 4].map((index) => (
            <div
              key={index}
              className="flex items-center gap-4 border-t border-white/5 py-5"
            >
              <Skeleton className="size-9 rounded-full" />
              <Skeleton className="h-8 flex-1" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      ) : items.length ? (
        <OrdersTable orders={items} />
      ) : (
        <OrdersEmpty />
      )}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-4">
        <p className="text-[10px] text-zinc-600">
          Incluye pedidos creados dentro y fuera de HeavyCult.
        </p>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={c.busy || c.offset === 0}
            onClick={() => c.setOffset((value) => Math.max(0, value - 20))}
          >
            <ChevronLeft className="size-3.5" />
            Anterior
          </Button>
          <span className="text-[11px] tabular-nums text-zinc-400">
            Página {c.offset / 20 + 1}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={c.busy || Boolean(c.error) || items.length < 20}
            onClick={() => c.setOffset((value) => value + 20)}
          >
            Siguiente
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </footer>
    </div>
  );
}
