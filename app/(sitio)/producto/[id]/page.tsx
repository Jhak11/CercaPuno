import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Info, Megaphone, Store, Tag } from "lucide-react";
import { BotonGuardar } from "@/components/producto/boton-guardar";
import { BotonWhatsApp } from "@/components/producto/boton-whatsapp";
import { BotonComparar } from "@/components/comparador/boton-comparar";
import { AccionMisTiendas } from "@/components/tienda/accion-mis-tiendas";
import { EstadoApertura } from "@/components/tienda/estado-apertura";
import { Estrellas } from "@/components/valoraciones/estrellas";
import { GaleriaProducto } from "@/components/producto/galeria-producto";
import { InsigniaDisponibilidad } from "@/components/producto/insignia-disponibilidad";
import { MarcaFrescura } from "@/components/producto/marca-frescura";
import { PrecioProducto } from "@/components/producto/precio-producto";
import { RegistrarVisita } from "@/components/analitica/registrar-visita";
import { RejillaProductos, TarjetaProducto } from "@/components/producto/tarjeta-producto";
import { MapaTienda } from "@/components/tienda/mapa-tienda";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto, MigasDePan, TituloSeccion } from "@/components/ui/varios";
import { EnlaceTarjeta, SignificanteTarjeta, TarjetaEnlace } from "@/components/ui/tarjeta-enlace";
import { RejillaEsqueleto } from "@/components/ui/esqueletos";
import {
  idsGuardados,
  obtenerProducto,
  productosDeTienda,
  productosSimilares,
  type ProductoDetalle,
} from "@/lib/datos";
import { obtenerSesion } from "@/lib/sesion";
import { Reportar } from "@/components/moderacion/reportar";
import { DISPONIBILIDAD } from "@/lib/taxonomia";
import { formatearPrecio } from "@/lib/utils";

export default function PaginaProducto({ params }: PageProps<"/producto/[id]">) {
  return (
    <div className="contenedor-ancho py-8">
      <Suspense fallback={<CargandoFicha />}>
        <Ficha params={params} />
      </Suspense>
    </div>
  );
}

