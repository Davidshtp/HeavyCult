"use client";
import { useEffect, useState } from 'react';
import { PlugIcon, ShieldCheckIcon, Loader2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SectionHeader } from '@/components/dashboard/section-header';
import { connectDropi, disconnectDropi, dropiStatus } from '@/lib/dropi-api';

export function DropiConnectionPanel() {
  const [connected,setConnected] = useState<boolean | null>(null);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  useEffect(() => { let active = true; void dropiStatus().then((value) => { if(active) setConnected(value.connected); }).catch((e: Error) => { if(active) { setError(e.message); setConnected(false); } }); return () => { active=false; }; },[]);
  async function connect() {
    setBusy(true); setError('');
    try { const result = await connectDropi(); if(result.authorizationUrl) window.location.assign(result.authorizationUrl); else setConnected(result.connected); }
    catch(e) { setError(e instanceof Error ? e.message : 'No se pudo conectar.'); }
    finally { setBusy(false); }
  }
  async function disconnect() {
    setBusy(true); setError('');
    try { await disconnectDropi(); setConnected(false); } catch(e) { setError(e instanceof Error ? e.message : 'No se pudo desconectar.'); } finally { setBusy(false); }
  }
  return <div className="space-y-6"><SectionHeader title="Conectar Dropi" description="Tu catálogo y operación, desde HeavyCult." />
    <div className="grid gap-6 rounded-2xl border border-white/10 bg-gradient-to-br from-brand-500/10 to-card p-8 md:grid-cols-[1fr_auto]">
      <div className="space-y-4"><PlugIcon className="size-9 text-brand-300"/><h2 className="text-2xl font-semibold">{connected ? 'Cuenta conectada' : 'Autoriza tu cuenta'}</h2>
        <p className="max-w-xl text-muted-foreground">Busca productos, importa tus favoritos y gestiona pedidos. Las descripciones y garantías que edites se guardan en tu catálogo local.</p>
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheckIcon className="size-4"/>Tu contraseña se introduce únicamente en Dropi.</p>
        <p className="text-sm text-muted-foreground">Conecta la misma cuenta comercial que utilizas en HeavyCult. La creación de pedidos está habilitada para Colombia y COP.</p></div>
      <div className="self-center">{connected === null ? <Skeleton className="h-12 w-44"/> : <Button disabled={busy} onClick={connected ? disconnect : connect}>{busy && <Loader2Icon className="size-4 animate-spin"/>}{connected ? 'Desconectar' : 'Conectar con Dropi'}</Button>}</div>
    </div>{error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4">{error}</p>}
  </div>;
}
