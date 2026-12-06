/** Tracking timing is an estimate, not an assertion that a guide already exists. */
export function orderSuccessMessage(
  orderId: string | number,
  now = new Date(),
  carrierName?: string,
): string {
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota',
    weekday: 'short',
  }).format(now);
  const weekend = ['Fri', 'Sat', 'Sun'].includes(weekday);
  return [
    '¡Tu pedido se realizó con éxito! ✅',
    `*Número de pedido: ${orderId}*`,
    '',
    'Quedó registrado con los productos y datos de entrega que confirmaste.',
    ...(carrierName ? [`*Transportadora: ${carrierName}*`] : []),
    '🚚 *Envío gratis y pago totalmente contraentrega*: pagarás al recibir el total indicado en tu resumen.',
    '',
    '📦 La guía para rastrear tu pedido suele estar disponible en aproximadamente *1 día hábil*. Este es el plazo estimado de la guía, no de la entrega del producto.',
    weekend
      ? 'Como estamos entre viernes y fin de semana, puede tardar un poco más, hasta que la transportadora retome su operación en días hábiles. Los festivos también pueden extender este plazo.'
      : 'El plazo puede variar según la operación de la transportadora y los días festivos.',
    'La fecha estimada de entrega se confirma con el despacho y la información de seguimiento; todavía no tenemos un plazo verificado para tu destino.',
    '',
    '¡Gracias por comprar en HeavyCult! Si necesitas ayuda con el seguimiento, puedes escribirnos por aquí.',
  ].join('\n');
}
