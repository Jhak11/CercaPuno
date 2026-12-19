import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioTienda } from "@/components/negocios/formulario-tienda";
import { Esqueleto } from "@/components/ui/varios";
import { PerfilCompleto } from "@/components/negocios/perfil-completo";
import { horariosDeTienda, obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { miTienda } from "@/lib/datos-negocios";
import { exigirComerciante } from "@/lib/sesion";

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
      <h1 className="text-3xl font-semibold">{tienda ? "Mi comercio" : "Registra tu comercio"}</h1>
      <p className="mb-6 mt-1 text-piedra-700">
        {tienda ? "Estos datos aparecen en tu perfil público y en cada producto." : "Así te encontrarán los compradores de Puno."}
      </p>
      {tienda && <PerfilCompleto tienda={tienda} className="mb-6 max-w-3xl" />}
      <div className="max-w-3xl rounded-3xl border border-piedra-200 bg-white p-5 sm:p-7">
        <FormularioTienda tienda={tienda} categorias={categorias} zonas={zonas} horarios={horarios} />
      </div>
    </>
  );
}
