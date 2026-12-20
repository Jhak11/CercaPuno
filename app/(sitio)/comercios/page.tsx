import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Megaphone, Store } from "lucide-react";
import { FiltrosComercios } from "@/components/tienda/filtros-comercios";
import { MapaComercios } from "@/components/tienda/mapa-comercios";
import { TarjetaTienda } from "@/components/tienda/tarjeta-tienda";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto, EstadoVacio, MigasDePan } from "@/components/ui/varios";
import { RejillaComerciosEsqueleto } from "@/components/ui/esqueletos";
import { listarTiendas, obtenerCategorias, obtenerZonas, type TiendaResumen } from "@/lib/datos";
import {
  hayFiltrosComercios,
  leerFiltrosComercios,
  ORDENES,
  urlComercios,
  type FiltrosComercios as Filtros,
} from "@/lib/comercios";
import { distanciaKm } from "@/lib/mapa";
import { describirApertura } from "@/lib/horario";
import { plural } from "@/lib/utils";
import { idsTiendasFavoritas } from "@/lib/datos-tiendas-favoritas";
import { misTiendas } from "@/lib/datos-negocios";
import { obtenerSesion } from "@/lib/sesion";

export const metadata: Metadata = {
  title: "Comercios de Puno",
  description:
    "Directorio de comercios locales de Puno: mira cuáles están abiertos, qué tan cerca están y revisa su catálogo.",
};

export default function PaginaComercios({ searchParams }: PageProps<"/comercios">) {
  return (
    <div className="contenedor-ancho py-8">
      <MigasDePan
        migas={[{ etiqueta: "Inicio", href: "/" }, { etiqueta: "Comercios" }]}
        className="mb-4"
        volver={false}
      />
      <Suspense fallback={<Cargando />}>
        <Directorio searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const abierta = (t: TiendaResumen) => {
  const tono = describirApertura(t.apertura).tono;
  return tono === "abierto" || tono === "pronto";
};

/** Orden del directorio (en el servidor, sobre la lista ya filtrada y en caché). */
function ordenar(tiendas: (TiendaResumen & { distancia: number | null })[], f: Filtros) {
  const copia = [...tiendas];
  if (f.orden === "cerca") copia.sort((a, b) => (a.distancia ?? Infinity) - (b.distancia ?? Infinity));
  if (f.orden === "abiertos") copia.sort((a, b) => Number(abierta(b)) - Number(abierta(a)));
  if (f.orden === "valoracion")
    copia.sort(
      (a, b) =>
        (b.valoracion_promedio ?? 0) - (a.valoracion_promedio ?? 0) || b.valoraciones_total - a.valoraciones_total,
    );
  return copia;
}

async function Directorio({ searchParams }: { searchParams: PageProps<"/comercios">["searchParams"] }) {
  const f = leerFiltrosComercios(await searchParams);
  const sesion = await obtenerSesion();
  const [categorias, zonas, todas, filtradas, favoritas, propia] = await Promise.all([
    obtenerCategorias(),
    obtenerZonas(),
    listarTiendas({}),
    listarTiendas({
      q: f.q,
      rubro: f.rubro,
      zona: f.zona,
      abierta: f.abierto,
    }),
    sesion ? idsTiendasFavoritas(sesion.id) : new Set<string>(),
    sesion?.rol === "comerciante"
      ? misTiendas(sesion.id).then((ts) => new Set(ts.map((x) => x.id)))
      : new Set<string>(),
  ]);

  const punto = f.lat !== null && f.lng !== null ? { lat: f.lat, lng: f.lng } : null;
  const comercios = ordenar(
    filtradas.map((t) => ({
      ...t,
      distancia: punto && t.lat !== null && t.lng !== null ? distanciaKm(punto, { lat: t.lat, lng: t.lng }) : null,
    })),
    f,
  );
  const abiertasAhora = todas.filter(abierta).length;

  return (
    <>
      {/* Cabecera propia del directorio: lugar + datos de un vistazo (no la plantilla de Solicitudes) */}
      <header className="tema-original fondo-directorio relative overflow-hidden rounded-3xl bg-lago-900 px-5 py-7 text-white sm:px-8 sm:py-9">
        <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-lago-200">Directorio local</p>
            <h1 className="mt-1.5 text-titulo font-semibold text-white">Comercios de Puno</h1>
            <p className="mt-2 max-w-xl text-lago-100">
              Mira cuáles están abiertos, qué tan cerca te quedan y revisa su catálogo antes de salir.
            </p>
          </div>
          <dl className="flex gap-3">
            <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
              <dt className="text-xs text-lago-100">Comercios</dt>
              <dd className="font-display text-3xl font-semibold tabular-nums">{todas.length}</dd>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
              <dt className="flex items-center gap-1.5 text-xs text-lago-100">
                <span aria-hidden className="size-2 rounded-full bg-exito-100" /> Abiertos ahora
              </dt>
              <dd className="font-display text-3xl font-semibold tabular-nums">{abiertasAhora}</dd>
            </div>
          </dl>
        </div>
      </header>

      <FiltrosComercios
        filtros={f}
        rubros={categorias.map((c) => ({
          id: c.id,
          nombre: c.nombre,
          icono: c.icono,
        }))}
        zonas={zonas.map((z) => ({ id: z.id, nombre: z.nombre }))}
      />

      <p className="mt-4 text-piedra-700" aria-live="polite">
        <strong className="font-semibold text-piedra-900">{plural(comercios.length, "comercio")}</strong>
        {f.orden !== "relevancia" && <> · ordenados por {ORDENES[f.orden].toLowerCase()}</>}
        {punto && f.orden !== "cerca" && <> · con distancia desde tu ubicación</>}
      </p>

      {comercios.length === 0 ? (
        <EstadoVacio
          className="mt-4"
          icono={<Store />}
          titulo="No hay comercios con estos filtros"
          acciones={
            <>
              {hayFiltrosComercios(f) && (
                <Link
                  href={urlComercios(f, {
                    q: "",
                    rubro: null,
                    zona: null,
                    abierto: false,
                  })}
                  className={clasesBoton("secundario")}
                >
                  Quitar filtros
                </Link>
              )}
              <Link href="/pedidos/nuevo" className={clasesBoton("acento")}>
                <Megaphone /> Pedir el producto a todos los comercios
              </Link>
            </>
          }
        >
          Prueba con otro rubro o zona. Si buscas algo puntual, pídelo y los comercios que lo tengan te responderán.
        </EstadoVacio>
      ) : f.vista === "mapa" ? (
        <MapaComercios comercios={comercios} usuario={punto} />
      ) : (
        <div data-lista className="mt-3 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 2xl:grid-cols-4">
          {comercios.map((t, i) => (
            <TarjetaTienda
              key={t.id}
              tienda={t}
              distanciaKm={t.distancia}
              prioridad={i < 3}
              className="animar-entrada"
              misTiendas={propia.has(t.id) ? undefined : { favorita: favoritas.has(t.id), conSesion: !!sesion }}
            />
          ))}
        </div>
      )}
    </>
  );
}

function Cargando() {
  return (
    <div aria-busy="true">
      <Esqueleto className="h-44 rounded-3xl" />
      <div className="mt-6 flex gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Esqueleto key={i} className="h-11 w-28 rounded-full" />
        ))}
      </div>
      <Esqueleto className="mt-4 h-16" />
      <div className="mt-6">
        <RejillaComerciosEsqueleto />
      </div>
    </div>
  );
}
