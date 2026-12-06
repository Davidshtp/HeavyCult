"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  SearchIcon,
  InfoIcon,
  Loader2Icon,
  MessageSquareTextIcon,
  PaperclipIcon,
  SendHorizontalIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";
import type {
  ConversacionWhatsapp,
  MensajeWhatsapp,
} from "@/lib/whatsapp-api";
import {
  ETAPA_CONVERSACION_LABEL,
  colorEtapa,
  formatDia,
  inicialesContacto,
  nombreContacto,
} from "@/lib/whatsapp-utils";
import { formatMoneda } from "@/lib/format";
import { comprimirImagen } from "@/lib/comprimir-imagen";
import { BurbujaMensaje } from "./burbuja-mensaje";

function esMismoDia(a: string, b: string): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

export function HiloConversacion({
  conversacion,
  mensajes,
  cargando,
  tieneMas,
  cargandoMas,
  onCargarAnteriores,
  onVolver,
  onEnviar,
  onEnviarMedia,
  enviando,
  errorEnvio,
  onAbrirContacto,
  onReintentar,
  websocketConectado,
}: {
  conversacion: ConversacionWhatsapp;
  mensajes: MensajeWhatsapp[];
  cargando: boolean;
  tieneMas: boolean;
  cargandoMas: boolean;
  onCargarAnteriores: () => Promise<void>;
  onVolver: () => void;
  onEnviar: (texto: string, responderA?: string) => Promise<void>;
  onEnviarMedia: (
    archivo: File | { dataUrl: string; tipo: string; nombre: string },
    caption?: string,
    responderA?: string,
  ) => Promise<void>;
  enviando: boolean;
  errorEnvio: string | null;
  onAbrirContacto: () => void;
  onReintentar: (mensaje: MensajeWhatsapp) => void;
  websocketConectado: boolean;
}) {
  const [texto, setTexto] = useState("");
  const [subiendoArchivo, setSubiendoArchivo] = useState(false);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [mensajeCitado, setMensajeCitado] = useState<MensajeWhatsapp | null>(null);
  const [mostrarIrAlFinal, setMostrarIrAlFinal] = useState(false);
  const [mensajeResaltado, setMensajeResaltado] = useState<number | null>(null);
  const [buscarTexto, setBuscarTexto] = useState("");
  const [progresoArchivo, setProgresoArchivo] = useState<number | null>(null);
  const [archivoSeleccionado, setArchivoSeleccionado] = useState<string | null>(
    null,
  );
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const pegadoAlFondo = useRef(true);
  const cantidadAnterior = useRef(0);

  useEffect(() => {
    setTexto("");
    setErrorLocal(null);
    setMensajeCitado(null);
    pegadoAlFondo.current = true;
    cantidadAnterior.current = 0;
  }, [conversacion.id_conversacion]);

  useEffect(() => {
    const contenedor = scrollRef.current;
    if (!contenedor) return;
    const crecio = mensajes.length > cantidadAnterior.current;
    cantidadAnterior.current = mensajes.length;
    if (!crecio) return;
    if (pegadoAlFondo.current) {
      contenedor.scrollTop = contenedor.scrollHeight;
    }
  }, [mensajes]);

  useEffect(() => {
    const contenedor = scrollRef.current;
    if (!contenedor) return;
    const actualizarBoton = () => {
      const distanciaAlFinal =
        contenedor.scrollHeight - contenedor.scrollTop - contenedor.clientHeight;
      setMostrarIrAlFinal(distanciaAlFinal > 120 && mensajes.length > 0);
    };
    const frame = requestAnimationFrame(actualizarBoton);
    const observador = new ResizeObserver(actualizarBoton);
    observador.observe(contenedor);
    return () => {
      cancelAnimationFrame(frame);
      observador.disconnect();
    };
  }, [mensajes.length, cargando, buscarTexto]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 140)}px`;
  }, [texto]);

  async function cargarAnteriores() {
    const contenedor = scrollRef.current;
    const alturaPrevia = contenedor?.scrollHeight ?? 0;
    await onCargarAnteriores();
    requestAnimationFrame(() => {
      if (!contenedor) return;
      contenedor.scrollTop = contenedor.scrollHeight - alturaPrevia;
    });
  }

  const mensajesVisibles = mensajes.filter((mensaje) => {
    const termino = buscarTexto.trim().toLocaleLowerCase();
    if (!termino) return true;
    return [mensaje.contenido, mensaje.metadata?.responder_a_contenido]
      .filter((valor): valor is string => typeof valor === "string")
      .some((valor) => valor.toLocaleLowerCase().includes(termino));
  });

  async function seleccionarArchivo(
    evento: React.ChangeEvent<HTMLInputElement>,
  ) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    const limite = 15 * 1024 * 1024;
    const tiposPermitidos = [
      "image/",
      "audio/",
      "video/",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument",
    ];
    if (
      archivo.size > limite ||
      !tiposPermitidos.some((tipo) => archivo.type.startsWith(tipo))
    ) {
      setErrorLocal("Archivo no válido. Usa un tipo permitido de máximo 15 MB.");
      return;
    }
    setSubiendoArchivo(true);
    setProgresoArchivo(0);
    setArchivoSeleccionado(
      `${archivo.name} · ${(archivo.size / 1024 / 1024).toFixed(2)} MB`,
    );
    try {
    const esImagen = archivo.type.startsWith("image/") && archivo.type !== "image/gif";
    let archivoAEnviar: File | { dataUrl: string; tipo: string; nombre: string } = archivo;
      if (esImagen) {
        try {
          const comprimida = await comprimirImagen(archivo);
          archivoAEnviar = { dataUrl: comprimida.dataUrl, tipo: comprimida.dataUrl.startsWith('data:image/png') ? 'image/png' : comprimida.dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg', nombre: archivo.name.replace(/\.[^.]+$/, '.jpg') };
        } catch {
          archivoAEnviar = archivo;
        }
      }
      await onEnviarMedia(
        archivoAEnviar as File | { dataUrl: string; tipo: string; nombre: string },
        texto.trim() || undefined,
        mensajeCitado?.wa_message_id ?? undefined,
      );
      setProgresoArchivo(100);
      setTexto("");
      setMensajeCitado(null);
    } catch {
      // el error ya se maneja en el panel
    } finally {
      setSubiendoArchivo(false);
      setProgresoArchivo(null);
      setArchivoSeleccionado(null);
    }
  }

  async function enviar() {
    const limpio = texto.trim();
    if (!limpio || enviando || conversacion.estado === "CERRADA") return;
    setErrorLocal(null);
    try {
      await onEnviar(limpio, mensajeCitado?.wa_message_id ?? undefined);
      setTexto("");
      setMensajeCitado(null);
    } catch (error) {
      setErrorLocal(
        error instanceof Error
          ? error.message
          : "No se pudo enviar el mensaje.",
      );
    }
  }

  function responderMensaje(mensaje: MensajeWhatsapp) {
    setMensajeCitado(mensaje);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function irAlMensaje(waMessageId: string) {
    const objetivo = mensajes.find(
      (mensaje) => mensaje.wa_message_id === waMessageId,
    );
    if (!objetivo) return;
    document
      .querySelector(`[data-message-id="${objetivo.id_mensaje}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    setMensajeResaltado(objetivo.id_mensaje);
    window.setTimeout(() => setMensajeResaltado(null), 1800);
  }

  const error = errorLocal ?? errorEnvio;

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-white/10 px-3 py-2.5 sm:px-4">
        <Button
          variant="ghost"
          size="icon-sm"
          className="md:hidden"
          onClick={onVolver}
          aria-label="Volver a conversaciones"
        >
          <ArrowLeftIcon />
        </Button>

        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-sm font-semibold text-white/70">
          {inicialesContacto(conversacion.contacto)}
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">
            {nombreContacto(conversacion.contacto)}
          </p>
          <p className="truncate text-[0.72rem] text-white/40">
            {conversacion.contacto.telefono_e164} ·{" "}
            {conversacion.instancia.nombre}
          </p>
        </div>
        <span
          className={cn(
            "hidden rounded-full border px-2 py-0.5 text-[0.65rem] sm:inline-flex",
            conversacion.instancia.estado === "CONECTADA"
              ? "border-emerald-400/30 text-emerald-200"
              : "border-rose-400/30 text-rose-200",
          )}
          title={`WhatsApp: ${conversacion.instancia.estado}`}
        >
          WhatsApp {conversacion.instancia.estado === "CONECTADA" ? "online" : "offline"}
        </span>
        <span
          className={cn(
            "hidden rounded-full border px-2 py-0.5 text-[0.65rem] sm:inline-flex",
            websocketConectado
              ? "border-sky-400/30 text-sky-200"
              : "border-amber-400/30 text-amber-200",
          )}
          title="Estado de sincronización en tiempo real"
        >
          Tiempo real {websocketConectado ? "online" : "sondeo"}
        </span>

        <span
          className={cn(
            "hidden rounded-full border px-2 py-0.5 text-[0.68rem] font-medium sm:inline-flex",
            colorEtapa(conversacion.etapa),
          )}
        >
          {ETAPA_CONVERSACION_LABEL[conversacion.etapa]}
        </span>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onAbrirContacto}
          aria-label="Ver datos del contacto"
        >
          <InfoIcon />
        </Button>
      </header>

      {conversacion.contexto_comercial && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-brand-500/15 bg-brand-500/[0.06] px-3 py-2 sm:px-5">
          {conversacion.contexto_comercial.producto_interes && (
            <div className="flex min-w-0 items-center gap-2">
              {conversacion.contexto_comercial.producto_interes.imagen_url && (
                <img
                  src={conversacion.contexto_comercial.producto_interes.imagen_url}
                  alt=""
                  className="size-8 rounded-md object-cover"
                />
              )}
              <div className="min-w-0">
                <p className="text-[0.62rem] font-semibold tracking-wide text-brand-200/75 uppercase">
                  Producto de interés
                </p>
                <p className="truncate text-xs font-medium text-white">
                  {conversacion.contexto_comercial.producto_interes.titulo}
                  {conversacion.contexto_comercial.producto_interes.variante
                    ? ` · ${conversacion.contexto_comercial.producto_interes.variante}`
                    : ""}
                </p>
              </div>
              {conversacion.contexto_comercial.producto_interes.precio !==
                null && (
                <span className="text-xs text-brand-100">
                  {formatMoneda(
                    conversacion.contexto_comercial.producto_interes.precio,
                  )}
                </span>
              )}
              {conversacion.contexto_comercial.producto_interes.stock !==
                undefined &&
                conversacion.contexto_comercial.producto_interes.stock !==
                  null && (
                  <span
                    className={
                      conversacion.contexto_comercial.producto_interes.stock > 0
                        ? "text-xs text-emerald-200"
                        : "text-xs text-rose-200"
                    }
                  >
                    {conversacion.contexto_comercial.producto_interes.stock > 0
                      ? `Stock ${conversacion.contexto_comercial.producto_interes.stock}`
                      : "Sin stock"}
                  </span>
                )}
            </div>
          )}
          {conversacion.contexto_comercial.intencion_compra && (
            <span className="rounded-full border border-white/10 px-2 py-1 text-[0.65rem] text-white/65">
              Intención {conversacion.contexto_comercial.intencion_compra.toLowerCase()}
            </span>
          )}
          {conversacion.contexto_comercial.presupuesto !== null && (
            <span className="rounded-full border border-white/10 px-2 py-1 text-[0.65rem] text-white/65">
              Presupuesto{" "}
              {formatMoneda(conversacion.contexto_comercial.presupuesto)}
            </span>
          )}
          {conversacion.contexto_comercial.pedido_confirmado && (
            <span className="rounded-full border border-emerald-400/30 px-2 py-1 text-[0.65rem] text-emerald-200">
              Pedido confirmado
            </span>
          )}
        </div>
      )}

      <div className="flex shrink-0 items-center gap-2 border-b border-white/10 bg-black/10 px-3 py-2 sm:px-5">
        <SearchIcon className="size-4 shrink-0 text-white/35" />
        <input
          value={buscarTexto}
          onChange={(evento) => setBuscarTexto(evento.target.value)}
          placeholder="Buscar en esta conversación"
          aria-label="Buscar en esta conversación"
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white outline-none placeholder:text-white/30 focus:border-brand-400/40 focus:ring-2 focus:ring-brand-500/10"
        />
        {buscarTexto && (
          <button
            type="button"
            onClick={() => setBuscarTexto("")}
            className="rounded-md px-2 py-1 text-xs text-white/45 hover:bg-white/10 hover:text-white"
            aria-label="Limpiar búsqueda"
          >
            Limpiar
          </button>
        )}
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={(evento) => {
            const el = evento.currentTarget;
            if (el.scrollTop < 80 && tieneMas && !cargandoMas) {
              void cargarAnteriores();
            }
            const alFinal =
              el.scrollHeight - el.scrollTop - el.clientHeight < 120;
            pegadoAlFondo.current = alFinal;
            setMostrarIrAlFinal(!alFinal && mensajes.length > 0);
          }}
          className="h-full overscroll-contain overflow-y-auto px-3 py-4 scroll-smooth sm:px-5"
        >
        {tieneMas && (
          <div className="mb-4 flex justify-center">
            <Button
              variant="ghost"
              size="xs"
              onClick={cargarAnteriores}
              disabled={cargandoMas}
            >
              {cargandoMas ? (
                <Loader2Icon className="animate-spin" />
              ) : (
                <ChevronUpIcon />
              )}
              Cargar mensajes anteriores
            </Button>
          </div>
        )}

        {cargando ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, indice) => (
              <div
                key={indice}
                className={cn(
                  "flex",
                  indice % 2 === 0 ? "justify-start" : "justify-end",
                )}
              >
                <Skeleton
                  className={cn(
                    "h-16 rounded-2xl",
                    indice % 2 === 0 ? "w-56" : "w-44",
                  )}
                />
              </div>
            ))}
          </div>
        ) : mensajesVisibles.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <MessageSquareTextIcon className="size-7 text-white/25" />
            <p className="text-sm text-white/45">
              Esta conversación todavía no tiene mensajes.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {mensajesVisibles.map((mensaje, indice) => {
              const anterior = mensajesVisibles[indice - 1];
              const compacto =
                !!anterior &&
                anterior.direccion === mensaje.direccion &&
                new Date(mensaje.fecha_creacion).getTime() -
                  new Date(anterior.fecha_creacion).getTime() <
                  5 * 60 * 1000;
              const nuevoDia =
                !anterior ||
                !esMismoDia(anterior.fecha_creacion, mensaje.fecha_creacion);
              return (
                <div
                  key={mensaje.id_mensaje}
                  data-message-id={mensaje.id_mensaje}
                  className={cn(
                    "space-y-2.5 rounded-xl transition-colors",
                    mensajeResaltado === mensaje.id_mensaje && "bg-brand-500/15 ring-1 ring-brand-300/40",
                  )}
                >
                  {nuevoDia && (
                    <div className="flex items-center gap-3 py-1">
                      <span className="h-px flex-1 bg-white/8" />
                      <span className="text-[0.68rem] font-medium tracking-wide text-white/30 uppercase">
                        {formatDia(mensaje.fecha_creacion)}
                      </span>
                      <span className="h-px flex-1 bg-white/8" />
                    </div>
                  )}
                  <BurbujaMensaje
                    mensaje={mensaje}
                    onResponder={responderMensaje}
                    onIrACita={irAlMensaje}
                    onReintentar={onReintentar}
                    compacto={compacto}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
        {mostrarIrAlFinal && (
          <Button
            variant="secondary"
            size="xs"
            className="absolute right-4 bottom-4 z-40 flex rounded-full border border-brand-300/30 bg-brand-500 px-4 py-2 text-white shadow-xl shadow-black/30 hover:bg-brand-400 sm:right-6"
            onClick={() => {
              const el = scrollRef.current;
              if (!el) return;
              el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
              setMostrarIrAlFinal(false);
            }}
          >
            <ChevronDownIcon />
            Último mensaje
          </Button>
        )}
      </div>

      <div className="border-t border-white/10 p-2.5 sm:p-3">
        {error && (
          <p className="mb-2 rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        {conversacion.estado === "CERRADA" ? (
          <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-center text-sm text-white/40">
            La conversación está cerrada. Reábrela desde los datos del contacto
            para responder.
          </p>
        ) : (
          <>
            {mensajeCitado && (
              <div className="mb-2 flex items-center gap-2 rounded-xl border border-brand-500/20 bg-brand-500/8 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[0.68rem] font-medium text-brand-200">
                    Respondiendo a un mensaje
                  </p>
                  <p className="truncate text-xs text-white/55">
                    {mensajeCitado.contenido ?? "Mensaje multimedia"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMensajeCitado(null)}
                  aria-label="Cancelar respuesta"
                  className="rounded-md p-1 text-white/40 hover:bg-white/10 hover:text-white"
                >
                  <XIcon className="size-4" />
                </button>
              </div>
            )}
            {progresoArchivo !== null && archivoSeleccionado && (
              <div className="mb-2 rounded-lg border border-brand-500/20 bg-brand-500/8 px-3 py-2 text-xs text-brand-100">
                {archivoSeleccionado} · {progresoArchivo}%
                <div className="mt-1 h-1 overflow-hidden rounded bg-white/10">
                  <div
                    className="h-full bg-brand-400 transition-all"
                    style={{ width: `${progresoArchivo}%` }}
                  />
                </div>
              </div>
            )}
          <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 focus-within:border-brand-500/35 focus-within:ring-[3px] focus-within:ring-brand-500/10">
            <label
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl text-white/45 transition-colors hover:bg-white/10 hover:text-white"
              title="Adjuntar archivo"
            >
              <PaperclipIcon className="size-4" />
              <input
                type="file"
                className="sr-only"
                accept="image/*,audio/*,video/*,.pdf,.doc,.docx"
                disabled={subiendoArchivo || enviando}
                onChange={(evento) => void seleccionarArchivo(evento)}
              />
            </label>
            <Textarea
              ref={textareaRef}
              value={texto}
              onChange={(evento) => setTexto(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key === "Enter" && !evento.shiftKey) {
                  evento.preventDefault();
                  void enviar();
                }
              }}
              rows={1}
              placeholder="Escribe una respuesta…"
              className="min-h-9 max-h-36 flex-1 resize-none border-0 bg-transparent px-2 py-2 text-sm shadow-none focus-visible:border-0 focus-visible:ring-0"
            />
            <Button
              size="icon"
              onClick={() => void enviar()}
              disabled={!texto.trim() || enviando || subiendoArchivo}
              aria-label="Enviar mensaje"
              className="rounded-xl"
            >
              {enviando || subiendoArchivo ? (
                <Loader2Icon className="animate-spin" />
              ) : (
                <SendHorizontalIcon />
              )}
            </Button>
          </div>
          </>
        )}
        <p className="mt-1.5 px-1 text-[0.68rem] text-white/25">
          Enter envía · Shift + Enter agrega un salto de línea
        </p>
      </div>
    </section>
  );
}
