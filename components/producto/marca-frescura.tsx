"use client";

import { Clock, TriangleAlert } from "lucide-react";
import { cn, estaDesactualizado, fechaLarga, tiempoRelativo } from "@/lib/utils";
import { DIAS_FRESCURA } from "@/lib/taxonomia";

/**
 * Marca temporal de actualización (criterio de aceptación: siempre visible).
 * Si supera DIAS_FRESCURA muestra un aviso de información posiblemente desactualizada.
 */
export function MarcaFrescura({
  fecha,
  variante = "compacta",
  className,
}: {
  fecha: Date | string;
  /** «auto»: compacta si está al día; detallada (ocupa toda la fila) si está desactualizada. */
  variante?: "compacta" | "detallada" | "auto";
  className?: string;
}) {
  const vieja = estaDesactualizado(fecha);
  const iso = new Date(fecha).toISOString();

  if (variante === "detallada" || (variante === "auto" && vieja)) {
    return (
      <div
        className={cn(
          "flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm",
          vieja ? "bg-aviso-50 text-aviso-700" : "bg-piedra-100 text-piedra-700",
          variante === "auto" && "basis-full",
          className,
        )}
      >
        {vieja ? <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> : <Clock aria-hidden className="mt-0.5 size-4 shrink-0" />}
        <p>
          <span className="font-medium">Actualizado </span>
          <time dateTime={iso} title={fechaLarga(fecha)} suppressHydrationWarning>
            {tiempoRelativo(fecha)}
          </time>
          {vieja && (
            <span className="block">
              Han pasado más de {DIAS_FRESCURA} días: la información podría estar desactualizada. Confirma con el comercio.
            </span>
          )}
        </p>
      </div>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-1 text-xs", vieja ? "font-medium text-aviso-700" : "text-piedra-600", className)}>
      {vieja ? <TriangleAlert aria-hidden className="size-3.5" /> : <Clock aria-hidden className="size-3.5" />}
      <time dateTime={iso} title={fechaLarga(fecha)} suppressHydrationWarning>
        {tiempoRelativo(fecha)}
      </time>
      {vieja && <span className="sr-only"> (posiblemente desactualizado)</span>}
    </span>
  );
}
