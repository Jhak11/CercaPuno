import { Suspense } from "react";
import { BandejaComparador } from "@/components/comparador/bandeja-comparador";
import { BandaModo } from "@/components/navegacion/banda-modo";
import { AvisoCambioPerfil } from "@/components/navegacion/cambio-perfil";
import { Encabezado } from "@/components/navegacion/encabezado";
import { BarraInferior } from "@/components/navegacion/nav-global";
import { ProgresoNavegacion } from "@/components/navegacion/progreso-navegacion";
import { RastreadorHistorial } from "@/components/navegacion/boton-volver";
import { PiePagina } from "@/components/navegacion/pie-pagina";
import { SugerenciaValoracion } from "@/components/valoraciones/sugerencia-valoracion";

/** Entorno del comprador: buscar, comercios, pedidos y su cuenta. */
export default function LayoutSitio({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={null}>
        <RastreadorHistorial />
        <ProgresoNavegacion />
      </Suspense>
      <Suspense fallback={null}>
        <BandaModo />
        <AvisoCambioPerfil />
      </Suspense>
      <Encabezado />
      <main id="contenido" className="flex-1 pb-20 md:pb-0">
        {children}
      </main>
      <PiePagina />
      <BarraInferior />
      <Suspense fallback={null}>
        <BandejaComparador />
        <SugerenciaValoracion />
      </Suspense>
    </>
  );
}
