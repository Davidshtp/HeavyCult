"use client";

import type { ProductStatus } from "@/lib/types";


const ETIQUETA: Record<ProductStatus, string> = {
  ACTIVE: "Activo",
  ARCHIVED: "Archivado",
  DRAFT: "Borrador",
  UNLISTED: "No listado",
};

const VARIANTES: Record<ProductStatus, string> = {
  ACTIVE: "border-emerald-400/40 text-emerald-200",
  ARCHIVED: "border-amber-400/40 text-amber-200",
  DRAFT: "border-zinc-400/40 text-zinc-200",
  UNLISTED: "border-violet-400/40 text-violet-200",
};

const INDICADOR: Record<ProductStatus, string> = {
  ACTIVE: "bg-emerald-400",
  ARCHIVED: "bg-amber-400",
  DRAFT: "bg-zinc-400",
  UNLISTED: "bg-violet-400",
};

export function EtiquetaEstadoProducto({
  estado,
  className = "",
}: {
  estado: ProductStatus;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border bg-zinc-950 px-3 py-1.5 text-xs leading-none font-semibold shadow-md shadow-black/25 ${VARIANTES[estado]} ${className}`}
    >
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${INDICADOR[estado]}`} />
      {ETIQUETA[estado]}
    </span>
  );
}
