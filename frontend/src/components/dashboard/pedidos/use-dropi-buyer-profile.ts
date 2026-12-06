"use client";

import { useRef, useState } from "react";
import { getDropiBuyerProfile, type DropiBuyerProfile } from "@/lib/dropi-api";

export function useDropiBuyerProfile(phone: string) {
  const normalized = phone
    .replace(/[\s().-]/g, "")
    .replace(/^\+?57(\d{10})$/, "$1");
  const valid = /^\+?\d{7,15}$/.test(normalized);
  const [loading, setLoading] = useState(false);
  const pending = useRef(false);
  const [response, setResponse] = useState<{
    phone: string;
    result: DropiBuyerProfile | null;
    error: string;
  } | null>(null);
  async function lookup() {
    if (!valid || pending.current) return;
    pending.current = true;
    setLoading(true);
    setResponse(null);
    try {
      setResponse({
        phone: normalized,
        result: await getDropiBuyerProfile(normalized),
        error: "",
      });
    } catch (error) {
      setResponse({
        phone: normalized,
        result: null,
        error:
          error instanceof Error
            ? error.message
            : "No se pudo consultar la huella digital de Dropi.",
      });
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }
  // A response is only displayed for the number that was actually consulted.
  const current = response?.phone === normalized ? response : null;
  return {
    loading,
    valid,
    lookup,
    result: current?.result ?? null,
    error: current?.error ?? "",
  };
}

export type BuyerProfileState = ReturnType<typeof useDropiBuyerProfile>;
