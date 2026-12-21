import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, MapPin, Megaphone, MessageCircle, Search, Store } from "lucide-react";
import { Buscador, BuscadorEsqueleto } from "@/components/busqueda/buscador";
import { TarjetaProducto } from "@/components/producto/tarjeta-producto";
import { TarjetaTienda } from "@/components/tienda/tarjeta-tienda";
import { clasesBoton } from "@/components/ui/boton";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { Esqueleto, TituloSeccion } from "@/components/ui/varios";
import { Carrusel } from "@/components/ui/carrusel";
import { LetreroComoFunciona } from "@/components/navegacion/letrero-como-funciona";
import { ProgresoLectura, type SeccionLectura } from "@/components/ui/progreso-lectura";
import { Revelar } from "@/components/ui/revelar";
import { EnlaceTarjeta, TarjetaEnlace } from "@/components/ui/tarjeta-enlace";
import {
  buscarProductos,
  listarTiendas,
  obtenerCategorias,
  productosRecientes,
  type CategoriaConHijas,
} from "@/lib/datos";
import { leerFiltros, urlBusqueda, type FiltrosBusqueda } from "@/lib/busqueda";
import { cn } from "@/lib/utils";

const SECCIONES: SeccionLectura[] = [
  { id: "categorias", etiqueta: "Categorías" },
  { id: "ofertas", etiqueta: "Ofertas" },
  { id: "recientes", etiqueta: "Actualizados recientemente" },
  { id: "economicos", etiqueta: "Por S/ 10 o menos" },
  { id: "comercios", etiqueta: "Comercios" },
  { id: "abiertos", etiqueta: "Abiertos ahora" },
  { id: "como", etiqueta: "Cómo funciona" },
  { id: "negocios", etiqueta: "Para negocios" },
];

