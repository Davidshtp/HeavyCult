# HeavyCult - n8n + Ollama

## Version 4

Importa `heavycult-commercial.json` en el flujo existente y publica la nueva version. Conserva el ID `heavycult-commercial-v1`, el webhook y la credencial `HeavyCult ERP`. El archivo se distribuye desactivado; actualizar solo el backend no actualiza el flujo publicado.

El agente interpreta cada mensaje con el historial, el foco de productos y el borrador persistido. No hay rutas de intencion basadas en frases de compra, fotos o agradecimientos. Primero el modelo selecciona una herramienta y despues completa su esquema. `Evaluar resultado` adopta el perfil devuelto por el backend; tras consultar una ficha responde con sus datos. Hasta 16 pasos por turno, contando seleccion y ejecucion.

Las reglas y configuracion estan en `commercial-agent.profile.ts`; las instrucciones de herramientas en `commercial-tool-instructions.ts`. La conversacion usa `qwen3:4b-instruct-2507-q4_K_M`; la extraccion de datos de compra usa `qwen2.5:7b-instruct-q4_K_M`. Se conservan ambos modelos. En la comparacion local, el 4B resolvio mas rapido la conversacion y el 7B conservo mejor nombres y apellidos completos. El cambio de modelo puede tardar mientras Ollama lo carga en memoria. Esto no es entrenamiento: las instrucciones y el esquema de salida con sus descripciones se envian con cada consulta.

## Memoria y validacion

`agent_catalog` conserva productos de interes. Las busquedas devuelven candidatos sin reemplazar ese foco. `reply.focus_product_id` guarda el producto identificado. `begin_checkout` inicia la compra y `save_order_details` interpreta texto libre o formularios, guardando solo campos verificables en `agent_draft`. El backend resuelve ciudad y departamento oficiales, pide los campos pendientes y prepara la cotizacion cuando los datos estan completos y el precio aceptado. Si falta aceptar el valor, lo consulta antes de cotizar. Cambiar de producto descarta la variante anterior. El backend valida IDs y obtiene todas las imagenes del catalogo; las URLs de imagen no se entregan al modelo.

Los precios, stock, destino y rentabilidad se verifican en el backend. Una cotizacion produce el resumen exacto. La creacion requiere confirmacion del cliente vinculada al ultimo resumen entregado; no depende de una afirmacion libre del modelo. Un pedido existente impide otro pedido automatico en esa conversacion. Los envios inciertos no se reintentan automaticamente.

Los eventos se reclaman una vez. Una ejecucion fallida antes de responder requiere revisar el error y un nuevo mensaje; no existe recuperacion automatica. Audio y otros medios requieren texto o asesor. Los registros pueden contener datos personales.

## Configuracion

- Credencial Header Auth `HeavyCult ERP`: `x-heavycult-automation-secret`, valor configurado en el backend. No guardar secretos en nodos.
- Backend desde Docker: `http://host.docker.internal:5560/api/whatsapp/webhooks/n8n`.
- Ollama desde Docker: `http://host.docker.internal:11434`.
- Webhook del backend: `http://localhost:5678/webhook/heavycult-commercial-v1`.
- Usuario de automatizacion: `N8N_AUTOMATION_USER_ID`, administrador activo.

Generar el artefacto: `node automation/n8n/build-workflow.cjs`.

Arranque manual del backend: `npm --prefix backend run start:dev`.

Cuando se actualiza/publica mediante la CLI de n8n, reinicia manualmente el contenedor para cargar los cambios: `docker restart heavycult-n8n`. Si el backend ya esta ejecutandose con watch, no abras otra instancia.
