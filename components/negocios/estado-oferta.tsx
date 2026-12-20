import { CalendarClock, CalendarX, CircleCheck } from "lucide-react";
import type { EstadoOferta } from "@/lib/datos-ofertas";
import { cn, formatearDia } from "@/lib/utils";

const ESTADOS: Record<EstadoOferta, { etiqueta: string; clase: string; Icono: typeof CircleCheck }> = {
  vigente: { etiqueta: "Vigente", clase: "bg-exito-50 text-exito-700 ring-exito-100", Icono: CircleCheck },
  programada: { etiqueta: "Programada", clase: "bg-lago-50 text-lago-800 ring-lago-100", Icono: CalendarClock },
  vencida: { etiqueta: "Vencida", clase: "bg-piedra-100 text-piedra-700 ring-piedra-200", Icono: CalendarX },
};

/** Estado de una oferta: ícono + texto (nunca solo color). */
export function InsigniaEstadoOferta({ estado, className }: { estado: EstadoOferta; className?: string }) {
  const { etiqueta, clase, Icono } = ESTADOS[estado];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        clase,
        className,
      )}
    >
      <Icono aria-hidden className="size-3.5" /> {etiqueta}
    </span>
  );
}

/** "del 20 dic al 27 dic" (o "solo el 24 dic"). */
export function periodoOferta(desde: Date | string, hasta: Date | string) {
  const a = formatearDia(desde);
  const b = formatearDia(hasta);
  return a === b ? `solo el ${a}` : `del ${a} al ${b}`;
}
