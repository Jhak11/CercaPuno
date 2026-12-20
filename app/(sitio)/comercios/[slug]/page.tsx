import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowUpRight, Clock, Megaphone, Navigation, Package, PackageOpen, Search, X } from "lucide-react";
import { clasesBoton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { Paginacion } from "@/components/ui/paginacion";
import { BotonWhatsApp } from "@/components/producto/boton-whatsapp";
import { AccionMisTiendas } from "@/components/tienda/accion-mis-tiendas";
import { Reportar } from "@/components/moderacion/reportar";
import { MarcaFrescura } from "@/components/producto/marca-frescura";
import { RejillaProductos, TarjetaProducto } from "@/components/producto/tarjeta-producto";
import { MapaTienda } from "@/components/tienda/mapa-tienda";
import { EstadoApertura, HorarioSemanal } from "@/components/tienda/estado-apertura";
import { CalificarTienda } from "@/components/valoraciones/calificar-tienda";
import { Estrellas, FilaEstrellas } from "@/components/valoraciones/estrellas";
import { miTienda } from "@/lib/datos-negocios";
import { miValoracion } from "@/lib/datos-valoraciones";
import { obtenerSesion } from "@/lib/sesion";
import { TarjetaTienda } from "@/components/tienda/tarjeta-tienda";
import { CompartirComercio } from "@/components/tienda/compartir-comercio";
import { NavSecciones } from "@/components/tienda/nav-secciones";
import { LogoComercio, PortadaComercio } from "@/components/tienda/portada-comercio";
import { Esqueleto, EstadoVacio, MigasDePan, TituloSeccion } from "@/components/ui/varios";
import { RejillaEsqueleto } from "@/components/ui/esqueletos";
import {
  catalogoDeTienda,
  distribucionValoraciones,
  horariosDeTienda,
  obtenerTienda,
  otrasTiendasDeZona,
  type TiendaDetalle,
} from "@/lib/datos";
import { DISPONIBILIDAD, POR_PAGINA_TIENDA, type Disponibilidad } from "@/lib/taxonomia";
import { cn, enlaceMapa, formatearTelefono, plural } from "@/lib/utils";

export default function PaginaTienda({ params, searchParams }: PageProps<"/comercios/[slug]">) {
  return (
    <div className="contenedor-ancho pb-24 pt-8 sm:pb-6">
      <Suspense fallback={<Cargando />}>
        <Perfil params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Perfil({ params, searchParams }: Pick<PageProps<"/comercios/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  const sp = await searchParams;
  const t = await obtenerTienda(slug);
  if (!t) notFound();

  const disp = (typeof sp.disp === "string" && sp.disp in DISPONIBILIDAD ? sp.disp : null) as Disponibilidad | null;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const pag = typeof sp.pag === "string" && /^\d+$/.test(sp.pag) ? Math.max(1, Number(sp.pag)) : 1;
  // Los filtros del catálogo viven en la URL: compartibles y compatibles con Atrás.
  const url = (cambios: { disp?: Disponibilidad | null; q?: string; pag?: number }) => {
    const f = { disp, q, pag: 1, ...cambios };
    const p = new URLSearchParams();
    if (f.q) p.set("q", f.q);
    if (f.disp) p.set("disp", f.disp);
    if (f.pag > 1) p.set("pag", String(f.pag));
    return `/comercios/${t.slug}${p.size ? `?${p}` : ""}#catalogo`;
  };

  return (
    <>
      <title>{`${t.nombre} · CercaPuno`}</title>
      <MigasDePan
        className="mb-5"
        migas={[
          { etiqueta: "Inicio", href: "/" },
          { etiqueta: "Comercios", href: "/comercios" },
          { etiqueta: t.nombre },
        ]}
      />

      <header>
        {/* Portada a sangre: el local se presenta a todo el ancho; el contenido vuelve al eje */}
        <div className="a-sangre relative">
          <PortadaComercio
            src={t.portada_url}
            nombre={t.nombre}
            icono={t.rubro_icono}
            prioridad
            sizes="100vw"
            className="h-56 sm:h-72 lg:h-[22rem]"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-piedra-950/40 to-transparent"
          />
        </div>

        <div className="grid gap-8 px-1 sm:px-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
          <div className="min-w-0">
            <LogoComercio
              src={t.logo_url}
              icono={t.rubro_icono}
              className="relative -mt-12 size-24 shadow-elevada sm:-mt-16 sm:size-32"
            />
            <p className="mt-4 text-meta font-semibold uppercase text-piedra-600">
              {t.rubro && (
                <Link href={`/comercios?rubro=${t.rubro_id}`} className="hover:text-lago-700">
                  {t.rubro}
                </Link>
              )}
              {t.zona && <span className="normal-case tracking-normal"> · {t.zona}</span>}
            </p>
            <h1 className="mt-1 text-titulo font-semibold">{t.nombre}</h1>
            {t.descripcion && <p className="mt-2 max-w-2xl text-piedra-700">{t.descripcion}</p>}
            {t.aviso && (
              <p className="mt-3 flex max-w-2xl items-start gap-2 rounded-xl border border-aviso-100 bg-aviso-50 px-3.5 py-2.5 text-aviso-700">
                <Megaphone aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span>
                  <span className="sr-only">Aviso del comercio: </span>
                  {t.aviso}
                </span>
              </p>
            )}
            <EstadoApertura estado={t.apertura} className="mt-3 text-base" />
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-piedra-700">
              <li className="flex items-center gap-1.5">
                <Package aria-hidden className="size-4 text-piedra-500" />
                {plural(t.productos_activos, "producto publicado", "productos publicados")}
                {t.productos_disponibles > 0 && (
                  <span className="text-exito-700">· {t.productos_disponibles} disponibles</span>
                )}
              </li>
              <li>
                <a href="#valoraciones" className="hover:underline">
                  <Estrellas promedio={t.valoracion_promedio} total={t.valoraciones_total} />
                </a>
              </li>
              {t.actualizado_en && (
                <li className="flex items-center gap-1.5">
                  Catálogo actualizado <MarcaFrescura fecha={t.actualizado_en} className="text-sm" />
                </li>
              )}
            </ul>

            {/* Barra de acciones, en orden de prioridad: contactar · llegar · compartir · guardar */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <BotonWhatsApp
                numero={t.whatsapp}
                destinatario={t.nombre}
                tienda={{ id: t.id, slug: t.slug }}
                mensaje={`Hola ${t.nombre}, los encontré en CercaPuno. Quería consultar por un producto.`}
                etiqueta="Escribir al comercio"
              />
              {t.lat !== null && t.lng !== null && (
                <a
                  href={enlaceMapa(t.lat, t.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={clasesBoton("secundario", "lg")}
                >
                  <Navigation /> Cómo llegar <ArrowUpRight aria-hidden className="-ml-1 opacity-70" />
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </a>
              )}
              <CompartirComercio nombre={t.nombre} ruta={`/comercios/${t.slug}`} />
              <Suspense fallback={<Esqueleto className="h-12 w-52 rounded-xl" />}>
                <AccionMisTiendas tienda={t} />
              </Suspense>
            </div>
            <p className="mt-2 text-sm text-piedra-600">WhatsApp {formatearTelefono(t.whatsapp)}</p>
            <Reportar tipo="tienda" id={t.id} className="-ml-2 mt-1" />
          </div>
          <div id="ubicacion" className="scroll-mt-32 lg:pt-6">
            <h2 className="sr-only">Ubicación</h2>
            <MapaTienda
              lat={t.lat}
              lng={t.lng}
              nombre={t.nombre}
              direccion={t.direccion}
              referencia={t.referencia}
              zona={t.zona}
            />
          </div>
        </div>
      </header>

      <NavSecciones
        secciones={[
          { id: "catalogo", etiqueta: "Catálogo" },
          { id: "horario", etiqueta: "Horario" },
          { id: "valoraciones", etiqueta: "Valoraciones" },
          { id: "ubicacion", etiqueta: "Ubicación" },
        ]}
      />

      {/* Barra de acción fija en móvil, encima de la barra de pestañas */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-borde bg-white/95 p-3 backdrop-blur sm:hidden">
        <div className="flex gap-2">
          <BotonWhatsApp
            numero={t.whatsapp}
            destinatario={t.nombre}
            tienda={{ id: t.id, slug: t.slug }}
            mensaje={`Hola ${t.nombre}, los encontré en CercaPuno. Quería consultar por un producto.`}
            etiqueta="Escribir"
            tamano="md"
            className="flex-1"
          />
          {t.lat !== null && t.lng !== null && (
            <a
              href={enlaceMapa(t.lat, t.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className={clasesBoton("secundario", "md", "flex-1")}
            >
              <Navigation /> Cómo llegar <ArrowUpRight aria-hidden className="-ml-1 opacity-70" />
              <span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          )}
          <CompartirComercio nombre={t.nombre} ruta={`/comercios/${t.slug}`} soloIcono />
        </div>
      </div>

      <section id="catalogo" aria-labelledby="t-catalogo" className="mt-12 scroll-mt-32">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="t-catalogo" className="text-seccion font-semibold">
            Catálogo
          </h2>
          <Form
            action={`/comercios/${t.slug}`}
            scroll={false}
            className="relative w-full sm:order-last sm:w-auto sm:min-w-80 lg:order-none"
            role="search"
          >
            {disp && <input type="hidden" name="disp" value={disp} />}
            <label htmlFor="cat-q" className="sr-only">
              Buscar en el catálogo de {t.nombre}
            </label>
            <Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-piedra-500" />
            <input
              id="cat-q"
              name="q"
              type="search"
              defaultValue={q}
              key={q}
              placeholder={`Buscar en ${t.nombre}`}
              className={clasesInput(false, "pl-9 pr-24")}
            />
            <button
              type="submit"
              className={clasesBoton("primario", "sm", "absolute right-1.5 top-1/2 -translate-y-1/2")}
            >
              Buscar
            </button>
          </Form>
          {/* Navegación local: filtro por disponibilidad */}
          <nav aria-label="Filtrar catálogo por disponibilidad">
            <ul className="flex flex-wrap gap-2">
              {[null, ...(Object.keys(DISPONIBILIDAD) as Disponibilidad[])].map((d) => (
                <li key={d ?? "todos"}>
                  <Link
                    href={url({ disp: d })}
                    scroll={false}
                    aria-current={disp === d ? "true" : undefined}
                    className={cn(
                      "block rounded-full border border-borde-fuerte bg-white px-3.5 py-1.5 text-sm font-medium hover:border-lago-400",
                      disp === d && "border-lago-700 bg-lago-700 text-white hover:border-lago-700",
                    )}
                  >
                    {d ? DISPONIBILIDAD[d].corta : "Todos"}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <Suspense key={`${disp}-${q}-${pag}`} fallback={<RejillaEsqueleto />}>
          <Catalogo tiendaId={t.id} disp={disp} q={q} pag={pag} url={url} />
        </Suspense>
      </section>

      <Suspense fallback={<Esqueleto className="mt-12 h-20 rounded-tarjeta" />}>
        <BloqueHorario tiendaId={t.id} nota={t.horario} />
      </Suspense>

      <Suspense fallback={<Esqueleto className="mt-12 h-48" />}>
        <Valoraciones tienda={t} />
      </Suspense>

      <Suspense fallback={null}>
        <OtrasTiendas zonaId={t.zona_id} tiendaId={t.id} zona={t.zona} />
      </Suspense>
    </>
  );
}

async function Catalogo({
  tiendaId,
  disp,
  q,
  pag,
  url,
}: {
  tiendaId: string;
  disp: Disponibilidad | null;
  q: string;
  pag: number;
  url: (c: { disp?: Disponibilidad | null; q?: string; pag?: number }) => string;
}) {
  const { productos, total } = await catalogoDeTienda(tiendaId, {
    q,
    disp,
    pagina: pag,
    porPagina: POR_PAGINA_TIENDA,
  });
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA_TIENDA));

  if (productos.length === 0) {
    if (pag > 1 && total > 0) {
      return (
        <EstadoVacio
          icono={<PackageOpen />}
          titulo="Esta página no existe"
          acciones={
            <Link href={url({ pag: 1 })} className={clasesBoton("primario")}>
              Ir a la página 1
            </Link>
          }
        />
      );
    }
    return (
      <EstadoVacio
        icono={<PackageOpen />}
        titulo={q ? `No encontramos «${q}» en este comercio` : "No hay productos en esta vista"}
        acciones={
          q ? (
            <>
              <Link href={`/buscar?q=${encodeURIComponent(q)}`} className={clasesBoton("primario")}>
                <Search /> Buscar en todos los comercios
              </Link>
              <Link href={url({ q: "" })} className={clasesBoton("secundario")}>
                <X /> Limpiar búsqueda
              </Link>
            </>
          ) : undefined
        }
      >
        {q
          ? "Revisa la ortografía o prueba con otra palabra."
          : disp
            ? "Prueba con otro estado de disponibilidad."
            : "Este comercio aún no publicó productos."}
      </EstadoVacio>
    );
  }

  const desde = (pag - 1) * POR_PAGINA_TIENDA + 1;
  return (
    <>
      <p className="mb-3 text-sm text-piedra-600" aria-live="polite">
        {q && (
          <>
            Resultados para «<strong className="text-piedra-800">{q}</strong>» ·{" "}
          </>
        )}
        Mostrando {desde}–{desde + productos.length - 1} de {plural(total, "producto")}
        {q && (
          <>
            {" · "}
            <Link href={url({ q: "" })} scroll={false} className="font-medium text-lago-700 hover:underline">
              Ver todo el catálogo
            </Link>
          </>
        )}
      </p>
      <RejillaProductos>
        {productos.map((p) => (
          <TarjetaProducto key={p.id} producto={p} ocultarTienda />
        ))}
      </RejillaProductos>
      <Paginacion pagina={pag} paginas={paginas} href={(p) => url({ pag: p })} />
    </>
  );
}

/** Día ISO actual en Puno (1 = lunes). */
function diaEnPuno() {
  const corto = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Lima",
    weekday: "short",
  }).format(new Date());
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(corto) + 1;
}

async function BloqueHorario({ tiendaId, nota }: { tiendaId: string; nota: string | null }) {
  const turnos = await horariosDeTienda(tiendaId);
  return (
    <section id="horario" aria-labelledby="t-horario" className="mt-12 scroll-mt-32">
      <h2 id="t-horario" className="mb-4 flex items-center gap-2 text-seccion font-semibold">
        <Clock aria-hidden className="size-5 text-piedra-500" /> Horario de atención
      </h2>
      <div className="rounded-tarjeta border border-borde bg-white p-4">
        {turnos.length ? (
          <HorarioSemanal turnos={turnos} hoy={diaEnPuno()} nota={nota} />
        ) : (
          <p className="text-sm text-piedra-600">
            {nota ?? "Este comercio aún no registró su horario. Consulta por WhatsApp antes de ir."}
          </p>
        )}
      </div>
    </section>
  );
}

async function Valoraciones({ tienda: t }: { tienda: TiendaDetalle }) {
  const sesion = await obtenerSesion();
  const [distribucion, mia, propia] = await Promise.all([
    distribucionValoraciones(t.id),
    sesion ? miValoracion(sesion.id, t.id) : null,
    sesion?.rol === "comerciante" ? miTienda(sesion.id).then((m) => m?.id === t.id) : false,
  ]);
  const max = Math.max(1, ...distribucion.map((d) => d.cantidad));
  return (
    <section id="valoraciones" aria-labelledby="t-valoraciones" className="mt-12 scroll-mt-32">
      <h2 id="t-valoraciones" className="mb-4 text-seccion font-semibold">
        Valoraciones
      </h2>
      <div className="grid gap-6 rounded-3xl border border-borde bg-white p-5 sm:p-7 md:grid-cols-[auto_1fr_auto] md:items-center">
        <div className="text-center md:pr-6">
          <p className="font-display text-5xl font-semibold">
            {t.valoracion_promedio?.toLocaleString("es-PE", {
              minimumFractionDigits: 1,
            }) ?? "—"}
          </p>
          <FilaEstrellas valor={t.valoracion_promedio ?? 0} className="mt-1" />
          <p className="mt-1 text-sm text-piedra-600">{plural(t.valoraciones_total, "valoración", "valoraciones")}</p>
        </div>
        <ul className="grid gap-1.5" aria-label="Distribución de valoraciones">
          {distribucion.map((d) => (
            <li key={d.estrellas} className="grid grid-cols-[3.5rem_1fr_2rem] items-center gap-2 text-sm">
              <span>{d.estrellas} ★</span>
              <span className="h-2 overflow-hidden rounded-full bg-piedra-100">
                <span
                  className="block h-full rounded-full bg-estrella"
                  style={{ width: `${(d.cantidad / max) * 100}%` }}
                />
              </span>
              <span className="text-right text-piedra-600">{d.cantidad}</span>
            </li>
          ))}
        </ul>
        <div className="md:border-l md:border-borde md:pl-6">
          {propia ? (
            <p className="max-w-56 text-sm text-piedra-700">
              Este es tu comercio. Las valoraciones las dejan los compradores.
            </p>
          ) : (
            <CalificarTienda
              tiendaId={t.id}
              tiendaNombre={t.nombre}
              actual={mia}
              conSesion={!!sesion}
              volverA={`/comercios/${t.slug}#valoraciones`}
            />
          )}
        </div>
      </div>
    </section>
  );
}

async function OtrasTiendas({
  zonaId,
  tiendaId,
  zona,
}: {
  zonaId: number | null;
  tiendaId: string;
  zona: string | null;
}) {
  const otras = await otrasTiendasDeZona(zonaId, tiendaId);
  if (otras.length === 0) return null;
  return (
    <section aria-labelledby="t-otras" className="mt-12">
      <TituloSeccion
        id="t-otras"
        titulo={`Otros comercios en ${zona}`}
        enlace={{ href: `/comercios?zona=${zonaId}`, etiqueta: "Ver todos" }}
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {otras.map((o) => (
          <TarjetaTienda key={o.id} tienda={o} />
        ))}
      </div>
    </section>
  );
}

function Cargando() {
  return (
    <div aria-busy="true">
      <Esqueleto className="mb-5 h-4 w-56" />
      <Esqueleto className="aspect-[16/9] w-full rounded-3xl sm:aspect-[3/1] lg:aspect-[4/1]" />
      <Esqueleto className="-mt-12 ml-6 size-24 rounded-full border-4 border-white" />
      <Esqueleto className="ml-6 mt-3 h-9 w-72" />
      <Esqueleto className="mt-10 h-8 w-40" />
      <div className="mt-4">
        <RejillaEsqueleto />
      </div>
    </div>
  );
}
