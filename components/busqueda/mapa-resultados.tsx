"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowUpDown, Footprints, LayoutGrid, LocateFixed, MapPinOff, Store } from "lucide-react";
import { InsigniaOferta } from "@/components/producto/precio-producto";
import { InsigniaDisponibilidad } from "@/components/producto/insignia-disponibilidad";
import { EstadoApertura } from "@/components/tienda/estado-apertura";
import { clasesBoton } from "@/components/ui/boton";
import { Estrellas } from "@/components/valoraciones/estrellas";
import { MAX_MAPA, urlBusqueda, type FiltrosBusqueda } from "@/lib/busqueda";
import type { TiendaEnMapa } from "@/lib/datos";
import { distanciaKm, precioCorto, tiempoAPie, type Punto } from "@/lib/mapa";
import { cn, formatearDistancia, formatearPrecio, plural } from "@/lib/utils";
import type { TiendaMapa } from "./mapa-resultados-leaflet";

const Mapa = dynamic(() => import("./mapa-resultados-leaflet"), {
  ssr: false,
  loading: () => <div className="h-full w-full esqueleto" />,
});

type Props = {
  filtros: FiltrosBusqueda;
  conUbicacion: TiendaEnMapa[];
  sinUbicacion: TiendaEnMapa[];
  total: number;
  mostrados: number;
};

/**
 * Vista de mapa (wayfinding): cada comercio es un marcador con su precio más bajo.
 * La lista es la alternativa textual equivalente y está sincronizada con el mapa.
 */
