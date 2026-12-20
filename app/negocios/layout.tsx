import { EncabezadoPanel } from "@/components/navegacion/encabezado-panel";
import { AvisoCambioPerfil } from "@/components/navegacion/cambio-perfil";
import { Suspense } from "react";
import { ProgresoNavegacion } from "@/components/navegacion/progreso-navegacion";
import { RastreadorHistorial } from "@/components/navegacion/boton-volver";
import { contarNoLeidas } from "@/lib/datos-notificaciones";
import { obtenerSesion } from "@/lib/sesion";
import { NavNegocios } from "./nav-negocios";

export default function LayoutNegocios({ children }: LayoutProps<"/negocios">) {
  return (
    <>
      <Suspense fallback={null}>
        <RastreadorHistorial />
        <AvisoCambioPerfil entorno="negocios" />
        <ProgresoNavegacion className="bg-cielo-200" />
      </Suspense>
      <EncabezadoPanel entorno="negocios" />
      {/* Barra lateral a toda la altura, pegada al borde; el contenido usa el resto del ancho */}
      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="border-b border-borde px-4 py-3 sm:px-6 lg:sticky lg:top-[65px] lg:flex lg:h-[calc(100dvh-65px)] lg:w-72 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r lg:bg-white lg:p-0 xl:w-80">
          <Suspense fallback={<NavNegocios />}>
            <NavConConteo />
          </Suspense>
        </aside>
        <main id="contenido" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10 xl:px-14">
          <div className="mx-auto max-w-[76rem]">{children}</div>
        </main>
      </div>
    </>
  );
}

async function NavConConteo() {
  const s = await obtenerSesion();
  return <NavNegocios conteo={s ? await contarNoLeidas(s.id, "panel") : undefined} />;
}
