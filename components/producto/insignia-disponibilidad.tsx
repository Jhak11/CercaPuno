import { CircleCheck, CircleDashed, CircleX } from "lucide-react";
import { DISPONIBILIDAD, type Disponibilidad } from "@/lib/taxonomia";
import { cn } from "@/lib/utils";
import { AyudaDisponibilidad } from "./ayuda-disponibilidad";

const estilos: Record<Disponibilidad, { clase: string; Icono: typeof CircleCheck }> = {
  disponible: {
    clase: "bg-exito-50 text-exito-700 ring-exito-100",
    Icono: CircleCheck,
  },
  por_confirmar: {
    clase: "bg-aviso-50 text-aviso-700 ring-aviso-100",
    Icono: CircleDashed,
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
  ayuda = false,
  variante = "pildora",
  className,
}: {
  estado: Disponibilidad;
  completa?: boolean;
  /** Añade un "?" que explica el estado (solo «Por confirmar», el ambiguo). */
  ayuda?: boolean;
  /** «icono»: el caso normal (disponible) se reduce a un check; las excepciones conservan el texto. */
  variante?: "pildora" | "icono";
  className?: string;
}) {
  const { clase, Icono } = estilos[estado];
  const info = DISPONIBILIDAD[estado];
  if (variante === "icono" && estado === "disponible") {
    return (
      <span
        title={info.etiqueta}
        className={cn(
          "inline-flex size-7 items-center justify-center rounded-full bg-white text-exito-700 shadow-tarjeta",
          className,
        )}
      >
        <Icono aria-hidden className="size-[1.125rem]" strokeWidth={2.5} />
        <span className="sr-only">{info.etiqueta}</span>
      </span>
    );
  }
  const insignia = (
    <span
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
  if (!ayuda || estado !== "por_confirmar") return insignia;
  return (
    <span className="inline-flex items-center gap-0.5">
      {insignia}
      <AyudaDisponibilidad etiqueta={info.etiqueta} descripcion={info.descripcion} />
    </span>
  );
}
