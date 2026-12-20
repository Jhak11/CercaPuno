import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Uso del plan (productos o comercios): barra + texto, para ver el límite antes de chocar con él.
 * Menciona el plan para dejar claro que la capacidad podrá crecer con otros planes.
 */
export function CupoPlan({
  usados,
  maximo,
  plan,
  unidad,
  detalle,
  className,
  children,
}: {
  usados: number;
  maximo: number;
  plan: string;
  unidad: [string, string];
  detalle?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const lleno = usados >= maximo;
  const pct = Math.min(100, Math.round((usados / maximo) * 100));
  return (
    <div
      className={cn(
        "border-y animar-entrada flex flex-wrap items-center justify-between gap-4 border-borde py-4 sm:py-5",
        className,
      )}
    >
      <div className="min-w-56 flex-1">
        <p className="text-sm font-medium text-piedra-800">
          {usados} de {maximo} {maximo === 1 ? unidad[0] : unidad[1]}
          {detalle && <span className="font-normal text-piedra-600"> · {detalle}</span>}
        </p>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-piedra-100"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={maximo}
          aria-valuenow={usados}
          aria-label={`Uso del plan: ${unidad[1]}`}
        >
          <div
            className={cn(
              "barra-crece h-full rounded-full",
              lleno ? "bg-error-700" : pct >= 80 ? "bg-aviso-700" : "bg-lago-700",
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-piedra-600">
          <Sparkles aria-hidden className="size-3.5 text-cielo-600" />
          Plan {plan} · Próximamente, planes con más capacidad.
        </p>
      </div>
      {children}
    </div>
  );
}
