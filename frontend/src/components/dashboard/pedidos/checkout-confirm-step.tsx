import { Package, MapPin, UserRound } from "lucide-react";
import { checkoutMoney } from "./checkout-ticket";
import type { DropiCheckoutState } from "./use-dropi-checkout";

export function CheckoutConfirmStep({ c }: { c: DropiCheckoutState }) {
  const sections = [
    {
      title: "Producto",
      icon: Package,
      step: 0,
      lines: [
        c.product?.titulo,
        c.variant?.titulo,
        `${c.quantity} unidades × ${checkoutMoney(Number(c.price))}`,
      ],
    },
    {
      title: "Destinatario",
      icon: UserRound,
      step: 1,
      lines: [`${c.name} ${c.surname}`, c.phone, c.email],
    },
    {
      title: "Entrega",
      icon: MapPin,
      step: 2,
      lines: [
        c.address,
        `${c.city?.name} · ${c.department?.name}`,
        `${c.carrier?.name} · ${c.cash ? "Contraentrega" : "Sin recaudo"}`,
      ],
    },
  ];
  return (
    <div className="space-y-5">
      <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-white/[0.015] px-4">
        {sections.map((section) => (
          <div key={section.title} className="flex items-start gap-3 py-4">
            <section.icon className="mt-0.5 size-4 shrink-0 text-brand-300" />
            <div className="min-w-0 flex-1">
              <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                {section.title}
              </h3>
              {section.lines.filter(Boolean).map((line, index) => (
                <p
                  key={index}
                  className="break-words text-sm leading-relaxed text-zinc-300"
                >
                  {line}
                </p>
              ))}
            </div>
            <button
              type="button"
              onClick={() => c.back(section.step)}
              className="text-xs text-brand-300 hover:underline"
            >
              Editar
            </button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-500/10 p-4">
        <div>
          <p className="text-xs text-brand-200">Total del pedido</p>
          <p className="mt-1 text-[11px] text-zinc-500">
            Precio de venta · Envío gratis para el cliente · COP
          </p>
        </div>
        <p className="text-2xl font-semibold tracking-tight">
          {checkoutMoney(c.total)}
        </p>
      </div>
      <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-zinc-300">
        <input
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-violet-400"
          checked={c.confirmed}
          disabled={c.expired}
          onChange={(e) => c.setConfirmed(e.target.checked)}
        />
        <span>
          Revisé la variante, el precio de venta en COP, el destinatario, el
          envío y el total. Entiendo que la ganancia mostrada es estimada.{" "}
          <strong className="font-medium text-white">
            Confirmo el registro de un pedido real en Dropi.
          </strong>
        </span>
      </label>
    </div>
  );
}
