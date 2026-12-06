/** Natural affirmative clauses; conditions, edits and questions never authorize an order. */
export function matchesOrderConfirmation(
  message: string | null | undefined,
  expected: string,
): boolean {
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[.,!¡;:]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  if (
    typeof message !== 'string' ||
    message.length > 300 ||
    /[?¿]/.test(message)
  )
    return false;
  const value = normalize(message);
  if (
    /\b(no|pero|aunque|siempre|cuando|antes|despues|espera|cambia|cambiar|corrige|corregir|cancelar|cancela|todavia|quizas|depende|falta)\b/.test(
      value,
    )
  )
    return false;
  if (value === normalize(expected)) return true;
  // Consume complete affirmative clauses, rather than finding "sí" inside arbitrary text.
  const clause =
    /^(?:si|ok|claro|dale|listo|perfecto|correcto|esta (?:bien|excelente|perfecto|correcto)|de acuerdo|adelante|procede(?: con (?:el|mi) pedido)?|confirmo(?: (?:el|mi) pedido)?|todo (?:esta (?:bien|correcto)|bien|correcto)|(?:los datos|la informacion|el resumen) (?:estan?|son) correct[oa]s?|(?:haz|realiza|registra|envia|puedes (?:hacer|realizar|registrar|enviar)) (?:el|mi) pedido|confirmado|autorizo (?:el|mi) pedido|muchas gracias|gracias|por favor)(?:\s+|$)/;
  let rest = value;
  let accepted = false;
  while (rest) {
    const match = rest.match(clause);
    if (!match) return false;
    if (!/^(muchas gracias|gracias|por favor)$/.test(match[0].trim()))
      accepted = true;
    rest = rest.slice(match[0].length).replace(/^y\s+/, '');
  }
  return accepted;
}
