# HeavyCult API

NestJS, PostgreSQL y MCP oficial de Dropi. Requiere Node.js >= 24.

Configura `.env` a partir de `.env.example`. Para una base nueva y vacía:

```powershell
npm run db:init
```

Comprobaciones sin iniciar servidores:

```powershell
npm run typecheck
npm run lint
npm run build
```

Arranque manual desde esta carpeta:

```powershell
npm run start:dev
```

Consulta [la documentación de Dropi](../DROPI_VERIFICATION.md) para conectar la cuenta y conocer las limitaciones actuales.

## Contrato comercial de WhatsApp / n8n

El flujo nuevo listo para importar está en [automation/n8n](../automation/n8n/README.md). Sus reglas se centralizan en `src/whatsapp/automation/commercial-agent.profile.ts`; ya no se mantienen textos comerciales largos en los nodos. Usa los endpoints `POST /conversaciones/:id/agente/contexto`, `/agente/accion` y `/agente/enviar` bajo el prefijo de n8n. El contexto y las acciones se validan contra mensajes persistidos; el envío no acepta texto arbitrario desde n8n, solo el ID del mensaje cuya respuesta preparó el ERP.

El evento `whatsapp.mensaje_entrante` y la búsqueda `POST /api/whatsapp/webhooks/n8n/catalogo/buscar` incluyen `politica_comercial`. El flujo de n8n debe consumirla: solo productos locales activos, envío gratis y contraentrega. El cliente paga la suma de precios de venta por cantidad; el vendedor asume el flete. Costos de proveedor, flete y ganancia son información interna. La ganancia estimada resta ambos costos a la venta; si es desconocida o no positiva, se requiere revisión humana.

Esta política es un contrato para el flujo, no un filtro automático del texto enviado por n8n. Las respuestas deben basarse en descripciones y garantías del catálogo; una información ausente debe consultarse con un asesor.

La API de automatización cotiza con precios del catálogo y crea órdenes con el total de venta, sin sumar flete. En el MCP oficial `create_order`, los artículos llevan el precio unitario de venta; no se envían campos de flete, `shop_order_id` ni `shop_order_number`. Una consulta de una orden existente confirmó que su total coincide con la suma de artículos. No se ha creado una orden real para probar este nuevo flujo.

Configura `N8N_AUTOMATION_USER_ID` con el ID de un administrador activo y conserva `N8N_AUTOMATION_SECRET` solo en las credenciales del nodo HTTP de n8n. No se requiere una sesión de navegador ni entregar tokens de Dropi a n8n. Los endpoints nuevos conservan el limitador general de peticiones.

Todas las rutas siguientes tienen el prefijo `/api/whatsapp/webhooks/n8n` y requieren el encabezado `x-heavycult-automation-secret`:

| Método | Ruta | Uso |
| --- | --- | --- |
| GET | `/politica` | Reglas comerciales del canal |
| POST | `/catalogo/buscar` | `{ "termino": "audifonos", "limite": 5 }`; solo catálogo local activo |
| GET | `/catalogo/:id` | Ficha por UUID local: descripción, garantía, imágenes, opciones y variantes |
| GET | `/departamentos` | Departamentos oficiales de Dropi |
| GET | `/departamentos/:id/ciudades` | Ciudades oficiales de ese departamento |
| POST | `/destinatarios/confiabilidad` | `{ "phone": "3001234567" }`; resultado de Dropi para uso interno |
| GET | `/conversaciones/:id` | Contexto actualizado y contacto |
| POST | `/conversaciones/:id/contexto` | Actualizar datos del contacto y contexto comercial existente |
| POST | `/conversaciones/:id/responder` | `{ "respuesta_cliente": "texto", "imagenes": [] }` |
| POST | `/conversaciones/:id/cotizar` | Preparar venta, validar destino, calcular rentabilidad y generar resumen |
| POST | `/conversaciones/:id/pedido` | Crear una sola vez con confirmación persistida del cliente |
| GET | `/conversaciones/:id/pedido` | Consultar el intento local, sin crear ni reenviar |
| GET | `/conversaciones/:id/pedido/detalle` | Consultar el pedido confirmado en Dropi |
| POST | `/conversaciones/:id/derivar` | Pasar la conversación a HUMANO |

