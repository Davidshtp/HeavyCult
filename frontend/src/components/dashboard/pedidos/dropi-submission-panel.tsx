"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiRequest } from "@/lib/api";
import type { Submission } from "@/lib/dropi-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeader } from "@/components/dashboard/section-header";
import { SubmissionResult } from "./submission-result";

export function DropiSubmissionPanel() {
  const quoteId = useSearchParams().get("quote");
  const [attempt, setAttempt] = useState<
    Submission | { status: "NOT_SUBMITTED" } | null
  >(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [checkedAbsent, setCheckedAbsent] = useState(false);
  const load = useCallback(async () => {
    if (!quoteId) return;
    setBusy(true);
    setError("");
    setCheckedAbsent(false);
    try {
      setAttempt(
        await apiRequest<Submission | { status: "NOT_SUBMITTED" }>(
          `/orders/by-quote/${encodeURIComponent(quoteId)}`,
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo verificar.");
    } finally {
      setBusy(false);
    }
  }, [quoteId]);
  useEffect(() => {
    void load();
  }, [load]);
  async function reconcile() {
    if (!attempt || !("id" in attempt)) return;
    setBusy(true);
    setError("");
    try {
      setAttempt(
        await apiRequest<Submission>(
          `/orders/submissions/${attempt.id}/reconcile`,
          { method: "POST", body: JSON.stringify({ order_id: orderId }) },
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo reconciliar.");
    } finally {
      setBusy(false);
    }
  }
  const resolved =
    attempt?.status === "CREATED" ||
    attempt?.status === "REJECTED" ||
    attempt?.status === "NOT_SUBMITTED";
  const labels = {
    CREATED: "Pedido creado",
    REJECTED: "Pedido no registrado",
    NOT_SUBMITTED: "Sin intento registrado",
    SUBMITTING: "Enviando a Dropi",
    UNKNOWN: "Resultado sin confirmar",
  };
  function clearPending() {
    sessionStorage.removeItem("heavycult.pending-order");
  }
  return (
    <div className="max-w-3xl space-y-6 [font-family:ui-sans-serif,system-ui,sans-serif]">
      <SectionHeader
        title="Resultado del pedido"
        description="Consulta la respuesta antes de decidir si necesitas preparar otro envío."
      />
      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm">
          {error}
        </p>
      )}
      {busy ? (
        <Skeleton className="h-48 rounded-xl" />
      ) : (
        <div className="space-y-5 rounded-2xl border border-white/10 p-6">
          <h2 className="text-lg font-semibold">
            {attempt ? labels[attempt.status] : "Sin consulta"}
          </h2>
          {attempt && "id" in attempt && (
            <SubmissionResult submission={attempt} />
          )}
          {attempt && "external_id" in attempt && attempt.external_id && (
            <Link
              className="text-brand-300 underline"
              href={`/dashboard/pedidos/${attempt.external_id}`}
            >
              Abrir pedido #{attempt.external_id}
            </Link>
          )}
          {attempt &&
            !resolved &&
            "id" in attempt &&
            attempt.can_reconcile !== false && (
              <div className="space-y-4 border-t border-white/10 pt-5">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Busca el pedido por cliente y fecha en Dropi. Si existe,
                  introduce su ID para comprobar que corresponde a este intento.
                </p>
                <label className="block space-y-2 text-sm">
                  ID del pedido en Dropi
                  <Input
                    inputMode="numeric"
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                  />
                </label>
                <Button
                  type="button"
                  variant="outline"
                  onClick={reconcile}
                  disabled={!/^\d+$/.test(orderId)}
                >
                  Verificar coincidencia
                </Button>
              </div>
            )}
          {attempt &&
            !resolved &&
            "id" in attempt &&
            attempt.can_reconcile === false && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Comprueba el pedido por cliente y fecha directamente en Dropi
                antes de preparar otro envío. Este intento no incluye una
                referencia externa que permita vincularlo automáticamente.
              </p>
            )}
          <div className="flex flex-wrap items-center gap-4">
            <Button
              type="button"
              variant="outline"
              disabled={!quoteId}
              onClick={load}
            >
              Consultar estado
            </Button>
            <Link className="text-sm text-brand-300" href="/dashboard/pedidos">
              Ver pedidos
            </Link>
            {resolved && (
              <Link
                className="text-sm text-brand-300"
                href="/dashboard/pedidos/nuevo"
                onClick={clearPending}
              >
                Preparar otro pedido
              </Link>
            )}
          </div>
          {attempt?.status === "UNKNOWN" && (
            <div className="space-y-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-4">
              <label className="flex items-start gap-3 text-xs leading-relaxed text-zinc-300">
                <input
                  type="checkbox"
                  className="mt-0.5 accent-violet-400"
                  checked={checkedAbsent}
                  onChange={(e) => setCheckedAbsent(e.target.checked)}
                />
                Ya verifiqué directamente en Dropi que este intento no creó una
                orden. Entiendo que repetir un envío sin comprobarlo puede
                duplicar el pedido.
              </label>
              {checkedAbsent && (
                <Link
                  href="/dashboard/pedidos/nuevo"
                  onClick={clearPending}
                  className="inline-block rounded-lg bg-amber-200 px-4 py-2 text-sm font-medium text-zinc-950"
                >
                  Preparar una nueva cotización
                </Link>
              )}
              <p className="text-[11px] leading-relaxed text-zinc-500">
                El intento anterior se conserva. Tendrás que cotizar y confirmar
                de nuevo antes de enviar otro pedido.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
