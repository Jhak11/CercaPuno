import Link from "next/link";
import { MapPin, Package } from "lucide-react";
import { Estrellas } from "@/components/valoraciones/estrellas";
import { EstadoApertura } from "./estado-apertura";
import type { TiendaResumen } from "@/lib/datos";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { plural } from "@/lib/utils";
import { BotonMisTiendas } from "./boton-mis-tiendas";

/** `misTiendas`: muestra el corazón de "Mis tiendas" (omitido en la tienda propia). */
export function TarjetaTienda({ tienda: t, misTiendas }: { tienda: TiendaResumen; misTiendas?: { favorita: boolean; conSesion: boolean } }) {
  return (
    <article className="group relative flex gap-4 rounded-tarjeta border border-piedra-200 bg-white p-4 shadow-tarjeta transition hover:border-piedra-300 hover:shadow-elevada focus-within:ring-2 focus-within:ring-lago-600">
      <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-adobe-50 text-adobe-700">
        <IconoCategoria nombre={t.rubro_icono} className="size-7" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-piedra-600">{t.rubro ?? "Tienda"}</p>
        <h3 className="font-sans text-base font-semibold leading-snug">
          <Link href={`/tiendas/${t.slug}`} prefetch className="outline-none after:absolute after:inset-0 group-hover:text-lago-700">
            {t.nombre}
          </Link>
        </h3>
        {t.descripcion && <p className="mt-1 line-clamp-2 text-sm text-piedra-700">{t.descripcion}</p>}
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-piedra-700">
          {t.zona && (
            <li className="flex items-center gap-1">
              <MapPin aria-hidden className="size-3.5 text-piedra-500" />
              {t.zona}
            </li>
          )}
          <li className="flex items-center gap-1">
            <Package aria-hidden className="size-3.5 text-piedra-500" />
            {plural(t.productos_activos, "producto")}
          </li>
          <li>
            <Estrellas promedio={t.valoracion_promedio} total={t.valoraciones_total} />
          </li>
        </ul>
        <EstadoApertura estado={t.apertura} className="mt-1.5" />
      </div>
      {misTiendas && (
        <div className="relative z-10 -mr-1 -mt-1 shrink-0 self-start">
          <BotonMisTiendas tiendaId={t.id} nombre={t.nombre} inicial={misTiendas.favorita} conSesion={misTiendas.conSesion} soloIcono />
        </div>
      )}
    </article>
  );
}
