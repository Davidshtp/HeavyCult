import type { Submission } from "@/lib/dropi-api";

export function SubmissionResult({ submission }: { submission: Submission }) {
  const result = submission.result;
  const record =
    result && typeof result === "object"
      ? (result as Record<string, unknown>)
      : null;
  const message =
    typeof result === "string"
      ? result
      : typeof record?.message === "string"
        ? record.message
        : null;
  const detail =
    record && "response" in record ? record.response : message ? null : result;
  if (submission.status === "CREATED") return null;
  return (
    <div className="space-y-3 text-sm">
      <p className="leading-relaxed text-zinc-300">
        {message ??
          (submission.status === "REJECTED"
            ? "El pedido no quedó registrado. Consulta el motivo del rechazo antes de preparar otro envío."
            : "Este intento no tiene una confirmación verificable. Los intentos antiguos no conservaron el motivo del fallo.")}
      </p>
      {detail != null && (
        <details className="rounded-lg border border-white/10 bg-black/20 p-3">
          <summary className="cursor-pointer text-xs text-zinc-400">
            Respuesta recibida de Dropi
          </summary>
          <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words text-xs text-zinc-400">
            {typeof detail === "string"
              ? detail
              : JSON.stringify(detail, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
}
