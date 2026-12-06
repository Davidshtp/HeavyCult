import { Package, ReceiptText } from "lucide-react";
import Image from "next/image";
import type { DropiCheckoutState } from "./use-dropi-checkout";

export const checkoutMoney = (value: number | null | undefined) =>
  value == null || !Number.isFinite(value)
    ? "—"
    : new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 2,
      }).format(value);

export function CheckoutTicket({ c }: { c: DropiCheckoutState }) {
  const subtotal = c.quote?.subtotal ?? c.subtotal;
  const margin = c.estimatedProfit;
  return (
    <aside
      aria-label="Resumen del pedido"
      className="self-start lg:sticky lg:top-6"
    >
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 shadow-xl shadow-black/15">
        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.025] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ReceiptText className="size-4 text-brand-300" />
            <h2 className="text-sm font-semibold">Tu pedido</h2>
          </div>
          <span className="rounded-full bg-brand-400/10 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-brand-200">
            {c.submission?.status === "CREATED" ? "REGISTRADO" : "BORRADOR"}
          </span>
        </div>
        <div className="space-y-5 p-5">
          {c.product ? (
            <div className="flex gap-3">
              <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-white/5">
                {c.product.url_imagen ? (
                  <Image
                    src={c.product.url_imagen}
                    alt=""
                    width={56}
                    height={56}
                    unoptimized
                    className="size-full object-cover"
                  />
                ) : (
                  <Package className="size-5 text-zinc-500" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium leading-snug">
                  {c.product.titulo}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  {c.variant?.titulo ?? "Selecciona una variante"}
                </p>
                {c.variant && (
                  <p className="mt-1 text-xs text-zinc-400">
                    {c.quantity || "0"} ×{" "}
                    {checkoutMoney(c.price.trim() ? Number(c.price) : null)}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 p-5 text-center">
              <Package className="mx-auto mb-2 size-6 text-zinc-600" />
              <p className="text-xs leading-relaxed text-zinc-500">
                Selecciona un producto para empezar a construir tu pedido.
              </p>
            </div>
          )}
          <div className="space-y-3 border-t border-dashed border-white/15 pt-4 text-xs">
            <div>
              <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-zinc-500">
                Destinatario
              </p>
              <p className="break-words text-zinc-300">
                {[c.name, c.surname].filter(Boolean).join(" ") ||
                  "Por completar"}
              </p>
              {c.phone && <p className="mt-1 text-zinc-400">{c.phone}</p>}
            </div>
            <div>
              <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-zinc-500">
                Entrega
              </p>
              <p className="break-words text-zinc-300">
                {c.address || "Dirección pendiente"}
              </p>
              {c.city && (
                <p className="mt-1 text-zinc-400">
                  {c.city.name} · {c.department?.name}
                </p>
              )}
              {c.carrier && (
                <p className="mt-1 text-brand-200">{c.carrier.name}</p>
              )}
            </div>
          </div>
          <dl className="space-y-3 border-t border-dashed border-white/15 pt-4 text-sm tabular-nums">
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-400">Venta de productos</dt>
              <dd>{checkoutMoney(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-400">Envío al cliente</dt>
              <dd>
                <span className="text-emerald-300">Gratis</span>
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-white/10 pt-3">
              <dt className="font-medium">Total para el cliente</dt>
              <dd className="text-xl font-semibold tracking-tight">
                {checkoutMoney(c.total)}
              </dd>
            </div>
          </dl>
          <p className="-mt-3 text-[11px] text-zinc-500">
            COP · {c.cash ? "Pago contraentrega" : "Sin recaudo"} · HeavyCult
            asume el flete.
          </p>
        </div>
        <div className="border-t border-dashed border-brand-300/25 bg-brand-500/[0.06] p-5">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-brand-200">
            Tu rentabilidad
          </p>
          <dl className="space-y-2.5 text-xs tabular-nums">
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-400">Costo de productos</dt>
              <dd>{checkoutMoney(c.productCost)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-400">Costo del envío</dt>
              <dd>{checkoutMoney(c.carrier?.shipping_cost)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
              <dt className="max-w-40 leading-relaxed">
                Ganancia estimada
              </dt>
              <dd
                className={`text-lg font-semibold ${margin !== null && margin < 0 ? "text-rose-300" : "text-emerald-300"}`}
              >
                {checkoutMoney(margin)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-[10px] leading-relaxed text-zinc-500">
            Venta menos costo de productos y flete de la transportadora
            seleccionada. Falta descontar la comisión que aplique Dropi;
            esta no es la ganancia neta final.
          </p>
        </div>
      </div>
      <p className="mt-3 text-center text-[10px] text-zinc-600">
        Resumen de venta · No es una factura fiscal
      </p>
    </aside>
  );
}
