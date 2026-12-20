"use client";

import { useRouter } from "next/navigation";
import { urlBusqueda, type FiltrosBusqueda } from "@/lib/busqueda";
import { ORDENES, type Orden } from "@/lib/taxonomia";
import { clasesInput } from "@/components/ui/campo";

export function SelectorOrden({ filtros }: { filtros: FiltrosBusqueda }) {
  const router = useRouter();
  const conUbicacion = filtros.lat !== null;
  return (
    <div className="flex items-center gap-2 max-sm:min-w-0 max-sm:flex-1">
      <label htmlFor="orden" className="hidden text-sm text-piedra-700 sm:block">
        Ordenar por
      </label>
      <select
        id="orden"
        value={filtros.orden}
        onChange={(e) => router.push(urlBusqueda(filtros, { orden: e.target.value as Orden, pag: 1 }))}
        className={clasesInput(false, "w-auto pr-8 text-sm max-sm:w-full max-sm:min-w-0")}
        aria-label="Ordenar resultados"
      >
        {(Object.keys(ORDENES) as Orden[])
          .filter((o) => o !== "cercania" || conUbicacion)
          .map((o) => (
            <option key={o} value={o}>
              {ORDENES[o]}
            </option>
          ))}
      </select>
    </div>
  );
}
