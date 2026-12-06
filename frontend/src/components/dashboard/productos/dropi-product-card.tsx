"use client";

import {
  ArrowUpRightIcon,
  CheckIcon,
  LayersIcon,
  PackageIcon,
  PlusIcon,
} from "lucide-react";
import type { RemoteProduct } from "@/lib/dropi-api";
import { dropiPriceSummary, dropiStock } from "@/lib/dropi-product-display";
import { DropiProductGallery } from "./dropi-product-gallery";

export function DropiProductCard({
  product,
  currency,
  selected,
  onSelect,
  onDetails,
}: {
  product: RemoteProduct;
  currency: string;
  selected: boolean;
  onSelect: (selected: boolean) => void;
  onDetails: () => void;
}) {
  const cost = dropiPriceSummary(product, "sale_price", currency);
  const suggested = dropiPriceSummary(product, "suggested_price", currency);
  const stock = dropiStock(product);
  return (
    <article
      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card/40 transition duration-300 motion-safe:hover:-translate-y-0.5 ${selected ? "border-violet-400 ring-2 ring-violet-400/20" : "border-white/10 hover:border-brand-500/40 hover:bg-card/70 hover:shadow-[0_12px_40px_-16px_rgba(139,92,246,0.35)]"}`}
    >
      <div className="relative">
        <DropiProductGallery product={product} compact />
        <span
          className={`absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border bg-zinc-950 px-2.5 py-1.5 text-[11px] leading-none font-semibold shadow-md shadow-black/25 ${stock.value == null ? "border-zinc-400/40 text-zinc-200" : stock.value > 0 ? "border-emerald-400/40 text-emerald-200" : "border-amber-400/40 text-amber-200"}`}
        >
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${stock.value == null ? "bg-zinc-400" : stock.value > 0 ? "bg-emerald-400" : "bg-amber-400"}`}
          />
          {stock.value == null
            ? "Stock sin informar"
            : stock.value > 0
              ? "Disponible"
              : "Sin stock"}
        </span>
        <button
          type="button"
          aria-pressed={selected}
          aria-label={`${selected ? "Quitar" : "Seleccionar"} ${product.name}`}
          onClick={() => onSelect(!selected)}
          className={`absolute top-3 right-3 grid size-8 place-items-center rounded-full border shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${selected ? "border-violet-500 bg-violet-500 text-white" : "border-white/25 bg-zinc-950 text-white hover:bg-zinc-800"}`}
        >
          {selected ? (
            <CheckIcon className="size-4" />
          ) : (
            <PlusIcon className="size-4" />
          )}
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2 text-[10px] font-medium">
          <span className="truncate text-violet-300">
            {product.categories?.[0] || "Catálogo Dropi"}
          </span>
          <span className="shrink-0 text-zinc-500">
            #{product.id} · {currency}
          </span>
        </div>
        <h2 className="line-clamp-2 min-h-10 text-sm leading-5 font-semibold text-white">
          {product.name}
        </h2>
        <dl className="space-y-2 py-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <dt className="text-[11px] text-muted-foreground">
              Venta sugerida
            </dt>
            <dd className="text-right font-mono text-base font-semibold text-white tabular-nums">
              {suggested.label}
            </dd>
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <dt className="text-[11px] text-muted-foreground">Costo</dt>
            <dd className="text-right font-mono text-xs text-muted-foreground tabular-nums">
              {cost.label}
            </dd>
          </div>
        </dl>
        {suggested.fromVariants && (
          <p className="text-[10px] text-zinc-500">
            Precio sugerido informado en las variantes.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-white/5 pt-2 text-[11px]">
          <span
            className={`inline-flex items-center gap-1.5 ${stock.value === 0 ? "text-amber-300" : "text-zinc-300"}`}
          >
            <PackageIcon className="size-3.5" />
            {stock.value == null
              ? "Stock no informado"
              : stock.value === 0
                ? "Sin stock"
                : `${stock.value.toLocaleString("es-CO")} disponibles`}
          </span>
          <span className="inline-flex items-center gap-1.5 text-zinc-400">
            <LayersIcon className="size-3.5" />
            {product.variations.length
              ? `${product.variations.length} variantes`
              : "Simple"}
          </span>
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-1 text-[10px] text-zinc-500">
          <span className="break-all">SKU {product.sku || "No informado"}</span>
          <span>Proveedor {product.supplier_id ?? "No informado"}</span>
        </div>
        <button
          type="button"
          onClick={onDetails}
          className="mt-auto flex w-full items-center justify-between rounded-lg bg-white/[0.04] px-2.5 py-2 text-[11px] font-semibold text-zinc-200 transition hover:bg-violet-400/15 hover:text-violet-200 focus-visible:outline-2 focus-visible:outline-violet-400"
        >
          Ver ficha completa
          <ArrowUpRightIcon className="size-4" />
        </button>
      </div>
    </article>
  );
}
