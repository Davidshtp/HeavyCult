"use client";

import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Link2,
  MessagesSquare,
  Package,
  Plus,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DASHBOARD_MODULES } from "@/components/dashboard/dashboard-modules";
import { usePerfil } from "@/components/dashboard/perfil-context";
import { useTituloPagina } from "@/components/dashboard/topbar-titulo";
import { orderDate } from "@/lib/order-display";
import type { Usuario } from "@/lib/types";
import { OverviewConversations } from "./overview-conversations";
import { OverviewOrders } from "./overview-orders";
import { OverviewError } from "./overview-states";
import { useDashboardOverview, type Resource } from "./use-dashboard-overview";

const count = (value: number) => new Intl.NumberFormat("es-CO").format(value);

function MetricCard({
  title,
  value,
  detail,
  loading,
  icon: Icon,
}: {
  title: string;
  value: number | undefined;
  detail: string;
  loading: boolean;
  icon: LucideIcon;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/50 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-zinc-400">{title}</p>
        <span className="grid size-8 place-items-center rounded-lg bg-brand-400/10 text-brand-300">
          <Icon className="size-4" />
        </span>
      </div>
      {loading ? (
        <div role="status" className="mt-3 space-y-3">
          <span className="sr-only">Cargando {title.toLowerCase()}</span>
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-3 w-40 max-w-full" />
        </div>
      ) : (
        <>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
            {value === undefined ? "—" : count(value)}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            {value === undefined ? "Información no disponible" : detail}
          </p>
        </>
      )}
    </div>
  );
}

