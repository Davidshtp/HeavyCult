"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, PlusIcon, XIcon } from "lucide-react";
import type { RemoteProduct } from "@/lib/dropi-api";
import {
  dropiMoney,
  dropiPriceSummary,
  dropiStock,
} from "@/lib/dropi-product-display";
import { DropiProductGallery } from "./dropi-product-gallery";

const LABELS: Record<string, string> = {
  id: "ID en Dropi",
  name: "Nombre",
  sku: "SKU",
  supplier_id: "ID del proveedor",
  stock: "Stock general",
  sale_price: "Costo general",
  suggested_price: "Venta sugerida general",
  simple_price: "Precio simple",
  combo_min_sale_price: "Costo mínimo de combo",
  combo_min_suggested_price: "Venta sugerida mínima de combo",
  visible_start_sale_price: "Costo visible desde",
  visible_end_sale_price: "Costo visible hasta",
  description: "Descripción",
  description_html: "Descripción",
  brand: "Marca",
  weight: "Peso",
  height: "Alto",
  width: "Ancho",
  length: "Largo",
  warranty: "Garantía",
  type: "Tipo",
};

function Value({
  value,
  field,
  currency,
}: {
  value: unknown;
  field: string;
  currency: string;
}) {
  if (value == null || value === "")
    return <span className="text-zinc-500">No informado</span>;
  if (
    field.includes("price") &&
    (typeof value === "number" || typeof value === "string")
  )
    return <>{dropiMoney(value, currency)}</>;
  if (typeof value === "boolean") return <>{value ? "Sí" : "No"}</>;
  if (Array.isArray(value))
    return value.length ? (
      <ul className="space-y-2">
        {value.map((entry, index) => (
          <li key={index}>
            <Value value={entry} field="" currency={currency} />
          </li>
        ))}
      </ul>
    ) : (
      <span className="text-zinc-500">Sin datos</span>
    );
  if (typeof value === "object")
    return (
      <dl className="space-y-1">
        {Object.entries(value).map(([key, entry]) => (
          <div key={key}>
            <dt className="text-zinc-500">
              {LABELS[key] || key.replaceAll("_", " ")}
            </dt>
            <dd>
              <Value value={entry} field={key} currency={currency} />
            </dd>
          </div>
        ))}
      </dl>
    );
  return (
    <span className="whitespace-pre-wrap break-words">{String(value)}</span>
  );
}

