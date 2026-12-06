-- Initial schema for a fresh HeavyCult installation.
CREATE TYPE "public"."usuario_rol_enum" AS ENUM('ADMIN', 'EMPLEADO');

CREATE TYPE "public"."usuario_estado_enum" AS ENUM('ACTIVO', 'INACTIVO', 'BLOQUEADO');

CREATE TABLE "usuario" (
  "id_usuario" SERIAL NOT NULL,
  "nombre" character varying(120) NOT NULL,
  "apellido" character varying(120) NOT NULL,
  "correo" character varying(255) NOT NULL,
  "contrasena" character varying(255) NOT NULL,
  "telefono" character varying(20),
  "rol" "usuario_rol_enum" NOT NULL,
  "estado" "usuario_estado_enum" NOT NULL DEFAULT 'ACTIVO',
  "url_imagen" character varying(500),
  "fecha_registro" TIMESTAMP NOT NULL DEFAULT now(),
  "ultimo_acceso" TIMESTAMP,
  "intentos_fallidos" integer NOT NULL DEFAULT 0,
  "bloqueado_hasta" TIMESTAMP,
  "deleted_at" TIMESTAMP,
  CONSTRAINT "PK_usuario_id_usuario" PRIMARY KEY ("id_usuario")
);

CREATE UNIQUE INDEX "IDX_usuario_correo_activo" ON "usuario" ("correo") WHERE "deleted_at" IS NULL;

CREATE TYPE "public"."token_tipo_enum" AS ENUM('RECUPERAR_CONTRASENA');

CREATE TYPE "public"."token_estado_enum" AS ENUM('ACTIVO', 'EXPIRADO', 'USADO');

CREATE TABLE "token" (
  "id_token" SERIAL NOT NULL,
  "id_usuario" integer NOT NULL,
  "token" character varying(8) NOT NULL,
  "tipo" "token_tipo_enum" NOT NULL,
  "estado" "token_estado_enum" NOT NULL DEFAULT 'ACTIVO',
  "fecha_expiracion" TIMESTAMP NOT NULL,
  "intentos_restantes" integer NOT NULL DEFAULT 5,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(),
  CONSTRAINT "PK_token_id_token" PRIMARY KEY ("id_token"),
  CONSTRAINT "FK_token_id_usuario" FOREIGN KEY ("id_usuario")
    REFERENCES "usuario"("id_usuario") ON DELETE CASCADE
);

CREATE TYPE "public"."integracion_plataforma_enum" AS ENUM(
        'META_ADS',
        'TIKTOK',
        'WHATSAPP',
        'SERVIENTREGA',
        'INTER_RAPIDISIMO',
        'COORDINADORA',
        'ENVIA'
);

CREATE TABLE "integracion" (
  "id_integracion" SERIAL NOT NULL,
  "plataforma" "integracion_plataforma_enum" NOT NULL,
  "etiqueta" character varying(120) NOT NULL,
  "api_key_cifrada" text NOT NULL,
  "config" jsonb,
  "activo" boolean NOT NULL DEFAULT true,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(),
  "ultima_prueba_ok" boolean,
  "mensaje_ultima_prueba" text,
  "fecha_ultima_prueba" TIMESTAMP,
  CONSTRAINT "PK_integracion_id_integracion" PRIMARY KEY ("id_integracion")
);

CREATE TYPE "public"."whatsapp_proveedor_enum" AS ENUM(
        'EVOLUTION_BAILEYS',
        'WHATSAPP_CLOUD'
);

CREATE TYPE "public"."whatsapp_estado_instancia_enum" AS ENUM(
        'DESCONECTADA',
        'CONECTANDO',
        'QR',
        'CONECTADA',
        'ERROR'
);

CREATE TYPE "public"."whatsapp_origen_contacto_enum" AS ENUM(
        'ORGANICO',
        'ANUNCIO',
        'IMPORTADO'
);

CREATE TYPE "public"."whatsapp_estado_conversacion_enum" AS ENUM(
        'ABIERTA',
        'PENDIENTE',
        'CERRADA'
);

CREATE TYPE "public"."whatsapp_modo_conversacion_enum" AS ENUM(
        'IA',
        'HUMANO',
        'PAUSADA'
);

CREATE TYPE "public"."whatsapp_etapa_conversacion_enum" AS ENUM(
        'NUEVO',
        'INTERESADO',
        'COTIZANDO',
        'DATOS',
        'CONFIRMADO',
        'PEDIDO_CREADO',
        'PERDIDO'
);

