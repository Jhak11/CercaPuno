import { Suspense } from "react";
import { contarNoLeidas } from "@/lib/datos-notificaciones";
import { perfilDeAvisos } from "@/lib/modo";
import { obtenerSesion } from "@/lib/sesion";
import { MigasCuenta, NavCuenta } from "./nav-cuenta";

export default function LayoutCuenta({ children }: LayoutProps<"/cuenta">) {
  return (
    <div className="contenedor py-6">
      <MigasCuenta />
      <h1 className="text-titulo font-semibold">Mi cuenta</h1>
      <Suspense fallback={<NavCuenta />}>
        <NavConConteo />
      </Suspense>
      <div className="mt-6">{children}</div>
    </div>
  );
}

async function NavConConteo() {
  const s = await obtenerSesion();
  return <NavCuenta conteo={s ? await contarNoLeidas(s.id, perfilDeAvisos(s.rol, false)) : undefined} />;
}
