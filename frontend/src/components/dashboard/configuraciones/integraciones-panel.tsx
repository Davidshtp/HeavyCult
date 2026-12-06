"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  FilmIcon,
  Loader2Icon,
  MegaphoneIcon,
  MessageCircleIcon,
  PencilIcon,
  PlugIcon,
  PlusIcon,
  Trash2Icon,
  TruckIcon,
  type LucideIcon,
} from "lucide-react";
import { IntegracionFormModal } from "@/components/dashboard/configuraciones/integracion-form";
import { SectionHeader } from "@/components/dashboard/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { confirmarToast } from "@/lib/confirmar-toast";
import {
  PLATAFORMA_INTEGRACION_LABEL,
} from "@/lib/dashboard-mock";
import {
  actualizarIntegracion,
  eliminarIntegracion,
  listarIntegraciones,
  probarConexionIntegracion,
} from "@/lib/dashboard-api";
import type { Integracion, PlataformaIntegracion } from "@/lib/types";
import { formatFecha } from "@/lib/format";

const ICONOS_PLATAFORMA: Record<PlataformaIntegracion, LucideIcon> = {
  META_ADS: MegaphoneIcon,
  TIKTOK: FilmIcon,
  WHATSAPP: MessageCircleIcon,
  SERVIENTREGA: TruckIcon,
  INTER_RAPIDISIMO: TruckIcon,
  COORDINADORA: TruckIcon,
  ENVIA: TruckIcon,
};

