import { EncabezadoPanel } from "@/components/navegacion/encabezado-panel";
import { Suspense } from "react";
import { contarReportesPendientes } from "@/lib/datos-admin";
import { obtenerSesionVigente } from "@/lib/sesion";
import { NavAdmin } from "./nav-admin";

export default function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <EncabezadoPanel entorno="admin" />
      <main id="contenido" className="contenedor flex-1 py-6">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
          <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <Suspense fallback={<NavAdmin />}>
              <NavConConteo />
            </Suspense>
          </aside>
          <div className="min-w-0">{children}</div>
        </div>
      </main>
    </>
  );
}

async function NavConConteo() {
  const s = await obtenerSesionVigente();
  return (
    <NavAdmin
      pendientes={
        s?.rol === "administrador"
          ? await contarReportesPendientes(s.id)
          : undefined
      }
    />
  );
}
