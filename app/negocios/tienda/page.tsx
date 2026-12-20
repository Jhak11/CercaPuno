import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioTienda } from "@/components/negocios/formulario-tienda";
import { Esqueleto } from "@/components/ui/varios";
import { PerfilCompleto } from "@/components/negocios/perfil-completo";
import { horariosDeTienda, obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { miTienda } from "@/lib/datos-negocios";
import { exigirComerciante } from "@/lib/sesion";
import { TituloPanel } from "@/components/panel/panel";

export const metadata: Metadata = { title: "Mi comercio" };

export default function PaginaMiTienda() {
  return (
    <Suspense fallback={<Esqueleto className="h-[36rem]" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const sesion = await exigirComerciante("/negocios/tienda");
  const [tienda, categorias, zonas] = await Promise.all([miTienda(sesion.id), obtenerCategorias(), obtenerZonas()]);
  const horarios = tienda ? await horariosDeTienda(tienda.id) : [];
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios · Comercio"
        titulo={tienda ? "Mi comercio" : "Registra tu comercio"}
        descripcion={
          tienda
            ? "Estos datos aparecen en tu perfil público y en cada producto."
            : "Así te encontrarán los compradores de Puno."
        }
      />
      {tienda && <PerfilCompleto tienda={tienda} className="mb-6 max-w-3xl" />}
      <div className="animar-entrada max-w-3xl rounded-[1.25rem] border border-borde bg-white p-5 shadow-tarjeta sm:p-8">
        <FormularioTienda tienda={tienda} categorias={categorias} zonas={zonas} horarios={horarios} />
      </div>
    </>
  );
}
