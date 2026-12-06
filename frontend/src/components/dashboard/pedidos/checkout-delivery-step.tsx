import { Check, Truck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { checkoutMoney } from "./checkout-ticket";
import type { DropiCheckoutState } from "./use-dropi-checkout";

const selectClass =
  "h-11 w-full rounded-lg border border-white/15 bg-zinc-950 px-3 text-sm disabled:opacity-50";

export function CheckoutDeliveryStep({ c }: { c: DropiCheckoutState }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span>Departamento</span>
          <select
            required
            disabled={c.departmentLoading}
            className={selectClass}
            value={c.departmentId}
            onChange={(e) => c.chooseDepartment(e.target.value)}
          >
            <option value="">
              {c.departmentLoading
                ? "Consultando Dropi…"
                : "Selecciona el departamento"}
            </option>
            {c.departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-2 text-sm">
          <span>Ciudad de entrega</span>
          <select
            required
            className={selectClass}
            disabled={!c.departmentId || c.citiesLoading || !c.cities.length}
            aria-busy={c.citiesLoading}
            value={c.city?.id ?? ""}
            onChange={(e) =>
              c.setCity(
                c.cities.find((city) => city.id === Number(e.target.value)) ??
                  null,
              )
            }
          >
            <option value="">
              {!c.departmentId
                ? "Primero elige un departamento"
                : c.citiesLoading
                  ? "Cargando ciudades de Dropi…"
                  : "Selecciona la ciudad"}
            </option>
            {c.cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {c.departmentError && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 text-xs text-amber-200"
        >
          <p>{c.departmentError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={c.loadDepartments}
          >
            Reintentar departamentos
          </Button>
        </div>
      )}
      {!c.departmentLoading && !c.departmentError && !c.departments.length && (
        <p className="text-xs text-zinc-400">
          Dropi no devolvió departamentos.{" "}
          <button
            type="button"
            onClick={c.loadDepartments}
            className="text-brand-300 underline"
          >
            Volver a consultar
          </button>
        </p>
      )}
      {c.citiesLoading && (
        <div role="status" className="space-y-2">
          <Skeleton className="h-2 w-full rounded-full" />
          <p className="text-xs text-zinc-500">
            Consultando las ciudades oficiales. La primera carga puede tardar
            unos segundos.
          </p>
        </div>
      )}
      {c.citiesError && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 text-xs text-amber-200"
        >
          <p>{c.citiesError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={c.retryCities}
          >
            Reintentar ciudades
          </Button>
        </div>
      )}
      {c.departmentId &&
        !c.citiesLoading &&
        !c.citiesError &&
        !c.cities.length && (
          <p role="status" className="text-xs text-zinc-400">
            Dropi no devolvió ciudades para este departamento.
          </p>
        )}
      <label className="block space-y-2 text-sm">
        <span>Dirección completa</span>
        <Input
          required
          minLength={8}
          maxLength={200}
          className="h-11"
          value={c.address}
          onChange={(e) => c.setAddress(e.target.value)}
          autoComplete="street-address"
          placeholder="Calle, número, barrio, edificio y apartamento"
        />
      </label>
      <div>
        <p className="mb-2 text-sm">Modalidad de pago</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            {
              value: true,
              title: "Contraentrega",
              description: "La transportadora recauda el pago.",
            },
            {
              value: false,
              title: "Sin recaudo",
              description: "El cliente ya pagó por otro medio.",
            },
          ].map((option) => (
            <label
              key={String(option.value)}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${c.cash === option.value ? "border-brand-400/50 bg-brand-400/10" : "border-white/10"}`}
            >
              <input
                type="radio"
                className="mt-0.5 accent-violet-400"
                name="payment-method"
                checked={c.cash === option.value}
                onChange={() => c.setCash(option.value)}
              />
              <span>
                <span className="block text-xs font-medium">
                  {option.title}
                </span>
                <span className="mt-1 block text-[11px] text-zinc-500">
                  {option.description}
                </span>
              </span>
            </label>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-medium">Elige el envío</h3>
            <p className="mt-1 text-xs text-zinc-500">
              Tarifas y cobertura consultadas en Dropi.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={c.requestQuote}
            disabled={
              !c.city ||
              !c.departmentId ||
              c.address.trim().length < 8 ||
              c.departmentLoading
            }
          >
            <Truck className="size-4" />
            {c.quote ? "Volver a cotizar" : "Cotizar flete"}
          </Button>
        </div>
        {c.busy && (
          <div
            role="status"
            aria-label="Consultando Dropi"
            className="mt-4 space-y-2"
          >
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
            <p className="text-xs text-zinc-400">Consultando Dropi…</p>
          </div>
        )}
        {!c.quote && !c.busy && (
          <p className="mt-4 rounded-xl border border-dashed border-white/10 p-5 text-center text-xs text-zinc-500">
            Completa el destino y cotiza para ver las transportadoras
            disponibles.
          </p>
        )}
        {c.quote && (
          <div className="mt-4 space-y-3">
            <p
              className={`text-xs ${c.expired ? "text-amber-200" : "text-zinc-500"}`}
            >
              {c.expired
                ? "La cotización venció. Vuelve a cotizar para continuar."
                : `Tarifa válida hasta las ${new Date(c.quote.expires_at).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}.`}
            </p>
            <div className="grid gap-2">
              <p className="text-xs leading-relaxed text-zinc-400">
                Seleccionamos el flete más económico. HeavyCult asume este
                costo; si cambias de transportadora, se actualizará la ganancia
                estimada.
              </p>
              {c.quote.options.map((option) => (
                <label
                  key={option.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${c.carrierId === String(option.id) ? "border-brand-400/60 bg-brand-400/10" : "border-white/10 hover:bg-white/[0.03]"}`}
                >
                  <input
                    type="radio"
                    name="shipping-carrier"
                    className="accent-violet-400"
                    disabled={c.expired}
                    checked={c.carrierId === String(option.id)}
                    onChange={() => {
                      c.setCarrierId(String(option.id));
                      c.setConfirmed(false);
                    }}
                  />
                  <span className="flex-1 text-xs font-medium">
                    {option.name}
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {checkoutMoney(option.shipping_cost)}
                  </span>
                  {c.carrierId === String(option.id) && (
                    <Check className="size-4 text-brand-300" />
                  )}
                </label>
              ))}
            </div>
            {!c.quote.options.length && (
              <p
                role="alert"
                className="rounded-xl bg-amber-300/5 p-4 text-sm text-amber-200"
              >
                No hay una transportadora disponible para este pedido. Revisa el
                destino o vuelve a cotizar.
              </p>
            )}
            {c.quote.details
              .filter((option) => option.shipping_cost === null || option.error)
              .map((option, index) => (
                <p
                  key={`${option.carrier}-${index}`}
                  className="text-xs text-zinc-500"
                >
                  {option.carrier}:{" "}
                  {option.error || "Sin cobertura o tarifa disponible."}
                </p>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
