import { CircleCheck, CircleHelp, CircleX } from "lucide-react";
import { DISPONIBILIDAD, type Disponibilidad } from "@/lib/taxonomia";
import { cn } from "@/lib/utils";

const estilos: Record<Disponibilidad, { clase: string; Icono: typeof CircleCheck }> = {
  disponible: {
    clase: "bg-exito-50 text-exito-700 ring-exito-100",
    Icono: CircleCheck,
  },
  por_confirmar: {
    clase: "bg-aviso-50 text-aviso-700 ring-aviso-100",
    Icono: CircleHelp,
  },
  agotado: {
    clase: "bg-error-50 text-error-700 ring-error-100",
    Icono: CircleX,
  },
};

/** Estado de disponibilidad: ícono + texto + color (nunca solo color). */
export function InsigniaDisponibilidad({
  estado,
  completa = false,
  className,
}: {
  estado: Disponibilidad;
  completa?: boolean;
  className?: string;
}) {
  const { clase, Icono } = estilos[estado];
  const info = DISPONIBILIDAD[estado];
  return (
    <span
      title={info.descripcion}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        clase,
        className,
      )}
    >
      <Icono aria-hidden className="size-3.5" />
      {completa ? info.etiqueta : info.corta}
    </span>
  );
}
