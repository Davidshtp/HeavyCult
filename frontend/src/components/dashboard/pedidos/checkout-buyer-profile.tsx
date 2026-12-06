import { Fingerprint, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { BuyerProfileState } from "./use-dropi-buyer-profile";

const percent = (value: number) =>
  `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 }).format(value)} %`;

export function CheckoutBuyerProfile({
  profile,
}: {
  profile: BuyerProfileState;
}) {
  const result = profile.result;
  const insufficient =
    result?.status === "FOUND" &&
    result.delivery_probability === 0 &&
    result.return_probability === 0;
  return (
    <section
      aria-label="Confiabilidad del destinatario en Dropi"
      aria-busy={profile.loading}
      className="overflow-hidden rounded-xl border border-brand-300/20 bg-brand-500/[0.04]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-brand-400/10 p-2">
            <Fingerprint className="size-5 text-brand-300" />
          </div>
          <div>
            <h3 className="text-sm font-medium">
              Confiabilidad del destinatario
            </h3>
            <p className="mt-1 text-[11px] text-zinc-500">
              Huella digital · Dropi
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!profile.valid || profile.loading}
          onClick={profile.lookup}
        >
          {profile.loading ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Search className="size-3.5" />
          )}
          {profile.loading
            ? "Consultando…"
            : profile.error
              ? "Reintentar"
              : result
                ? "Actualizar"
                : "Consultar en Dropi"}
        </Button>
      </div>
      <div className="p-4" aria-live="polite">
        {profile.loading ? (
          <div role="status" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-12 rounded-lg" />
              <Skeleton className="h-12 rounded-lg" />
            </div>
            <p className="text-xs text-zinc-400">
              Consultando el teléfono del destinatario en Dropi…
            </p>
          </div>
        ) : profile.error ? (
          <p role="alert" className="text-xs leading-relaxed text-amber-200">
            {profile.error}
          </p>
        ) : !result ? (
          <p className="text-xs leading-relaxed text-zinc-400">
            {profile.valid
              ? "Consulta este teléfono para ver el tipo de comprador, el riesgo y las probabilidades que informa Dropi."
              : "Completa un teléfono válido para consultar la información del destinatario."}
          </p>
        ) : result.status === "NOT_FOUND" ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-zinc-200">
              {result.message}
            </p>
            <p className="text-xs leading-relaxed text-zinc-500">
              Esto no confirma que sea su primer pedido. Dropi no encontró una
              huella digital asociada al teléfono consultado.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="mb-1.5 text-[10px] uppercase tracking-wider text-zinc-500">
                  Tipo de comprador
                </dt>
                <dd className="text-sm font-medium text-zinc-200">
                  {result.buyer_type}
                </dd>
              </div>
              <div>
                <dt className="mb-1.5 text-[10px] uppercase tracking-wider text-zinc-500">
                  Riesgo según Dropi
                </dt>
                <dd className="text-sm font-medium text-zinc-200">
                  {result.risk_label}
                </dd>
              </div>
            </dl>
            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  label: "Probabilidad de entrega",
                  value: result.delivery_probability,
                  color: "bg-cyan-300/70",
                },
                {
                  label: "Probabilidad de devolución",
                  value: result.return_probability,
                  color: "bg-brand-300/80",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-white/[0.07] bg-zinc-950/30 p-3"
                >
                  <dt className="text-[11px] text-zinc-400">{item.label}</dt>
                  <dd className="my-2 text-xl font-semibold tabular-nums">
                    {percent(item.value)}
                  </dd>
                  <div
                    aria-hidden="true"
                    className="h-1 overflow-hidden rounded-full bg-white/5"
                  >
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </dl>
            {insufficient && (
              <p className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-xs leading-relaxed text-zinc-300">
                Todavía no hay datos suficientes: Dropi no informa órdenes
                finalizadas dentro de su ventana de análisis. Ambos valores en
                cero no indican que el comprador sea riesgoso ni confirman que
                sea su primer pedido.
              </p>
            )}
            <p className="text-[10px] leading-relaxed text-zinc-500">
              Las probabilidades incluyen órdenes en tránsito en su cálculo y no
              tienen que sumar 100 %. Dropi define el período analizado y no
              entrega un listado ni la cantidad de pedidos en esta consulta.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
