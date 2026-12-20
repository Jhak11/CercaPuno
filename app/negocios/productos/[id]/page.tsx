import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormularioProducto } from "@/components/negocios/formulario-producto";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";
import { AvisoModeracion } from "@/components/moderacion/aviso-moderacion";
import { obtenerCategorias } from "@/lib/datos";
import { miProducto, miTienda } from "@/lib/datos-negocios";
import { ofertaDeProducto } from "@/lib/datos-ofertas";
import { OfertaProducto } from "@/components/negocios/oferta-producto";
import { exigirComerciante } from "@/lib/sesion";
import { urlPrevia } from "@/lib/modo";

export const metadata: Metadata = { title: "Editar producto" };

export default function PaginaEditarProducto({ params }: PageProps<"/negocios/productos/[id]">) {
  return (
    <Suspense fallback={<Esqueleto className="h-[36rem]" />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/negocios/productos/[id]">["params"] }) {
  const { id } = await params;
  const sesion = await exigirComerciante(`/negocios/productos/${id}`);
  const [producto, tienda, categorias, oferta] = await Promise.all([
    miProducto(sesion.id, id),
    miTienda(sesion.id),
    obtenerCategorias(),
    ofertaDeProducto(sesion.id, id),
  ]);
  if (!producto) notFound();
  // ¿La oferta que se le aplica hoy viene de una campaña (y no de la oferta propia)?
  const propiaPct =
    oferta.propia && oferta.propia.estado === "vigente" && producto.precio
      ? oferta.propia.tipo === "porcentaje"
        ? oferta.propia.valor
        : ((producto.precio - oferta.propia.valor) / producto.precio) * 100
      : 0;
  const campana =
    oferta.vigente && oferta.vigente.descuento > Math.round(propiaPct)
      ? {
          descuento: oferta.vigente.descuento,
          titulo: oferta.vigente.oferta_titulo,
          hasta: oferta.vigente.oferta_hasta,
        }
      : null;
  return (
    <>
      <MigasDePan
        className="mb-4"
        migas={[{ etiqueta: "Mis productos", href: "/negocios/productos" }, { etiqueta: producto.nombre }]}
      />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-titulo font-semibold">Editar producto</h1>
        {producto.activo && !producto.oculto_en && (
          <Link
            href={urlPrevia(`/producto/${producto.id}`)}
            target="_blank"
            className="inline-flex items-center gap-1 text-sm font-medium text-lago-700 enlace"
          >
            Ver como comprador <ExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </Link>
        )}
      </div>
      {producto.oculto_en && (
        <AvisoModeracion
          className="mb-6"
          ayuda="/negocios/ayuda#moderacion"
          titulo="Ocultamos este producto: los compradores no lo ven."
          motivo={producto.oculto_motivo}
        />
      )}
      <div className="border-y max-w-3xl border-borde py-5 sm:py-7">
        <FormularioProducto producto={producto} categorias={categorias} rubroId={tienda?.rubro_id ?? null} />
      </div>
      <div className="mt-10 max-w-3xl">
        <OfertaProducto
          productoId={producto.id}
          precio={producto.precio}
          propia={oferta.propia}
          campana={campana}
          bloqueadaHasta={oferta.bloqueadaHasta}
        />
      </div>
    </>
  );
}