async function Ficha({ params }: { params: PageProps<"/producto/[id]">["params"] }) {
  const { id } = await params;
  const p = await obtenerProducto(id);
  if (!p) notFound();

  const mensaje = `Hola, vi "${p.nombre}" (${formatearPrecio(p.precio_oferta ?? p.precio)}${p.precio_oferta !== null ? ", en oferta" : ""}) en CercaPuno. ¿Lo tienen disponible?`;

  return (
    <>
      <title>{`${p.nombre} · CercaPuno`}</title>
      <RegistrarVisita tienda={p.tienda_id} producto={p.id} />
      <MigasDePan
        className="mb-5"
        migas={[
          { etiqueta: "Inicio", href: "/" },
          ...(p.categoria_padre_id
            ? [
                {
                  etiqueta: p.categoria_padre!,
                  href: `/buscar?cat=${p.categoria_padre_id}`,
                },
              ]
            : []),
          { etiqueta: p.categoria, href: `/buscar?cat=${p.categoria_id}` },
          { etiqueta: p.nombre },
        ]}
      />

      {/* Patrón de foto fija (como Mercari): en escritorio la galería (7 col.) queda fija y solo se desplaza
          la información (5 col.). Al terminar la información termina la fila del grid y la foto se suelta. */}
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:sticky lg:top-[5.5rem] lg:col-span-7 lg:self-start">
          <GaleriaProducto
            fotos={[p.foto_url, ...p.fotos_extra].filter((f): f is string => !!f)}
            alt={p.nombre}
            icono={p.categoria_icono}
          />
        </div>

        <div className="space-y-10 lg:col-span-5">
          <div>
            <div className="border-y border-borde py-5 sm:py-6">
              {/* Qué es → cuánto cuesta → ¿hay? (una sola línea de estado y una sola nota) */}
              <h1 className="text-titulo font-semibold">{p.nombre}</h1>
              <PrecioProducto precio={p.precio} oferta={p} titulo={p.oferta_titulo} variante="ficha" className="mt-3" />

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                <InsigniaDisponibilidad estado={p.disponibilidad} completa className="text-sm" />
                <MarcaFrescura fecha={p.actualizado_en} variante="auto" className="text-sm" />
              </div>
              <p className="mt-3 flex items-start gap-2 text-sm text-piedra-600">
                <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-piedra-500" />
                {p.disponibilidad === "disponible"
                  ? "Precio y existencia los declara el comercio. Confírmalos por WhatsApp antes de ir."
                  : DISPONIBILIDAD[p.disponibilidad].descripcion}
              </p>

              {/* Acción principal clara (en móvil se repite fija abajo) */}
              <div className="mt-6 hidden gap-3 sm:flex">
                <BotonWhatsApp
                  numero={p.tienda_whatsapp}
                  destinatario={p.tienda}
                  tienda={{ id: p.tienda_id, slug: p.tienda_slug }}

                  mensaje={mensaje}
                  className="flex-1"
                />
                <Suspense fallback={<Esqueleto className="h-12 w-32" />}>
                  <Guardar productoId={p.id} />
                </Suspense>
              </div>
              <BotonComparar
                item={{ id: p.id, nombre: p.nombre, foto_url: p.foto_url }}
                variante="ficha"
                className="mt-3 w-full sm:w-auto"
              />
            </div>
          </div>

          {/* Una sola copia (antes se repetían para escritorio y móvil): el orden del DOM sirve a ambos.
              Primero lo que describe al producto; luego, juntos, quién lo vende y dónde está */}
          <section aria-labelledby="t-caracteristicas">
            <Caracteristicas p={p} />
          </section>
          <div className="space-y-6">
            <TarjetaTiendaFicha p={p} />
            <section aria-labelledby="t-ubicacion">
              <Ubicacion p={p} />
            </section>
          </div>
        </div>
      </div>

      {/* Enlaces relacionados */}
      <Suspense fallback={<RejillaEsqueleto n={4} />}>
        <Relacionados p={p} />
      </Suspense>

      <aside className="mt-16 flex flex-col items-start gap-4 rounded-tarjeta border border-cielo-100 bg-cielo-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-piedra-800">
          <strong className="font-semibold">¿No es exactamente lo que buscas?</strong> Pide el producto y los comercios
          te responden.
        </p>
        <Link href={`/pedidos/nuevo?nombre=${encodeURIComponent(p.nombre)}`} className={clasesBoton("acento", "md")}>
          <Megaphone /> Hacer un pedido
        </Link>
      </aside>

      {/* Barra de acción fija en móvil, encima de la barra de pestañas */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-borde bg-white/95 p-3 backdrop-blur sm:hidden">
        <div className="flex gap-2">
          <BotonWhatsApp
            numero={p.tienda_whatsapp}
            destinatario={p.tienda}
            tienda={{ id: p.tienda_id, slug: p.tienda_slug }}

            mensaje={mensaje}
            etiqueta="Consultar"
            tamano="md"
            className="flex-1"
          />
          <Suspense fallback={<Esqueleto className="size-11" />}>
            <Guardar productoId={p.id} soloIcono />
          </Suspense>
        </div>
      </div>
    </>
  );
}

function Caracteristicas({ p }: { p: ProductoDetalle }) {
  return (
    <>
      <h2 id="t-caracteristicas" className="text-seccion font-semibold">
        Características
      </h2>
      <p className="mt-3 max-w-prose whitespace-pre-line text-piedra-800">
        {p.descripcion || "El comercio no agregó una descripción. Consulta los detalles por WhatsApp."}
      </p>
      {p.etiquetas.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Etiquetas">
          {p.etiquetas.map((e) => (
            <li key={e}>
              <Link
                href={`/buscar?q=${encodeURIComponent(e)}`}
                className="interactivo pulsable inline-flex min-h-9 items-center gap-1 rounded-full border border-borde bg-white px-3 text-sm text-piedra-800 hover:border-lago-300 hover:bg-lago-50 hover:text-lago-800"
              >
                <Tag aria-hidden className="size-3.5 text-piedra-500" /> {e}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Reportar tipo="producto" id={p.id} className="-ml-2 mt-4" />
    </>
  );
}

function Ubicacion({ p }: { p: ProductoDetalle }) {
  return (
    <>
      <h2 id="t-ubicacion" className="mb-3 text-seccion font-semibold">
        Ubicación del comercio
      </h2>
      <MapaTienda
        tiendaId={p.tienda_id}
        productoId={p.id}
        lat={p.tienda_lat}
        lng={p.tienda_lng}
        nombre={p.tienda}
        direccion={p.tienda_direccion}
        referencia={p.tienda_referencia}
        zona={p.zona}
      />
    </>
  );
}

async function Guardar({ productoId, soloIcono = false }: { productoId: string; soloIcono?: boolean }) {
  const sesion = await obtenerSesion();
  const guardado = sesion ? (await idsGuardados(sesion.id)).has(productoId) : false;
  return <BotonGuardar productoId={productoId} inicial={guardado} conSesion={!!sesion} soloIcono={soloIcono} />;
}

function TarjetaTiendaFicha({ p }: { p: ProductoDetalle }) {
  return (
    // Quién lo vende: ancla visual (ícono) + nombre + una línea de datos + estado de apertura.
    // Mismo tamaño de texto en todo el bloque; la jerarquía la da el peso, no el tamaño.
    <TarjetaEnlace className="flex-col rounded-tarjeta border border-borde bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cielo-50 text-cielo-600"
        >
          <Store className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-piedra-600">Vendido por</p>
          <h2 className="font-sans text-base font-semibold text-piedra-900">
            <EnlaceTarjeta href={`/comercios/${p.tienda_slug}`} className="line-clamp-2">
              {p.tienda}
            </EnlaceTarjeta>
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-piedra-700">
            <Estrellas promedio={p.tienda_valoracion} total={p.tienda_valoraciones} />
            {p.zona && (
              <>
                <span aria-hidden className="text-piedra-400">·</span>
                <span>{p.zona}</span>
              </>
            )}
          </p>
        </div>
        <span className="relative z-10 shrink-0">
          <Suspense fallback={<Esqueleto className="size-11 rounded-xl" />}>
            <span className="sm:hidden">
              <AccionMisTiendas tienda={{ id: p.tienda_id, nombre: p.tienda }} soloIcono />
            </span>
            <span className="hidden sm:inline-flex">
              <AccionMisTiendas tienda={{ id: p.tienda_id, nombre: p.tienda }} tamano="md" />
            </span>
          </Suspense>
        </span>
      </div>
      <EstadoApertura estado={p.apertura} className="mt-3" />
      <SignificanteTarjeta className="mt-4 border-t border-borde pt-3">Ver comercio y su catálogo</SignificanteTarjeta>
    </TarjetaEnlace>
  );
}

async function Relacionados({ p }: { p: ProductoDetalle }) {
  const [deLaTienda, similares] = await Promise.all([
    productosDeTienda(p.tienda_id, { excluir: p.id, limite: 5 }),
    productosSimilares(p),
  ]);
  return (
    <>
      {deLaTienda.length > 0 && (
        <section aria-labelledby="t-tienda" className="mt-16">
          <TituloSeccion
            id="t-tienda"
            titulo={`Más de ${p.tienda}`}
            enlace={{
              href: `/comercios/${p.tienda_slug}`,
              etiqueta: "Ver catálogo",
            }}
          />
          <RejillaProductos>
            {deLaTienda.slice(0, 4).map((x) => (
              <TarjetaProducto key={x.id} producto={x} ocultarTienda />
            ))}
          </RejillaProductos>
        </section>
      )}
      {similares.length > 0 && (
        <section aria-labelledby="t-similares" className="mt-16">
          <TituloSeccion
            id="t-similares"
            titulo="En otros comercios"
            enlace={{
              href: `/buscar?cat=${p.categoria_id}`,
              etiqueta: `Más en ${p.categoria}`,
            }}
          />
          <RejillaProductos>
            {similares.map((x) => (
              <TarjetaProducto key={x.id} producto={x} />
            ))}
          </RejillaProductos>
        </section>
      )}
    </>
  );
}

function CargandoFicha() {
  return (
    <div aria-busy="true" aria-label="Cargando producto">
      <Esqueleto className="mb-5 h-4 w-64" />
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        <Esqueleto className="aspect-square w-full rounded-3xl sm:aspect-[4/3] lg:col-span-7 lg:max-h-[calc(100dvh-12.5rem)]" />
        <div className="space-y-4 lg:col-span-5">
          <Esqueleto className="h-7 w-48" />
          <Esqueleto className="h-10 w-4/5" />
          <Esqueleto className="h-9 w-32" />
          <Esqueleto className="h-16 w-full" />
          <Esqueleto className="h-12 w-full" />
          <Esqueleto className="h-32 w-full" />
        </div>
      </div>
    </div>
  );
}
