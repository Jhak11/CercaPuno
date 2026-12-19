import type { Metadata } from "next";
import Link from "next/link";
import { Paginacion } from "@/components/ui/paginacion";
import { Suspense } from "react";
import { Megaphone, SearchX, X } from "lucide-react";
import { BotonFiltrosMovil, PanelFiltros } from "@/components/busqueda/panel-filtros";
import { SelectorOrden } from "@/components/busqueda/selector-orden";
import { SelectorVista } from "@/components/busqueda/selector-vista";
import { MapaResultados } from "@/components/busqueda/mapa-resultados";
import { RejillaProductos, TarjetaProducto } from "@/components/producto/tarjeta-producto";
import { clasesBoton } from "@/components/ui/boton";
import { RejillaEsqueleto } from "@/components/ui/esqueletos";
import { Esqueleto, EstadoVacio, MigasDePan } from "@/components/ui/varios";
import { POR_PAGINA, leerFiltros, urlBusqueda, type FiltrosBusqueda } from "@/lib/busqueda";
import { buscarProductos, obtenerCategorias, resultadosEnMapa, obtenerZonas, type CategoriaConHijas, type Zona } from "@/lib/datos";
import { DISPONIBILIDAD } from "@/lib/taxonomia";
import { cn, plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Buscar productos" };

export default function PaginaBuscar({ searchParams }: PageProps<"/buscar">) {
  return (
    <div className="contenedor py-6">
      <MigasDePan migas={[{ etiqueta: "Inicio", href: "/" }, { etiqueta: "Buscar" }]} className="mb-4" />
      <Suspense fallback={<CargandoResultados />}>
        <Resultados searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Resultados({ searchParams }: { searchParams: PageProps<"/buscar">["searchParams"] }) {
  const f = leerFiltros(await searchParams);
  const enMapa = f.vista === "mapa";
  const [categorias, zonas, resultados] = await Promise.all([
    obtenerCategorias(),
    obtenerZonas(),
    enMapa ? resultadosEnMapa(f) : buscarProductos(f),
  ]);
  const total = resultados.total;

  const chips = chipsActivos(f, categorias, zonas);
  const categoria = nombreCategoria(f.cat, categorias);
  const titulo = f.q ? `Resultados para “${f.q}”` : (categoria ?? "Todos los productos");
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const propsFiltros = { filtros: f, categorias, zonas, total };
  const urlSolicitud = `/solicitudes/nueva${f.q ? `?nombre=${encodeURIComponent(f.q)}` : ""}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      <PanelFiltros {...propsFiltros} />

      <section aria-labelledby="titulo-resultados" className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 id="titulo-resultados" className="text-2xl font-semibold sm:text-3xl">
              {titulo}
            </h1>
            {/* Visibilidad del estado del sistema: cuántos resultados hay */}
            <p className="mt-1 text-piedra-700" aria-live="polite">
              {total === 0 ? "Sin resultados" : plural(total, "producto encontrado", "productos encontrados")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <BotonFiltrosMovil {...propsFiltros} activos={chips.length} />
            {total > 0 && <SelectorOrden filtros={f} />}
            <SelectorVista filtros={f} />
          </div>
        </div>

        {chips.length > 0 && (
          <ul aria-label="Filtros aplicados" className="mt-4 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <li key={c.clave}>
                <Link
                  href={c.quitar}
                  className="inline-flex items-center gap-1.5 rounded-full border border-lago-200 bg-lago-50 py-1.5 pl-3 pr-2 text-sm font-medium text-lago-900 hover:border-lago-400"
                  aria-label={`Quitar filtro ${c.etiqueta}`}
                >
                  {c.etiqueta}
                  <X aria-hidden className="size-3.5" />
                </Link>
              </li>
            ))}
            <li>
              <Link href={urlBusqueda({ q: f.q, vista: f.vista })} className="px-2 text-sm font-medium text-lago-700 hover:underline">
                Limpiar filtros
              </Link>
            </li>
          </ul>
        )}

        <div className="mt-6">
          {total === 0 ? (
            // Estado vacío = puente hacia la búsqueda inversa
            <EstadoVacio
              icono={<SearchX />}
              titulo={f.q ? `No encontramos “${f.q}” en los comercios` : "No hay productos con estos filtros"}
              acciones={
                <>
                  <Link href={urlSolicitud} className={clasesBoton("acento", "lg", "h-auto min-h-12 whitespace-normal py-2 text-center")}>
                    <Megaphone /> Pedir este producto a los comercios
                  </Link>
                  {chips.length > 0 && (
                    <Link href={urlBusqueda({ q: f.q, vista: f.vista })} className={clasesBoton("secundario", "lg")}>
                      Quitar filtros
                    </Link>
                  )}
                </>
              }
            >
              <p>
                Publica una solicitud y los comercios de Puno que lo tengan te responderán con su precio.
                {chips.length > 0 && " También puedes probar quitando algunos filtros."}
              </p>
              {f.q && <p className="mt-2 text-sm text-piedra-600">Consejo: prueba con una palabra más general, por ejemplo “cargador” en vez de “cargador Lenovo 65W”.</p>}
            </EstadoVacio>
          ) : (
            <>
              {"conUbicacion" in resultados ? (
                <MapaResultados
                  filtros={f}
                  conUbicacion={resultados.conUbicacion}
                  sinUbicacion={resultados.sinUbicacion}
                  total={resultados.total}
                  mostrados={resultados.mostrados}
                />
              ) : (
                <>
                  <RejillaProductos>
                    {resultados.productos.map((p) => (
                      <TarjetaProducto key={p.id} producto={p} />
                    ))}
                  </RejillaProductos>

                  <Paginacion pagina={f.pag} paginas={paginas} href={(p) => urlBusqueda(f, { pag: p })} />
                </>
              )}

              <aside className="mt-10 flex flex-col items-start gap-4 rounded-tarjeta border border-adobe-100 bg-adobe-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-piedra-800">
                  <strong className="font-semibold">¿No es lo que buscas?</strong> Pídelo y deja que los comercios te encuentren.
                </p>
                <Link href={urlSolicitud} className={clasesBoton("acento", "md")}>
                  <Megaphone /> Pedir un producto
                </Link>
              </aside>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function nombreCategoria(id: number | null, categorias: CategoriaConHijas[]) {
  if (id === null) return null;
  for (const c of categorias) {
    if (c.id === id) return c.nombre;
    const h = c.hijas.find((x) => x.id === id);
    if (h) return h.nombre;
  }
  return null;
}

function chipsActivos(f: FiltrosBusqueda, categorias: CategoriaConHijas[], zonas: Zona[]) {
  const chips: { clave: string; etiqueta: string; quitar: string }[] = [];
  const base = { ...f, pag: 1 };
  const cat = nombreCategoria(f.cat, categorias);
  if (cat) chips.push({ clave: "cat", etiqueta: cat, quitar: urlBusqueda(base, { cat: null }) });
  if (f.disp) chips.push({ clave: "disp", etiqueta: DISPONIBILIDAD[f.disp].corta, quitar: urlBusqueda(base, { disp: null }) });
  const zona = zonas.find((z) => z.id === f.zona);
  if (zona) chips.push({ clave: "zona", etiqueta: zona.nombre, quitar: urlBusqueda(base, { zona: null }) });
  if (f.min !== null || f.max !== null) {
    const et = f.min !== null && f.max !== null ? `S/ ${f.min} – ${f.max}` : f.min !== null ? `Desde S/ ${f.min}` : `Hasta S/ ${f.max}`;
    chips.push({ clave: "precio", etiqueta: et, quitar: urlBusqueda(base, { min: null, max: null }) });
  }
  if (f.abierto) chips.push({ clave: "abierto", etiqueta: "Abierto ahora", quitar: urlBusqueda(base, { abierto: false }) });
  if (f.lat !== null) {
    chips.push({
      clave: "ubicacion",
      etiqueta: f.radio ? `Hasta ${f.radio} km de mí` : "Cerca de mí",
      quitar: urlBusqueda(base, { lat: null, lng: null, radio: null, orden: f.orden === "cercania" ? "relevancia" : f.orden }),
    });
  }
  return chips;
}

function CargandoResultados() {
  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      <div className={cn("hidden space-y-4 lg:block")}>
        {[0, 1, 2].map((i) => (
          <Esqueleto key={i} className="h-40" />
        ))}
      </div>
      <div>
        <Esqueleto className="h-9 w-2/3" />
        <Esqueleto className="mt-2 h-5 w-40" />
        <div className="mt-6">
          <RejillaEsqueleto />
        </div>
      </div>
    </div>
  );
}