export function DropiProductDetails({
  product,
  currency,
  selected,
  onSelect,
  onClose,
}: {
  product: RemoteProduct;
  currency: string;
  selected: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const cost = dropiPriceSummary(product, "sale_price", currency);
  const suggested = dropiPriceSummary(product, "suggested_price", currency);
  const stock = dropiStock(product);
  useEffect(() => {
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);
  const fields = Object.entries(product).filter(
    ([key]) => !["gallery", "variations", "categories"].includes(key),
  );
  const groups = [
    {
      title: "Producto y proveedor",
      entries: fields.filter(([key]) =>
        ["id", "name", "sku", "supplier_id", "brand", "type"].includes(key),
      ),
    },
    {
      title: "Precios informados",
      entries: fields.filter(([key]) => key.includes("price")),
    },
    {
      title: "Inventario y otros datos",
      entries: fields.filter(
        ([key]) =>
          !["id", "name", "sku", "supplier_id", "brand", "type"].includes(
            key,
          ) && !key.includes("price"),
      ),
    },
  ];
  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[min(1200px,95vw)] overflow-y-auto rounded-3xl border border-white/10 bg-[#101015] p-0 text-zinc-100 shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-md"
      style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}
    >
      <header className="sticky top-0 z-20 flex items-center justify-between gap-5 border-b border-white/10 bg-[#111017]/95 px-6 py-4 backdrop-blur sm:px-8">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.2em] text-violet-300">
            FICHA DEL PRODUCTO · DROPI #{product.id}
          </p>
          <h2
            id={titleId}
            className="mt-1 max-w-3xl text-xl leading-snug font-semibold tracking-tight sm:text-2xl"
          >
            {product.name}
          </h2>
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label="Cerrar ficha"
          className="shrink-0 rounded-full bg-white/5 p-2.5 hover:bg-white/10"
        >
          <XIcon className="size-5" />
        </button>
      </header>
      <div className="grid items-start gap-6 p-5 sm:p-8 lg:grid-cols-[1.05fr_1fr]">
        <div className="min-w-0">
          <DropiProductGallery product={product} />
          <div className="mt-5 flex flex-wrap gap-2">
            {product.categories?.map((category, index) => (
              <span
                key={`${category}-${index}`}
                className="rounded-full border border-violet-400/20 bg-violet-400/10 px-3 py-1 text-xs text-violet-200"
              >
                {category}
              </span>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 sm:p-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
            Precios informados por Dropi · {currency}
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#19181f] p-5">
              <p className="text-xs text-zinc-400">Costo del producto</p>
              <p className="mt-3 text-2xl font-semibold tracking-tight">
                {cost.label}
              </p>
            </div>
            <div className="rounded-xl border border-violet-400/25 bg-violet-400/[0.08] p-5">
              <p className="text-xs text-violet-200">
                Precio sugerido de venta
              </p>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-violet-200">
                {suggested.label}
              </p>
            </div>
          </div>
          <p className="mt-4 rounded-lg bg-white/[0.03] px-3 py-2.5 text-xs leading-relaxed text-zinc-400">
            {stock.value == null
              ? "Stock no informado"
              : `${stock.value.toLocaleString("es-CO")} unidades ${stock.fromVariants ? "sumadas de las variantes" : "disponibles"}`}
            .{" "}
            {suggested.fromVariants
              ? "La venta sugerida se obtiene de las variantes."
              : ""}
          </p>
        </div>
        <div className="grid items-start gap-4 lg:col-span-2 lg:grid-cols-3">
          {groups
            .filter((group) => group.entries.length > 0)
            .map((group) => (
              <section
                key={group.title}
                className="min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5"
              >
                <h3 className="mb-4 border-b border-violet-400/20 pb-3 text-sm font-semibold text-violet-200">
                  {group.title}
                </h3>
                <dl className="space-y-4">
                  {group.entries.map(([key, value]) => (
                    <div key={key} className="min-w-0">
                      <dt className="mb-1 text-[11px] text-zinc-400">
                        {LABELS[key] || key.replaceAll("_", " ")}
                      </dt>
                      <dd className="text-sm leading-relaxed text-zinc-100">
                        <Value value={value} field={key} currency={currency} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
        </div>
        <section className="min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 sm:p-6 lg:col-span-2">
          <h3 className="mb-5 text-lg font-semibold tracking-tight">
            Variantes{" "}
            <span className="ml-2 rounded-full bg-violet-400/15 px-2 py-0.5 text-xs text-violet-300">
              {product.variations.length}
            </span>
          </h3>
          {product.variations.length ? (
            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-[#1c1a25] text-zinc-400">
                  <tr>
                    {[
                      "Variante / atributos",
                      "SKU / ID",
                      "Stock",
                      "Costo",
                      "Venta sugerida",
                    ].map((label) => (
                      <th
                        key={label}
                        className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {product.variations.map((variant) => {
                    const extra = Object.entries(variant).filter(
                      ([key]) =>
                        ![
                          "id",
                          "sku",
                          "stock",
                          "attributes",
                          "sale_price",
                          "suggested_price",
                        ].includes(key),
                    );
                    return (
                      <tr
                        key={variant.id}
                        className="align-top hover:bg-white/[0.02]"
                      >
                        <td className="max-w-72 px-4 py-4 text-xs">
                          <p className="font-medium">
                            {variant.attributes
                              ?.map(
                                (attribute) =>
                                  `${attribute.name.replace(/:$/, "")}: ${attribute.value}`,
                              )
                              .join(" · ") || "Sin atributos informados"}
                          </p>
                          {extra.length > 0 && (
                            <div className="mt-3 space-y-2 border-t border-white/10 pt-2 text-zinc-400">
                              {extra.map(([key, value]) => (
                                <div key={key} className="mt-2">
                                  <span>
                                    {LABELS[key] || key.replaceAll("_", " ")}
                                    :{" "}
                                  </span>
                                  <Value
                                    value={value}
                                    field={key}
                                    currency={currency}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <p>{variant.sku || "No informado"}</p>
                          <p className="mt-1 text-zinc-500">#{variant.id}</p>
                        </td>
                        <td className="px-4 py-4 text-xs tabular-nums">
                          {variant.stock ?? "No informado"}
                        </td>
                        <td className="px-4 py-4 text-xs tabular-nums">
                          {dropiMoney(variant.sale_price, currency)}
                        </td>
                        <td className="px-4 py-4 text-xs font-semibold text-violet-200 tabular-nums">
                          {dropiMoney(variant.suggested_price, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-white/10 p-5 text-sm text-zinc-400">
              Producto simple. Dropi no devolvió variantes para esta ficha.
            </p>
          )}
        </section>
      </div>
      <footer className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#111017]/95 px-6 py-4 backdrop-blur sm:px-8">
        <span className="text-xs text-zinc-400">
          Podrás editar la ficha después de importarla.
        </span>
        <button
          type="button"
          onClick={onSelect}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold ${selected ? "bg-white/10 text-white" : "bg-violet-500 text-white hover:bg-violet-400"}`}
        >
          {selected ? (
            <CheckIcon className="size-4" />
          ) : (
            <PlusIcon className="size-4" />
          )}
          {selected ? "Quitar de la selección" : "Seleccionar para importar"}
        </button>
      </footer>
    </dialog>,
    document.body,
  );
}
