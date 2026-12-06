export function orderRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function orderText(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  return typeof value === "number" && Number.isFinite(value)
    ? String(value)
    : null;
}

export function orderNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && /^\d+(\.\d+)?$/.test(value.trim())) {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  return null;
}

export function orderMoney(value: unknown, currency?: string): string {
  const amount = orderNumber(value);
  if (amount === null) return "—";
  if (!currency || !/^[A-Z]{3}$/.test(currency))
    return new Intl.NumberFormat("es-CO").format(amount);
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function orderDate(value: unknown, withTime = false): string {
  if (typeof value !== "string" || !value.trim()) return "Fecha no informada";
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00Z` : value,
  );
  if (!Number.isFinite(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Bogota",
    ...(withTime ? ({ hour: "2-digit", minute: "2-digit" } as const) : {}),
  }).format(date);
}

export function orderPayment(value: unknown): string {
  const text = orderText(value);
  if (!text) return "No informado";
  if (text === "CON RECAUDO") return "Contraentrega";
  if (text === "SIN RECAUDO") return "Sin recaudo";
  return text.replaceAll("_", " ");
}

export function orderInitials(value: unknown): string {
  return (
    orderText(value)
      ?.split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "—"
  );
}
