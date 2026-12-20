import { MapPin, Megaphone, Navigation, Package } from "lucide-react";
import { Estrellas } from "@/components/valoraciones/estrellas";
import { EstadoApertura } from "./estado-apertura";
import type { TiendaResumen } from "@/lib/datos";
import { tiempoAPie } from "@/lib/mapa";
import { cn, formatearDistancia, plural } from "@/lib/utils";
import { BotonMisTiendas } from "./boton-mis-tiendas";
import { LogoComercio, PortadaComercio } from "./portada-comercio";
import { EnlaceTarjeta, SignificanteTarjeta, TarjetaEnlace } from "@/components/ui/tarjeta-enlace";

/**
 * Tarjeta de comercio: un lugar con cara propia (foto del local + logo), distinta
 * de las tarjetas de texto de los pedidos. `misTiendas`: muestra el corazón (omitido en el comercio propio).
 */
export function TarjetaTienda({
  tienda: t,
  misTiendas,
  distanciaKm,
  prioridad = false,
  className,
}: {
  tienda: TiendaResumen;
  misTiendas?: { favorita: boolean; conSesion: boolean };
  distanciaKm?: number | null;
  prioridad?: boolean;
  className?: string;
}) {
  const distancia = distanciaKm != null ? formatearDistancia(distanciaKm) : null;
  return (
    <TarjetaEnlace className={cn("flex-col", className)}>
      <div className="relative overflow-hidden rounded-tarjeta">
        <PortadaComercio
          src={t.portada_url}
          nombre={t.nombre}
          icono={t.rubro_icono}
          sizes="(min-width: 1024px) 380px, (min-width: 768px) 50vw, 100vw"
          prioridad={prioridad}
          zoom
          className="aspect-[16/9]"
        />
        {/* Degradado inferior: el estado se lee sobre cualquier foto (contraste AA) */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 shadow-tarjeta backdrop-blur">
          <EstadoApertura estado={t.apertura} className="whitespace-nowrap text-xs" />
        </span>
        {misTiendas && (
          <div className="absolute right-2.5 top-2.5 z-10">
            <BotonMisTiendas
              tiendaId={t.id}
              nombre={t.nombre}
              inicial={misTiendas.favorita}
              conSesion={misTiendas.conSesion}
              soloIcono
              className="bg-white/95 shadow-tarjeta"
            />
          </div>
        )}
      </div>

      {/* Sin `relative` aquí: el enlace debe cubrir también la foto */}
      <div className="flex flex-1 flex-col px-1">
        <LogoComercio src={t.logo_url} icono={t.rubro_icono} className="relative -mt-8 ml-3 size-16" />
        <p className="mt-3 text-xs font-medium uppercase tracking-wide text-piedra-600">
          {t.rubro ?? "Comercio"}
          {t.zona && <span className="normal-case tracking-normal"> · {t.zona}</span>}
        </p>
        <h3 className="mt-1 font-sans text-lg font-semibold">
          <EnlaceTarjeta href={`/comercios/${t.slug}`}>{t.nombre}</EnlaceTarjeta>
        </h3>
        {t.aviso ? (
          <p className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-aviso-50 px-2.5 py-1.5 text-sm text-aviso-700">
            <Megaphone aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span className="line-clamp-2">{t.aviso}</span>
          </p>
        ) : (
          t.descripcion && <p className="mt-1 line-clamp-2 text-sm text-piedra-700">{t.descripcion}</p>
        )}
        <ul className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-4 text-sm text-piedra-700">
          <li className="flex items-center gap-1">
            <Package aria-hidden className="size-3.5 text-piedra-500" />
            {plural(t.productos_activos, "producto")}
            {t.productos_disponibles > 0 && (
              <span className="text-exito-700">· {t.productos_disponibles} disponibles</span>
            )}
          </li>
          <li>
            <Estrellas promedio={t.valoracion_promedio} total={t.valoraciones_total} />
          </li>
          {distancia && distanciaKm != null && (
            <li className="flex items-center gap-1 font-medium text-piedra-800">
              <Navigation aria-hidden className="size-3.5 text-lago-600" />
              {distancia} · {tiempoAPie(distanciaKm)}
            </li>
          )}
          {!distancia && !t.zona && (
            <li className="flex items-center gap-1">
              <MapPin aria-hidden className="size-3.5 text-piedra-500" /> Zona no registrada
            </li>
          )}
        </ul>
        <div className="mt-4 flex items-center justify-between border-t border-borde pt-3">
          <SignificanteTarjeta>Ver comercio</SignificanteTarjeta>
        </div>
      </div>
    </TarjetaEnlace>
  );
}
