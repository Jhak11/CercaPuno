import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioProducto } from "@/components/negocios/formulario-producto";
import { SinTienda } from "@/components/negocios/sin-tienda";
import { AvisoUrl } from "@/components/ui/aviso-url";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";
import { obtenerCategorias } from "@/lib/datos";
import Link from "next/link";
import { PackageX } from "lucide-react";
import { clasesBoton } from "@/components/ui/boton";
import { EstadoVacio } from "@/components/ui/varios";
import { miTienda, misProductos } from "@/lib/datos-negocios";
import { LIMITE_PRODUCTOS, MENSAJE_LIMITE } from "@/lib/taxonomia";
import { exigirComerciante } from "@/lib/sesion";

export const metadata: Metadata = { title: "Publicar producto" };

export default function PaginaNuevoProducto({ searchParams }: PageProps<"/negocios/productos/nuevo">) {
  return (
    <Suspense fallback={<Esqueleto className="h-[36rem]" />}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/negocios/productos/nuevo">["searchParams"] }) {
  const [sesion, sp] = await Promise.all([exigirComerciante("/negocios/productos/nuevo"), searchParams]);
  const [tienda, categorias] = await Promise.all([miTienda(sesion.id), obtenerCategorias()]);
  if (!tienda) return <SinTienda />;
  const publicados = (await misProductos(sesion.id)).filter((p) => p.activo).length;
  if (publicados >= LIMITE_PRODUCTOS) {
    return (
      <EstadoVacio
        icono={<PackageX />}
        titulo="Llegaste al límite de productos"
        acciones={
          <Link href="/negocios/productos" className={clasesBoton("primario")}>
            Ir a mis productos
          </Link>
        }
      >
        {MENSAJE_LIMITE}
      </EstadoVacio>
    );
  }
  return (
    <>
      <MigasDePan
        className="mb-4"
        migas={[{ etiqueta: "Mis productos", href: "/negocios/productos" }, { etiqueta: "Publicar producto" }]}
      />
      <AvisoUrl
        aviso={sp.aviso}
        mensajes={{
          "tienda-creada": "¡Comercio registrado! Ahora publica tu primer producto.",
        }}
      />
      <h1 className="mb-6 text-titulo font-semibold">Publicar producto</h1>
      <div className="max-w-3xl rounded-[1.25rem] border border-borde bg-white shadow-tarjeta p-5 sm:p-7">
        <FormularioProducto producto={null} categorias={categorias} rubroId={tienda.rubro_id} />
      </div>
    </>
  );
}