function DropiConnectionCard({
  connection,
}: {
  connection: Resource<{ connected: boolean; pending: boolean }>;
}) {
  const linked = connection.data?.connected === true;
  const pending = connection.data?.pending === true;
  return (
    <section
      aria-labelledby="overview-dropi-title"
      className="rounded-2xl border border-brand-400/20 bg-brand-400/[0.04] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="overview-dropi-title"
          className="flex items-center gap-2 text-sm font-semibold"
        >
          <Link2 className="size-4 text-brand-300" />
          Tu cuenta de Dropi
        </h2>
        {connection.loading ? (
          <Skeleton className="h-6 w-24 rounded-full" />
        ) : (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${connection.error ? "border-rose-400/20 bg-rose-950 text-rose-200" : linked ? "border-emerald-400/20 bg-emerald-950 text-emerald-200" : "border-amber-400/20 bg-amber-950 text-amber-200"}`}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {connection.error
              ? "Sin información"
              : linked
                ? "Vinculada"
                : pending
                  ? "Autorización pendiente"
                  : "Sin vincular"}
          </span>
        )}
      </div>
      {connection.error ? (
        <div className="mt-4">
          <OverviewError message={connection.error} />
        </div>
      ) : (
        <p className="mt-3 text-xs leading-relaxed text-zinc-400">
          {connection.loading
            ? "Consultando tu conexión…"
            : linked
              ? "Tu cuenta está vinculada para buscar productos, cotizar envíos y gestionar pedidos."
              : pending
                ? "Completa la autorización de Dropi para acceder a los productos y pedidos de tu cuenta."
                : "Vincula tu cuenta para importar productos y gestionar tus ventas desde HeavyCult."}
        </p>
      )}
      <Link
        href="/dashboard/configuraciones/dropi"
        className="mt-4 inline-flex items-center gap-2 rounded text-xs font-medium text-brand-300 hover:text-brand-200 focus-visible:outline-2 focus-visible:outline-brand-300"
      >
        {linked ? "Administrar conexión" : "Configurar Dropi"}
        <ArrowRight className="size-3.5" />
      </Link>
    </section>
  );
}

export function DashboardOverview() {
  const { usuario, cargando } = usePerfil();
  useTituloPagina("Visión general");

  if (cargando)
    return (
      <div role="status" className="space-y-6">
        <span className="sr-only">Cargando tu dashboard</span>
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  if (!usuario) return null;

  return (
    <OverviewContent
      key={`${usuario.id_usuario}:${usuario.rol}`}
      usuario={usuario}
    />
  );
}

function OverviewContent({ usuario }: { usuario: Usuario }) {
  const isAdmin = usuario.rol === "ADMIN";
  const overview = useDashboardOverview(true, isAdmin);

  const catalog = overview.catalog.data;
  const conversationCount = overview.conversations.data?.total;
  return (
    <div className="space-y-6 [font-family:ui-sans-serif,system-ui,sans-serif]">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-300">
            Tu operación · {orderDate(overview.until)}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Hola, {usuario.nombre}
            <span className="text-brand-400">.</span>
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            {isAdmin
              ? "Tu catálogo, tus pedidos y tus clientes en un solo lugar."
              : "Continúa tus conversaciones y acompaña a tus clientes."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10 text-xs"
            disabled={overview.busy}
            onClick={overview.refresh}
          >
            <RefreshCw
              className={`size-3.5 ${overview.busy ? "animate-spin" : ""}`}
            />
            {overview.busy ? "Actualizando…" : "Actualizar"}
          </Button>
          <Link
            href={
              isAdmin ? "/dashboard/pedidos/nuevo" : "/dashboard/conversaciones"
            }
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-400 px-4 text-xs font-semibold text-zinc-950 transition-colors hover:bg-brand-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300"
          >
            {isAdmin ? (
              <Plus className="size-4" />
            ) : (
              <MessagesSquare className="size-4" />
            )}
            {isAdmin ? "Nuevo pedido" : "Abrir conversaciones"}
          </Link>
        </div>
      </header>

      <section
        aria-label="Resumen de tu operación"
        className={`grid gap-4 ${isAdmin ? "sm:grid-cols-3" : ""}`}
      >
        {isAdmin && (
          <>
            <MetricCard
              title="Productos importados"
              value={catalog?.productos}
              detail={`${count(catalog?.variantes ?? 0)} variantes en tu catálogo local`}
              loading={overview.catalog.loading}
              icon={Package}
            />
            <MetricCard
              title="Unidades en catálogo"
              value={catalog?.unidades}
              detail={`${count(catalog?.variantes_sin_stock ?? 0)} variantes sin stock · datos guardados en el ERP`}
              loading={overview.catalog.loading}
              icon={Boxes}
            />
          </>
        )}
        <MetricCard
          title="Conversaciones abiertas"
          value={conversationCount}
          detail="Conversaciones con estado abierto en WhatsApp"
          loading={overview.conversations.loading}
          icon={MessagesSquare}
        />
      </section>

      {isAdmin && overview.catalog.error && (
        <OverviewError message={overview.catalog.error} />
      )}
      {isAdmin && catalog?.productos === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-brand-400/25 bg-brand-400/5 px-5 py-4">
          <div>
            <p className="text-sm font-medium">
              Empieza con tu primer producto
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Explora Dropi, importa tu selección y personaliza tu catálogo.
            </p>
          </div>
          <Link
            href="/dashboard/productos/explorar"
            className="inline-flex items-center gap-2 rounded text-xs font-semibold text-brand-300 hover:text-brand-200 focus-visible:outline-2 focus-visible:outline-brand-300"
          >
            Explorar productos
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      )}

      <div
        className={`grid items-start gap-5 ${isAdmin ? "xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : ""}`}
      >
        {isAdmin && (
          <OverviewOrders
            orders={overview.orders}
            connected={overview.connection.data?.connected === true}
            from={overview.from}
            until={overview.until}
          />
        )}
        <div className="min-w-0 space-y-5">
          {isAdmin && <DropiConnectionCard connection={overview.connection} />}
          <OverviewConversations conversations={overview.conversations} />
        </div>
      </div>

      <section aria-labelledby="overview-tools-title">
        <h2
          id="overview-tools-title"
          className="mb-3 text-xs font-medium text-zinc-400"
        >
          Tu espacio de trabajo
        </h2>
        <div className={`grid gap-3 ${isAdmin ? "md:grid-cols-3" : ""}`}>
          {DASHBOARD_MODULES.filter(
            (module) => isAdmin || !module.adminOnly,
          ).map((module) => {
            const Icon = module.icon;
            return (
              <Link
                key={module.href}
                href={module.href}
                className="group flex items-start gap-3 rounded-xl border border-white/10 bg-zinc-950/50 p-4 transition-colors hover:border-brand-400/30 hover:bg-brand-400/5 focus-visible:outline-2 focus-visible:outline-brand-300"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/5 text-brand-300">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center justify-between gap-2 text-sm font-medium">
                    {module.title}
                    <ArrowRight className="size-3.5 shrink-0 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-300 motion-reduce:transform-none" />
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {module.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
