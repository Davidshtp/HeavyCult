"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDropiCheckout } from "./use-dropi-checkout";
import { CheckoutTicket } from "./checkout-ticket";
import { CheckoutProductStep } from "./checkout-product-step";
import { CheckoutCustomerStep } from "./checkout-customer-step";
import { CheckoutDeliveryStep } from "./checkout-delivery-step";
import { CheckoutConfirmStep } from "./checkout-confirm-step";
import { SubmissionResult } from "./submission-result";

const steps = [
  {
    label: "Producto",
    title: "¿Qué vas a vender?",
    description:
      "Elige un producto de tu catálogo, su variante y el precio de esta venta.",
  },
  {
    label: "Cliente",
    title: "¿Quién recibe el pedido?",
    description: "Completa los datos de contacto de tu cliente.",
  },
  {
    label: "Entrega",
    title: "¿A dónde lo enviamos?",
    description:
      "Selecciona el destino y compara las tarifas de envío de Dropi.",
  },
  {
    label: "Confirmar",
    title: "Todo listo para revisar",
    description:
      "Comprueba el pedido y su rentabilidad antes de enviarlo a Dropi.",
  },
];

export function DropiCheckout() {
  const params = useSearchParams();
  const c = useDropiCheckout(
    params.get("producto"),
    params.get("conversacion"),
  );
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [c.step]);
  const created = c.submission?.status === "CREATED";
  const pending = Boolean(c.resumeQuoteId) && !created;
  return (
    <div className="space-y-7 [font-family:ui-sans-serif,system-ui,sans-serif]">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/dashboard/pedidos"
            className="mb-3 inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-200"
          >
            <ArrowLeft className="size-3" />
            Pedidos
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">
            Nueva venta<span className="text-brand-400">.</span>
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Del producto a la entrega, paso a paso.
          </p>
        </div>
        <span className="mt-2 rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-medium tracking-wider text-zinc-400">
          DROPI · COLOMBIA · COP
        </span>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <nav aria-label="Etapas del pedido">
            <ol className="grid grid-cols-4 gap-2">
              {steps.map((step, index) => (
                <li key={step.label}>
                  <button
                    type="button"
                    disabled={c.locked || index >= c.step}
                    onClick={() => c.back(index)}
                    aria-current={index === c.step ? "step" : undefined}
                    className={`flex w-full items-center gap-2 border-b-2 pb-3 text-left transition-colors ${index === c.step ? "border-brand-400 text-white" : index < c.step ? "border-brand-400/30 text-brand-200" : "border-white/10 text-zinc-600"}`}
                  >
                    <span
                      className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${index === c.step ? "bg-brand-400 text-zinc-950" : index < c.step ? "bg-brand-400/15 text-brand-300" : "bg-white/5"}`}
                    >
                      {index < c.step ? (
                        <Check className="size-3" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span className="text-[11px] font-medium sm:text-xs">
                      {step.label}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          {c.error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200"
            >
              {c.error}
            </p>
          )}
          {created ? (
            <section
              role="status"
              className="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-8 text-center"
            >
              <CheckCircle2 className="mx-auto mb-4 size-10 text-emerald-300" />
              <h2 className="text-xl font-semibold">Pedido registrado</h2>
              <p className="mt-2 text-sm text-zinc-400">
                Dropi confirmó la orden #{c.submission?.external_id}.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                <Link
                  className="rounded-lg bg-emerald-300 px-4 py-2 text-sm font-semibold text-zinc-950"
                  href={`/dashboard/pedidos/${c.submission?.external_id}`}
                >
                  Ver pedido
                </Link>
                <Link
                  className="self-center text-sm text-zinc-300 hover:underline"
                  href={`/dashboard/pedidos/intentos?quote=${c.resumeQuoteId}`}
                >
                  Preparar otra venta
                </Link>
              </div>
            </section>
          ) : pending ? (
            <section
              role="status"
              className="space-y-4 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-6"
            >
              <h2 className="text-lg font-semibold">
                {c.submission?.status === "REJECTED"
                  ? "El pedido no se registró"
                  : "El envío no está confirmado"}
              </h2>
              {c.submission && <SubmissionResult submission={c.submission} />}
              {c.submission?.status !== "REJECTED" && (
                <p className="text-sm leading-relaxed text-zinc-400">
                  Hay un intento pendiente. Consulta si Dropi registró el pedido
                  antes de volver a enviarlo.
                </p>
              )}
              <Link
                className="inline-block rounded-lg bg-amber-200 px-4 py-2 text-sm font-medium text-zinc-950"
                href={`/dashboard/pedidos/intentos?quote=${c.resumeQuoteId}`}
              >
                {c.submission?.status === "REJECTED"
                  ? "Revisar y preparar otro pedido"
                  : "Consultar intento"}
              </Link>
            </section>
          ) : (
            <form
              aria-busy={c.busy}
              onSubmit={(event) => {
                event.preventDefault();
                if (!c.locked && c.step < 3) c.next();
              }}
              className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/50"
            >
              <div className="border-b border-white/[0.06] px-5 py-5 sm:px-6">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-300">
                  Paso {c.step + 1} de 4
                </p>
                <h2
                  tabIndex={-1}
                  ref={heading}
                  className="text-lg font-semibold tracking-tight outline-none"
                >
                  {steps[c.step].title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                  {steps[c.step].description}
                </p>
              </div>
              <fieldset
                disabled={c.locked}
                className="min-w-0 px-5 py-6 sm:px-6"
              >
                {c.step === 0 && <CheckoutProductStep c={c} />}
                {c.step === 1 && <CheckoutCustomerStep c={c} />}
                {c.step === 2 && <CheckoutDeliveryStep c={c} />}
                {c.step === 3 && <CheckoutConfirmStep c={c} />}
              </fieldset>
              {c.step === 3 && c.expired && (
                <div
                  role="alert"
                  className="mx-6 mb-5 rounded-lg bg-amber-300/10 p-3 text-xs text-amber-200"
                >
                  El flete venció.{" "}
                  <button
                    type="button"
                    disabled={c.locked}
                    onClick={() => c.back(2)}
                    className="underline"
                  >
                    Volver a cotizar
                  </button>{" "}
                  antes de crear el pedido.
                </div>
              )}
              <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-white/[0.015] px-5 py-4 sm:px-6">
                {c.step > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={c.locked}
                    onClick={() => c.back()}
                  >
                    <ArrowLeft className="size-4" />
                    Atrás
                  </Button>
                ) : (
                  <span className="text-[10px] text-zinc-500">
                    El resumen se actualiza al lado.
                  </span>
                )}
                {c.step < 3 ? (
                  <Button
                    type="submit"
                    className="h-10 text-sm"
                    disabled={
                      c.locked ||
                      (c.step === 0 && !c.product) ||
                      (c.step === 2 && (!c.carrier || c.expired))
                    }
                  >
                    {c.step === 2 ? "Revisar pedido" : "Continuar"}
                    <ArrowRight className="size-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    className="h-10 text-sm"
                    disabled={
                      c.locked || !c.confirmed || !c.carrier || c.expired
                    }
                    onClick={c.submit}
                  >
                    {c.busy ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ShoppingBag className="size-4" />
                    )}
                    {c.busy ? "Registrando…" : "Crear pedido en Dropi"}
                  </Button>
                )}
              </div>
            </form>
          )}
        </div>
        <CheckoutTicket c={c} />
      </div>
    </div>
  );
}
