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
import { miPlan, miTienda, misProductos } from "@/lib/datos-negocios";
import { mensajeLimiteProductos } from "@/lib/taxonomia";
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
  const [total, plan] = await Promise.all([misProductos(sesion.id).then((ps) => ps.length), miPlan(sesion.id)]);
  if (total >= plan.max_productos) {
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
        {mensajeLimiteProductos(plan.max_productos, plan.nombre)}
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
      <div className="border-y max-w-3xl border-borde py-5 sm:py-7">
        <FormularioProducto producto={null} categorias={categorias} rubroId={tienda.rubro_id} />
      </div>
    </>
  );
}
