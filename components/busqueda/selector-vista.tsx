"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LayoutGrid, Map } from "lucide-react";
import { urlBusqueda, type FiltrosBusqueda } from "@/lib/busqueda";
import { cn } from "@/lib/utils";

/** Descarga el código del mapa (Leaflet) antes de que se pida la vista Mapa. */
const precargarMapa = () => void import("./mapa-resultados-leaflet");

/** Control segmentado Lista | Mapa: la vista vive en la URL (?vista=mapa). */
export function SelectorVista({ filtros }: { filtros: FiltrosBusqueda }) {
  // En reposo, para que el cambio a Mapa no espere la descarga (también en táctil, sin hover).
  useEffect(() => {
    if (filtros.vista === "mapa") return;
    const id = "requestIdleCallback" in window ? requestIdleCallback(precargarMapa) : setTimeout(precargarMapa, 1500);
    return () => ("cancelIdleCallback" in window ? cancelIdleCallback(id as number) : clearTimeout(id));
  }, [filtros.vista]);

  const opciones = [
    { vista: "lista" as const, etiqueta: "Lista", Icono: LayoutGrid },
    { vista: "mapa" as const, etiqueta: "Mapa", Icono: Map },
  ];
  return (
    <nav
      aria-label="Forma de ver los resultados"
      className="inline-flex rounded-xl border border-borde-fuerte bg-white p-1"
    >
      {opciones.map(({ vista, etiqueta, Icono }) => {
        const activa = filtros.vista === vista;
        return (
          <Link
            key={vista}
            href={urlBusqueda(filtros, { vista, pag: 1 })}
            prefetch
            aria-current={activa ? "page" : undefined}
            scroll={false}
            onPointerEnter={vista === "mapa" ? precargarMapa : undefined}
            onFocus={vista === "mapa" ? precargarMapa : undefined}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium interactivo",
              activa ? "bg-lago-700 text-white" : "text-piedra-700 hover:bg-piedra-100",
            )}
          >
            <Icono aria-hidden className="size-4" />
            {/* En pantallas angostas, solo el ícono: la barra fija de /buscar cabe en una fila */}
            <span className="max-[479px]:sr-only">{etiqueta}</span>
          </Link>
        );
      })}
    </nav>
  );
}
