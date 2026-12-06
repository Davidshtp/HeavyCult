"use client";
import Link from "next/link";
import { DropiProductCard } from "./dropi-product-card";
import { DropiProductDetails } from "./dropi-product-details";
import { useState } from "react";
import {
  DownloadIcon,
  SearchIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  exploreDropi,
  importDropi,
  type RemotePage,
  type RemoteProduct,
} from "@/lib/dropi-api";

export function DropiExplorer() {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState<RemotePage | null>(null);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [details, setDetails] = useState<RemoteProduct | null>(null);
  function toggleSelection(id: number) {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  }
  async function load(start: number, query = term) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      setPage(await exploreDropi(query, start));
      setOffset(start);
      setTerm(query);
      setSelected([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo consultar Dropi.");
    } finally {
      setBusy(false);
    }
  }
  async function importSelected() {
    if (!page) return;
    setBusy(true);
    setError("");
    try {
      await importDropi(page.selection_id, selected);
      setNotice(
        "Productos disponibles en Mis productos. Las fichas ya importadas conservan tus ediciones.",
      );
      setSelected([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo importar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="space-y-6 pb-5"
      style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}
    >
      <header className="relative overflow-hidden rounded-3xl border border-violet-300/10 bg-linear-to-br from-violet-500/15 via-[#15131e] to-[#111017] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.25em] text-violet-300">
              CATÁLOGO DE PROVEEDORES
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Tu próximo producto, aquí.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-400">
              Explora Dropi, compara costos y precios sugeridos. Lleva a tu
              catálogo los productos que quieras vender.
            </p>
          </div>
          <Link
            className="rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/5"
            href="/dashboard/productos"
          >
            Mi catálogo →
          </Link>
        </div>
      </header>
      <form
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (busy) return;
          void load(0, search.trim());
        }}
      >
        <Input
          aria-label="Buscar en Dropi"
          className="h-11 min-w-48 flex-1 border-0 bg-transparent shadow-none sm:max-w-xl"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Busca por nombre, por ejemplo: audífonos inalámbricos"
          maxLength={80}
        />
        <Button type="submit" disabled={busy} className="h-11 rounded-xl px-6">
          <SearchIcon className="size-4" />
          Buscar
        </Button>
      </form>
      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-4">
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-xl bg-emerald-500/10 p-4 text-emerald-300"
        >
          {notice}
        </p>
      )}
      {page && !busy && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-400">
            <span className="font-semibold text-white">
              {page.items.length} productos
            </span>{" "}
            en esta página{term ? ` para “${term}”` : ""}{" "}
            <span className="ml-2 text-xs text-zinc-500">
              · {page.currency}
            </span>
          </p>
          {page.items.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setSelected(
                  selected.length === page.items.length
                    ? []
                    : page.items.map((product) => product.id),
                )
              }
              className="text-xs font-medium text-violet-300 hover:text-violet-200"
            >
              {selected.length === page.items.length
                ? "Limpiar selección"
                : "Seleccionar esta página"}
            </button>
          )}
        </div>
      )}
      {busy ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-[26rem] rounded-2xl" />
          ))}
        </div>
      ) : page?.items.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {page.items.map((product) => (
            <DropiProductCard
              key={product.id}
              product={product}
              currency={page.currency}
              selected={selected.includes(product.id)}
              onDetails={() => setDetails(product)}
              onSelect={(checked) =>
                setSelected((previous) =>
                  checked
                    ? [...new Set([...previous, product.id])]
                    : previous.filter((id) => id !== product.id),
                )
              }
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/15 p-12 text-center text-muted-foreground">
          {page
            ? "No hay resultados en esta página."
            : "Busca un producto para explorar el catálogo de tu cuenta."}
        </div>
      )}
      {details && page && (
        <DropiProductDetails
          key={details.id}
          product={details}
          currency={page.currency}
          selected={selected.includes(details.id)}
          onSelect={() => toggleSelection(details.id)}
          onClose={() => setDetails(null)}
        />
      )}
      {page && (
        <div className="sticky bottom-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-background/95 p-4 backdrop-blur">
          <Button disabled={busy || !selected.length} onClick={importSelected}>
            <DownloadIcon className="size-4" />
            Importar {selected.length || ""}
          </Button>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              disabled={busy || offset === 0}
              onClick={() => load(Math.max(0, offset - 20))}
            >
              <ChevronLeftIcon className="size-4" />
              Anterior
            </Button>
            <span className="text-sm">Página {offset / 20 + 1}</span>
            <Button
              variant="outline"
              disabled={busy || page.next_offset === null}
              onClick={() => load(page.next_offset!)}
            >
              Siguiente
              <ChevronRightIcon className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
