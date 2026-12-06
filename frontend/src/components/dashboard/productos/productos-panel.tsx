"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRightIcon,
  BoxesIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  LayersIcon,
  PackageIcon,
  RefreshCwIcon,
  SearchIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import { ProductoTarjeta } from "./producto-tarjeta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { listarProductos } from "@/lib/dashboard-api";
import { ApiClientError } from "@/lib/api";
import type { ProductosPagina } from "@/lib/types";

const PAGE_SIZES = [12, 24, 48];

function pageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const result: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) result.push("…");
  for (let page = start; page <= end; page++) result.push(page);
  if (end < total - 1) result.push("…");
  result.push(total);
  return result;
}

export function ProductosPanel() {
  const router = useRouter();
  const [data, setData] = useState<ProductosPagina | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await listarProductos({
        buscar: term,
        pagina: page,
        porPagina: pageSize,
      });
      if (id !== requestId.current) return;
      if (page > Math.max(1, result.total_paginas)) {
        setPage(Math.max(1, result.total_paginas));
        return;
      }
      setData(result);
    } catch (error) {
      if (id !== requestId.current) return;
      if (error instanceof ApiClientError && error.statusCode === 403) {
        router.replace("/dashboard");
        return;
      }
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo cargar el catálogo.",
      );
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [term, page, pageSize, router]);

  const invalidateRequests = useCallback(() => {
    requestId.current += 1;
  }, []);

  useEffect(() => {
    void load();
    return invalidateRequests;
  }, [load, invalidateRequests]);

  function clearSearch() {
    setSearch("");
    setTerm("");
    setPage(1);
  }
  const products = data?.productos ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.total_paginas ?? 1);
  const summaries = [
    {
      label: "Productos en tu catálogo",
      value: data?.resumen.productos,
      icon: PackageIcon,
    },
    {
      label: "Variantes importadas",
      value: data?.resumen.variantes,
      icon: LayersIcon,
    },
    {
      label: "Unidades informadas",
      value: data?.resumen.unidades,
      icon: BoxesIcon,
    },
  ];

  return (
    <div
      className="space-y-6 pb-4"
      style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}
    >
      <header className="overflow-hidden rounded-3xl border border-violet-300/10 bg-linear-to-br from-violet-500/15 via-[#15131e] to-[#111017] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.25em] text-violet-300">
              TU CATÁLOGO · HEAVYCULT
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Mis productos
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-zinc-400">
              Tu selección de Dropi, con tu propia identidad. Ajusta precios,
              descripciones e imágenes desde cada ficha.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:pt-3">
            <Button
              variant="outline"
              className="h-11 rounded-xl border-white/10 bg-white/[0.03]"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCwIcon
                className={`size-4 ${loading ? "animate-spin" : ""}`}
              />
              Actualizar
            </Button>
            <Link
              href="/dashboard/productos/explorar"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-violet-500 px-4 text-sm font-semibold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
            >
              Importar de Dropi
              <ArrowUpRightIcon className="size-4" />
            </Link>
          </div>
        </div>
        <div className="mt-7 grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-3 sm:gap-6">
          {summaries.map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-400/10 text-violet-300">
                <Icon className="size-5" />
              </span>
              <div>
                <p className="text-2xl font-semibold tabular-nums">
                  {value?.toLocaleString("es-CO") ?? "—"}
                </p>
                <p className="mt-0.5 text-xs text-zinc-400">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-3">
        <div className="relative min-w-48 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar producto por nombre…"
            aria-label="Buscar producto por nombre"
            className="h-11 rounded-xl border-0 bg-transparent pr-10 pl-10 shadow-none"
          />
          {search && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-2 text-zinc-400 hover:bg-white/10"
            >
              <XIcon className="size-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-3 border-white/10 sm:border-l sm:pl-4">
          <span className="text-xs text-zinc-400">Mostrar</span>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              if (value && PAGE_SIZES.includes(Number(value))) {
                setPageSize(Number(value));
                setPage(1);
              }
            }}
          >
            <SelectTrigger
              className="h-11 w-20 rounded-xl"
              aria-label="Cantidad de productos por página"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="pr-2 text-xs text-zinc-400">por página</span>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400"
        role="status"
        aria-live="polite"
      >
        <p>
          {loading ? (
            "Cargando tus productos…"
          ) : error ? (
            "Catálogo no disponible"
          ) : (
            <>
              <span className="font-semibold text-zinc-200">
                {total} {total === 1 ? "producto" : "productos"}
              </span>
              {term ? ` para “${term}”` : " en tu catálogo"}
            </>
          )}
        </p>
        <span>Precios en COP · Abre una tarjeta para editar</span>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-3xl border border-amber-300/15 bg-amber-300/[0.03] px-6 py-16 text-center"
        >
          <TriangleAlertIcon className="size-8 text-amber-300" />
          <h2 className="text-lg font-semibold">
            No pudimos cargar tus productos
          </h2>
          <p className="max-w-lg text-sm text-zinc-400">{error}</p>
          <Button variant="outline" onClick={() => void load()}>
            Reintentar
          </Button>
        </div>
      ) : loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {Array.from({ length: Math.min(pageSize, 6) }, (_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-3xl border border-white/10 p-3"
            >
              <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
              <div className="space-y-4 p-3 pt-5">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-white/15 px-6 py-20 text-center">
          <div className="mb-2 rounded-2xl bg-violet-500/10 p-4">
            <PackageIcon className="size-8 text-violet-300" />
          </div>
          <h2 className="text-xl font-semibold">
            {term ? "No encontramos ese producto" : "Tu catálogo empieza aquí"}
          </h2>
          <p className="max-w-md text-sm leading-6 text-zinc-400">
            {term
              ? "Prueba con otro nombre o limpia la búsqueda para ver todos tus productos."
              : "Explora Dropi e importa los productos que quieras vender. Después podrás personalizarlos aquí."}
          </p>
          {term ? (
            <Button variant="outline" className="mt-2" onClick={clearSearch}>
              Limpiar búsqueda
            </Button>
          ) : (
            <Link
              href="/dashboard/productos/explorar"
              className="mt-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-400"
            >
              Explorar Dropi →
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {products.map((product) => (
              <ProductoTarjeta key={product.id_producto} producto={product} />
            ))}
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <p className="text-xs text-zinc-400">
              Mostrando {(page - 1) * pageSize + 1}–
              {Math.min(page * pageSize, total)} de {total}
            </p>
            {totalPages > 1 && (
              <nav
                className="flex flex-wrap items-center gap-1.5"
                aria-label="Paginación del catálogo"
              >
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  aria-label="Página anterior"
                >
                  <ChevronLeftIcon className="size-4" />
                </Button>
                {pageNumbers(page, totalPages).map((number, index) =>
                  number === "…" ? (
                    <span
                      key={`gap-${index}`}
                      className="px-1 text-xs text-zinc-500"
                    >
                      …
                    </span>
                  ) : (
                    <Button
                      key={number}
                      variant={number === page ? "default" : "outline"}
                      size="icon-sm"
                      onClick={() => setPage(number)}
                      aria-label={`Página ${number}`}
                      aria-current={number === page ? "page" : undefined}
                    >
                      {number}
                    </Button>
                  ),
                )}
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  aria-label="Página siguiente"
                >
                  <ChevronRightIcon className="size-4" />
                </Button>
              </nav>
            )}
          </footer>
        </>
      )}
    </div>
  );
}
