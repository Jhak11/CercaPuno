import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Clock, Package, Star, Store } from "lucide-react";
import {
  BarraFiltros,
  InsigniaEstado,
  InsigniaReportes,
  SelectFiltro,
  TituloAdmin,
  hrefCon,
  leerPagina,
  leerTexto,
} from "@/components/admin/varios";
import { Paginacion } from "@/components/ui/paginacion";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { listarTiendasAdmin } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";

export const metadata: Metadata = { title: "Comercios · CercaPuno Admin" };

const id = (v: string | undefined) => (v && /^\d+$/.test(v) ? Number(v) : null);

export default function PaginaTiendas({ searchParams }: PageProps<"/admin/tiendas">) {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Lista searchParams={searchParams} />
    </Suspense>
  );
}

async function Lista({ searchParams }: { searchParams: PageProps<"/admin/tiendas">["searchParams"] }) {
  const [s, sp, zonas, categorias] = await Promise.all([
    exigirAdmin("/admin/tiendas"),
    searchParams,
    obtenerZonas(),
    obtenerCategorias(),
  ]);
  const q = leerTexto(sp.q);
  const zona = id(leerTexto(sp.zona));
  const rubro = id(leerTexto(sp.rubro));
  const estadoTxt = leerTexto(sp.estado);
  const estado = estadoTxt === "activa" || estadoTxt === "suspendida" ? estadoTxt : null;
  const pagina = leerPagina(sp.pagina);
  const r = await listarTiendasAdmin(s.id, { q, zona, rubro, estado, pagina });

  return (
    <>
      <TituloAdmin
        titulo="Comercios"
        descripcion="Primero las que tienen reportes pendientes. La frescura indica cuántos productos llevan más de 15 días sin actualizar."
      />
      <BarraFiltros
        accion="/admin/tiendas"
        q={q}
        placeholder="Comercio o dueño"
        hayFiltros={!!(q || zona || rubro || estado)}
      >
        <SelectFiltro
          name="rubro"
          etiqueta="Rubro"
          valor={rubro ? String(rubro) : null}
          opciones={categorias.map((c) => [String(c.id), c.nombre])}
        />
        <SelectFiltro
          name="zona"
          etiqueta="Zona"
          valor={zona ? String(zona) : null}
          opciones={zonas.map((z) => [String(z.id), z.nombre])}
          todos="Todas"
        />
        <SelectFiltro
          name="estado"
          etiqueta="Estado"
          valor={estado}
          opciones={[
            ["activa", "Activa"],
            ["suspendida", "Suspendida"],
          ]}
        />
      </BarraFiltros>

      {r.filas.length === 0 ? (
        <EstadoVacio icono={<Store />} titulo="No hay comercios con esos filtros" />
      ) : (
        <ul className="divide-y divide-borde rounded-tarjeta border border-borde bg-white animar-entrada shadow-tarjeta overflow-hidden">
          {r.filas.map((t) => (
            <li key={t.id}>
              <Link
                href={`/admin/tiendas/${t.id}`}
                className="group flex items-center gap-3 p-4 interactivo hover:bg-piedra-50"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{t.nombre}</span>
                    <InsigniaEstado estado={t.suspendida_en ? "suspendida" : "activa"} />
                    <InsigniaReportes n={t.reportes_pendientes} />
                  </span>
                  <span className="block text-sm text-piedra-600">
                    {t.dueno} · {t.rubro ?? "Sin rubro"} · {t.zona ?? "Sin zona"}
                  </span>
                  <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-piedra-600">
                    <span className="inline-flex items-center gap-1">
                      <Package aria-hidden className="size-3.5" /> {t.productos} publicados
                    </span>
                    {t.desactualizados > 0 && (
                      <span className="inline-flex items-center gap-1 font-medium text-aviso-700">
                        <Clock aria-hidden className="size-3.5" /> {t.desactualizados} sin actualizar
                      </span>
                    )}
                    {t.valoracion_promedio !== null && (
                      <span className="inline-flex items-center gap-1">
                        <Star aria-hidden className="size-3.5" /> {t.valoracion_promedio} ({t.valoraciones_total})
                      </span>
                    )}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="size-4 shrink-0 text-piedra-500 interactivo group-hover:translate-x-0.5 group-hover:text-lago-700"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Paginacion
        pagina={pagina}
        paginas={r.paginas}
        href={(p) => hrefCon("/admin/tiendas", { q, zona, rubro, estado, pagina: p })}
      />
    </>
  );
}
