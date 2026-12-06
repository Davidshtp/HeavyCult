import Link from "next/link";
import { ArrowUpRight, MessagesSquare } from "lucide-react";
import type { PaginaConversaciones } from "@/lib/whatsapp-api";
import { orderDate, orderInitials } from "@/lib/order-display";
import type { Resource } from "./use-dashboard-overview";
import {
  OverviewEmpty,
  OverviewError,
  OverviewRowsSkeleton,
} from "./overview-states";

export function OverviewConversations({
  conversations,
}: {
  conversations: Resource<PaginaConversaciones>;
}) {
  const items = conversations.data?.conversaciones ?? [];
  return (
    <section
      aria-labelledby="overview-conversations-title"
      className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/50"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] p-5">
        <div>
          <h2
            id="overview-conversations-title"
            className="text-sm font-semibold"
          >
            Conversaciones abiertas
          </h2>
          <p className="mt-1.5 text-xs text-zinc-400">
            Tu atención al cliente por WhatsApp.
          </p>
        </div>
        <Link
          href="/dashboard/conversaciones"
          className="inline-flex items-center gap-1.5 rounded text-xs text-brand-300 hover:text-brand-200 focus-visible:outline-2 focus-visible:outline-brand-300"
        >
          Abrir bandeja
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
      {conversations.loading ? (
        <OverviewRowsSkeleton />
      ) : conversations.error ? (
        <div className="p-5">
          <OverviewError message={conversations.error} />
        </div>
      ) : !items.length ? (
        <OverviewEmpty
          icon={MessagesSquare}
          title="No hay conversaciones abiertas"
          description="Aquí verás las conversaciones abiertas y su último mensaje cuando haya actividad en tu bandeja."
          href="/dashboard/conversaciones"
          action="Ir a conversaciones"
        />
      ) : (
        <>
          <ul className="divide-y divide-white/[0.06]">
            {items.map((conversation) => {
              const name =
                [conversation.contacto.nombre, conversation.contacto.apellido]
                  .filter(Boolean)
                  .join(" ") || conversation.contacto.telefono_e164;
              return (
                <li
                  key={conversation.id_conversacion}
                  className="flex items-center gap-3 px-5 py-4"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-400/10 text-xs font-semibold text-brand-300">
                    {orderInitials(name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-200">
                      {name}
                    </p>
                    <p className="mt-1 truncate text-xs text-zinc-400">
                      {conversation.ultimo_mensaje?.contenido ||
                        (conversation.ultimo_mensaje
                          ? "Mensaje sin texto"
                          : "Sin mensajes todavía")}
                    </p>
                  </div>
                  <div className="space-y-1.5 text-right">
                    {conversation.ultimo_mensaje_at && (
                      <p className="text-[10px] text-zinc-500">
                        {orderDate(conversation.ultimo_mensaje_at)}
                      </p>
                    )}
                    {conversation.no_leidos > 0 && (
                      <span
                        aria-label={`${conversation.no_leidos} mensajes sin leer`}
                        className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-400 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950"
                      >
                        {conversation.no_leidos}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="border-t border-white/[0.06] px-5 py-3 text-[11px] text-zinc-500">
            {items.length} de {conversations.data?.total} conversaciones
            abiertas.
          </p>
        </>
      )}
    </section>
  );
}