export function IntegracionesPanel() {
  const [conexiones, setConexiones] = useState<Integracion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [probando, setProbando] = useState<number | null>(null);
  const [modal, setModal] = useState<{ abierto: boolean; conexion: Integracion | null }>({
    abierto: false,
    conexion: null,
  });

  async function recargar() {
    setConexiones(await listarIntegraciones());
  }

  useEffect(() => {
    recargar()
      .catch((error: unknown) => setErrorCarga(
        error instanceof Error ? error.message : "No se pudieron cargar las conexiones.",
      ))
      .finally(() => setCargando(false));
  }, []);

  async function reintentar() {
    setCargando(true);
    setErrorCarga(null);
    try {
      await recargar();
    } catch (error) {
      setErrorCarga(error instanceof Error ? error.message : "No se pudieron cargar las conexiones.");
    } finally {
      setCargando(false);
    }
  }

  async function manejarActivo(conexion: Integracion) {
    const activo = !conexion.activo;
    await actualizarIntegracion(conexion.id_integracion, { activo });
    setConexiones((prev) =>
      prev.map((c) => (c.id_integracion === conexion.id_integracion ? { ...c, activo } : c)),
    );
    toast.success(activo ? "Conexión activada." : "Conexión desactivada.");
  }

  async function manejarProbar(conexion: Integracion) {
    setProbando(conexion.id_integracion);
    try {
      const { ok, mensaje } = await probarConexionIntegracion(
        conexion.id_integracion,
      );
      if (ok) {
        toast.success(mensaje);
      } else {
        toast.error(mensaje);
      }
      await recargar();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo probar la conexión.",
      );
      await recargar();
    } finally {
      setProbando(null);
    }
  }

  async function manejarEliminar(conexion: Integracion) {
    const { id, seguro } = confirmarToast({
      titulo: `¿Eliminar la conexión "${conexion.etiqueta}"?`,
      detalle: "La acción no se puede deshacer.",
    });
    if (!(await seguro)) return;

    // El mismo id: el toast de confirmación se transforma en el de progreso.
    const aviso = toast.loading("Eliminando conexión…", { id });
    try {
      await eliminarIntegracion(conexion.id_integracion);
      setConexiones((prev) =>
        prev.filter((c) => c.id_integracion !== conexion.id_integracion),
      );
      toast.success("Conexión eliminada.", {
        id: aviso,
        description: conexion.etiqueta,
      });
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "No se pudo eliminar la conexión.",
        { id: aviso },
      );
    }
  }

  async function manejarGuardado() {
    await recargar();
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Conexiones · API keys"
        description={`${conexiones.length} conexiones configuradas · las claves se muestran siempre enmascaradas`}
        action={
          <Button
            className="bg-linear-to-r from-brand-600 to-violet-600 hover:from-brand-600 hover:to-violet-600 hover:opacity-90"
            onClick={() => setModal({ abierto: true, conexion: null })}
          >
            <PlusIcon className="size-4" />
            Agregar conexión
          </Button>
        }
      />

      {cargando ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : errorCarga ? (
        <div role="alert" className="rounded-xl border border-destructive/30 p-5">
          <p className="mb-3 text-sm text-destructive">{errorCarga}</p>
          <Button variant="outline" onClick={reintentar}>Reintentar</Button>
        </div>
      ) : conexiones.length === 0 ? (
        <p className="rounded-xl border border-white/10 p-6 text-sm text-muted-foreground">
          Todavía no tienes conexiones configuradas. Usa Agregar conexión para empezar.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {conexiones.map((conexion) => {
            const compatible = Object.hasOwn(ICONOS_PLATAFORMA, conexion.plataforma);
            const Icon = compatible ? ICONOS_PLATAFORMA[conexion.plataforma] : PlugIcon;
            return (
              <Card key={conexion.id_integracion} className="gap-3">
                <CardContent className="flex h-full flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-brand-500/25 bg-brand-500/10">
                      <Icon className="size-5 text-brand-400" />
                    </span>
                    <Badge
                      variant="outline"
                      className={
                        conexion.activo
                          ? "border-transparent bg-emerald-500/15 text-emerald-300"
                          : "border-white/10 text-muted-foreground"
                      }
                    >
                      <span
                        className={`size-1.5 rounded-full ${conexion.activo ? "bg-emerald-400" : "bg-muted-foreground"}`}
                      />
                      {conexion.activo ? "Activa" : "Inactiva"}
                    </Badge>
                  </div>

                  <div>
                    <p className="font-mono text-[0.75rem] tracking-[0.15em] text-muted-foreground uppercase">
                      {compatible ? PLATAFORMA_INTEGRACION_LABEL[conexion.plataforma] : "Plataforma no disponible"}
                    </p>
                    <p className="mt-1 text-base font-medium">{conexion.etiqueta}</p>
                    <p className="mt-1 font-mono text-[0.85rem] text-brand-300/80">
                      api_key · {conexion.api_key_enmascarada}
                    </p>
                    {conexion.config?.ad_account_id ? (
                      <p className="mt-1 font-mono text-[0.8rem] text-muted-foreground">
                        cuenta · {conexion.config.ad_account_id}
                      </p>
                    ) : null}
                    {conexion.config?.app_id ? (
                      <p className="font-mono text-[0.8rem] text-muted-foreground">
                        app · {conexion.config.app_id}
                      </p>
                    ) : null}
                    <p className="mt-1 text-[0.8rem] text-muted-foreground">
                      Conectada el {formatFecha(conexion.fecha_creacion)}
                    </p>
                    <p
                      className="mt-1 text-[0.8rem]"
                      title={conexion.ultima_prueba_ok ? undefined : (conexion.mensaje_ultima_prueba ?? undefined)}
                    >
                      {conexion.ultima_prueba_ok === null ||
                      conexion.ultima_prueba_ok === undefined ? (
                        <span className="text-muted-foreground">Sin probar</span>
                      ) : conexion.ultima_prueba_ok ? (
                        <span className="text-emerald-400">
                          Última prueba: verificada
                        </span>
                      ) : (
                        <span className="text-rose-400">Última prueba: fallida</span>
                      )}
                      {conexion.fecha_ultima_prueba ? (
                        <span className="text-muted-foreground">
                          {" · "}
                          {formatFecha(conexion.fecha_ultima_prueba)}
                        </span>
                      ) : null}
                    </p>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => manejarProbar(conexion)}
                      disabled={!compatible || probando === conexion.id_integracion}
                    >
                      {probando === conexion.id_integracion ? (
                        <Loader2Icon className="size-3.5 animate-spin" />
                      ) : (
                        <PlugIcon className="size-3.5" />
                      )}
                      {probando === conexion.id_integracion ? "Probando…" : "Probar"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => manejarActivo(conexion)}
                      disabled={!compatible}
                    >
                      {conexion.activo ? "Desactivar" : "Activar"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setModal({ abierto: true, conexion })}
                      disabled={!compatible}
                      aria-label={`Editar ${conexion.etiqueta}`}
                    >
                      <PencilIcon className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="text-destructive hover:bg-destructive/10"
                      onClick={() => manejarEliminar(conexion)}
                      aria-label={`Eliminar ${conexion.etiqueta}`}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <IntegracionFormModal
        open={modal.abierto}
        conexion={modal.conexion}
        plataformasConectadas={conexiones.map((c) => c.plataforma)}
        onOpenChange={(abierto) =>
          setModal((m) => ({ ...m, abierto, conexion: abierto ? m.conexion : null }))
        }
        onSaved={manejarGuardado}
      />
    </div>
  );
}