Ejemplo de cuerpo para `cotizar` (los IDs son ilustrativos; resolverlos con catálogo y geografía):

```json
{
  "source_message_id": 123,
  "prices_confirmed": true,
  "customer": {
    "name": "Juan",
    "surname": "Perez",
    "phone": "3001234567"
  },
  "address": "Calle 10 # 5-20",
  "department_id": 86,
  "city_id": 1,
  "city_name": "MOCOA",
  "items": [{
    "product_id": "00000000-0000-4000-8000-000000000001",
    "variant_id": "525838",
    "quantity": 1
  }]
}
```

`source_message_id` debe ser el último mensaje entrante guardado. El cliente debe haber elegido variante y cantidad y aceptado el precio del catálogo; no seleccionar una variante por su cuenta. No enviar `price`, `cash_on_delivery` ni costos: los calcula o fija el ERP. `department_id` y `city_id` son IDs de Dropi; no usar los antiguos campos DANE del contacto como equivalentes. No se requiere documento del destinatario. El teléfono de entrega puede ser distinto al número de WhatsApp.

La respuesta contiene `quote_id`, `expires_at`, `status`, `customer` e `internal`. Solo `customer.summary` se envía al cliente. `internal` contiene costo del producto, envío, ganancia estimada y transportadora; no incluirlo en el mensaje. Se selecciona la transportadora cotizada de menor costo. Si no hay cobertura, falta costo o la ganancia no es positiva, devuelve `REQUIRES_HUMAN_REVIEW` y no genera una confirmación utilizable; derivar a un asesor.

Con `AWAITING_CUSTOMER_CONFIRMATION`, enviar **exactamente** `customer.summary` mediante `/responder`, sin imágenes ni otros mensajes después del resumen. Incluye el total, envío gratis, contraentrega y la pregunta «¿Confirmas tu pedido con estos datos? Responde: Sí, confirmo». Se aceptan mayúsculas, ausencia de tilde y puntuación habitual (por ejemplo, `si confirmo` o `¡Sí, confirmo!`), pero no preguntas, negaciones ni condiciones adicionales. Esperar un nuevo mensaje real del cliente y usar su `id_mensaje`:

```json
{
  "quote_id": "UUID_DEVUELTO_POR_COTIZAR",
  "confirmation_message_id": 125
}
```

La creación verifica que ese sea el último mensaje entrante, que confirme explícitamente y que el último mensaje saliente antes de la respuesta sea el resumen exacto enviado por la IA. La identificación de la cotización se mantiene internamente. También comprueba modo IA, conversación abierta, cotización más reciente y no expirada, y precios, costos y stock local sin cambios. Si hay otro mensaje del cliente entre la solicitud original y la confirmación (pregunta o cambio), resolverlo y cotizar nuevamente; las confirmaciones anteriores dejan de servir. La disponibilidad remota definitiva depende de Dropi al crear la orden.

`CREATED` incluye `order_id` y vincula el pedido con la conversación y su etapa. `SUBMITTING`, `UNKNOWN` y `REJECTED` requieren consultar o revisar el intento; no generar otra cotización para reintentar a ciegas. Repetir la creación de la misma cotización devuelve el intento existente sin llamar nuevamente a Dropi. Este flujo admite una compra por conversación; una compra posterior debe gestionarse en otra conversación. No está implementado aquí el flujo de n8n ni su activación.

Los callbacks de contexto requieren modo IA; en HUMANO o PAUSADA se rechazan. Esto no sustituye una transacción para coordinar una transferencia a humano simultánea con un callback. La entrega de eventos a n8n todavía no tiene una cola persistente de reintentos.
