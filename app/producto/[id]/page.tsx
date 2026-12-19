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
import { RejillaProductos, TarjetaProducto } from "@/components/producto/tarjeta-producto";
import { MapaTienda } from "@/components/tienda/mapa-tienda";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto, MigasDePan, TituloSeccion } from "@/components/ui/varios";
import { RejillaEsqueleto } from "@/components/ui/esqueletos";
import { idsGuardados, obtenerProducto, productosDeTienda, productosSimilares, type ProductoDetalle } from "@/lib/datos";
import { obtenerSesion } from "@/lib/sesion";
import { Reportar } from "@/components/moderacion/reportar";
import { DISPONIBILIDAD } from "@/lib/taxonomia";
import { formatearPrecio, formatearTelefono } from "@/lib/utils";

export default function PaginaProducto({ params }: PageProps<"/producto/[id]">) {
  return (
    <div className="contenedor py-6">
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

  const mensaje = `Hola, vi "${p.nombre}" (${formatearPrecio(p.precio)}) en CercaPuno. ¿Lo tienen disponible?`;

  return (
    <>
      <title>{`${p.nombre} · CercaPuno`}</title>
      <MigasDePan
        className="mb-5"
        migas={[
          { etiqueta: "Inicio", href: "/" },
          ...(p.categoria_padre_id ? [{ etiqueta: p.categoria_padre!, href: `/buscar?cat=${p.categoria_padre_id}` }] : []),
          { etiqueta: p.categoria, href: `/buscar?cat=${p.categoria_id}` },
          { etiqueta: p.nombre },
        ]}
      />

      {/* Escritorio: izquierda galería + características; derecha datos, tienda y mapa (sin huecos) */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-1 lg:row-start-1">
          <GaleriaProducto
            fotos={[p.foto_url, ...p.fotos_extra].filter((f): f is string => !!f)}
            alt={p.nombre}
            icono={p.categoria_icono}
          />
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <InsigniaDisponibilidad estado={p.disponibilidad} completa className="text-sm" />
          <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">{p.nombre}</h1>
          <p className="mt-3 text-3xl font-bold text-piedra-900">{formatearPrecio(p.precio)}</p>
          <p className="mt-1 text-sm text-piedra-600">Precio declarado por el comercio. Puede variar: confírmalo al consultar.</p>

          <MarcaFrescura fecha={p.actualizado_en} variante="detallada" className="mt-4" />

          <p className="mt-3 flex items-start gap-2 text-sm text-piedra-700">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-piedra-500" />
            {DISPONIBILIDAD[p.disponibilidad].descripcion}
          </p>

          {/* Acción principal clara (en móvil se repite fija abajo) */}
          <div className="mt-6 hidden gap-3 sm:flex">
            <BotonWhatsApp numero={p.tienda_whatsapp} destinatario={p.tienda} tienda={{ id: p.tienda_id, slug: p.tienda_slug }} mensaje={mensaje} className="flex-1" />
            <Suspense fallback={<Esqueleto className="h-12 w-32" />}>
              <Guardar productoId={p.id} />
            </Suspense>
          </div>
          <BotonComparar item={{ id: p.id, nombre: p.nombre, foto_url: p.foto_url }} variante="ficha" className="mt-3 w-full sm:w-auto" />

          <TarjetaTiendaFicha p={p} />

          <section aria-labelledby="t-ubicacion" className="mt-8">
            <h2 id="t-ubicacion" className="mb-3 text-2xl font-semibold">
              Ubicación del comercio
            </h2>
            <MapaTienda
              lat={p.tienda_lat}
              lng={p.tienda_lng}
              nombre={p.tienda}
              direccion={p.tienda_direccion}
              referencia={p.tienda_referencia}
              zona={p.zona}
            />
          </section>
        </div>

        <section aria-labelledby="t-caracteristicas" className="lg:col-start-1 lg:row-start-2">
          <h2 id="t-caracteristicas" className="text-2xl font-semibold">
            Características
          </h2>
          <p className="mt-3 whitespace-pre-line text-piedra-800">{p.descripcion || "El comercio no agregó una descripción. Consulta los detalles por WhatsApp."}</p>
          {p.etiquetas.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Etiquetas">
              {p.etiquetas.map((e) => (
                <li key={e}>
                  <Link
                    href={`/buscar?q=${encodeURIComponent(e)}`}
                    className="inline-flex items-center gap-1 rounded-full bg-piedra-100 px-3 py-1 text-sm text-piedra-800 hover:bg-piedra-200"
                  >
                    <Tag aria-hidden className="size-3.5 text-piedra-500" /> {e}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Reportar tipo="producto" id={p.id} className="-ml-2 mt-4" />
        </section>
      </div>

      {/* Enlaces relacionados */}
      <Suspense fallback={<RejillaEsqueleto n={4} />}>
        <Relacionados p={p} />
      </Suspense>

      <aside className="mt-12 flex flex-col items-start gap-4 rounded-tarjeta border border-adobe-100 bg-adobe-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-piedra-800">
          <strong className="font-semibold">¿No es exactamente lo que buscas?</strong> Pide el producto y los comercios te responden.
        </p>
        <Link href={`/solicitudes/nueva?nombre=${encodeURIComponent(p.nombre)}`} className={clasesBoton("acento", "md")}>
          <Megaphone /> Pedir un producto
        </Link>
      </aside>

      {/* Barra de acción fija en móvil, encima de la barra de pestañas */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-piedra-200 bg-white/95 p-3 backdrop-blur sm:hidden">
        <div className="flex gap-2">
          <BotonWhatsApp numero={p.tienda_whatsapp} destinatario={p.tienda} tienda={{ id: p.tienda_id, slug: p.tienda_slug }} mensaje={mensaje} etiqueta="Consultar" tamano="md" className="flex-1" />
          <Suspense fallback={<Esqueleto className="size-11" />}>
            <Guardar productoId={p.id} soloIcono />
          </Suspense>
        </div>
      </div>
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
    <div className="mt-6 rounded-tarjeta border border-piedra-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-piedra-600">Lo vende</p>
      <div className="mt-1 flex items-center justify-between gap-3">
        <Link href={`/comercios/${p.tienda_slug}`} className="flex items-center gap-2 text-lg font-semibold hover:text-lago-700 hover:underline">
          <Store aria-hidden className="size-5 text-adobe-600" />
          {p.tienda}
        </Link>
        <span className="flex shrink-0 items-center gap-2">
          <Link href={`/comercios/${p.tienda_slug}`} className="text-sm font-medium text-lago-700 hover:underline">
            Ver comercio
          </Link>
          <Suspense fallback={<Esqueleto className="size-11 rounded-xl" />}>
            <AccionMisTiendas tienda={{ id: p.tienda_id, nombre: p.tienda }} soloIcono />
          </Suspense>
        </span>
      </div>
      <ul className="mt-2 space-y-1 text-sm text-piedra-700">
        {p.zona && <li>{p.zona}</li>}
        <li>
          <EstadoApertura estado={p.apertura} />
        </li>
        <li>
          <Estrellas promedio={p.tienda_valoracion} total={p.tienda_valoraciones} />
        </li>
        <li>WhatsApp: {formatearTelefono(p.tienda_whatsapp)}</li>
      </ul>
    </div>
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
        <section aria-labelledby="t-tienda" className="mt-12">
          <TituloSeccion id="t-tienda" titulo={`Más de ${p.tienda}`} enlace={{ href: `/comercios/${p.tienda_slug}`, etiqueta: "Ver catálogo" }} />
          <RejillaProductos>
            {deLaTienda.slice(0, 4).map((x) => (
              <TarjetaProducto key={x.id} producto={x} ocultarTienda />
            ))}
          </RejillaProductos>
        </section>
      )}
      {similares.length > 0 && (
        <section aria-labelledby="t-similares" className="mt-12">
          <TituloSeccion id="t-similares" titulo="En otros comercios" enlace={{ href: `/buscar?cat=${p.categoria_id}`, etiqueta: `Más en ${p.categoria}` }} />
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
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Esqueleto className="aspect-[4/3] w-full rounded-3xl" />
        <div className="space-y-4">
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
