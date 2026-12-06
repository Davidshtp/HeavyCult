"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircleIcon,
  CheckCheckIcon,
  CheckIcon,
  Clock3Icon,
  Maximize2Icon,
  ReplyIcon,
  RotateCcwIcon,
  CopyIcon,
  DownloadIcon,
  XIcon,
} from "lucide-react";
import { cn } from "cn";
import type { EstadoMensaje, MensajeWhatsapp } from "@/lib/whatsapp-api";
import {
  ESTADO_MENSAJE_LABEL,
  formatHora,
} from "@/lib/whatsapp-utils";

function IconoEstado({ estado }: { estado: EstadoMensaje }) {
  const clase = "size-3.5";
  if (estado === "FALLIDO") {
    return <AlertCircleIcon className={cn(clase, "text-rose-300")} />;
  }
  if (estado === "PENDIENTE") {
    return <Clock3Icon className={cn(clase, "text-white/35")} />;
  }
  if (estado === "LEIDO") {
    return <CheckCheckIcon className={cn(clase, "text-sky-300")} />;
  }
  if (estado === "ENTREGADO") {
    return <CheckCheckIcon className={cn(clase, "text-white/45")} />;
  }
  return <CheckIcon className={cn(clase, "text-white/45")} />;
}

export function BurbujaMensaje({
  mensaje,
  onResponder,
  onIrACita,
  onReintentar,
  compacto = false,
}: {
  mensaje: MensajeWhatsapp;
  onResponder: (mensaje: MensajeWhatsapp) => void;
  onIrACita: (id: string) => void;
  onReintentar: (mensaje: MensajeWhatsapp) => void;
  compacto?: boolean;
}) {
  const saliente = !mensaje.es_entrante;
  const [visorAbierto, setVisorAbierto] = useState(false);
  const [desplazamiento, setDesplazamiento] = useState(0);
  const inicioDeslizamiento = useRef<{ x: number; pointerId: number } | null>(
    null,
  );
  const esImagen = mensaje.tipo === "IMAGEN";
  const esVideo = mensaje.tipo === "VIDEO";
  const direccionPermitida = saliente ? -1 : 1;
  const contenidoCitado =
    typeof mensaje.metadata?.responder_a_contenido === "string"
      ? mensaje.metadata.responder_a_contenido
      : typeof mensaje.metadata?.responder_a_contenido_directo === "string"
        ? mensaje.metadata.responder_a_contenido_directo
      : null;
  const citaEntrante = mensaje.metadata?.responder_a_es_entrante === true;
  const nombreCitado =
    typeof mensaje.metadata?.responder_a_nombre === "string" &&
    mensaje.metadata.responder_a_nombre.trim()
      ? mensaje.metadata.responder_a_nombre
      : "Cliente";
  const mediaCitada =
    typeof mensaje.metadata?.responder_a_media_url === "string"
      ? mensaje.metadata.responder_a_media_url
      : typeof mensaje.metadata?.responder_a_media_url_directo === "string"
        ? mensaje.metadata.responder_a_media_url_directo
      : null;
  const tipoCitado =
    typeof mensaje.metadata?.responder_a_tipo === "string"
      ? mensaje.metadata.responder_a_tipo
      : typeof mensaje.metadata?.responder_a_tipo_directo === "string"
        ? mensaje.metadata.responder_a_tipo_directo
      : null;
  const tieneReferencia =
    typeof mensaje.metadata?.responder_a === "string" ||
    typeof mensaje.metadata?.mensaje_citado === "string" ||
    mensaje.metadata?.tiene_cita === true;

  function iniciarDeslizamiento(evento: React.PointerEvent<HTMLDivElement>) {
    if (!evento.isPrimary) return;
    const objetivo = evento.target as HTMLElement;
    if (
      objetivo.closest('[data-media="true"]') ||
      objetivo.closest('button[aria-label="Ver imagen en grande"]') ||
      objetivo.tagName === 'IMG' ||
      objetivo.tagName === 'VIDEO'
    ) {
      return;
    }
    inicioDeslizamiento.current = {
      x: evento.clientX,
      pointerId: evento.pointerId,
    };
    evento.currentTarget.setPointerCapture(evento.pointerId);
  }

  function moverDeslizamiento(evento: React.PointerEvent<HTMLDivElement>) {
    const inicio = inicioDeslizamiento.current;
    if (!inicio || inicio.pointerId !== evento.pointerId) return;
    const delta = (evento.clientX - inicio.x) * direccionPermitida;
    setDesplazamiento(Math.max(0, Math.min(delta, 92)));
  }

  function terminarDeslizamiento(
    evento: React.PointerEvent<HTMLDivElement>,
  ) {
    const inicio = inicioDeslizamiento.current;
    if (!inicio || inicio.pointerId !== evento.pointerId) return;
    const delta = (evento.clientX - inicio.x) * direccionPermitida;
    if (Math.max(0, delta) >= 64) onResponder(mensaje);
    inicioDeslizamiento.current = null;
    setDesplazamiento(0);
  }

  useEffect(() => {
    if (!visorAbierto) return;
    const manejarTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setVisorAbierto(false);
    };
    window.addEventListener("keydown", manejarTecla);
    return () => window.removeEventListener("keydown", manejarTecla);
  }, [visorAbierto]);

  return (
    <>
      <div className={cn("relative flex w-full", saliente ? "justify-end" : "justify-start")}>
        {desplazamiento > 8 && (
          <span
            className={cn(
              "pointer-events-none absolute top-1/2 z-0 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-brand-400/25 bg-brand-500/10 text-brand-200 transition-opacity",
              saliente ? "right-2" : "left-2",
            )}
            style={{ opacity: Math.min(desplazamiento / 64, 1) }}
            aria-hidden="true"
          >
            <ReplyIcon className="size-4" />
          </span>
        )}
        <div
          onPointerDown={iniciarDeslizamiento}
          onPointerMove={moverDeslizamiento}
          onPointerUp={terminarDeslizamiento}
          onPointerCancel={terminarDeslizamiento}
          onLostPointerCapture={() => {
            inicioDeslizamiento.current = null;
            setDesplazamiento(0);
          }}
          style={{
            transform: `translateX(${desplazamiento * direccionPermitida}px)`,
            transition: inicioDeslizamiento.current ? "none" : "transform 180ms ease-out",
          }}
          className={cn(
            "relative z-10 max-w-[86%] touch-pan-y select-none rounded-2xl px-3.5 py-2.5 text-sm shadow-sm sm:max-w-[72%]",
            compacto && "rounded-t-md py-2",
            saliente
              ? "rounded-br-md border border-brand-500/25 bg-brand-500/15 text-white"
              : "rounded-bl-md border border-white/10 bg-white/[0.055] text-white/90",
          )}
        >
          {saliente && mensaje.origen === "IA" && (
            <span className="mb-1 block text-[0.65rem] font-semibold tracking-wider text-brand-200/80 uppercase">
              Respuesta IA
            </span>
          )}
          {saliente && mensaje.origen === "AGENTE" && (
            <span className="mb-1 block text-[0.65rem] font-semibold tracking-wider text-white/45 uppercase">
              Agente
            </span>
          )}
          {(contenidoCitado || mediaCitada || tieneReferencia) && (
            <button
              type="button"
              onClick={() => {
                const id =
                  typeof mensaje.metadata?.responder_a === "string"
                    ? mensaje.metadata.responder_a
                    : typeof mensaje.metadata?.mensaje_citado === "string"
                      ? mensaje.metadata.mensaje_citado
                      : null;
                if (id) onIrACita(id);
              }}
              className="mb-2 block w-full rounded-lg border-l-2 border-brand-300/70 bg-black/20 px-2.5 py-1.5 text-left transition-colors hover:bg-white/10"
              aria-label="Ir al mensaje citado"
            >
              <p className="text-[0.65rem] font-semibold text-brand-200/90">
                {citaEntrante ? nombreCitado : "Tú"}
              </p>
              {mediaCitada && tipoCitado === "IMAGEN" ? (
                <img
                  src={mediaCitada}
                  alt="Imagen citada"
                  className="mt-1 max-h-20 max-w-32 rounded object-cover"
                />
              ) : mediaCitada && tipoCitado === "VIDEO" ? (
                <video
                  src={mediaCitada}
                  muted
                  preload="metadata"
                  className="mt-1 max-h-20 max-w-32 rounded object-cover"
                />
              ) : mediaCitada && tipoCitado === "AUDIO" ? (
                <audio src={mediaCitada} controls className="mt-1 max-w-full" />
              ) : mediaCitada && tipoCitado === "DOCUMENTO" ? (
                <span className="mt-1 block text-xs text-brand-100 underline">
                  Documento adjunto
                </span>
              ) : (
                <p className="line-clamp-2 text-xs text-white/55">
                  {contenidoCitado ?? "Mensaje citado"}
                </p>
              )}
            </button>
          )}
          {mensaje.media_url && esImagen && (
            <div
              className="group relative mb-2 overflow-hidden rounded-xl cursor-pointer"
              onClick={() => setVisorAbierto(true)}
              data-media="true"
            >
              <img
                src={mensaje.media_url}
                alt={mensaje.contenido ?? "Imagen de WhatsApp"}
                className="max-h-72 max-w-full cursor-zoom-in object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                onError={() => {
                  // Si la imagen no carga, ocultamos silenciosamente
                }}
              />
              <button
                type="button"
                onClick={(evento) => {
                  evento.stopPropagation();
                  setVisorAbierto(true);
                }}
                aria-label="Ver imagen en grande"
                className="absolute right-2 bottom-2 rounded-lg border border-white/20 bg-black/60 p-2 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 focus:opacity-100"
              >
                <Maximize2Icon className="size-4" />
              </button>
            </div>
          )}
          {mensaje.media_url && esVideo && (
            <div className="group relative mb-2 overflow-hidden rounded-xl bg-black/30">
              <video
                src={mensaje.media_url}
                controls
                preload="metadata"
                className="max-h-72 max-w-full rounded-xl"
              />
              <button
                type="button"
                onClick={() => setVisorAbierto(true)}
                aria-label="Ver video en grande"
                className="absolute top-2 right-2 rounded-lg border border-white/20 bg-black/60 p-2 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 focus:opacity-100"
              >
                <Maximize2Icon className="size-4" />
              </button>
            </div>
          )}
          {mensaje.media_url && mensaje.tipo === "AUDIO" && (
            <audio src={mensaje.media_url} controls className="mb-2 max-w-full" />
          )}
          {mensaje.media_url && mensaje.tipo === "DOCUMENTO" && (
            <a
              href={mensaje.media_url}
              target="_blank"
              rel="noreferrer"
              className="mb-2 block text-brand-200 underline"
            >
              Abrir documento
            </a>
          )}
          {mensaje.media_url && (
            <a
              href={mensaje.media_url}
              download
              target="_blank"
              rel="noreferrer"
              className="mb-1 inline-flex items-center gap-1 text-[0.68rem] text-white/45 hover:text-white"
            >
              <DownloadIcon className="size-3" />
              Descargar
            </a>
          )}
          {mensaje.contenido && !mensaje.contenido.startsWith("[") && (
            <p className="whitespace-pre-wrap break-words">{mensaje.contenido}</p>
          )}
          <div
            className={cn(
              "mt-1.5 flex items-center gap-1.5",
              saliente ? "justify-end" : "justify-start",
            )}
          >
            <span className="text-[0.65rem] text-white/35">
              <time title={new Date(mensaje.fecha_creacion).toLocaleString()}>
                {formatHora(mensaje.fecha_creacion)}
              </time>
            </span>
            {saliente && mensaje.estado === "PENDIENTE" && (
              <span className="text-[0.6rem] text-amber-200/80">
                Sincronizando…
              </span>
            )}
            {saliente && (
              <span title={ESTADO_MENSAJE_LABEL[mensaje.estado]}>
                <IconoEstado estado={mensaje.estado} />
              </span>
            )}
            {mensaje.estado === "FALLIDO" && mensaje.tipo === "TEXTO" && (
              <button
                type="button"
                onClick={() => onReintentar(mensaje)}
                className="ml-1 inline-flex items-center gap-1 text-[0.65rem] text-rose-200 hover:text-white"
                aria-label="Reintentar mensaje"
              >
                <RotateCcwIcon className="size-3" />
                Reintentar
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (mensaje.contenido) {
                  void navigator.clipboard.writeText(mensaje.contenido);
                }
              }}
              className="ml-1 text-white/30 hover:text-white"
              aria-label="Copiar mensaje"
              title="Copiar mensaje"
            >
              <CopyIcon className="size-3" />
            </button>
          </div>
        </div>
      </div>
      {visorAbierto && mensaje.media_url && esImagen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setVisorAbierto(false)}
        >
          <button
            type="button"
            onClick={() => setVisorAbierto(false)}
            className="fixed top-4 right-4 z-[10000] rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
            aria-label="Cerrar"
          >
            <XIcon className="size-6" />
          </button>
          <img
            src={mensaje.media_url}
            alt={mensaje.contenido ?? "Imagen ampliada"}
            className="max-h-[95vh] max-w-[95vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
