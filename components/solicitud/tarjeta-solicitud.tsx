import Link from "next/link";
import { BellRing, CircleCheck, EyeOff, MapPin, MessageSquareText, UserRound, Users } from "lucide-react";
import type { EstadoSolicitud, SolicitudResumen } from "@/lib/datos-solicitudes";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { Tiempo } from "@/components/ui/tiempo";
import { cn } from "@/lib/utils";

const ESTADOS: Record<EstadoSolicitud, { etiqueta: string; clase: string }> = {
  abierta: { etiqueta: "Abierto", clase: "bg-exito-50 text-exito-700 ring-exito-100" },
  cerrada: { etiqueta: "Cerrado", clase: "bg-piedra-100 text-piedra-700 ring-piedra-200" },
  expirada: { etiqueta: "Vencido", clase: "bg-aviso-50 text-aviso-700 ring-aviso-100" },
};

export function InsigniaEstadoSolicitud({ estado }: { estado: EstadoSolicitud }) {
  const e = ESTADOS[estado];
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", e.clase)}>{e.etiqueta}</span>;
}

export function TarjetaSolicitud({
  solicitud: s,
  mostrarEstado = false,
  respondida = false,
  href,
}: {
  solicitud: SolicitudResumen;
  mostrarEstado?: boolean;
  respondida?: boolean;
  /** Destino de la tarjeta; por defecto el pedido público. */
  href?: string;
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
          {s.mia && !mostrarEstado && (
            <span className="inline-flex items-center gap-1 rounded-full bg-adobe-50 px-2.5 py-1 text-xs font-semibold text-adobe-800 ring-1 ring-inset ring-adobe-100">
              <UserRound aria-hidden className="size-3.5" /> Tuyo
            </span>
          )}
          {s.sigo && (
            <span className="inline-flex items-center gap-1 rounded-full bg-lago-50 px-2.5 py-1 text-xs font-semibold text-lago-800 ring-1 ring-inset ring-lago-100">
              <BellRing aria-hidden className="size-3.5" /> Lo sigues
            </span>
          )}
          {respondida && (
            <span className="inline-flex items-center gap-1 rounded-full bg-lago-50 px-2.5 py-1 text-xs font-semibold text-lago-800 ring-1 ring-inset ring-lago-100">
              <CircleCheck aria-hidden className="size-3.5" /> Ya respondiste
            </span>
          )}
          {s.oculto_en && (
            <span className="inline-flex items-center gap-1 rounded-full bg-error-50 px-2.5 py-1 text-xs font-semibold text-error-700">
              <EyeOff aria-hidden className="size-3.5" /> Oculto por moderación
            </span>
          )}
          {s.categoria && <span className="text-xs font-medium uppercase tracking-wide text-piedra-600">{s.categoria}</span>}
        </div>
        <h3 className="mt-1 font-sans text-base font-semibold leading-snug">
          <Link href={href ?? `/pedidos/${s.id}`} className="outline-none after:absolute after:inset-0 group-hover:text-lago-700">
            {s.nombre}
          </Link>
        </h3>
        {s.caracteristicas && <p className="mt-1 line-clamp-2 text-sm text-piedra-700">{s.caracteristicas}</p>}
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-piedra-700">
          <li className="flex items-center gap-1">
            <MapPin aria-hidden className="size-3.5 text-piedra-500" /> {s.zona ?? "Cualquier zona"}
          </li>
          <li className="flex items-center gap-1">
            <MessageSquareText aria-hidden className="size-3.5 text-piedra-500" />
            <span className={cn(s.num_respuestas > 0 && "font-semibold text-exito-700")}>
              {s.num_respuestas === 0 ? "Sin respuestas aún" : s.num_respuestas === 1 ? "1 comercio respondió" : `${s.num_respuestas} comercios respondieron`}
            </span>
          </li>
          {s.interesados > 0 && (
            <li className="flex items-center gap-1">
              <Users aria-hidden className="size-3.5 text-piedra-500" /> {s.interesados === 1 ? "1 persona más lo busca" : `${s.interesados} personas más lo buscan`}
            </li>
          )}
          <li>
            Publicado <Tiempo fecha={s.creado_en} />
          </li>
        </ul>
      </div>
    </article>
  );
}
