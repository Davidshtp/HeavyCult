import { Input } from "@/components/ui/input";
import type { DropiCheckoutState } from "./use-dropi-checkout";
import { CheckoutBuyerProfile } from "./checkout-buyer-profile";

export function CheckoutCustomerStep({ c }: { c: DropiCheckoutState }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span>Nombre</span>
          <Input
            required
            maxLength={100}
            className="h-11"
            value={c.name}
            onChange={(e) => c.setName(e.target.value)}
            autoComplete="given-name"
            placeholder="Nombre del destinatario"
          />
        </label>
        <label className="space-y-2 text-sm">
          <span>Apellido</span>
          <Input
            required
            maxLength={100}
            className="h-11"
            value={c.surname}
            onChange={(e) => c.setSurname(e.target.value)}
            autoComplete="family-name"
            placeholder="Apellido del destinatario"
          />
        </label>
        <label className="space-y-2 text-sm">
          <span>Teléfono de contacto</span>
          <Input
            required
            maxLength={40}
            className="h-11"
            value={c.phone}
            onChange={(e) =>
              c.setPhone(e.target.value.replace(/[\s().-]/g, ""))
            }
            type="tel"
            autoComplete="tel"
            placeholder="3001234567"
          />
          <span className="block text-xs text-zinc-500">
            Entre 7 y 15 dígitos. Puedes pegarlo con espacios o indicativo.
          </span>
        </label>
        <label className="space-y-2 text-sm">
          <span>
            Correo <span className="text-zinc-500">(opcional)</span>
          </span>
          <Input
            maxLength={254}
            className="h-11"
            value={c.email}
            onChange={(e) => c.setEmail(e.target.value)}
            type="email"
            autoComplete="email"
            placeholder="cliente@correo.com"
          />
        </label>
      </div>
      <CheckoutBuyerProfile profile={c.buyerProfile} />
      <p className="rounded-xl bg-white/[0.03] p-4 text-xs leading-relaxed text-zinc-400">
        Estos son los datos de quien recibe el pedido. La transportadora usará
        el teléfono para coordinar la entrega.
      </p>
    </div>
  );
}
