import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Megaphone, MessageCircle, Search, Store } from "lucide-react";
import { Buscador, BuscadorEsqueleto } from "@/components/busqueda/buscador";
import { RejillaProductos, TarjetaProducto } from "@/components/producto/tarjeta-producto";
import { TarjetaTienda } from "@/components/tienda/tarjeta-tienda";
import { clasesBoton } from "@/components/ui/boton";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { Esqueleto, TituloSeccion } from "@/components/ui/varios";
import { RejillaEsqueleto } from "@/components/ui/esqueletos";
import { listarTiendas, obtenerCategorias, productosRecientes } from "@/lib/datos";

export default function Inicio() {
  return (
    <>
      {/* Portada: el buscador es el protagonista (tarea principal) */}
      <section className="relative overflow-hidden border-b border-piedra-200 bg-gradient-to-b from-lago-50 to-piedra-50">
        <PatronAndino />
        <div className="contenedor relative grid grid-cols-[minmax(0,1fr)] items-stretch lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
          <div className="min-w-0 py-12 sm:py-20">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-sm font-medium text-lago-800 ring-1 ring-lago-100">
              <Store aria-hidden className="size-4" /> Tiendas locales de Puno
            </p>
            <h1 className="max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">
              Encuentra lo que buscas <span className="text-adobe-600">antes de salir</span> de casa
            </h1>
            <p className="mt-4 max-w-xl text-lg text-piedra-700">
              Revisa qué tiendas lo tienen, a qué precio y cuándo actualizaron su información. Luego escríbeles por WhatsApp.
            </p>
            <div className="mt-8 max-w-2xl">
              <Suspense fallback={<BuscadorEsqueleto variante="portada" />}>
                <Buscador variante="portada" />
              </Suspense>
            </div>
            <p className="mt-4 text-sm text-piedra-700">
              ¿No lo encuentras?{" "}
              <Link href="/solicitudes/nueva" className="font-medium text-adobe-700 underline-offset-2 hover:underline">
                Pídelo y las tiendas te responden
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
            descripcion="Productos cuya disponibilidad confirmaron las tiendas hace poco."
            enlace={{ href: "/buscar?orden=recientes", etiqueta: "Ver todos" }}
          />
          <Suspense fallback={<RejillaEsqueleto />}>
            <Recientes />
          </Suspense>
        </section>

        {/* Puente hacia el flujo de búsqueda inversa */}
        <section className="grid items-center gap-6 rounded-3xl bg-adobe-600 p-8 text-white sm:p-10 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-3xl font-semibold text-white">¿No encuentras lo que necesitas?</h2>
            <p className="mt-2 max-w-xl text-adobe-50">
              Publica una solicitud con lo que buscas. Las tiendas de Puno que lo tengan te responderán con su precio.
            </p>
          </div>
          <Link href="/solicitudes/nueva" className={clasesBoton("secundario", "lg", "border-transparent text-adobe-800")}>
            <Megaphone /> Pedir un producto
          </Link>
        </section>

        <section aria-labelledby="t-tiendas">
          <TituloSeccion id="t-tiendas" titulo="Tiendas en CercaPuno" enlace={{ href: "/tiendas", etiqueta: "Ver directorio" }} />
          <Suspense fallback={<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Esqueleto key={i} className="h-32" />)}</div>}>
            <TiendasDestacadas />
          </Suspense>
        </section>

        <section aria-labelledby="t-como">
          <TituloSeccion id="t-como" titulo="Cómo funciona" enlace={{ href: "/como-funciona", etiqueta: "Saber más" }} />
          <ol className="grid gap-4 md:grid-cols-3">
            {[
              { Icono: Search, titulo: "1. Busca", texto: "Escribe el producto. Filtra por zona, precio y disponibilidad." },
              { Icono: MessageCircle, titulo: "2. Consulta", texto: "Revisa la ficha y escribe a la tienda por WhatsApp para confirmar." },
              { Icono: Megaphone, titulo: "3. Si no está, pídelo", texto: "Publica una solicitud y recibe respuestas de las tiendas." },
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

async function TiendasDestacadas() {
  const tiendas = (await listarTiendas({})).slice(0, 6);
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {tiendas.map((t) => (
        <TarjetaTienda key={t.id} tienda={t} />
      ))}
      <Link
        href="/registro?rol=comerciante"
        className="flex items-center justify-between gap-3 rounded-tarjeta border border-dashed border-piedra-300 p-4 text-piedra-800 hover:border-lago-400 hover:bg-white md:col-span-2 lg:col-span-3"
      >
        <span>
          <strong className="font-semibold">¿Tienes una tienda en Puno?</strong> Publica tus productos gratis y recibe pedidos.
        </span>
        <ArrowRight aria-hidden className="size-5 shrink-0 text-lago-700" />
      </Link>
    </div>
  );
}

/** Foto de Puno a la altura del bloque principal, pegada a la derecha y con fade a la izquierda. */
function ImagenPortada() {
  return (
    <figure className="relative hidden h-full lg:-mr-[calc(max(0px,(100vw-72rem)/2)+1.5rem)] lg:block">
      <div className="relative h-full w-full overflow-hidden rounded-l-tarjeta [-webkit-mask-image:linear-gradient(to_right,transparent,black_20%)] [mask-image:linear-gradient(to_right,transparent,black_20%)]">
        <Image
          src="/hero-puno.webp"
          alt="Vista panorámica de Puno y del lago Titicaca"
          fill
          priority
          sizes="(min-width: 1024px) 420px, 100vw"
          className="object-cover"
        />
      </div>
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
