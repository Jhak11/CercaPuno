import { Suspense } from "react";
import { contarNoLeidas } from "@/lib/datos-notificaciones";
import { obtenerSesion } from "@/lib/sesion";
import { NavNegocios } from "./nav-negocios";

export default function LayoutNegocios({ children }: LayoutProps<"/negocios">) {
  return (
    <div className="contenedor py-6">
      <p className="font-display text-sm font-semibold uppercase tracking-wider text-adobe-700">CercaPuno Negocios</p>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <Suspense fallback={<NavNegocios />}>
            <NavConConteo />
          </Suspense>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

async function NavConConteo() {
  const s = await obtenerSesion();
  return <NavNegocios conteo={s ? await contarNoLeidas(s.id) : undefined} />;
}
