import Link from "next/link";
import { CircleCheck, EyeOff, MapPin, MessageSquareText } from "lucide-react";
import type { EstadoSolicitud, SolicitudResumen } from "@/lib/datos-solicitudes";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { Tiempo } from "@/components/ui/tiempo";
import { cn, plural } from "@/lib/utils";

const ESTADOS: Record<EstadoSolicitud, { etiqueta: string; clase: string }> = {
  abierta: { etiqueta: "Abierta", clase: "bg-exito-50 text-exito-700 ring-exito-100" },
  cerrada: { etiqueta: "Cerrada", clase: "bg-piedra-100 text-piedra-700 ring-piedra-200" },
  expirada: { etiqueta: "Expirada", clase: "bg-aviso-50 text-aviso-700 ring-aviso-100" },
};

export function InsigniaEstadoSolicitud({ estado }: { estado: EstadoSolicitud }) {
  const e = ESTADOS[estado];
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", e.clase)}>{e.etiqueta}</span>;
}

export function TarjetaSolicitud({
  solicitud: s,
  mostrarEstado = false,
  respondida = false,
}: {
  solicitud: SolicitudResumen;
  mostrarEstado?: boolean;
  respondida?: boolean;
}) {
  return (
    <article className="group relative flex gap-4 rounded-tarjeta border border-piedra-200 bg-white p-4 shadow-tarjeta transition hover:border-piedra-300 hover:shadow-elevada focus-within:ring-2 focus-within:ring-lago-600">
      <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-adobe-50 text-adobe-700">
        {s.foto_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.foto_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <IconoCategoria nombre={s.categoria_icono} className="size-7" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {mostrarEstado && <InsigniaEstadoSolicitud estado={s.estado} />}
          {respondida && (
            <span className="inline-flex items-center gap-1 rounded-full bg-lago-50 px-2.5 py-1 text-xs font-semibold text-lago-800 ring-1 ring-inset ring-lago-100">
              <CircleCheck aria-hidden className="size-3.5" /> Ya respondiste
            </span>
          )}
          {s.oculto_en && (
            <span className="inline-flex items-center gap-1 rounded-full bg-error-50 px-2.5 py-1 text-xs font-semibold text-error-700">
              <EyeOff aria-hidden className="size-3.5" /> Oculta por moderación
            </span>
          )}
          {s.categoria && <span className="text-xs font-medium uppercase tracking-wide text-piedra-600">{s.categoria}</span>}
        </div>
        <h3 className="mt-1 font-sans text-base font-semibold leading-snug">
          <Link href={`/solicitudes/${s.id}`} className="outline-none after:absolute after:inset-0 group-hover:text-lago-700">
            {s.nombre}
          </Link>
        </h3>
        {s.caracteristicas && <p className="mt-1 line-clamp-2 text-sm text-piedra-700">{s.caracteristicas}</p>}
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-piedra-700">
          <li className="flex items-center gap-1">
            <MapPin aria-hidden className="size-3.5 text-piedra-500" /> {s.zona ?? "Cualquier zona"}
          </li>
          <li className="flex items-center gap-1">
            <MessageSquareText aria-hidden className="size-3.5 text-piedra-500" /> {plural(s.num_respuestas, "respuesta")}
          </li>
          <li>
            Publicada <Tiempo fecha={s.creado_en} />
          </li>
        </ul>
      </div>
    </article>
  );
}