CREATE TYPE "public"."whatsapp_direccion_mensaje_enum" AS ENUM(
        'ENTRANTE',
        'SALIENTE'
);

CREATE TYPE "public"."whatsapp_origen_mensaje_enum" AS ENUM(
        'CLIENTE',
        'IA',
        'AGENTE',
        'SISTEMA'
);

CREATE TYPE "public"."whatsapp_tipo_mensaje_enum" AS ENUM(
        'TEXTO',
        'IMAGEN',
        'AUDIO',
        'VIDEO',
        'DOCUMENTO',
        'UBICACION',
        'OTRO'
);

CREATE TYPE "public"."whatsapp_estado_mensaje_enum" AS ENUM(
        'PENDIENTE',
        'ENVIADO',
        'ENTREGADO',
        'LEIDO',
        'FALLIDO'
);

CREATE TYPE "public"."whatsapp_estado_evento_enum" AS ENUM(
        'PENDIENTE',
        'PROCESANDO',
        'PROCESADO',
        'FALLIDO'
);

CREATE TABLE "whatsapp_instancia" (
  "id_instancia" SERIAL NOT NULL,
  "proveedor" "whatsapp_proveedor_enum" NOT NULL DEFAULT 'EVOLUTION_BAILEYS',
  "nombre" character varying(80) NOT NULL,
  "id_externo" character varying(120) NOT NULL,
  "id_integracion" integer,
  "estado" "whatsapp_estado_instancia_enum" NOT NULL DEFAULT 'DESCONECTADA',
  "numero" character varying(30),
  "qr_base64" text,
  "qr_code" text,
  "qr_expira_at" TIMESTAMP,
  "webhook_secret_cifrado" text NOT NULL,
  "config" jsonb,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(),
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMP,
  CONSTRAINT "PK_whatsapp_instancia" PRIMARY KEY ("id_instancia"),
  CONSTRAINT "UQ_whatsapp_instancia_nombre" UNIQUE ("nombre"),
  CONSTRAINT "FK_whatsapp_instancia_integracion" FOREIGN KEY ("id_integracion")
    REFERENCES "integracion"("id_integracion") ON DELETE SET NULL
);

CREATE TABLE "contacto" (
  "id_contacto" SERIAL NOT NULL,
  "telefono_e164" character varying(30) NOT NULL,
  "wa_id" character varying(80),
  "jid" character varying(120),
  "nombre" character varying(120),
  "apellido" character varying(120),
  "email" character varying(160),
  "documento" character varying(40),
  "direccion" character varying(200),
  "departamento_id" character varying(2),
  "municipio_id" character varying(5),
  "origen" "whatsapp_origen_contacto_enum" NOT NULL DEFAULT 'ORGANICO',
  "notas" text,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(),
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT now(),
  "deleted_at" TIMESTAMP,
  CONSTRAINT "PK_contacto" PRIMARY KEY ("id_contacto"),
  CONSTRAINT "UQ_contacto_telefono_e164" UNIQUE ("telefono_e164")
);

CREATE TABLE "conversacion" (
  "id_conversacion" SERIAL NOT NULL,
  "id_contacto" integer NOT NULL,
  "id_instancia" integer NOT NULL,
  "estado" "whatsapp_estado_conversacion_enum" NOT NULL DEFAULT 'ABIERTA',
  "modo" "whatsapp_modo_conversacion_enum" NOT NULL DEFAULT 'HUMANO',
  "etapa" "whatsapp_etapa_conversacion_enum" NOT NULL DEFAULT 'NUEVO',
  "asignado_a" integer,
  "no_leidos" integer NOT NULL DEFAULT 0,
  "resumen_ia" text,
  "ultimo_mensaje_at" TIMESTAMP,
  "id_pedido_dropi" character varying(100),
  "contexto_comercial" jsonb,
  "numero_pedido" character varying(40),
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(),
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT now(),
  CONSTRAINT "PK_conversacion" PRIMARY KEY ("id_conversacion"),
  CONSTRAINT "FK_conversacion_contacto" FOREIGN KEY ("id_contacto")
    REFERENCES "contacto"("id_contacto") ON DELETE CASCADE,
  CONSTRAINT "FK_conversacion_instancia" FOREIGN KEY ("id_instancia")
    REFERENCES "whatsapp_instancia"("id_instancia") ON DELETE CASCADE,
  CONSTRAINT "FK_conversacion_usuario" FOREIGN KEY ("asignado_a")
    REFERENCES "usuario"("id_usuario") ON DELETE SET NULL
);

