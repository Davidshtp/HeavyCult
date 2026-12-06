# Verificación de la migración a Dropi

Actualizado: 18 de noviembre de 2026.

## Implementación

El ERP utiliza el MCP oficial `https://mcp.dropi.co/mcp`, mediante el SDK instalado `@modelcontextprotocol/sdk@1.32.2`. El backend administra OAuth con PKCE/state y guarda las credenciales cifradas en PostgreSQL. Las herramientas comerciales están restringidas a administradores. La versión actual admite una cuenta comercial compartida, destinos de Colombia y moneda COP.

Flujo disponible: Configuración → Dropi → conectar; Productos → Explorar Dropi → seleccionar e importar; editar la ficha local; Pedidos → consultar o preparar un pedido, confirmar precios, cotizar destino y confirmar el total y la transportadora. La actualización de stock/costo conserva el contenido comercial editado localmente.

La instalación nueva utiliza `backend/src/database/schema.sql`, sin historial de migraciones ni sincronización automática. `npm --prefix backend run db:init` crea las tablas y el administrador de `ADMIN_*` en una sola transacción sobre una base vacía. No se ejecutó este comando contra la base real.

## Limpieza

- Eliminados el módulo backend de Shopify, sus clientes OAuth/GraphQL y sus controladores de productos/pedidos.
- Eliminados el asistente y las pantallas antiguas de pedidos, las funciones HTTP que llamaban a Shopify, la sincronización antigua de Dropify y sus avisos de sobrescritura.
- Eliminada la transformación de URLs de imágenes que dependía del CDN de Shopify.
- Eliminados el enum y los campos históricos de Shopify, todas las migraciones anteriores y el datasource usado por ellas.
- Eliminados `dropi-mcp-poc-v3`, `n8n-data-backup` y los documentos de auditoría/planificación anteriores.
- Docker utiliza ahora el volumen `heavycult_n8n_data` para n8n. Los workflows y credenciales del almacenamiento anterior no se conservan.

## Comprobaciones

- Backend: build, typecheck y lint.
- Frontend: build con comprobación de tipos y lint; quedan cuatro advertencias preexistentes sobre imágenes de conversaciones.
Las pruebas comerciales y de WhatsApp se ejecutaron correctamente antes de eliminar sus archivos, scripts y la dependencia PGlite por indicación del usuario. Se usaron respuestas simuladas y una base temporal; no se crearon pedidos reales ni se enviaron mensajes.

## Pendiente de comprobar en vivo

La autorización OAuth desde el ERP, las respuestas reales de órdenes/fletes y una compra confirmada deben verificarse con la cuenta del usuario. La presencia de credenciales guardadas en el panel no prueba que el token siga vigente. No se ejecutó una revisión visual con Playwright: la herramienta no está disponible en esta sesión y no se levantaron servidores.

Un timeout al crear una orden queda como `UNKNOWN` y no se reenvía automáticamente. La conciliación exige que Dropi devuelva una referencia coincidente con el intento. Si esa referencia no está disponible, debe revisarse la orden en Dropi antes de cualquier nueva creación.

El catálogo actual pagina después de leer los registros locales; para catálogos grandes queda pendiente trasladar filtros y agregaciones a SQL. No se ha implementado aislamiento por varias cuentas comerciales: debe utilizarse la misma cuenta Dropi para los productos importados.

## Arranque manual

Con PostgreSQL disponible, configurar `backend/.env` para una base vacía y ejecutar una sola vez:

```powershell
npm --prefix backend run db:init
```

No utilizar una base anterior: este esquema es para una instalación nueva. Después, desde la raíz, en dos terminales:

```powershell
npm --prefix backend run start:dev
```

```powershell
npm --prefix frontend run dev
```

El callback local es `http://localhost:3000/api/dropi/oauth/callback`. `DROPI_ENCRYPTION_KEY` debe mantenerse estable; cambiarla impide descifrar la conexión guardada. En producción deben configurarse HTTPS y el callback del dominio real.
