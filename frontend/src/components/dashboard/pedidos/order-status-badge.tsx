const statusStyles: Record<string, string> = {
  ENTREGADO: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  CANCELADO: "border-rose-400/20 bg-rose-400/10 text-rose-300",
  DEVOLUCION: "border-rose-400/20 bg-rose-400/10 text-rose-300",
  DEVUELTO: "border-rose-400/20 bg-rose-400/10 text-rose-300",
  PENDIENTE: "border-amber-300/20 bg-amber-300/10 text-amber-200",
  "EN PROCESO": "border-amber-300/20 bg-amber-300/10 text-amber-200",
  "EN TRANSITO": "border-sky-400/20 bg-sky-400/10 text-sky-300",
  "EN REPARTO": "border-sky-400/20 bg-sky-400/10 text-sky-300",
  DESPACHADO: "border-sky-400/20 bg-sky-400/10 text-sky-300",
  NOVEDAD: "border-orange-400/20 bg-orange-400/10 text-orange-300",
};

export function OrderStatusBadge({ status }: { status?: string }) {
  const key =
    status
      ?.trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase() ?? "";
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold leading-relaxed tracking-wide ${statusStyles[key] ?? "border-white/15 bg-white/5 text-zinc-300"}`}
    >
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full bg-current"
      />
      {status?.trim() || "Sin estado informado"}
    </span>
  );
}
