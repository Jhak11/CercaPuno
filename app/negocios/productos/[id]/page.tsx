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
  const [producto, tienda, categorias] = await Promise.all([
    miProducto(sesion.id, id),
    miTienda(sesion.id),
    obtenerCategorias(),
  ]);
  if (!producto) notFound();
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
          titulo="Ocultamos este producto: los compradores no lo ven."
          motivo={producto.oculto_motivo}
        />
      )}
      <div className="max-w-3xl rounded-[1.25rem] border border-borde bg-white shadow-tarjeta p-5 sm:p-7">
        <FormularioProducto producto={producto} categorias={categorias} rubroId={tienda?.rubro_id ?? null} />
      </div>
    </>
  );
}
