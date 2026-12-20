import type { Metadata } from "next";
import { Suspense } from "react";
import { CornerDownRight } from "lucide-react";
import { EditorCategoria, EliminarCategoria } from "@/components/admin/taxonomia";
import { TituloAdmin } from "@/components/admin/varios";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { Esqueleto } from "@/components/ui/varios";
import { listarCategoriasAdmin } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";
import { cn } from "@/lib/utils";
import { PestanasTaxonomia } from "../pestanas";

export const metadata: Metadata = { title: "Categorías · CercaPuno Admin" };

export default function PaginaCategorias() {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Lista />
    </Suspense>
  );
}

async function Lista() {
  const s = await exigirAdmin("/admin/taxonomia/categorias");
  const todas = await listarCategoriasAdmin(s.id);
  const padres = todas.filter((c) => c.padre_id === null);

  return (
    <>
      <TituloAdmin
        titulo="Taxonomía"
        descripcion="El vocabulario controlado de CercaPuno: la misma cosa se llama igual en toda la app. Nombra las categorías como las buscan los compradores."
      >
        <EditorCategoria padres={padres} />
      </TituloAdmin>
      <PestanasTaxonomia activa="categorias" />
      <ul className="divide-y divide-borde rounded-tarjeta border border-borde bg-white animar-entrada shadow-tarjeta overflow-hidden">
        {todas.map((c) => {
          const hija = c.padre_id !== null;
          return (
            <li key={c.id} className={cn("flex items-center gap-3 p-3 pr-2", hija && "pl-8 sm:pl-12")}>
              {hija && <CornerDownRight aria-hidden className="size-4 shrink-0 text-piedra-400" />}
              <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-piedra-100 text-piedra-700">
                {c.imagen_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.imagen_url} alt="" className="absolute inset-0 size-full object-cover" />
                ) : (
                  <IconoCategoria nombre={c.icono} className="size-4.5" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate", hija ? "font-medium" : "font-semibold")}>{c.nombre}</span>
                <span className="block truncate text-xs text-piedra-600">
                  {c.slug}
                  {!hija && !c.imagen_url ? " · sin imagen en el inicio" : ""} · {c.productos} productos ·{" "}
                  {c.solicitudes} solicitudes
                  {c.tiendas ? ` · rubro de ${c.tiendas} comercios` : ""}
                </span>
              </span>
              <EditorCategoria categoria={c} padres={padres} />
              <EliminarCategoria categoria={c} todas={todas} />
            </li>
          );
        })}
      </ul>
    </>
  );
}
