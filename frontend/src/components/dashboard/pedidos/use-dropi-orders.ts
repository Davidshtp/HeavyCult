"use client";

import { useEffect, useState } from "react";
import {
  getDropiOrder,
  listDropiOrders,
  type OrdersPage,
  type RemoteOrder,
} from "@/lib/dropi-api";

export const ordersToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(
    new Date(),
  );
const monthStart = () => `${ordersToday().slice(0, 7)}-01`;

export function useDropiOrders() {
  const [from, setFrom] = useState(monthStart);
  const [until, setUntil] = useState(ordersToday);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    from: monthStart(),
    until: ordersToday(),
    search: "",
  });
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<OrdersPage | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setBusy(true);
    setError("");
    void listDropiOrders(filters.from, filters.until, offset, filters.search)
      .then((result) => {
        if (!Array.isArray(result.items))
          throw new Error("Dropi no devolvió una lista de pedidos válida.");
        if (active) setPage(result);
      })
      .catch((e: unknown) => {
        if (active)
          setError(
            e instanceof Error
              ? e.message
              : "No se pudieron consultar los pedidos.",
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [filters, offset, revision]);
  function apply() {
    const days = (Date.parse(until) - Date.parse(from)) / 86400000;
    if (!Number.isFinite(days) || days < 0 || days > 90) {
      setFilterError(
        "Selecciona un período de hasta 90 días, con la fecha final posterior o igual a la inicial.",
      );
      return;
    }
    setFilterError("");
    setOffset(0);
    setFilters({ from, until, search: search.trim() });
  }
  function quickRange(days?: number) {
    const end = ordersToday();
    const date = new Date(`${end}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - ((days ?? 1) - 1));
    const start = days ? date.toISOString().slice(0, 10) : monthStart();
    setFrom(start);
    setUntil(end);
    setFilterError("");
    setOffset(0);
    setFilters({ from: start, until: end, search: search.trim() });
  }
  return {
    from,
    setFrom,
    until,
    setUntil,
    search,
    setSearch,
    filters,
    offset,
    setOffset,
    page,
    busy,
    error,
    filterError,
    apply,
    quickRange,
    refresh: () => setRevision((value) => value + 1),
  };
}

export function useDropiOrder(id: string) {
  const [order, setOrder] = useState<RemoteOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setBusy(true);
    setError("");
    void getDropiOrder(id)
      .then((result) => {
        if (!result || !["string", "number"].includes(typeof result.order_id))
          throw new Error("Dropi no devolvió el detalle de este pedido.");
        if (active) setOrder(result);
      })
      .catch((e: unknown) => {
        if (active)
          setError(
            e instanceof Error ? e.message : "No se pudo consultar el pedido.",
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [id, revision]);
  return {
    order,
    error,
    busy,
    refresh: () => setRevision((value) => value + 1),
  };
}
