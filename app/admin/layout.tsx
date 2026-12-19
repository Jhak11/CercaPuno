import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { contarReportesPendientes } from "@/lib/datos-admin";
import { obtenerSesionVigente } from "@/lib/sesion";
import { NavAdmin } from "./nav-admin";

export default function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <div className="contenedor py-6">
      {/* Color lago (Negocios usa adobe): el rótulo indica en qué contexto se está trabajando. */}
      <p className="flex items-center gap-1.5 font-display text-sm font-semibold uppercase tracking-wider text-lago-700">
        <ShieldCheck aria-hidden className="size-4" /> CercaPuno Admin
      </p>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <Suspense fallback={<NavAdmin />}>
            <NavConConteo />
          </Suspense>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

async function NavConConteo() {
  const s = await obtenerSesionVigente();
  return <NavAdmin pendientes={s?.rol === "administrador" ? await contarReportesPendientes(s.id) : undefined} />;
}
