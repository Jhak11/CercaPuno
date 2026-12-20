import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const formato = (n: number) =>
  n.toLocaleString("es-PE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

/** Promedio de valoraciones (solo lectura). */
export function Estrellas({
  promedio,
  total,
  className,
  mostrarTotal = true,
}: {
  promedio: number | null;
  total: number;
  className?: string;
  mostrarTotal?: boolean;
}) {
  if (!total || promedio === null) {
    return <span className={cn("text-sm text-piedra-600", className)}>Sin valoraciones</span>;
  }
  const etiqueta = `${formato(promedio)} de 5 estrellas, ${total} ${total === 1 ? "valoración" : "valoraciones"}`;
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)} role="img" aria-label={etiqueta}>
      <Star aria-hidden className="size-4 fill-estrella text-estrella" />
      <span className="font-semibold text-piedra-900">{formato(promedio)}</span>
      {mostrarTotal && <span className="text-piedra-600">({total})</span>}
    </span>
  );
}

/** Cinco estrellas proporcionales al promedio (para cabeceras). */
export function FilaEstrellas({ valor, className }: { valor: number; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((i) => {
        const relleno = Math.max(0, Math.min(1, valor - (i - 1)));
        return (
          <span key={i} className="relative inline-block size-5">
            <Star className="absolute inset-0 size-5 text-piedra-300" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${relleno * 100}%` }}>
              <Star className="size-5 fill-estrella text-estrella" />
            </span>
          </span>
        );
      })}
    </span>
  );
}
