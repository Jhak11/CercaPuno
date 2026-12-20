import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Store } from "lucide-react";
import { FormularioTienda } from "@/components/negocios/formulario-tienda";
import { CupoPlan } from "@/components/negocios/cupo-plan";
import { TituloPanel } from "@/components/panel/panel";
import { clasesBoton } from "@/components/ui/boton";
import { EstadoVacio, Esqueleto } from "@/components/ui/varios";
import { obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { miPlan, misTiendas } from "@/lib/datos-negocios";
import { exigirComerciante } from "@/lib/sesion";
import { mensajeLimiteComercios } from "@/lib/taxonomia";

export const metadata: Metadata = { title: "Agregar comercio" };

export default function PaginaNuevoComercio() {
  return (
    <Suspense fallback={<Esqueleto className="h-[36rem]" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const sesion = await exigirComerciante("/negocios/tienda/nuevo");
  const [tiendas, plan, categorias, zonas] = await Promise.all([
    misTiendas(sesion.id),
    miPlan(sesion.id),
    obtenerCategorias(),
    obtenerZonas(),
  ]);
  const lleno = tiendas.length >= plan.max_comercios;

  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios · Comercio"
        titulo="Agregar comercio"
        descripcion="Otro local o sucursal con su propio catálogo, horario, ubicación y seguidores. Lo gestionas desde esta misma cuenta."
      />
      <CupoPlan
        className="mb-6 max-w-3xl"
        usados={tiendas.length}
        maximo={plan.max_comercios}
        plan={plan.nombre}
        unidad={["comercio", "comercios"]}
        detalle="por cuenta"
      />
      {lleno ? (
        <EstadoVacio
          icono={<Store />}
          titulo="Ya tienes todos los comercios de tu plan"
          acciones={
            <Link href="/negocios/tienda" className={clasesBoton("primario")}>
              Ir a mi comercio
            </Link>
          }
        >
          {mensajeLimiteComercios(plan.max_comercios, plan.nombre)}
        </EstadoVacio>
      ) : (
        <div className="border-y animar-entrada max-w-3xl border-borde py-5 sm:py-8">
          <FormularioTienda tienda={null} categorias={categorias} zonas={zonas} horarios={[]} nuevo />
        </div>
      )}
    </>
  );
}
