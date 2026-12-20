"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowUpRight, MapPinOff } from "lucide-react";
import type { TiendaResumen } from "@/lib/datos";
import { tiempoAPie, type Punto } from "@/lib/mapa";
import { cn, formatearDistancia, plural } from "@/lib/utils";
import { EstadoApertura } from "./estado-apertura";
import type { ComercioMapa } from "./mapa-comercios-leaflet";
import { PortadaComercio } from "./portada-comercio";

const Mapa = dynamic(() => import("./mapa-comercios-leaflet"), {
  ssr: false,
  loading: () => <div className="h-full w-full esqueleto" />,
});

type Comercio = TiendaResumen & { distancia: number | null };

/**
 * Vista Mapa del directorio: lista numerada a un lado y mapa al otro, sincronizados
 * (pasar el cursor resalta el marcador; tocar abre su ficha). La lista es la alternativa textual del mapa.
 */
export function MapaComercios({ comercios, usuario }: { comercios: Comercio[]; usuario: Punto | null }) {
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const [resaltado, setResaltado] = useState<string | null>(null);
  const lista = useRef<HTMLOListElement>(null);
  const cajaMapa = useRef<HTMLDivElement>(null);

  const enMapa: ComercioMapa[] = useMemo(
    () =>
      comercios
        .filter((c): c is Comercio & { lat: number; lng: number } => c.lat !== null && c.lng !== null)
        .map((c, i) => ({ ...c, n: i + 1 })),
    [comercios],
  );
  const sinUbicacion = comercios.filter((c) => c.lat === null || c.lng === null);

  function seleccionar(id: string | null, origen: "mapa" | "lista") {
    setSeleccionado(id);
    if (!id) return;
    const escritorio = window.matchMedia("(min-width: 1024px)").matches;
    if (origen === "mapa" && escritorio)
      lista.current?.querySelector(`[data-comercio="${id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    if (origen === "lista" && !escritorio) cajaMapa.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  if (enMapa.length === 0) {
    return (
      <div className="mt-4 flex flex-col items-center gap-3 rounded-tarjeta border border-dashed border-borde-fuerte bg-white px-6 py-10 text-center">
        <MapPinOff aria-hidden className="size-10 text-piedra-400" />
        <h2 className="text-lg font-semibold">Estos comercios no registraron su ubicación</h2>
        <p className="max-w-md text-piedra-700">Revisa la vista Lista para ver su zona y dirección.</p>
      </div>
    );
  }

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
      <div ref={cajaMapa} className="relative scroll-mt-20 lg:order-last lg:sticky lg:top-20 lg:self-start">
        <div className="h-[55vh] min-h-80 overflow-hidden rounded-tarjeta border border-borde lg:h-[calc(100vh-7rem)]">
          <Mapa
            comercios={enMapa}
            usuario={usuario}
            seleccionado={seleccionado}
            resaltado={resaltado}
            alSeleccionar={(id) => seleccionar(id, "mapa")}
          />
        </div>
        <p className="mt-1.5 text-xs text-piedra-600">
          El número de cada marcador coincide con la lista. Azul: abierto ahora · gris: cerrado o sin horario.
        </p>
      </div>

      <div>
        <h2 className="sr-only">Comercios en el mapa</h2>
        <ol ref={lista} className="grid border-t border-borde lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-1">
          {enMapa.map((c) => {
            const activo = c.id === seleccionado || c.id === resaltado;
            return (
              <li
                key={c.id}
                data-comercio={c.id}
                onPointerEnter={() => setResaltado(c.id)}
                onPointerLeave={() => setResaltado(null)}
                className={cn(
                  "flex min-w-0 gap-3 border-b border-borde px-2 py-3 interactivo motion-reduce:transition-none",
                  activo ? "bg-lago-50 shadow-[inset_3px_0_0_var(--color-lago-600)]" : "hover:bg-piedra-100/60",
                )}
              >
                <button
                  type="button"
                  onClick={() => seleccionar(c.id, "lista")}
                  aria-pressed={c.id === seleccionado}
                  className="flex min-w-0 flex-1 gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-lago-600 rounded-lg"
                >
                  <PortadaComercio
                    src={c.portada_url}
                    nombre={c.nombre}
                    icono={c.rubro_icono}
                    sizes="96px"
                    className="size-20 shrink-0 rounded-lg"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug">
                      <span className="mr-1 inline-grid size-6 place-items-center rounded-full bg-lago-700 text-xs font-bold text-white">
                        {c.n}
                      </span>
                      {c.nombre}
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-piedra-600">
                      {[c.rubro, c.zona].filter(Boolean).join(" · ")}
                    </span>
                    <EstadoApertura estado={c.apertura} compacto className="mt-0.5 text-xs" />
                    <span className="mt-0.5 block text-xs text-piedra-700">
                      {c.distancia !== null ? `${formatearDistancia(c.distancia)} · ${tiempoAPie(c.distancia)} · ` : ""}
                      {plural(c.productos_activos, "producto")}
                    </span>
                  </span>
                </button>
                <Link
                  href={`/comercios/${c.slug}`}
                  prefetch
                  className="grid size-11 shrink-0 place-items-center self-center rounded-full text-lago-700 hover:bg-lago-50"
                  aria-label={`Ver ${c.nombre}`}
                  title="Ver comercio"
                >
                  <ArrowUpRight aria-hidden className="size-5" />
                </Link>
              </li>
            );
          })}
        </ol>
        {sinUbicacion.length > 0 && (
          <div className="mt-4 rounded-tarjeta border border-dashed border-borde-fuerte bg-white p-3">
            <p className="text-sm font-medium text-piedra-800">
              {plural(sinUbicacion.length, "comercio sin ubicación", "comercios sin ubicación")} en el mapa
            </p>
            <ul className="mt-1 text-sm">
              {sinUbicacion.map((c) => (
                <li key={c.id}>
                  <Link href={`/comercios/${c.slug}`} className="text-lago-700 hover:underline">
                    {c.nombre}
                  </Link>
                  {c.zona && <span className="text-piedra-600"> · {c.zona}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
