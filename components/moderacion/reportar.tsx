import { Suspense } from "react";
import { obtenerSesion } from "@/lib/sesion";
import type { TipoObjetivo } from "@/lib/taxonomia";
import { BotonReportar } from "./boton-reportar";

async function ConSesion({ tipo, id, dueno, className }: { tipo: TipoObjetivo; id: string; dueno?: string | null; className?: string }) {
  const s = await obtenerSesion();
  if (s && dueno && s.id === dueno) return null; // nadie reporta lo suyo
  if (s?.rol === "administrador") return null; // el admin modera desde su panel
  return <BotonReportar tipo={tipo} id={id} conSesion={!!s} className={className} />;
}

/** Punto de entrada al flujo de reportes en las páginas públicas. */
export function Reportar(props: { tipo: TipoObjetivo; id: string; dueno?: string | null; className?: string }) {
  return (
    <Suspense fallback={null}>
      <ConSesion {...props} />
    </Suspense>
  );
}
