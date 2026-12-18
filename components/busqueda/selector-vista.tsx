import Link from "next/link";
import { LayoutGrid, Map } from "lucide-react";
import { urlBusqueda, type FiltrosBusqueda } from "@/lib/busqueda";
import { cn } from "@/lib/utils";

/** Control segmentado Lista | Mapa: la vista vive en la URL (?vista=mapa). */
export function SelectorVista({ filtros }: { filtros: FiltrosBusqueda }) {
  const opciones = [
    { vista: "lista" as const, etiqueta: "Lista", Icono: LayoutGrid },
    { vista: "mapa" as const, etiqueta: "Mapa", Icono: Map },
  ];
  return (
    <nav aria-label="Forma de ver los resultados" className="inline-flex rounded-xl border border-piedra-300 bg-white p-1">
      {opciones.map(({ vista, etiqueta, Icono }) => {
        const activa = filtros.vista === vista;
        return (
          <Link
            key={vista}
            href={urlBusqueda(filtros, { vista, pag: 1 })}
            aria-current={activa ? "page" : undefined}
            scroll={false}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition",
              activa ? "bg-lago-700 text-white" : "text-piedra-700 hover:bg-piedra-100",
            )}
          >
            <Icono aria-hidden className="size-4" />
            {etiqueta}
          </Link>
        );
      })}
    </nav>
  );
}
