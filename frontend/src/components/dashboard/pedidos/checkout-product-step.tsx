import Link from "next/link";
import Image from "next/image";
import { Check, Package, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { checkoutMoney } from "./checkout-ticket";
import type { DropiCheckoutState } from "./use-dropi-checkout";

export function CheckoutProductStep({ c }: { c: DropiCheckoutState }) {
  return (
    <div className="space-y-6">
      <label className="block space-y-2 text-sm">
        <span>Buscar en mis productos</span>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-zinc-500" />
          <Input
            className="h-10 pl-10"
            placeholder="Escribe el nombre del producto importado…"
            value={c.search}
            onChange={(e) => c.setSearch(e.target.value)}
          />
        </div>
      </label>
      {c.loading ? (
        <div
          aria-label="Cargando productos"
          role="status"
          className="grid grid-cols-2 gap-2"
        >
          {[0, 1, 2, 3].map((id) => (
            <Skeleton key={id} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div
            aria-label="Productos disponibles"
            className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
          >
            {c.products.map((product) => (
              <button
                type="button"
                key={product.id_producto}
                aria-pressed={c.product?.id_producto === product.id_producto}
                onClick={() => c.chooseProduct(product.id_producto)}
                className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-brand-400 ${c.product?.id_producto === product.id_producto ? "border-brand-400/60 bg-brand-400/10" : "border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/5"}`}
              >
                <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/5">
                  {product.url_imagen ? (
                    <Image
                      src={product.url_imagen}
                      alt=""
                      width={48}
                      height={48}
                      unoptimized
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : (
                    <Package className="size-5 text-zinc-500" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-medium leading-snug">
                    {product.titulo}
                  </p>
                  <p className="mt-1 text-[10px] text-zinc-500">
                    {product.variantes.length} variantes · #{product.id_dropi}
                  </p>
                </div>
                {c.product?.id_producto === product.id_producto && (
                  <Check className="size-4 shrink-0 text-brand-300" />
                )}
              </button>
            ))}
          </div>
          {!c.products.length && (
            <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-zinc-400">
              No hay productos para esta búsqueda.
              <br />
              <Link
                className="mt-2 inline-block text-brand-300 hover:underline"
                href="/dashboard/productos/explorar"
              >
                Explorar e importar desde Dropi →
              </Link>
            </div>
          )}
          {c.products.length === 20 && (
            <p className="text-xs text-zinc-500">
              Se muestran 20 resultados. Escribe un nombre más específico para
              encontrar el producto.
            </p>
          )}
        </>
      )}
      {c.product && (
        <div className="space-y-4 border-t border-white/10 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">{c.product.titulo}</p>
            <span className="text-[10px] uppercase tracking-wider text-brand-300">
              Seleccionado
            </span>
          </div>
          <label className="block space-y-2 text-sm">
            <span>Variante a vender</span>
            <select
              required
              className="h-11 w-full rounded-lg border border-white/15 bg-zinc-950 px-3 text-sm"
              value={c.variantId}
              onChange={(e) => c.chooseVariant(e.target.value)}
            >
              <option value="">Selecciona una variante</option>
              {c.product.variantes.map((variant) => (
                <option key={variant.id_variante} value={variant.id_variante}>
                  {variant.titulo} · {variant.stock} unidades · ID{" "}
                  {variant.id_variante}
                </option>
              ))}
            </select>
          </label>
          {c.variant && (
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-400">
              <span>
                Costo unitario:{" "}
                <strong className="font-medium text-zinc-200">
                  {checkoutMoney(c.variant.costo)}
                </strong>
              </span>
              <span>Stock informado: {c.variant.stock}</span>
            </div>
          )}
          {c.variant && Number(c.quantity) > c.variant.stock && (
            <p className="text-xs text-amber-200">
              La cantidad supera el stock de tu catálogo. Verifica la
              disponibilidad actual en Dropi antes de confirmar.
            </p>
          )}
          <div className="grid grid-cols-[1fr_1.6fr] gap-4">
            <label className="space-y-2 text-sm">
              <span>Cantidad</span>
              <Input
                required
                className="h-11"
                type="number"
                min={1}
                max={100}
                step={1}
                value={c.quantity}
                onChange={(e) => c.setQuantity(e.target.value)}
              />
            </label>
            <label className="space-y-2 text-sm">
              <span>Precio de venta unitario · COP</span>
              <Input
                required
                className="h-11"
                type="number"
                min={0}
                max={1e9}
                step="0.01"
                value={c.price}
                onChange={(e) => {
                  c.setPrice(e.target.value);
                  c.setPriceConfirmed(false);
                }}
              />
            </label>
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-brand-300/15 bg-brand-400/5 p-4 text-xs leading-relaxed text-zinc-300">
            <input
              required
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-violet-400"
              checked={c.priceConfirmed}
              onChange={(e) => c.setPriceConfirmed(e.target.checked)}
            />
            Confirmo la variante y el precio de venta en pesos colombianos
            (COP). Puedes ajustar el precio antes de continuar.
          </label>
        </div>
      )}
    </div>
  );
}
