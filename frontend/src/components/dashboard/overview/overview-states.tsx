import type { LucideIcon } from "lucide-react";
import { ArrowRight, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";

export function OverviewError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-rose-400/15 bg-rose-400/5 p-4 text-xs leading-relaxed text-rose-200"
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 break-words">
        <p>{message}</p>
        <p className="mt-1 text-rose-200/70">
          Puedes volver a intentarlo con Actualizar.
        </p>
      </div>
    </div>
  );
}

export function OverviewEmpty({
  icon: Icon,
  title,
  description,
  href,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  action: string;
}) {
  return (
    <div className="flex flex-col items-center px-5 py-10 text-center">
      <span className="mb-4 grid size-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] text-brand-300">
        <Icon className="size-5" />
      </span>
      <p className="text-sm font-medium text-zinc-200">{title}</p>
      <p className="mt-2 max-w-sm text-xs leading-relaxed text-zinc-400">
        {description}
      </p>
      <Link
        href={href}
        className="mt-5 inline-flex items-center gap-2 rounded-lg text-xs font-medium text-brand-300 hover:text-brand-200 focus-visible:outline-2 focus-visible:outline-brand-300"
      >
        {action}
        <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

export function OverviewRowsSkeleton() {
  return (
    <div role="status" className="space-y-5 p-5">
      <span className="sr-only">Cargando información</span>
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}
