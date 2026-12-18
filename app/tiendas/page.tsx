import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Search, Store } from "lucide-react";
import { TarjetaTienda } from "@/components/tienda/tarjeta-tienda";
import { Boton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { Esqueleto, EstadoVacio, MigasDePan } from "@/components/ui/varios";
import { listarTiendas, obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { plural } from "@/lib/utils";
import { idsTiendasFavoritas } from "@/lib/datos-tiendas-favoritas";
import { miTienda } from "@/lib/datos-negocios";
import { obtenerSesion } from "@/lib/sesion";
import { clasesBoton } from "@/components/ui/boton";

export const metadata: Metadata = { title: "Directorio de tiendas" };

export default function PaginaTiendas({ searchParams }: PageProps<"/tiendas">) {
  return (
    <div className="contenedor py-6">
      <MigasDePan migas={[{ etiqueta: "Inicio", href: "/" }, { etiqueta: "Tiendas" }]} className="mb-4" />
      <h1 className="text-3xl font-semibold">Directorio de tiendas</h1>
      <p className="mt-1 max-w-2xl text-piedra-700">Conoce los comercios de Puno por rubro o zona y revisa su catálogo.</p>
      <Suspense fallback={<Cargando />}>
        <Directorio searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const num = (v: unknown) => (typeof v === "string" && /^\d+$/.test(v) ? Number(v) : null);

async function Directorio({ searchParams }: { searchParams: PageProps<"/tiendas">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const rubro = num(sp.rubro);
  const zona = num(sp.zona);
  const abierta = sp.abierto === "1";
  const sesion = await obtenerSesion();
  const [categorias, zonas, tiendas, favoritas, propia] = await Promise.all([
    obtenerCategorias(),
    obtenerZonas(),
    listarTiendas({ q, rubro, zona, abierta }),
    sesion ? idsTiendasFavoritas(sesion.id) : new Set<string>(),
    sesion?.rol === "comerciante" ? miTienda(sesion.id).then((m) => m?.id ?? null) : null,
  ]);
  const hayFiltros = !!(q || rubro || zona || abierta);

  return (
    <>
      <Form action="/tiendas" className="mt-6 grid gap-3 rounded-tarjeta border border-piedra-200 bg-white p-4 sm:grid-cols-[1fr_200px_200px_auto_auto] sm:items-center">
        <div>
          <label htmlFor="t-q" className="sr-only">Nombre de la tienda</label>
          <div className="relative">
            <Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-piedra-500" />
            <input id="t-q" name="q" type="search" defaultValue={q} placeholder="Nombre de la tienda" className={clasesInput(false, "pl-9")} />
          </div>
        </div>
        <div>
          <label htmlFor="t-rubro" className="sr-only">Rubro</label>
          <select id="t-rubro" name="rubro" defaultValue={rubro ?? ""} className={clasesInput(false)}>
            <option value="">Todos los rubros</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="t-zona" className="sr-only">Zona</label>
          <select id="t-zona" name="zona" defaultValue={zona ?? ""} className={clasesInput(false)}>
            <option value="">Todas las zonas</option>
            {zonas.map((z) => (
              <option key={z.id} value={z.id}>{z.nombre}</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-piedra-800">
          <input type="checkbox" name="abierto" value="1" defaultChecked={abierta} className="size-4.5 accent-lago-700" />
          <span aria-hidden className="size-2 rounded-full bg-exito-700" /> Abierto ahora
        </label>
        <Boton type="submit">Filtrar</Boton>
      </Form>

      {/* Atajos por rubro (facetas visibles) */}
      <nav aria-label="Rubros" className="-mx-4 mt-4 overflow-x-auto px-4">
        <ul className="flex gap-2 pb-1">
          <li>
            <Link
              href="/tiendas"
              aria-current={!rubro ? "true" : undefined}
              className="block whitespace-nowrap rounded-full border border-piedra-300 bg-white px-3.5 py-1.5 text-sm font-medium aria-[current]:border-lago-700 aria-[current]:bg-lago-700 aria-[current]:text-white"
            >
              Todas
            </Link>
          </li>
          {categorias.map((c) => (
            <li key={c.id}>
              <Link
                href={`/tiendas?rubro=${c.id}${zona ? `&zona=${zona}` : ""}`}
                aria-current={rubro === c.id ? "true" : undefined}
                className="block whitespace-nowrap rounded-full border border-piedra-300 bg-white px-3.5 py-1.5 text-sm font-medium hover:border-lago-400 aria-[current]:border-lago-700 aria-[current]:bg-lago-700 aria-[current]:text-white"
              >
                {c.nombre}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <p className="mt-5 text-piedra-700" aria-live="polite">{plural(tiendas.length, "tienda")}</p>

      {tiendas.length === 0 ? (
        <EstadoVacio
          className="mt-4"
          icono={<Store />}
          titulo="No hay tiendas con estos filtros"
          acciones={hayFiltros && <Link href="/tiendas" className={clasesBoton("secundario")}>Ver todas las tiendas</Link>}
        >
          Prueba con otro rubro o zona.
        </EstadoVacio>
      ) : (
        <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tiendas.map((t) => (
            <TarjetaTienda key={t.id} tienda={t} misTiendas={t.id === propia ? undefined : { favorita: favoritas.has(t.id), conSesion: !!sesion }} />
          ))}
        </div>
      )}
    </>
  );
}

function Cargando() {
  return (
    <div className="mt-6 space-y-4">
      <Esqueleto className="h-20" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <Esqueleto key={i} className="h-36" />)}
      </div>
    </div>
  );
}
