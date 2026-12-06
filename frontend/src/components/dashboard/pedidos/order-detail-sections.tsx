import type { ReactNode } from "react";
import {
  Package,
  MapPin,
  UserRound,
  Truck,
  ReceiptText,
  Clock3,
} from "lucide-react";
import type { RemoteOrder } from "@/lib/dropi-api";
import {
  orderDate,
  orderInitials,
  orderMoney,
  orderNumber,
  orderPayment,
  orderRecord,
  orderText,
} from "@/lib/order-display";

export function OrderSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/40">
      <div className="flex items-center gap-2.5 border-b border-white/[0.07] bg-white/[0.015] px-5 py-4">
        <span className="text-brand-300">{icon}</span>
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function OrderField({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        {label}
      </dt>
      <dd className="mt-1.5 whitespace-pre-line break-words text-sm leading-relaxed text-zinc-200">
        {orderText(value) ?? (
          <span className="text-xs text-zinc-600">No informado</span>
        )}
      </dd>
    </div>
  );
}

const labels: Record<string, string> = {
  notes: "Notas",
  email: "Correo",
  department: "Departamento",
  state: "Departamento",
  zip_code: "Código postal",
  neighborhood: "Barrio",
  variation_id: "ID de variante",
  sku: "SKU",
  attributes: "Atributos",
  discount: "Descuento",
  shipping_cost: "Costo de envío",
  tracking_url: "Enlace de seguimiento",
  delivered_at: "Fecha de entrega",
  cancelled_at: "Fecha de cancelación",
  payment_status: "Estado del pago",
  shipping_status: "Estado del envío",
};

function ExtraValue({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === "")
    return <span className="text-zinc-600">No informado</span>;
  if (typeof value === "boolean") return <span>{value ? "Sí" : "No"}</span>;
  if (Array.isArray(value))
    return value.length ? (
      <ul className="space-y-2">
        {value.map((item, index) => (
          <li key={index} className="rounded-lg bg-white/[0.025] p-2">
            <ExtraValue value={item} />
          </li>
        ))}
      </ul>
    ) : (
      <span className="text-zinc-600">Sin datos</span>
    );
  if (typeof value === "object")
    return <OrderExtraFields data={orderRecord(value)} />;
  return (
    <span className="whitespace-pre-line break-words">{String(value)}</span>
  );
}

