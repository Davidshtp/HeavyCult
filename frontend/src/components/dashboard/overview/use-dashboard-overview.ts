"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listarProductos } from "@/lib/dashboard-api";
import { dropiStatus, listDropiOrders, type OrdersPage } from "@/lib/dropi-api";
import type { ResumenCatalogo } from "@/lib/types";
import {
  listarConversacionesWhatsapp,
  type PaginaConversaciones,
} from "@/lib/whatsapp-api";

export interface Resource<T> {
  data: T | null;
  loading: boolean;
  error: string;
}

type Connection = Awaited<ReturnType<typeof dropiStatus>>;

const emptyResource = <T>(loading = false): Resource<T> => ({
  data: null,
  loading,
  error: "",
});

function currentMonth() {
  const until = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
  }).format(new Date());
  return { from: `${until.slice(0, 7)}-01`, until };
}

export function useDashboardOverview(enabled: boolean, isAdmin: boolean) {
  const [catalog, setCatalog] = useState<Resource<ResumenCatalogo>>(() =>
    emptyResource(enabled && isAdmin),
  );
  const [conversations, setConversations] = useState<
    Resource<PaginaConversaciones>
  >(() => emptyResource(enabled));
  const [orders, setOrders] = useState<Resource<OrdersPage>>(() =>
    emptyResource(enabled && isAdmin),
  );
  const [connection, setConnection] = useState<Resource<Connection>>(() =>
    emptyResource(enabled && isAdmin),
  );
  const [range, setRange] = useState(currentMonth);
  const [revision, setRevision] = useState(0);
  const requestVersion = useRef(0);
  // Dropi shares a backend lock. Serialize even when an old refresh is pending.
  const dropiQueue = useRef<Promise<void>>(Promise.resolve());

  const clearResources = useCallback(() => {
    setCatalog(emptyResource(enabled && isAdmin));
    setConversations(emptyResource(enabled));
    setOrders(emptyResource(enabled && isAdmin));
    setConnection(emptyResource(enabled && isAdmin));
  }, [enabled, isAdmin]);

  const refresh = useCallback(() => {
    if (!enabled) return;
    requestVersion.current += 1;
    clearResources();
    setRevision((value) => value + 1);
  }, [enabled, clearResources]);

  useEffect(() => {
    const version = ++requestVersion.current;
    let active = true;
    const isCurrent = () => active && version === requestVersion.current;
    const requestedRange = currentMonth();
    setRange(requestedRange);
    clearResources();

    async function load<T>(
      read: () => Promise<T>,
      commit: (resource: Resource<T>) => void,
      fallback: string,
    ): Promise<T | null> {
      if (!isCurrent()) return null;
      try {
        const data = await read();
        if (isCurrent()) commit({ data, loading: false, error: "" });
        return data;
      } catch (error: unknown) {
        if (isCurrent()) {
          commit({
            data: null,
            loading: false,
            error: error instanceof Error ? error.message : fallback,
          });
        }
        return null;
      }
    }

    if (enabled) {
      void load(
        () =>
          listarConversacionesWhatsapp({
            estado: "ABIERTA",
            pagina: 1,
            por_pagina: 5,
          }),
        setConversations,
        "No se pudieron consultar las conversaciones.",
      );

      if (isAdmin) {
        void load(
          async () => {
            const page = await listarProductos({ porPagina: 1 });
            return page.resumen;
          },
          setCatalog,
          "No se pudo consultar el catálogo local.",
        );

        dropiQueue.current = dropiQueue.current.then(async () => {
          if (!isCurrent()) return;
          const status = await load(
            dropiStatus,
            setConnection,
            "No se pudo consultar la conexión con Dropi.",
          );
          if (!isCurrent()) return;
          if (!status?.connected) {
            setOrders({
              ...emptyResource<OrdersPage>(),
              error: status
                ? ""
                : "No se pudieron cargar los pedidos porque no se pudo comprobar la conexión con Dropi.",
            });
            return;
          }
          await load(
            async () => {
              const page = await listDropiOrders(
                requestedRange.from,
                requestedRange.until,
                0,
                "",
              );
              if (!page || !Array.isArray(page.items)) {
                throw new Error(
                  "Dropi no devolvió una lista de pedidos válida.",
                );
              }
              return page;
            },
            setOrders,
            "No se pudieron consultar los pedidos de Dropi.",
          );
        });
      }
    }

    return () => {
      active = false;
    };
  }, [enabled, isAdmin, revision, clearResources]);

  return {
    catalog,
    conversations,
    orders,
    connection,
    from: range.from,
    until: range.until,
    busy:
      catalog.loading ||
      conversations.loading ||
      orders.loading ||
      connection.loading,
    refresh,
  };
}
