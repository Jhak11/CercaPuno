import type { Metadata } from "next";
import { Suspense } from "react";
import { MapPin, MapPinOff } from "lucide-react";
import { EditorZona, EliminarZona } from "@/components/admin/taxonomia";
import { TituloAdmin } from "@/components/admin/varios";
import { Esqueleto } from "@/components/ui/varios";
import { listarZonasAdmin } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";
import { enlaceMapa } from "@/lib/utils";
import { PestanasTaxonomia } from "../pestanas";

export const metadata: Metadata = { title: "Zonas · CercaPuno Admin" };

export default function PaginaZonas() {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Lista />
    </Suspense>
  );
}

async function Lista() {
  const s = await exigirAdmin("/admin/taxonomia/zonas");
  const zonas = await listarZonasAdmin(s.id);

  return (
    <>
      <TituloAdmin titulo="Taxonomía" descripcion="Zonas de Puno que usan los filtros, los comercios y los pedidos.">
        <EditorZona />
      </TituloAdmin>
      <PestanasTaxonomia activa="zonas" />
      <ul className="divide-y divide-borde rounded-tarjeta border border-borde bg-white animar-entrada shadow-tarjeta overflow-hidden">
        {zonas.map((z) => (
          <li key={z.id} className="flex items-center gap-3 p-3 pr-2 interactivo hover:bg-piedra-50/70">
            {z.lat !== null && z.lng !== null ? (
              <a
                href={enlaceMapa(z.lat, z.lng)}
                target="_blank"
                rel="noreferrer"
                aria-label={`Ver ${z.nombre} en el mapa`}
                className="grid size-9 shrink-0 place-items-center rounded-lg bg-lago-50 text-lago-700 hover:bg-lago-100"
              >
                <MapPin aria-hidden className="size-4.5" />
              </a>
            ) : (
              <span
                className="grid size-9 shrink-0 place-items-center rounded-lg bg-piedra-100 text-piedra-500"
                title="Sin coordenadas"
              >
                <MapPinOff aria-hidden className="size-4.5" />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{z.nombre}</span>
              <span className="block truncate text-xs text-piedra-600">
                {z.slug} · {z.tiendas} comercios · {z.solicitudes} solicitudes
                {z.lat === null ? " · sin coordenadas" : ""}
              </span>
            </span>
            <EditorZona zona={z} />
            <EliminarZona zona={z} todas={zonas} />
          </li>
        ))}
      </ul>
    </>
  );
}