export function OrderExtraFields({
  data,
  exclude = [],
}: {
  data: Record<string, unknown>;
  exclude?: string[];
}) {
  const fields = Object.entries(data).filter(([key]) => !exclude.includes(key));
  if (!fields.length) return null;
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {fields.map(([key, value]) => (
        <div key={key} className="min-w-0">
          <dt className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            {labels[key] ?? key.replaceAll("_", " ")}
          </dt>
          <dd className="text-xs leading-relaxed text-zinc-300">
            <ExtraValue value={value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function OrderItems({ order }: { order: RemoteOrder }) {
  const items = Array.isArray(order.items) ? order.items.map(orderRecord) : [];
  return (
    <OrderSection
      title={`Artículos del pedido${items.length ? ` · ${items.length}` : ""}`}
      icon={<Package className="size-4" />}
    >
      {!items.length ? (
        <p className="p-6 text-sm text-zinc-500">
          Dropi no devolvió artículos para esta orden.
        </p>
      ) : (
        <div className="divide-y divide-white/[0.06]">
          <div className="hidden grid-cols-[minmax(0,1fr)_65px_100px_110px] gap-4 px-5 pb-2 pt-4 text-[9px] uppercase tracking-widest text-zinc-600 xl:grid">
            <span>Producto</span>
            <span className="text-center">Cant.</span>
            <span className="text-right">Precio unitario</span>
            <span className="text-right">Subtotal</span>
          </div>
          {items.map((item, index) => (
            <div
              key={`${orderText(item.product_id) ?? "item"}-${index}`}
              className="space-y-4 p-5"
            >
              <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_65px_100px_110px] xl:items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03]">
                    <Package className="size-5 text-zinc-500" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium leading-snug text-zinc-200">
                      {orderText(item.product_name) ??
                        "Producto sin nombre informado"}
                    </h3>
                    <p className="mt-1 text-[10px] text-zinc-500">
                      Producto #{orderText(item.product_id) ?? "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm xl:justify-center">
                  <span className="text-xs text-zinc-500 xl:hidden">
                    Cantidad
                  </span>
                  <span className="rounded-md bg-white/5 px-2 py-1 text-xs tabular-nums">
                    {orderText(item.qty) ?? "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-xs tabular-nums xl:block xl:text-right">
                  <span className="text-zinc-500 xl:hidden">
                    Precio unitario
                  </span>
                  <span className="text-zinc-400">
                    {orderMoney(item.unit_price, order.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/5 pt-3 text-sm font-semibold tabular-nums xl:block xl:border-0 xl:pt-0 xl:text-right">
                  <span className="text-xs font-normal text-zinc-500 xl:hidden">
                    Subtotal
                  </span>
                  <span>{orderMoney(item.subtotal, order.currency)}</span>
                </div>
              </div>
              <OrderExtraFields
                data={item}
                exclude={[
                  "product_id",
                  "product_name",
                  "qty",
                  "unit_price",
                  "subtotal",
                ]}
              />
            </div>
          ))}
        </div>
      )}
    </OrderSection>
  );
}

export function OrderCustomer({ order }: { order: RemoteOrder }) {
  const customer = orderRecord(order.customer);
  const name = orderText(customer.name) ?? orderText(order.customer_name);
  return (
    <OrderSection title="Destinatario" icon={<UserRound className="size-4" />}>
      <div className="space-y-5 p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-400/10 text-xs font-semibold text-brand-200">
            {orderInitials(name)}
          </span>
          <p className="text-sm font-medium">{name ?? "Nombre no informado"}</p>
        </div>
        <dl className="grid gap-5 sm:grid-cols-2">
          <OrderField
            label="Teléfono"
            value={customer.phone ?? order.customer_phone}
          />
          {customer.email != null && (
            <OrderField label="Correo" value={customer.email} />
          )}
        </dl>
        <OrderExtraFields
          data={customer}
          exclude={["name", "phone", "document", "email", "address", "city"]}
        />
      </div>
    </OrderSection>
  );
}

export function OrderDelivery({ order }: { order: RemoteOrder }) {
  const customer = orderRecord(order.customer);
  return (
    <OrderSection
      title="Entrega y seguimiento"
      icon={<Truck className="size-4" />}
    >
      <div className="space-y-5 p-5">
        <div className="flex gap-3">
          <MapPin className="mt-0.5 size-4 shrink-0 text-brand-300" />
          <div>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed text-zinc-200">
              {orderText(customer.address) ?? "Dirección no informada"}
            </p>
            <p className="mt-1.5 text-xs text-zinc-500">
              {orderText(customer.city) ??
                orderText(order.city) ??
                "Ciudad no informada"}
            </p>
          </div>
        </div>
        <dl className="grid gap-5 border-t border-white/[0.07] pt-4 sm:grid-cols-2">
          <OrderField label="Transportadora" value={order.shipping_company} />
          <OrderField label="Número de guía" value={order.tracking_code} />
        </dl>
      </div>
    </OrderSection>
  );
}

export function OrderTotals({ order }: { order: RemoteOrder }) {
  const items = Array.isArray(order.items) ? order.items.map(orderRecord) : [];
  const subtotals = items.map((item) => orderNumber(item.subtotal));
  const subtotal =
    subtotals.length && subtotals.every((value) => value !== null)
      ? subtotals.reduce<number>(
          (sum, value) => sum + Math.round((value ?? 0) * 100),
          0,
        ) / 100
      : null;
  return (
    <section className="overflow-hidden rounded-2xl border border-brand-300/20 bg-gradient-to-b from-brand-400/[0.09] to-zinc-950/60">
      <div className="flex items-center gap-2 border-b border-brand-300/10 px-5 py-4">
        <ReceiptText className="size-4 text-brand-300" />
        <h2 className="text-sm font-semibold">Resumen del pedido</h2>
      </div>
      <div className="space-y-5 p-5">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-brand-200/70">
            Total informado por Dropi
          </p>
          <p className="mt-2 break-words text-3xl font-semibold tracking-tight tabular-nums">
            {orderMoney(order.total, order.currency)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {order.currency ?? "Moneda no informada"}
          </p>
        </div>
        <dl className="space-y-3 border-t border-dashed border-white/15 pt-4 text-xs">
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500">Subtotal de artículos</dt>
            <dd className="tabular-nums text-zinc-300">
              {orderMoney(subtotal, order.currency)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-500">Envío</dt>
            <dd className="tabular-nums text-zinc-300">
              {orderNumber(order.shipping_cost) === null
                ? "No desglosado"
                : orderMoney(order.shipping_cost, order.currency)}
            </dd>
          </div>
        </dl>
        <div className="rounded-xl border border-white/[0.07] bg-black/15 p-3.5">
          <p className="mb-1.5 text-[10px] uppercase tracking-widest text-zinc-500">
            Método de pago
          </p>
          <p className="text-sm font-medium text-zinc-200">
            {orderPayment(order.payment_method || order.rate_type)}
          </p>
        </div>
        <p className="text-[10px] leading-relaxed text-zinc-600">
          Los importes y cargos se muestran según la información disponible en
          Dropi.
        </p>
      </div>
    </section>
  );
}

export function OrderActivity({ order }: { order: RemoteOrder }) {
  const events = [
    { label: "Pedido creado", date: order.created_at },
    { label: "Última actualización", date: order.updated_at },
  ].filter((event) => event.date);
  return (
    <OrderSection
      title="Fechas del pedido"
      icon={<Clock3 className="size-4" />}
    >
      <div className="p-5">
        {events.length ? (
          <ol className="space-y-5 border-l border-white/10 pl-4">
            {events.map((event) => (
              <li key={event.label} className="relative">
                <span className="absolute -left-[21px] top-1 size-2 rounded-full border-2 border-zinc-950 bg-brand-300" />
                <p className="text-xs font-medium text-zinc-300">
                  {event.label}
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
                  {orderDate(event.date, true)}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-xs text-zinc-500">
            Dropi no informó fechas para este pedido.
          </p>
        )}
      </div>
    </OrderSection>
  );
}