export default function Inicio() {
  return (
    <>
      <ProgresoLectura secciones={SECCIONES} alAsomar="portada" />
      <LetreroComoFunciona />

      {/* Portada a sangre: la foto de Puno da contexto; el buscador es el protagonista */}
      {/* Con la lista de sugerencias abierta, la portada sube sobre las categorías superpuestas */}
      <section
        id="portada"
        className="tema-original relative isolate z-0 bg-lago-900 text-white has-[[aria-expanded=true]]:z-40"
      >
        {/* Fondo recortado aparte: la sección no recorta la lista de sugerencias */}
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
          <Image
            src="/hero-puno.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="animar-revelar object-cover object-[50%_88%]"
          />
          {/* Degradado: contraste AA del texto blanco sobre el cielo y la ciudad */}
          <div className="absolute inset-0 bg-gradient-to-b from-lago-950/70 via-lago-950/35 to-black/70" />
        </div>
        <div className="contenedor-ancho flex min-h-[34rem] flex-col items-center justify-center pb-28 pt-14 text-center sm:min-h-[38rem] sm:pb-36 lg:min-h-[42rem]">
          <p className="animar-entrada mb-5 inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-sm font-medium text-white ring-1 ring-white/25 backdrop-blur">
            <Store aria-hidden className="size-4" /> Comercios locales de Puno
          </p>
          <h1
            className="animar-entrada max-w-4xl text-display font-semibold text-white drop-shadow-[0_2px_16px_rgb(12_36_49/0.35)]"
            style={{ "--retraso": "60ms" } as React.CSSProperties}
          >
            Encuentra lo que buscas <span className="text-cielo-300">antes de salir</span> de casa
          </h1>
          <p
            className="animar-entrada mt-5 max-w-2xl text-lg text-lago-50 sm:text-xl"
            style={{ "--retraso": "120ms" } as React.CSSProperties}
          >
            Revisa qué comercios lo tienen, a qué precio y cuándo actualizaron su información. Luego escríbeles por
            WhatsApp.
          </p>
          <div
            className="tema-reaplicar animar-entrada relative z-30 mt-9 w-full max-w-2xl text-left text-piedra-900"
            style={{ "--retraso": "180ms" } as React.CSSProperties}
          >
            <Suspense fallback={<BuscadorEsqueleto variante="portada" />}>
              <Buscador variante="portada" />
            </Suspense>
          </div>
          {/* Ejemplos de búsqueda: reconocer antes que recordar */}
          <div
            className="animar-entrada mt-5 flex flex-wrap items-center justify-center gap-2 text-sm"
            style={{ "--retraso": "240ms" } as React.CSSProperties}
          >
            <span className="text-lago-50">Prueba con</span>
            {BUSQUEDAS_EJEMPLO.map((q) => (
              <Link
                key={q}
                href={`/buscar?q=${encodeURIComponent(q.toLowerCase())}`}
                className="interactivo pulsable inline-flex min-h-9 items-center rounded-full bg-white/12 px-3.5 font-medium text-white ring-1 ring-white/30 backdrop-blur hover:bg-white hover:text-lago-800"
              >
                {q}
              </Link>
            ))}
          </div>
          <p
            className="animar-entrada mt-5 text-sm text-lago-50"
            style={{ "--retraso": "300ms" } as React.CSSProperties}
          >
            ¿No lo encuentras?{" "}
            <Link href="/pedidos/nuevo" className="enlace font-semibold text-white">
              Pídelo y los comercios te responden →
            </Link>
          </p>
        </div>
        <p className="absolute right-4 top-4 hidden items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur sm:right-6 sm:inline-flex lg:right-8">
          <MapPin aria-hidden className="size-3.5 text-cielo-300" /> Puno · Lago Titicaca
        </p>
      </section>

      {/* Categorías: sube sobre la portada (superposición sutil) y rompe la rejilla uniforme */}
      <section
        id="categorias"
        aria-labelledby="t-categorias"
        className="contenedor-ancho relative z-10 -mt-16 scroll-mt-28 sm:-mt-20"
      >
        <div className="rounded-[1.5rem] border border-borde bg-piedra-50 p-4 shadow-flotante sm:p-6 lg:p-8">
          <TituloSeccion
            id="t-categorias"
            titulo="Explora por categoría"
            enlace={{ href: "/buscar", etiqueta: "Ver todo" }}
          />
          <Categorias />
        </div>
      </section>

      {/* Sin ofertas vigentes la franja no se muestra (ni aparece en el índice) */}
      <Suspense fallback={null}>
        <Ofertas />
      </Suspense>

      <section id="recientes" aria-labelledby="t-recientes" className="seccion scroll-mt-20">
        <div className="contenedor-ancho">
          <TituloSeccion
            id="t-recientes"
            titulo="Actualizados recientemente"
            descripcion="Productos cuya disponibilidad confirmaron los comercios hace poco."
            enlace={{ href: "/buscar?orden=recientes", etiqueta: "Ver todos" }}
          />
        </div>
        <Suspense fallback={<CarruselEsqueleto />}>
          <Recientes />
        </Suspense>
      </section>

      <section
        id="economicos"
        aria-labelledby="t-economicos"
        className="seccion scroll-mt-20 border-y border-borde bg-white"
      >
        <div className="contenedor-ancho">
          <TituloSeccion
            id="t-economicos"
            titulo="Por S/ 10 o menos"
            descripcion="Lo del día a día, al mejor precio de los comercios de Puno."
            enlace={{
              href: urlBusqueda(FILTRO_ECONOMICOS),
              etiqueta: "Ver todos",
            }}
          />
        </div>
        <Suspense fallback={<CarruselEsqueleto />}>
          <Vitrina filtros={FILTRO_ECONOMICOS} etiqueta="Productos por S/ 10 o menos" />
        </Suspense>
      </section>

      <section id="comercios" aria-labelledby="t-tiendas" className="seccion contenedor-ancho scroll-mt-20">
        <TituloSeccion
          id="t-tiendas"
          titulo="Comercios en CercaPuno"
          descripcion="Entra a un comercio para ver su catálogo, horario y cómo llegar."
          enlace={{ href: "/comercios", etiqueta: "Ver directorio" }}
        />
        <Suspense
          fallback={
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Esqueleto key={i} className="h-72" />
              ))}
            </div>
          }
        >
          <TiendasDestacadas />
        </Suspense>
      </section>

      {/* Franja a sangre de color: cambia el ritmo y destaca un estado del sistema (abierto ahora) */}
      <section
        id="abiertos"
        aria-labelledby="t-abiertas"
        className="tema-original seccion scroll-mt-20 bg-lago-900 text-white"
      >
        <div className="contenedor-ancho">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="mb-2 inline-flex items-center gap-2 text-meta font-semibold uppercase text-exito-100">
                <span aria-hidden className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-exito-600 opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex size-2 rounded-full bg-exito-600" />
                </span>
                En este momento
              </p>
              <h2 id="t-abiertas" className="text-seccion font-semibold text-white">
                Disponible en comercios abiertos ahora
              </h2>
              <p className="mt-1.5 max-w-prose text-lago-100">
                Productos disponibles en comercios que están atendiendo.
              </p>
            </div>
            <Link
              href={urlBusqueda(FILTRO_ABIERTAS)}
              className="group/enlace interactivo hidden shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-white ring-1 ring-white/25 hover:bg-white/10 sm:flex"
            >
              Ver todos{" "}
              <ArrowRight
                aria-hidden
                className="size-4 transition-transform duration-200 group-hover/enlace:translate-x-0.5"
              />
            </Link>
          </div>
        </div>
        <Suspense fallback={<CarruselEsqueleto />}>
          <Vitrina
            filtros={FILTRO_ABIERTAS}
            sinRepetirRecientes
            etiqueta="Productos en comercios abiertos ahora"
            oscuro
          />
        </Suspense>
      </section>

      {/* Puente hacia la búsqueda inversa */}
      <section className="contenedor-ancho pt-14 sm:pt-18 lg:pt-22">
        <Revelar className="tema-original fondo-directorio relative isolate grid items-center gap-6 overflow-hidden rounded-[1.5rem] bg-tinta p-8 text-white sm:p-10 md:grid-cols-[1fr_auto] lg:p-12">
          <div>
            <h2 className="text-seccion font-semibold text-white">¿No encuentras lo que necesitas?</h2>
            <p className="mt-2 max-w-xl text-piedra-300">
              Publica un pedido con lo que buscas. Los comercios de Puno que lo tengan te responderán con su precio.
            </p>
          </div>
          <Link href="/pedidos/nuevo" className={clasesBoton("secundario", "lg", "border-transparent text-piedra-900")}>
            <Megaphone /> Hacer un pedido
          </Link>
        </Revelar>
      </section>

      <section id="como" aria-labelledby="t-como" className="seccion contenedor-ancho scroll-mt-20">
        <TituloSeccion id="t-como" titulo="Cómo funciona" enlace={{ href: "/como-funciona", etiqueta: "Saber más" }} />
        <ol className="grid gap-5 md:grid-cols-3 lg:gap-8">
          {PASOS.map(({ Icono, titulo, texto }, i) => (
            <Revelar key={titulo} como="li" retraso={i * 80} className="relative border-t-2 border-piedra-900/80 pt-5">
              <span aria-hidden className="font-display text-6xl font-semibold leading-none text-lago-500/90">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 flex items-center gap-2 font-sans text-lg font-semibold">
                <Icono aria-hidden className="size-5 text-lago-700" /> {titulo}
              </h3>
              <p className="mt-1.5 max-w-xs text-piedra-700">{texto}</p>
            </Revelar>
          ))}
        </ol>
      </section>

      <BannerNegocios />
    </>
  );
}

