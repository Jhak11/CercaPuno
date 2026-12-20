import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, Scale, Search, Store, TrendingDown } from "lucide-react";
import {
  CopiarEnlace,
  QuitarDeComparacion,
  RedirigirASeleccion,
  SincronizarSeleccion,
} from "@/components/comparador/acciones-comparar";
import { BotonWhatsApp } from "@/components/producto/boton-whatsapp";
import { ImagenProducto } from "@/components/producto/imagen-producto";
import { PrecioProducto } from "@/components/producto/precio-producto";
import { InsigniaDisponibilidad } from "@/components/producto/insignia-disponibilidad";
import { MarcaFrescura } from "@/components/producto/marca-frescura";
import { EstadoApertura } from "@/components/tienda/estado-apertura";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto, EstadoVacio, MigasDePan } from "@/components/ui/varios";
import { Estrellas } from "@/components/valoraciones/estrellas";
import { compararProductos, type ProductoComparado } from "@/lib/datos";
import { cn, formatearPrecio } from "@/lib/utils";

export const metadata: Metadata = { title: "Comparar productos" };

export default function PaginaComparar({ searchParams }: PageProps<"/comparar">) {
  return (
    <div className="contenedor py-6">
      <MigasDePan className="mb-4" migas={[{ etiqueta: "Inicio", href: "/" }, { etiqueta: "Comparar productos" }]} />
      <Suspense fallback={<Esqueleto className="h-[32rem]" />}>
        <Comparacion searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Comparacion({ searchParams }: { searchParams: PageProps<"/comparar">["searchParams"] }) {
  const sp = await searchParams;
  const ids = (typeof sp.ids === "string" ? sp.ids.split(",") : []).slice(0, 4);
  const productos = ids.length ? await compararProductos(ids) : [];

  if (productos.length === 0) {
    return (
      <>
        {!ids.length && sp.vacio !== "1" && <RedirigirASeleccion />}
        <h1 className="mb-6 text-titulo font-semibold">Comparar productos</h1>
        <EstadoVacio
          icono={<Scale />}
          titulo="Aún no elegiste productos para comparar"
          acciones={
            <Link href="/buscar" className={clasesBoton("primario")}>
              <Search /> Buscar productos
            </Link>
          }
        >
          Toca «Comparar» en hasta 4 productos y míralos aquí lado a lado: precio, disponibilidad, comercio y horario.
        </EstadoVacio>
      </>
    );
  }

  // Se compara el precio vigente: si un producto está en oferta, cuenta su precio de oferta
  const vigente = (p: ProductoComparado) => p.precio_oferta ?? p.precio;
  const conPrecio = productos.filter((p) => vigente(p) !== null);
  const minimo = conPrecio.length >= 2 ? Math.min(...conPrecio.map((p) => vigente(p)!)) : null;
  const idsValidos = productos.map((p) => p.id);

  const filas: {
    titulo: string;
    celda: (p: ProductoComparado) => React.ReactNode;
  }[] = [
    {
      titulo: "Precio",
      celda: (p) => (
        <div>
          <PrecioProducto precio={p.precio} oferta={p} />
          {minimo !== null &&
            vigente(p) !== null &&
            (vigente(p) === minimo ? (
              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-exito-50 px-2 py-0.5 text-xs font-semibold text-exito-700">
                <TrendingDown aria-hidden className="size-3.5" /> Más barato
              </p>
            ) : (
              <p className="mt-1 text-sm text-piedra-600">+{formatearPrecio(vigente(p)! - minimo)} que el más barato</p>
            ))}
        </div>
      ),
    },
    {
      titulo: "Disponibilidad",
      celda: (p) => <InsigniaDisponibilidad estado={p.disponibilidad} completa ayuda />,
    },
    {
      titulo: "Actualizado",
      celda: (p) => <MarcaFrescura fecha={p.actualizado_en} />,
    },
    {
      titulo: "Comercio",
      celda: (p) => (
        <div className="space-y-1">
          <Link
            href={`/comercios/${p.tienda_slug}`}
            className="inline-flex items-center gap-1.5 font-semibold hover:text-lago-700 hover:underline"
          >
            <Store aria-hidden className="size-4 text-cielo-600" /> {p.tienda}
          </Link>
          <Estrellas promedio={p.tienda_valoracion} total={p.tienda_valoraciones} className="block" />
        </div>
      ),
    },
    {
      titulo: "Horario",
      celda: (p) => <EstadoApertura estado={p.apertura} className="flex-wrap" />,
    },
    { titulo: "Zona", celda: (p) => p.zona ?? "—" },
    { titulo: "Categoría", celda: (p) => p.categoria },
    {
      titulo: "Descripción",
      celda: (p) => <p className="line-clamp-4 text-sm text-piedra-700">{p.descripcion ?? "Sin descripción"}</p>,
    },
  ];

  return (
    <>
      <SincronizarSeleccion
        items={productos.map((p) => ({
          id: p.id,
          nombre: p.nombre,
          foto_url: p.foto_url,
        }))}
      />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-titulo font-semibold">Comparar productos</h1>
          <p className="mt-1 text-piedra-700">
            {productos.length < ids.length && "Algún producto ya no está disponible. "}
            {productos.length === 1
              ? "Agrega al menos otro producto para comparar."
              : `Comparando ${productos.length} productos lado a lado.`}
          </p>
        </div>
        <div className="flex gap-2">
          <CopiarEnlace />
          <Link href="/buscar" className={clasesBoton("secundario", "sm")}>
            <Search /> Agregar otro
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-borde bg-white">
        <table className="w-full min-w-[40rem] border-collapse text-left">
          <caption className="sr-only">Comparación de {productos.length} productos</caption>
          <thead>
            <tr className="align-top">
              <td className="sticky left-0 z-10 w-36 bg-white p-4" />
              {productos.map((p) => (
                <th key={p.id} scope="col" className="min-w-52 border-l border-piedra-100 p-4 font-normal">
                  <ImagenProducto
                    src={p.foto_url}
                    alt={p.nombre}
                    icono={p.categoria_icono}
                    className="aspect-[4/3] rounded-xl"
                  />
                  <Link
                    href={`/producto/${p.id}`}
                    className="mt-3 block font-sans text-base font-semibold leading-snug hover:text-lago-700 hover:underline"
                  >
                    {p.nombre}
                  </Link>
                  <QuitarDeComparacion id={p.id} ids={idsValidos} nombre={p.nombre} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.titulo} className="border-t border-piedra-100 align-top">
                <th scope="row" className="sticky left-0 z-10 bg-piedra-50 p-4 text-sm font-semibold text-piedra-700">
                  {f.titulo}
                </th>
                {productos.map((p) => (
                  <td
                    key={p.id}
                    className={cn(
                      "border-l border-piedra-100 p-4",
                      f.titulo === "Precio" && p.precio === minimo && "bg-exito-50/40",
                    )}
                  >
                    {f.celda(p)}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-piedra-100 align-top">
              <th scope="row" className="sticky left-0 z-10 bg-piedra-50 p-4 text-sm font-semibold text-piedra-700">
                Contactar
              </th>
              {productos.map((p) => (
                <td key={p.id} className="space-y-2 border-l border-piedra-100 p-4">
                  <BotonWhatsApp
                    numero={p.tienda_whatsapp}
                    destinatario={p.tienda}
                    tienda={{ id: p.tienda_id, slug: p.tienda_slug }}
                    mensaje={`Hola ${p.tienda}, vi "${p.nombre}" en CercaPuno. ¿Sigue disponible?`}
                    etiqueta="Consultar"
                    tamano="md"
                    className="w-full"
                  />
                  <Link href={`/producto/${p.id}`} className={clasesBoton("secundario", "sm", "w-full")}>
                    <ExternalLink /> Ver ficha
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
