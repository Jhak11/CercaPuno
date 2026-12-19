import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, MapPin, Megaphone, MessageCircle, Search, Store } from "lucide-react";
import { Buscador, BuscadorEsqueleto } from "@/components/busqueda/buscador";
import { RejillaProductos, TarjetaProducto } from "@/components/producto/tarjeta-producto";
import { TarjetaTienda } from "@/components/tienda/tarjeta-tienda";
import { clasesBoton } from "@/components/ui/boton";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { Esqueleto, TituloSeccion } from "@/components/ui/varios";
import { RejillaEsqueleto } from "@/components/ui/esqueletos";
import { buscarProductos, listarTiendas, obtenerCategorias, productosRecientes } from "@/lib/datos";
import { leerFiltros, urlBusqueda, type FiltrosBusqueda } from "@/lib/busqueda";
import { cn } from "@/lib/utils";

export default function Inicio() {
  return (
    <>
      {/* Portada: el buscador es el protagonista (tarea principal) */}
      <section className="relative overflow-hidden border-b border-piedra-200 bg-gradient-to-b from-lago-50 to-piedra-50">
        <PatronAndino />
        <div className="contenedor relative grid grid-cols-[minmax(0,1fr)] items-center gap-10 py-12 sm:py-16 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:py-20">
          <div className="min-w-0">
            <p className="animar-entrada mb-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-sm font-medium text-lago-800 ring-1 ring-lago-100">
              <Store aria-hidden className="size-4" /> Comercios locales de Puno
            </p>
            <h1
              className="animar-entrada max-w-2xl text-[clamp(2.4rem,5.2vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.02em]"
              style={{ "--retraso": "60ms" } as React.CSSProperties}
            >
              Encuentra lo que buscas <span className="text-adobe-600">antes de salir</span> de casa
            </h1>
            <p
              className="animar-entrada mt-5 max-w-xl text-lg text-piedra-700 sm:text-xl"
              style={{ "--retraso": "120ms" } as React.CSSProperties}
            >
              Revisa qué comercios lo tienen, a qué precio y cuándo actualizaron su información. Luego escríbeles por WhatsApp.
            </p>
            <div className="animar-entrada mt-8 max-w-2xl" style={{ "--retraso": "180ms" } as React.CSSProperties}>
              <Suspense fallback={<BuscadorEsqueleto variante="portada" />}>
                <Buscador variante="portada" />
              </Suspense>
            </div>
            {/* Ejemplos de búsqueda: reconocer antes que recordar */}
            <div className="animar-entrada mt-4 flex flex-wrap items-center gap-2 text-sm" style={{ "--retraso": "240ms" } as React.CSSProperties}>
              <span className="text-piedra-700">Prueba con</span>
              {BUSQUEDAS_EJEMPLO.map((q) => (
                <Link
                  key={q}
                  href={`/buscar?q=${encodeURIComponent(q.toLowerCase())}`}
                  className="inline-flex min-h-9 items-center rounded-full border border-piedra-300 bg-white/80 px-3 font-medium text-piedra-800 transition hover:border-lago-400 hover:bg-white hover:text-lago-800"
                >
                  {q}
                </Link>
              ))}
            </div>
            <p className="animar-entrada mt-4 text-sm text-piedra-700" style={{ "--retraso": "300ms" } as React.CSSProperties}>
              ¿No lo encuentras?{" "}
              <Link href="/solicitudes/nueva" className="font-medium text-adobe-700 underline-offset-2 hover:underline">
                Pídelo y los comercios te responden
              </Link>
            </p>
          </div>
          <ImagenPortada />
        </div>
      </section>

      <div className="contenedor space-y-14 py-12">
        <section aria-labelledby="t-categorias">
          <TituloSeccion id="t-categorias" titulo="Explora por categoría" />
          <Categorias />
        </section>

        <section aria-labelledby="t-recientes">
          <TituloSeccion
            id="t-recientes"
            titulo="Actualizados recientemente"
            descripcion="Productos cuya disponibilidad confirmaron los comercios hace poco."
            enlace={{ href: "/buscar?orden=recientes", etiqueta: "Ver todos" }}
          />
          <Suspense fallback={<RejillaEsqueleto />}>
            <Recientes />
          </Suspense>
        </section>

        <section aria-labelledby="t-economicos">
          <TituloSeccion
            id="t-economicos"
            titulo="Por S/ 10 o menos"
            descripcion="Lo del día a día, al mejor precio de los comercios de Puno."
            enlace={{ href: urlBusqueda(FILTRO_ECONOMICOS), etiqueta: "Ver todos" }}
          />
          <Suspense fallback={<RejillaEsqueleto n={4} />}>
            <Vitrina filtros={FILTRO_ECONOMICOS} />
          </Suspense>
        </section>

        {/* Puente hacia el flujo de búsqueda inversa */}
        <section className="grid items-center gap-6 rounded-3xl bg-adobe-600 p-8 text-white sm:p-10 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-3xl font-semibold text-white">¿No encuentras lo que necesitas?</h2>
            <p className="mt-2 max-w-xl text-adobe-50">
              Publica una solicitud con lo que buscas. Los comercios de Puno que lo tengan te responderán con su precio.
            </p>
          </div>
          <Link href="/solicitudes/nueva" className={clasesBoton("secundario", "lg", "border-transparent text-adobe-800")}>
            <Megaphone /> Pedir un producto
          </Link>
        </section>

        <section aria-labelledby="t-tiendas">
          <TituloSeccion id="t-tiendas" titulo="Comercios en CercaPuno" enlace={{ href: "/comercios", etiqueta: "Ver directorio" }} />
          <Suspense fallback={<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Esqueleto key={i} className="h-32" />)}</div>}>
            <TiendasDestacadas />
          </Suspense>
        </section>

        <section aria-labelledby="t-abiertas">
          <TituloSeccion
            id="t-abiertas"
            titulo="Disponible en comercios abiertos ahora"
            descripcion="Productos disponibles en comercios que están atendiendo en este momento."
            enlace={{ href: urlBusqueda(FILTRO_ABIERTAS), etiqueta: "Ver todos" }}
          />
          <Suspense fallback={<RejillaEsqueleto n={4} />}>
            <Vitrina filtros={FILTRO_ABIERTAS} sinRepetirRecientes />
          </Suspense>
        </section>

        <BannerNegocios />

        <section aria-labelledby="t-como">
          <TituloSeccion id="t-como" titulo="Cómo funciona" enlace={{ href: "/como-funciona", etiqueta: "Saber más" }} />
          <ol className="grid gap-4 md:grid-cols-3">
            {[
              { Icono: Search, titulo: "1. Busca", texto: "Escribe el producto. Filtra por zona, precio y disponibilidad." },
              { Icono: MessageCircle, titulo: "2. Consulta", texto: "Revisa la ficha y escribe al comercio por WhatsApp para confirmar." },
              { Icono: Megaphone, titulo: "3. Si no está, pídelo", texto: "Publica una solicitud y recibe respuestas de los comercios." },
            ].map(({ Icono, titulo, texto }) => (
              <li key={titulo} className="rounded-tarjeta border border-piedra-200 bg-white p-5">
                <span className="grid size-11 place-items-center rounded-xl bg-lago-50 text-lago-700">
                  <Icono aria-hidden className="size-5" />
                </span>
                <h3 className="mt-3 font-sans text-lg font-semibold">{titulo}</h3>
                <p className="mt-1 text-piedra-700">{texto}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

async function Categorias() {
  const categorias = await obtenerCategorias();
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
      {categorias.map((c) => (
        <li key={c.id}>
          <Link
            href={`/buscar?cat=${c.id}`}
            className="flex h-full flex-col items-center gap-2 rounded-tarjeta border border-piedra-200 bg-white px-2 py-4 text-center text-sm font-medium text-piedra-800 transition hover:border-lago-300 hover:bg-lago-50 hover:text-lago-900"
          >
            <span className="grid size-11 place-items-center rounded-full bg-piedra-100 text-lago-700">
              <IconoCategoria nombre={c.icono} className="size-5" />
            </span>
            {c.nombre}
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function Recientes() {
  const productos = await productosRecientes(8);
  return (
    <RejillaProductos>
      {productos.map((p) => (
        <TarjetaProducto key={p.id} producto={p} />
      ))}
    </RejillaProductos>
  );
}

const BUSQUEDAS_EJEMPLO = ["Chompa de alpaca", "Terma", "Audífonos", "Alimento"];
const FILTRO_ECONOMICOS = leerFiltros({ max: "10", orden: "precio_asc" });
const FILTRO_ABIERTAS = leerFiltros({ abierto: "1", disp: "disponible", orden: "recientes" });

/** Fila de 4 productos de una búsqueda predefinida; si no hay, no se muestra nada útil que ocultar. */
async function Vitrina({ filtros, sinRepetirRecientes = false }: { filtros: FiltrosBusqueda; sinRepetirRecientes?: boolean }) {
  const [{ productos: todos }, recientes] = await Promise.all([
    buscarProductos(filtros),
    sinRepetirRecientes ? productosRecientes(8) : Promise.resolve([]),
  ]);
  // No repetir lo que ya se ve en "Actualizados recientemente" (si quedan suficientes)
  const vistos = new Set(recientes.map((p) => p.id));
  const nuevos = todos.filter((p) => !vistos.has(p.id));
  const productos = nuevos.length >= 4 ? nuevos : todos;
  if (productos.length === 0) {
    return <p className="rounded-tarjeta border border-dashed border-piedra-300 p-6 text-center text-piedra-700">Por ahora no hay productos aquí. Vuelve más tarde.</p>;
  }
  return (
    <RejillaProductos>
      {productos.slice(0, 4).map((p) => (
        <TarjetaProducto key={p.id} producto={p} />
      ))}
    </RejillaProductos>
  );
}

/** Invitación a comerciantes con fotos del catálogo (antes era una franja punteada poco visible). */
function BannerNegocios() {
  const fotos = [
    { src: "/productos/manta-aguayo-multicolor.jpg", alt: "Manta de aguayo multicolor" },
    { src: "/productos/torito-de-pucara-de-ceramica.jpg", alt: "Torito de Pucará de cerámica" },
    { src: "/productos/chompa-de-alpaca-tejida-a-mano.jpg", alt: "Chompa de alpaca tejida a mano" },
  ];
  return (
    <section aria-labelledby="t-negocios" className="grid overflow-hidden rounded-3xl bg-lago-900 text-white md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="p-8 sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-lago-200">CercaPuno Negocios</p>
        <h2 id="t-negocios" className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
          Abre tu comercio a más búsquedas
        </h2>
        <p className="mt-3 max-w-md text-lago-100">
          Publica gratis tu catálogo, actualiza precios y stock con un toque y recibe consultas directas por WhatsApp.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Link href="/registro?rol=comerciante" className={clasesBoton("secundario", "lg", "border-transparent text-lago-900")}>
            Registrar mi comercio <ArrowRight />
          </Link>
          <Link href="/ayuda" className="font-medium text-lago-100 underline-offset-4 hover:text-white hover:underline">
            ¿Cómo funciona para comercios?
          </Link>
        </div>
      </div>
      <div className="grid min-h-56 grid-cols-2 grid-rows-2 gap-1.5 p-1.5 md:min-h-0">
        {fotos.map((f, i) => (
          <div key={f.src} className={cn("relative overflow-hidden rounded-2xl", i === 0 && "row-span-2")}>
            <Image src={f.src} alt={f.alt} fill sizes="(min-width: 768px) 280px, 50vw" className="object-cover" />
          </div>
        ))}
      </div>
    </section>
  );
}

async function TiendasDestacadas() {
  const tiendas = (await listarTiendas({})).slice(0, 6);
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {tiendas.map((t) => (
        <TarjetaTienda key={t.id} tienda={t} />
      ))}
    </div>
  );
}

/** Foto de Puno en una tarjeta redondeada (sin el corte del degradado anterior). Solo en escritorio. */
function ImagenPortada() {
  return (
    <figure className="animar-revelar relative hidden aspect-[6/7] max-h-[32rem] w-full overflow-hidden rounded-[2rem] shadow-elevada ring-1 ring-piedra-200 lg:block">
      <Image
        src="/hero-puno.webp"
        alt="Vista panorámica de Puno y del lago Titicaca"
        fill
        priority
        sizes="(min-width: 1024px) 460px, 100vw"
        className="origin-[50%_90%] scale-[1.45] object-cover"
      />
      <figcaption className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-sm font-medium text-piedra-800 shadow-sm backdrop-blur">
        <MapPin aria-hidden className="size-4 text-adobe-600" /> Puno · Lago Titicaca
      </figcaption>
    </figure>
  );
}

/** Motivo geométrico inspirado en textiles andinos (decorativo). */
function PatronAndino() {
  return (
    <svg aria-hidden className="absolute inset-0 h-full w-full opacity-[0.07]" preserveAspectRatio="none">
      <defs>
        <pattern id="andino" width="56" height="56" patternUnits="userSpaceOnUse">
          <path d="M28 4 L52 28 L28 52 L4 28 Z M28 16 L40 28 L28 40 L16 28 Z" fill="none" stroke="#1a5267" strokeWidth="2" />
          <rect x="25" y="25" width="6" height="6" fill="#b5461f" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#andino)" />
    </svg>
  );
}