const PASOS = [
  {
    Icono: Search,
    titulo: "Busca",
    texto: "Escribe el producto. Filtra por zona, precio y disponibilidad.",
  },
  {
    Icono: MessageCircle,
    titulo: "Consulta",
    texto: "Revisa la ficha y escribe al comercio por WhatsApp para confirmar.",
  },
  {
    Icono: Megaphone,
    titulo: "Si no está, pídelo",
    texto: "Publica un pedido y recibe respuestas de los comercios.",
  },
];

/**
 * Categorías en bento: las dos primeras (por orden del administrador) grandes en 7 + 5
 * columnas, el resto en una fila compacta. Todas comparten el mismo lenguaje: foto con
 * degradado (la elige el administrador) o, si falta, el patrón andino con el ícono.
 */
async function Categorias() {
  const categorias = await obtenerCategorias();
  const grandes = categorias.slice(0, 2);
  const resto = categorias.slice(2);
  return (
    <div className="grid gap-3 sm:gap-4">
      <ul className="grid gap-3 sm:grid-cols-12 sm:gap-4">
        {grandes.map((c, i) => (
          <li key={c.id} className={i === 0 ? "sm:col-span-7" : "sm:col-span-5"}>
            <TileCategoria categoria={c} grande />
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-7">
        {resto.map((c) => (
          <li key={c.id}>
            <TileCategoria categoria={c} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function TileCategoria({ categoria: c, grande = false }: { categoria: CategoriaConHijas; grande?: boolean }) {
  return (
    <TarjetaEnlace
      className={cn(
        "tema-original isolate flex-col justify-end bg-piedra-900 text-white",
        grande ? "h-44 sm:h-56" : "h-32 sm:h-36",
      )}
    >
      {c.imagen_url ? (
        <Image
          src={c.imagen_url}
          alt=""
          fill
          sizes={grande ? "(min-width: 640px) 60vw, 100vw" : "(min-width: 1024px) 200px, 50vw"}
          unoptimized={c.imagen_url.startsWith("/api/")}
          className="-z-10 object-cover transition-transform duration-500 ease-(--ease-salida) group-hover:scale-[1.05]"
        />
      ) : (
        <span aria-hidden className="fondo-comercio absolute inset-0 -z-10 grid place-items-center text-lago-600/60">
          <IconoCategoria nombre={c.icono} className={grande ? "size-16" : "size-10"} />
        </span>
      )}
      <span
        aria-hidden
        className={cn(
          "absolute inset-0 -z-10 bg-gradient-to-t",
          c.imagen_url ? "from-black/85 via-piedra-950/35 to-transparent" : "from-black/70 to-transparent",
        )}
      />
      <div className={cn("flex items-end justify-between gap-3", grande ? "p-5" : "p-3.5")}>
        <div className="min-w-0">
          {!grande && (
            <span
              aria-hidden
              className="mb-2 grid size-8 place-items-center rounded-lg bg-white/15 ring-1 ring-white/25 backdrop-blur"
            >
              <IconoCategoria nombre={c.icono} className="size-4" />
            </span>
          )}
          <h3
            className={cn(
              "font-sans font-semibold text-white",
              grande ? "text-xl sm:text-2xl" : "text-sm sm:text-[0.9375rem]",
            )}
          >
            <EnlaceTarjeta href={`/buscar?cat=${c.id}`} className="group-hover:text-white">
              {c.nombre}
            </EnlaceTarjeta>
          </h3>
          {grande && c.hijas.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {c.hijas.slice(0, 4).map((h) => (
                <li key={h.id}>
                  <Link
                    href={`/buscar?cat=${h.id}`}
                    className="interactivo relative z-10 inline-flex rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur hover:bg-white hover:text-piedra-900"
                  >
                    {h.nombre}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <span
          aria-hidden
          className={cn(
            "grid shrink-0 place-items-center rounded-full bg-white text-piedra-900 interactivo group-hover:translate-x-0.5 group-hover:bg-cielo-500 group-hover:text-white",
            grande ? "size-10" : "size-7",
          )}
        >
          <ArrowRight className={grande ? "size-4.5" : "size-3.5"} />
        </span>
      </div>
    </TarjetaEnlace>
  );
}

const FILTRO_OFERTAS = leerFiltros({ oferta: "1", orden: "descuento" });

async function Ofertas() {
  const { productos } = await buscarProductos(FILTRO_OFERTAS);
  if (productos.length === 0) return null;
  return (
    <section id="ofertas" aria-labelledby="t-ofertas" className="seccion scroll-mt-20 border-y border-borde bg-white">
      <div className="contenedor-ancho">
        <TituloSeccion
          id="t-ofertas"
          titulo="Ofertas en Puno"
          descripcion="Descuentos vigentes de los comercios, del mayor al menor. Cada oferta muestra hasta cuándo vale."
          enlace={{ href: urlBusqueda(FILTRO_OFERTAS), etiqueta: "Ver todas" }}
        />
      </div>
      <Carrusel etiqueta="Productos en oferta">
        {productos.slice(0, 10).map((p) => (
          <TarjetaProducto key={p.id} producto={p} />
        ))}
      </Carrusel>
    </section>
  );
}

async function Recientes() {
  const productos = await productosRecientes(12);
  return (
    <Carrusel etiqueta="Productos actualizados recientemente">
      {productos.map((p) => (
        <TarjetaProducto key={p.id} producto={p} />
      ))}
    </Carrusel>
  );
}

function CarruselEsqueleto() {
  return (
    <div aria-hidden className="carrusel">
      {[0, 1, 2, 3, 4].map((i) => (
        <Esqueleto key={i} className="h-80" />
      ))}
    </div>
  );
}

const BUSQUEDAS_EJEMPLO = ["Chompa de alpaca", "Terma", "Audífonos", "Alimento"];
const FILTRO_ECONOMICOS = leerFiltros({ max: "10", orden: "precio_asc" });
const FILTRO_ABIERTAS = leerFiltros({
  abierto: "1",
  disp: "disponible",
  orden: "recientes",
});

/** Vitrina en carrusel de una búsqueda predefinida. */
async function Vitrina({
  filtros,
  sinRepetirRecientes = false,
  etiqueta,
  oscuro = false,
}: {
  filtros: FiltrosBusqueda;
  sinRepetirRecientes?: boolean;
  etiqueta: string;
  oscuro?: boolean;
}) {
  const [{ productos: todos }, recientes] = await Promise.all([
    buscarProductos(filtros),
    sinRepetirRecientes ? productosRecientes(12) : Promise.resolve([]),
  ]);
  // No repetir lo que ya se ve en "Actualizados recientemente" (si quedan suficientes)
  const vistos = new Set(recientes.map((p) => p.id));
  const nuevos = todos.filter((p) => !vistos.has(p.id));
  const productos = nuevos.length >= 4 ? nuevos : todos;
  if (productos.length === 0) {
    return (
      <p
        className={cn(
          "contenedor-ancho rounded-tarjeta border border-dashed p-6 text-center",
          oscuro ? "border-white/25 text-lago-100" : "border-borde-fuerte text-piedra-700",
        )}
      >
        Por ahora no hay productos aquí. Vuelve más tarde.
      </p>
    );
  }
  return (
    <Carrusel etiqueta={etiqueta} oscuro={oscuro}>
      {productos.slice(0, 10).map((p) => (
        <TarjetaProducto key={p.id} producto={p} />
      ))}
    </Carrusel>
  );
}

/** Invitación a comerciantes: banda a sangre en tono cielo claro con el patrón andino. */
function BannerNegocios() {
  const fotos = [
    {
      src: "/productos/manta-aguayo-multicolor.jpg",
      alt: "Manta de aguayo multicolor",
    },
    {
      src: "/productos/torito-de-pucara-de-ceramica.jpg",
      alt: "Torito de Pucará de cerámica",
    },
    {
      src: "/productos/chompa-de-alpaca-tejida-a-mano.jpg",
      alt: "Chompa de alpaca tejida a mano",
    },
  ];
  return (
    <section
      id="negocios"
      aria-labelledby="t-negocios"
      className="relative isolate scroll-mt-20 overflow-hidden border-t border-borde bg-cielo-50"
    >
      <PatronAndino />
      <div className="contenedor-ancho grid items-center gap-10 py-14 sm:py-18 lg:grid-cols-12 lg:py-22">
        <div className="lg:col-span-5 lg:col-start-2">
          <p className="text-meta font-semibold uppercase text-cielo-700">CercaPuno Negocios</p>
          <h2 id="t-negocios" className="mt-3 text-titulo font-semibold">
            Abre tu comercio a más búsquedas
          </h2>
          <p className="mt-4 max-w-md text-lg text-piedra-700">
            Publica gratis tu catálogo, actualiza precios y stock con un toque y recibe consultas directas por WhatsApp.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link href="/registro?rol=comerciante" className={clasesBoton("acento", "lg")}>
              Registrar mi comercio <ArrowRight />
            </Link>
            <Link href="/ayuda" className="enlace font-medium text-cielo-800">
              ¿Cómo funciona para comercios?
            </Link>
          </div>
        </div>
        {/* Galería con una superposición sutil: la foto central se adelanta */}
        <div className="relative grid h-72 grid-cols-12 sm:h-96 lg:col-span-6">
          {fotos.map((f, i) => (
            <Revelar
              key={f.src}
              retraso={i * 90}
              className={cn(
                "relative overflow-hidden rounded-[1.25rem] border-4 border-white shadow-elevada",
                i === 0 && "col-span-6 col-start-1 row-start-1 my-6",
                i === 1 && "z-10 col-span-5 col-start-5 row-start-1 mb-12 mt-0",
                i === 2 && "col-span-4 col-start-9 row-start-1 mt-14 mb-2",
              )}
            >
              <Image src={f.src} alt={f.alt} fill sizes="(min-width: 1024px) 320px, 50vw" className="object-cover" />
            </Revelar>
          ))}
        </div>
      </div>
    </section>
  );
}

async function TiendasDestacadas() {
  const tiendas = (await listarTiendas({})).slice(0, 6);
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
      {tiendas.map((t) => (
        <TarjetaTienda key={t.id} tienda={t} />
      ))}
    </div>
  );
}

/** Motivo geométrico inspirado en textiles andinos (decorativo). */
function PatronAndino() {
  return (
    <svg
      aria-hidden
      className="absolute inset-0 -z-10 h-full w-full opacity-[0.06] [mask-image:linear-gradient(to_right,transparent,#000_70%)]"
      preserveAspectRatio="none"
    >
      <defs>
        <pattern id="andino" width="56" height="56" patternUnits="userSpaceOnUse">
          <path
            d="M28 4 L52 28 L28 52 L4 28 Z M28 16 L40 28 L28 40 L16 28 Z"
            fill="none"
            stroke="#1c71ad"
            strokeWidth="2"
          />
          <rect x="25" y="25" width="6" height="6" fill="#5fc3e4" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#andino)" />
    </svg>
  );
}
