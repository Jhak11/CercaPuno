import { Store } from "lucide-react";
import { Reportar } from "@/components/moderacion/reportar";
import type { Resena } from "@/lib/datos-valoraciones";
import { cn, fechaLarga, tiempoRelativo } from "@/lib/utils";
import { FilaEstrellas } from "./estrellas";

/** Una reseña: estrellas, autor, comentario y, si la hay, la respuesta del comercio. */
export function ItemResena({
  r,
  tiendaNombre,
  reportable = true,
  acciones,
  className,
}: {
  r: Resena;
  tiendaNombre: string;
  reportable?: boolean;
  /** Acciones del comerciante (responder) en su panel */
  acciones?: React.ReactNode;
  className?: string;
}) {
  return (
    <article className={cn("py-5", className)} aria-label={`Reseña de ${r.autor}, ${r.puntuacion} de 5 estrellas`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <FilaEstrellas valor={r.puntuacion} />
        <p className="text-sm">
          <span className="font-semibold text-piedra-900">{r.autor}</span>
          {r.mia && (
            <span className="ml-2 rounded-full bg-lago-50 px-2 py-0.5 text-xs font-semibold text-lago-800">
              Tu reseña
            </span>
          )}
          <span className="text-piedra-600">
            {" · "}
            <time dateTime={new Date(r.comentado_en).toISOString()} title={fechaLarga(r.comentado_en)}>
              {tiempoRelativo(r.comentado_en)}
            </time>
          </span>
        </p>
      </div>
      <p className="mt-2 max-w-prose whitespace-pre-line text-piedra-800">{r.comentario}</p>

      {r.respuesta && (
        <div className="mt-3 max-w-prose border-l-2 border-cielo-300 pl-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-piedra-900">
            <Store aria-hidden className="size-4 text-cielo-600" /> Respuesta de {tiendaNombre}
            {r.respondida_en && (
              <span className="font-normal text-piedra-600"> · {tiempoRelativo(r.respondida_en)}</span>
            )}
          </p>
          <p className="mt-1 whitespace-pre-line text-sm text-piedra-700">{r.respuesta}</p>
        </div>
      )}

      {acciones}
      {reportable && !r.mia && <Reportar tipo="valoracion" id={r.id} className="-ml-2 mt-2" />}
    </article>
  );
}

/** Lista de reseñas con separadores de línea (menos tarjetas, más líneas). */
export function ListaResenas({ resenas, tiendaNombre }: { resenas: Resena[]; tiendaNombre: string }) {
  return (
    <ul className="divide-y divide-borde border-y border-borde">
      {resenas.map((r) => (
        <li key={r.id}>
          <ItemResena r={r} tiendaNombre={tiendaNombre} />
        </li>
      ))}
    </ul>
  );
}