export function MapaResultados({ filtros: f, conUbicacion, sinUbicacion, total, mostrados }: Props) {
  const [usuario, setUsuario] = useState<Punto | null>(
    f.lat !== null && f.lng !== null ? { lat: f.lat, lng: f.lng } : null,
  );
  const [estadoGeo, setEstadoGeo] = useState<"inactivo" | "buscando" | "error">("inactivo");
  const [seleccionada, setSeleccionada] = useState<string | null>(null);
  const [resaltada, setResaltada] = useState<string | null>(null);
  const cajaMapa = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLOListElement>(null);

  // Distancia: la del servidor si la búsqueda tenía ubicación; si no, calculada en el navegador
  const tiendas: TiendaMapa[] = useMemo(
    () =>
      conUbicacion.map((t) => ({
        ...t,
        lat: t.lat!,
        lng: t.lng!,
        distancia: t.distancia_km ?? (usuario ? distanciaKm(usuario, { lat: t.lat!, lng: t.lng! }) : null),
      })),
    [conUbicacion, usuario],
  );

  function ubicarme() {
    if (!navigator.geolocation) return setEstadoGeo("error");
    setEstadoGeo("buscando");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUsuario({
          lat: +pos.coords.latitude.toFixed(5),
          lng: +pos.coords.longitude.toFixed(5),
        });
        setEstadoGeo("inactivo");
      },
      () => setEstadoGeo("error"),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 120_000 },
    );
  }

  function seleccionar(id: string | null, origen: "mapa" | "lista") {
    setSeleccionada(id);
    if (!id) return;
    if (origen === "mapa") {
      // En escritorio la lista tiene su propio scroll: llevar el comercio a la vista
      if (window.matchMedia("(min-width: 1024px)").matches) {
        lista.current?.querySelector(`[data-tienda="${id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    } else if (!window.matchMedia("(min-width: 1024px)").matches) {
      // En móvil el mapa está arriba: subir para ver el marcador abierto
      cajaMapa.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }

  const sinMapa = conUbicacion.length === 0;
  const ubicacionSoloLocal = usuario && f.lat === null;

  return (
    <div>
      {mostrados < total && (
        <p className="mb-3 text-sm text-piedra-700">
          El mapa muestra los {MAX_MAPA} primeros resultados. Usa los filtros para acotar la búsqueda.
        </p>
      )}

      {sinMapa ? (
        // Caso límite: ningun comercio del resultado registró coordenadas
        <div className="flex flex-col items-center gap-3 rounded-tarjeta border border-dashed border-borde-fuerte bg-white px-6 py-10 text-center">
          <MapPinOff aria-hidden className="size-10 text-piedra-400" />
          <h2 className="text-lg font-semibold">Estos comercios no registraron su ubicación</h2>
          <p className="max-w-md text-piedra-700">
            No podemos ubicarlas en el mapa, pero sus productos están en la lista con su zona y dirección.
          </p>
          <Link href={urlBusqueda(f, { vista: "lista" })} className={clasesBoton("primario", "md")}>
            <LayoutGrid /> Ver en lista
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div ref={cajaMapa} className="relative scroll-mt-20 lg:sticky lg:top-20 lg:self-start">
            <div className="h-[55vh] min-h-80 overflow-hidden rounded-tarjeta border border-borde lg:h-[calc(100vh-7rem)]">
              <Mapa
                tiendas={tiendas}
                usuario={usuario}
                radioKm={f.radio}
                seleccionada={seleccionada}
                resaltada={resaltada}
                alSeleccionar={(id) => seleccionar(id, "mapa")}
              />
            </div>
            <div className="pointer-events-none absolute inset-x-2 top-2 z-[500] flex flex-col items-end gap-2">
              {!usuario && (
                <button
                  type="button"
                  onClick={ubicarme}
                  disabled={estadoGeo === "buscando"}
                  className={cn(clasesBoton("secundario", "sm"), "pointer-events-auto shadow-elevada")}
                >
                  <LocateFixed /> {estadoGeo === "buscando" ? "Ubicándote…" : "Mostrar mi ubicación"}
                </button>
              )}
              {ubicacionSoloLocal && f.orden !== "cercania" && (
                <Link
                  href={urlBusqueda(f, {
                    lat: usuario.lat,
                    lng: usuario.lng,
                    orden: "cercania",
                  })}
                  className={cn(clasesBoton("primario", "sm"), "pointer-events-auto shadow-elevada")}
                >
                  <ArrowUpDown /> Ordenar por cercanía
                </Link>
              )}
              {estadoGeo === "error" && (
                <p
                  role="alert"
                  className="pointer-events-auto rounded-lg bg-white px-3 py-2 text-sm text-error-700 shadow-elevada"
                >
                  No pudimos obtener tu ubicación. Revisa el permiso del navegador.
                </p>
              )}
            </div>
            <Leyenda conUsuario={!!usuario} />
          </div>

          <ListaTiendas
            refLista={lista}
            tiendas={tiendas}
            seleccionada={seleccionada}
            alResaltar={setResaltada}
            alSeleccionar={(id) => seleccionar(id, "lista")}
          />
        </div>
      )}

      {sinUbicacion.length > 0 && (
        <section aria-labelledby="t-sin-ubicacion" className="mt-6">
          <h2 id="t-sin-ubicacion" className="flex items-center gap-2 text-base font-semibold">
            <MapPinOff aria-hidden className="size-4 text-piedra-500" />
            {plural(sinUbicacion.length, "comercio sin ubicación", "comercios sin ubicación")} en el mapa
          </h2>
          <ul className="mt-2 grid border-t border-borde sm:grid-cols-2 sm:gap-x-6">
            {sinUbicacion.map((t) => (
              <li key={t.id} className="border-b border-borde py-3">
                <Link href={`/comercios/${t.slug}`} className="font-semibold text-lago-700 hover:underline">
                  {t.nombre}
                </Link>
                <p className="text-sm text-piedra-700">
                  {t.zona ?? "Zona no indicada"} · desde {formatearPrecio(t.desde)} ·{" "}
                  {plural(t.productos.length, "producto")}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Leyenda({ conUsuario }: { conUsuario: boolean }) {
  return (
    <ul aria-label="Leyenda del mapa" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-piedra-700">
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-3 w-5 rounded-full bg-lago-700" /> Disponible
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-3 w-5 rounded-full bg-aviso-600" /> Solo por confirmar
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-3 w-5 rounded-full bg-piedra-500" /> Agotado
      </li>
      {conUsuario && (
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-3 rounded-full bg-[#2563eb] ring-2 ring-white" /> Tú
        </li>
      )}
      <li>El precio es el más bajo de cada comercio.</li>
    </ul>
  );
}

function ListaTiendas({
  refLista,
  tiendas,
  seleccionada,
  alResaltar,
  alSeleccionar,
}: {
  refLista: React.RefObject<HTMLOListElement | null>;
  tiendas: TiendaMapa[];
  seleccionada: string | null;
  alResaltar: (id: string | null) => void;
  alSeleccionar: (id: string) => void;
}) {
  return (
    <section aria-labelledby="t-lista-mapa" className="min-w-0">
      <h2 id="t-lista-mapa" className="sr-only">
        Comercios en el mapa
      </h2>
      <ol
        ref={refLista}
        className="flex flex-col border-t border-borde lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-1"
        onMouseLeave={() => alResaltar(null)}
      >
        {tiendas.map((t) => {
          const activa = t.id === seleccionada;
          return (
            <li
              key={t.id}
              data-tienda={t.id}
              onMouseEnter={() => alResaltar(t.id)}
              className={cn(
                "border-b border-borde px-2 py-3 interactivo",
                activa ? "bg-lago-50 shadow-[inset_3px_0_0_var(--color-lago-600)]" : "hover:bg-piedra-100/60",
              )}
            >
              <button
                type="button"
                onClick={() => alSeleccionar(t.id)}
                onFocus={() => alResaltar(t.id)}
                onBlur={() => alResaltar(null)}
                aria-pressed={activa}
                className="flex w-full items-start justify-between gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-lago-600"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 font-semibold text-piedra-900">
                    <Store aria-hidden className="size-4 shrink-0 text-piedra-500" />
                    <span className="truncate">{t.nombre}</span>
                  </span>
                  <span className="mt-0.5 block text-sm text-piedra-700">{t.zona ?? "Zona no indicada"}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-semibold text-piedra-900">desde {precioCorto(t.desde)}</span>
                  <span className="block text-xs text-piedra-600">{plural(t.productos.length, "producto")}</span>
                </span>
                <span className="sr-only">Ver en el mapa</span>
              </button>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <EstadoApertura estado={t.apertura} compacto />
                <Estrellas promedio={t.valoracion_promedio} total={t.valoraciones_total} />
                {t.distancia !== null && (
                  <span className="inline-flex items-center gap-1 text-piedra-700">
                    <Footprints aria-hidden className="size-4" />
                    {formatearDistancia(t.distancia)} · {tiempoAPie(t.distancia)}
                  </span>
                )}
              </div>

              <ul className="mt-2 divide-y divide-piedra-100 border-t border-piedra-100">
                {t.productos.slice(0, 3).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                    <Link href={`/producto/${p.id}`} className="min-w-0 truncate text-lago-700 hover:underline">
                      {p.nombre}
                    </Link>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="font-medium">{formatearPrecio(p.precio)}</span>
                      {p.descuento !== null && <InsigniaOferta descuento={p.descuento} />}
                      <InsigniaDisponibilidad estado={p.disponibilidad} className="px-2 py-0.5" />
                    </span>
                  </li>
                ))}
              </ul>
              {t.productos.length > 3 && (
                <Link
                  href={`/comercios/${t.slug}#catalogo`}
                  className="mt-1 inline-block text-sm font-medium text-lago-700 hover:underline"
                >
                  y {t.productos.length - 3} más en el comercio
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
