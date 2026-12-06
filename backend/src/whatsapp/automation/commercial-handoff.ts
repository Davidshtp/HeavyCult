import { normalizeCatalogText } from '../../catalog/catalog-search';

/** Uncertainty or a failed model call must not silently disable the assistant. */
export function requestsHumanAssistance(text: string): boolean {
  const normalized = normalizeCatalogText(text);
  if (
    /\b(no|nunca) (quiero|necesito|prefiero|deseo) (hablar|comunicarme|contactar|un asesor|una asesora|atencion humana)\b/.test(
      normalized,
    )
  )
    return false;
  return (
    /\b(hablar con|comunicarme con|comunicame con|pasame con|pasame a|contactar a) (un |una |el |la |al )?(asesor|asesora|humano|humana|persona|agente|operador)\b/.test(
      normalized,
    ) ||
    /\b(quiero|necesito|prefiero|deseo) (un |una )?(asesor|asesora|operador|agente|atencion humana)\b/.test(
      normalized,
    )
  );
}
