"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { LayoutGrid, LoaderCircle, LocateFixed, Map, Search, X } from "lucide-react";
import { clasesInput } from "@/components/ui/campo";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import {
  hayFiltrosComercios,
  ORDENES,
  urlComercios,
  type FiltrosComercios,
  type OrdenComercios,
} from "@/lib/comercios";
import { cn } from "@/lib/utils";

/** Descarga Leaflet antes de que se pida la vista Mapa. */
const precargarMapa = () => void import("./mapa-comercios-leaflet");

type Opcion = { id: number; nombre: string; icono?: string | null };

/**
 * Filtros instantáneos: cada cambio actualiza la URL (sin botón "Filtrar"), igual que en /buscar.
 * El rubro se elige solo con chips (una única forma, con ícono para reconocerlo de un vistazo).
 */
export function FiltrosComercios({
  filtros: f,
  rubros,
  zonas,
}: {
  filtros: FiltrosComercios;
  rubros: Opcion[];
  zonas: Opcion[];
}) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [texto, setTexto] = useState(f.q);
  const [geo, setGeo] = useState<"" | "buscando" | "error">("");
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);

  const ir = (cambios: Partial<FiltrosComercios>) =>
    iniciar(() => router.replace(urlComercios(f, cambios), { scroll: false }));

  useEffect(() => {
    if (f.vista === "mapa") return;
    const id = "requestIdleCallback" in window ? requestIdleCallback(precargarMapa) : setTimeout(precargarMapa, 1500);
    return () => ("cancelIdleCallback" in window ? cancelIdleCallback(id as number) : clearTimeout(id));
  }, [f.vista]);

  function escribir(v: string) {
    setTexto(v);
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => ir({ q: v.trim().slice(0, 60) }), 350);
  }

  function cercaDeMi() {
    if (!navigator.geolocation) return setGeo("error");
    setGeo("buscando");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setGeo("");
        ir({
          lat: +p.coords.latitude.toFixed(5),
          lng: +p.coords.longitude.toFixed(5),
          orden: "cerca",
        });
      },
      () => setGeo("error"),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 120_000 },
    );
  }

  const conPunto = f.lat !== null;
  const chip =
    "inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-medium interactivo motion-reduce:transition-none";

  return (
    <div className="mt-6 space-y-4">
      {/* Rubros: chips con ícono, desplazables en móvil */}
      <nav aria-label="Rubros" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex gap-2 pb-1">
          {[{ id: 0, nombre: "Todos", icono: "store" }, ...rubros].map((r) => {
            const activo = (f.rubro ?? 0) === r.id;
            return (
              <li key={r.id}>
                <Link
                  href={urlComercios(f, { rubro: r.id || null })}
                  scroll={false}
                  replace
                  aria-current={activo ? "true" : undefined}
                  className={cn(
                    chip,
                    activo
                      ? "border-lago-700 bg-lago-700 text-white"
                      : "border-borde-fuerte bg-white text-piedra-800 hover:border-lago-400",
                  )}
                >
                  <IconoCategoria nombre={r.icono ?? null} className="size-4" />
                  {r.nombre}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <label htmlFor="c-q" className="mb-1 block text-sm font-medium text-piedra-800">
            Buscar comercio
          </label>
          <div className="relative">
            <Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-piedra-500" />
            <input
              id="c-q"
              type="search"
              value={texto}
              onChange={(e) => escribir(e.target.value)}
              placeholder="Nombre o lo que vende"
              className={clasesInput(false, "pl-9 pr-11 [&::-webkit-search-cancel-button]:hidden")}
            />
            {texto && (
              <button
                type="button"
                onClick={() => {
                  clearTimeout(temporizador.current);
                  setTexto("");
                  ir({ q: "" });
                }}
                aria-label="Borrar búsqueda"
                className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-piedra-500 hover:bg-piedra-100 hover:text-piedra-800"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>
        </div>
        <div className="w-[calc(50%-0.375rem)] sm:w-48">
          <label htmlFor="c-zona" className="mb-1 block text-sm font-medium text-piedra-800">
            Zona
          </label>
          <select
            id="c-zona"
            value={f.zona ?? ""}
            onChange={(e) => ir({ zona: e.target.value ? Number(e.target.value) : null })}
            className={clasesInput(false)}
          >
            <option value="">Todas las zonas</option>
            {zonas.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="w-[calc(50%-0.375rem)] sm:w-48">
          <label htmlFor="c-orden" className="mb-1 block text-sm font-medium text-piedra-800">
            Ordenar por
          </label>
          <select
            id="c-orden"
            value={f.orden}
            onChange={(e) => {
              const orden = e.target.value as OrdenComercios;
              if (orden === "cerca" && !conPunto) cercaDeMi();
              else ir({ orden });
            }}
            className={clasesInput(false)}
          >
            {(Object.keys(ORDENES) as OrdenComercios[]).map((o) => (
              <option key={o} value={o}>
                {ORDENES[o]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          aria-pressed={f.abierto}
          onClick={() => ir({ abierto: !f.abierto })}
          className={cn(
            chip,
            "h-11",
            f.abierto
              ? "border-exito-700 bg-exito-50 text-exito-700"
              : "border-borde-fuerte bg-white text-piedra-800 hover:border-lago-400",
          )}
        >
          <span aria-hidden className="size-2 rounded-full bg-exito-700" /> Abierto ahora
        </button>
        <button
          type="button"
          onClick={
            conPunto
              ? () =>
                  ir({
                    lat: null,
                    lng: null,
                    orden: f.orden === "cerca" ? "relevancia" : f.orden,
                  })
              : cercaDeMi
          }
          disabled={geo === "buscando"}
          aria-label={conPunto ? "Usando tu ubicación. Toca para dejar de usarla" : undefined}
          className={cn(
            chip,
            "h-11",
            conPunto
              ? "border-lago-700 bg-lago-50 text-lago-800"
              : "border-borde-fuerte bg-white text-piedra-800 hover:border-lago-400",
          )}
        >
          {geo === "buscando" ? (
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
          ) : (
            <LocateFixed aria-hidden className="size-4" />
          )}
          {conPunto ? "Usando tu ubicación" : geo === "buscando" ? "Ubicándote…" : "Cerca de mí"}
          {conPunto && <X aria-hidden className="size-4" />}
        </button>
      </div>
      {geo === "error" && (
        <p role="alert" className="text-sm text-error-700">
          No pudimos obtener tu ubicación. Revisa el permiso del navegador o elige una zona.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borde pt-4">
        <div className="flex items-center gap-3 text-sm">
          {hayFiltrosComercios(f) && (
            <Link
              href={urlComercios(f, {
                q: "",
                rubro: null,
                zona: null,
                abierto: false,
              })}
              onClick={() => setTexto("")}
              scroll={false}
              replace
              className="font-medium text-lago-700 hover:underline"
            >
              Limpiar filtros
            </Link>
          )}
          {pendiente && (
            <span
              role="status"
              data-actualizando
              className="animar-pop inline-flex items-center gap-1.5 text-piedra-600"
            >
              <LoaderCircle aria-hidden className="size-4 animate-spin" /> Actualizando…
            </span>
          )}
        </div>
        <nav
          aria-label="Forma de ver los comercios"
          className="inline-flex rounded-xl border border-borde-fuerte bg-white p-1"
        >
          {(
            [
              { vista: "lista", etiqueta: "Lista", Icono: LayoutGrid },
              { vista: "mapa", etiqueta: "Mapa", Icono: Map },
            ] as const
          ).map(({ vista, etiqueta, Icono }) => {
            const activa = f.vista === vista;
            return (
              <Link
                key={vista}
                href={urlComercios(f, { vista })}
                prefetch
                replace
                scroll={false}
                aria-current={activa ? "page" : undefined}
                onPointerEnter={vista === "mapa" ? precargarMapa : undefined}
                onFocus={vista === "mapa" ? precargarMapa : undefined}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium interactivo",
                  activa ? "bg-lago-700 text-white" : "text-piedra-700 hover:bg-piedra-100",
                )}
              >
                <Icono aria-hidden className="size-4" />
                {etiqueta}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
