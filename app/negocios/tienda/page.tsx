import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioTienda } from "@/components/negocios/formulario-tienda";
import { Esqueleto } from "@/components/ui/varios";
import { PerfilCompleto } from "@/components/negocios/perfil-completo";
import { horariosDeTienda, obtenerCategorias, obtenerZonas } from "@/lib/datos";
import Link from "next/link";
import { Plus } from "lucide-react";
import { CupoPlan } from "@/components/negocios/cupo-plan";
import { clasesBoton } from "@/components/ui/boton";
import { miPlan, miTienda, misTiendas } from "@/lib/datos-negocios";
import { exigirComerciante } from "@/lib/sesion";
import { TituloPanel } from "@/components/panel/panel";
import { EliminarComercio } from "@/components/negocios/eliminar-comercio";
import { AvisoUrl } from "@/components/ui/aviso-url";

export const metadata: Metadata = { title: "Mi comercio" };

export default function PaginaMiTienda({ searchParams }: PageProps<"/negocios/tienda">) {
  return (
    <Suspense fallback={<Esqueleto className="h-[36rem]" />}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/negocios/tienda">["searchParams"] }) {
  const { aviso } = await searchParams;
  const sesion = await exigirComerciante("/negocios/tienda");
  const [tienda, categorias, zonas, comercios, plan] = await Promise.all([
    miTienda(sesion.id),
    obtenerCategorias(),
    obtenerZonas(),
    misTiendas(sesion.id),
    miPlan(sesion.id),
  ]);
  const horarios = tienda ? await horariosDeTienda(tienda.id) : [];
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios · Comercio"
        titulo={tienda ? "Mi comercio" : "Registra tu comercio"}
        descripcion={
          tienda
            ? "Estos datos aparecen en la página de tu comercio y en cada producto."
            : "Así te encontrarán los compradores de Puno."
        }
      />
      <AvisoUrl
        aviso={aviso}
        mensajes={{
          "comercio-eliminado":
            tienda
              ? `Comercio eliminado. Ahora gestionas ${tienda.nombre}.`
              : "Comercio eliminado. Cuando quieras, registra otro con este formulario.",
        }}
      />
      {tienda && <PerfilCompleto tienda={tienda} className="mb-6 max-w-3xl" />}
      <div className="border-y animar-entrada max-w-3xl border-borde py-5 sm:py-8">
        <FormularioTienda tienda={tienda} categorias={categorias} zonas={zonas} horarios={horarios} />
      </div>
      {tienda && (
        <CupoPlan
          className="mt-10 max-w-3xl"
          usados={comercios.length}
          maximo={plan.max_comercios}
          plan={plan.nombre}
          unidad={["comercio", "comercios"]}
          detalle="por cuenta"
        >
          {comercios.length < plan.max_comercios ? (
            <Link href="/negocios/tienda/nuevo" className={clasesBoton("secundario")}>
              <Plus /> Agregar otro comercio
            </Link>
          ) : (
            <p className="text-sm text-piedra-600">Cambia de comercio desde el selector de la cabecera.</p>
          )}
        </CupoPlan>
      )}
      {tienda && (
        <EliminarComercio
          comercio={comercios.find((c) => c.id === tienda.id) ?? { id: tienda.id, nombre: tienda.nombre, productos: 0, suspendida: false }}
          otros={comercios.length - 1}
        />
      )}
    </>
  );
}
