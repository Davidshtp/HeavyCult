import type { RemoteProduct } from "./dropi-api";

export function dropiStock(product: RemoteProduct) {
  if (product.variations.length > 0) {
    const complete = product.variations.every(
      (variant) => variant.stock != null,
    );
    return {
      value: complete
        ? product.variations.reduce(
            (sum, variant) => sum + (variant.stock ?? 0),
            0,
          )
        : null,
      fromVariants: true,
    };
  }
  return { value: product.stock ?? null, fromVariants: false };
}

export function dropiMoney(
  value: number | string | null | undefined,
  currency: string,
): string {
  if (value == null || value === "") return "No informado";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "No informado";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function dropiPriceSummary(
  product: RemoteProduct,
  field: "sale_price" | "suggested_price",
  currency: string,
) {
  const general = product[field];
  const variants = product.variations
    .map((variant) => variant[field])
    .filter(
      (value): value is number =>
        typeof value === "number" && Number.isFinite(value),
    );
  const values = [...variants, ...(general != null ? [general] : [])];
  if (!values.length) return { label: "No informado", fromVariants: false };
  const min = Math.min(...values);
  const max = Math.max(...values);
  return {
    label:
      min === max
        ? dropiMoney(min, currency)
        : `${dropiMoney(min, currency)} – ${dropiMoney(max, currency)}`,
    fromVariants: general == null && variants.length > 0,
  };
}
