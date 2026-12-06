export const TOOL_INSTRUCTIONS: Record<string, string> = {
  save_order_details:
    'Extrae TODOS los datos del mensaje actual, tanto texto libre como formulario. Cada campo debe aparecer en el JSON; usa null solo cuando ese dato no fue proporcionado. customer_name son nombres, customer_surname apellidos completos; phone copia el telefono sin inventar prefijos. quantity es la cantidad pedida. department_name y city_name son los nombres del destino, sin inventar codigos. address conserva la direccion completa y referencias escritas. variant_label identifica la variante real elegida; variant_evidence copia las palabras exactas con las que el cliente indico su preferencia; ambos null si no eligio. accepts_displayed_price es true si continua la compra con el precio mostrado, false si lo rechaza o solicita cambiarlo, null si no se conoce su aceptacion. No inventes ni omitas datos presentes. El historial sirve de contexto pero no copies datos personales de ejemplos.',
  begin_checkout:
    'El cliente ha decidido comprar. Identifica el producto de interes en el historial y copia su ID real. Esta accion conserva la seleccion y solicita los datos pendientes. No elige variantes ni cantidades por el cliente.',
  send_images:
    'El cliente solicita fotos. Copia en product_ids los IDs de los productos a los que se refiere usando el foco y el historial. Redacta text como un mensaje breve que acompaña las fotos; no preguntes si quiere recibirlas, ya las pidio. No incluyas URLs ni precios innecesarios.',
  search:
    'Extrae del mensaje actual el nombre o necesidad del producto buscado. term debe ser la busqueda del cliente, nunca el nombre de la herramienta. Usa el historial para resolver referencias.',
  product:
    'Copia el product_id del producto solicitado desde los resultados o el catalogo. Distingue modelos; no uses un ID de otro producto.',
  knowledge:
    'Identifica el producto de interes. Copia su ID real y elige description o warranty segun la consulta. Usa offset 0 al comenzar o next_offset para continuar.',
  remember:
    'Extrae SOLO datos de compra aportados por el cliente. Guarda la seleccion del producto al decidir comprar. Interpreta pronombres con el historial. Copia IDs reales. No inventes variantes, cantidades, telefono ni datos personales. Fusiona datos nuevos, no repitas los ya guardados en saved_draft. No confundir interes en informacion con decision de compra.',
  destination:
    'Extrae ciudad y departamento de la consulta de cobertura. No inventes un destino.',
  departments:
    'Consulta los departamentos oficiales para preparar la direccion del pedido.',
  cities:
    'Copia el ID oficial del departamento solicitado de los resultados e incluye city_name con la ciudad indicada por el cliente.',
  browse: 'Usa next_offset del directorio para consultar la siguiente pagina.',
  quote:
    'Construye input con los datos completos guardados en saved_draft o draft y los IDs oficiales consultados. Usa la variante real elegida y cantidad confirmada. No inventes datos ni aceptacion de precio.',
  reply:
    'Responde directamente al mensaje actual en español natural, con parrafos cortos. Usa datos verificados de resultados y contexto. Mantén el producto de interes; incluye focus_product_id para conservarlo. No confundas modelos. El titulo comercial no demuestra marca oficial, autenticidad, generacion ni especificaciones. Solo menciona caracteristicas escritas en descripcion o garantia. Si description_available es false, limita la informacion a titulo, precio y variantes verificadas; no completes con conocimientos generales sobre productos de nombre parecido. Esta accion es solo texto, no envia fotos. No afirmes haber enviado fotos ni ofrezcas imagenes si el cliente pregunta otra cosa. Si ya decidio comprar solicita TODOS los datos pendientes en un formato: variante si falta, cantidad, nombre, apellido, telefono, departamento, ciudad y direccion completa. No vuelvas a recomendar productos al que ya decidio. Interpreta respuestas libres y formularios, conserva datos guardados y pregunta solo por lo ambiguo. No inventes caracteristicas, precios o garantias, usa knowledge si falta informacion. Envio gratis y contraentrega. Nunca menciones Dropi o herramientas. Si hay pedido registrado agradece y ayuda sin reiniciar compra. No afirmes crear un pedido: lo comunica el backend. No repitas saludos ni pegues la descripcion completa.',
};