CREATE UNIQUE INDEX "UQ_conversacion_abierta"
  ON "conversacion" ("id_contacto", "id_instancia")
  WHERE "estado" <> 'CERRADA';

CREATE INDEX "IDX_conversacion_instancia_ultimo"
  ON "conversacion" ("id_instancia", "ultimo_mensaje_at" DESC);

CREATE TABLE "mensaje" (
  "id_mensaje" SERIAL NOT NULL,
  "id_conversacion" integer NOT NULL,
  "id_instancia" integer NOT NULL,
  "wa_message_id" character varying(120),
  "direccion" "whatsapp_direccion_mensaje_enum" NOT NULL,
  "origen" "whatsapp_origen_mensaje_enum" NOT NULL,
  "tipo" "whatsapp_tipo_mensaje_enum" NOT NULL DEFAULT 'TEXTO',
  "contenido" text,
  "media_url" text,
  "estado" "whatsapp_estado_mensaje_enum" NOT NULL DEFAULT 'PENDIENTE',
  "metadata" jsonb,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(),
  "fecha_actualizacion" TIMESTAMP NOT NULL DEFAULT now(),
  CONSTRAINT "PK_mensaje" PRIMARY KEY ("id_mensaje"),
  CONSTRAINT "FK_mensaje_conversacion" FOREIGN KEY ("id_conversacion")
    REFERENCES "conversacion"("id_conversacion") ON DELETE CASCADE,
  CONSTRAINT "FK_mensaje_instancia" FOREIGN KEY ("id_instancia")
    REFERENCES "whatsapp_instancia"("id_instancia") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "UQ_mensaje_instancia_wa"
  ON "mensaje" ("id_instancia", "wa_message_id")
  WHERE "wa_message_id" IS NOT NULL;

CREATE INDEX "IDX_mensaje_conversacion"
  ON "mensaje" ("id_conversacion", "id_mensaje" DESC);

CREATE TABLE "evento_whatsapp" (
  "id_evento" SERIAL NOT NULL,
  "id_instancia" integer NOT NULL,
  "id_evento_externo" character varying(200) NOT NULL,
  "tipo" character varying(60) NOT NULL,
  "payload" jsonb NOT NULL,
  "estado" "whatsapp_estado_evento_enum" NOT NULL DEFAULT 'PENDIENTE',
  "intentos" integer NOT NULL DEFAULT 0,
  "error" text,
  "fecha_creacion" TIMESTAMP NOT NULL DEFAULT now(),
  "fecha_procesado" TIMESTAMP,
  CONSTRAINT "PK_evento_whatsapp" PRIMARY KEY ("id_evento"),
  CONSTRAINT "UQ_evento_whatsapp_externo" UNIQUE ("id_instancia", "id_evento_externo"),
  CONSTRAINT "FK_evento_whatsapp_instancia" FOREIGN KEY ("id_instancia")
    REFERENCES "whatsapp_instancia"("id_instancia") ON DELETE CASCADE
);

CREATE TABLE dropi_connection (
      id integer PRIMARY KEY CHECK (id = 1), secret text NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE catalog_product (
      id uuid PRIMARY KEY, external_id bigint NOT NULL UNIQUE,
      content jsonb NOT NULL, source jsonb NOT NULL,
      version integer NOT NULL DEFAULT 1,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE dropi_product_selection (
      id uuid PRIMARY KEY, payload jsonb NOT NULL,
      expires_at timestamptz NOT NULL
);

CREATE TABLE shipping_quote (
      id uuid PRIMARY KEY, user_id integer NOT NULL REFERENCES usuario(id_usuario),
      payload jsonb NOT NULL, result jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL
);

CREATE TABLE order_submission (
      id uuid PRIMARY KEY, quote_id uuid NOT NULL UNIQUE REFERENCES shipping_quote(id),
      user_id integer NOT NULL REFERENCES usuario(id_usuario),
      status varchar(24) NOT NULL CHECK (status IN ('SUBMITTING','CREATED','UNKNOWN','REJECTED')),
      payload jsonb NOT NULL, result jsonb, external_id varchar(100),
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
