"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

const claveActual = () => `${location.pathname}?${new URLSearchParams(location.search).toString()}`;

/**
 * Visibilidad del estado del sistema: una línea fina arriba mientras carga la
 * siguiente página. Aparece con 150 ms de retraso (CSS), así las navegaciones
 * instantáneas (precargadas) no parpadean. Se apaga sola cuando cambia la URL.
 */
export function ProgresoNavegacion({ className }: { className?: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const actual = `${pathname}?${params.toString()}`;
  const [desde, setDesde] = useState<string | null>(null);
  // Derivado: si la URL ya cambió, la carga terminó (sin efectos que limpien estado)
  const cargando = desde !== null && desde === actual;

  useEffect(() => {
    let tope: ReturnType<typeof setTimeout> | undefined;
    function alHacerClic(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
      const destino = new URL(a.href, location.href);
      if (destino.origin !== location.origin) return;
      if (destino.pathname === location.pathname && destino.search === location.search) return; // solo ancla
      setDesde(claveActual());
      clearTimeout(tope);
      tope = setTimeout(() => setDesde(null), 12000); // red caída: no dejar la barra colgada
    }
    // Formularios de búsqueda y filtros (GET): también navegan
    function alEnviar(e: SubmitEvent) {
      const f = e.target as HTMLFormElement | null;
      if (!f || (f.method && f.method.toLowerCase() !== "get")) return;
      const destino = new URL(f.action || location.href, location.href);
      if (destino.origin !== location.origin) return;
      const datos = new URLSearchParams();
      new FormData(f).forEach((v, k) => typeof v === "string" && datos.append(k, v));
      // Mismos filtros: la URL no cambiará, no hay carga que mostrar
      if (
        destino.pathname === location.pathname &&
        datos.toString() === new URLSearchParams(location.search).toString()
      )
        return;
      setDesde(claveActual());
      clearTimeout(tope);
      tope = setTimeout(() => setDesde(null), 12000);
    }
    document.addEventListener("click", alHacerClic, true);
    document.addEventListener("submit", alEnviar, true);
    return () => {
      document.removeEventListener("click", alHacerClic, true);
      document.removeEventListener("submit", alEnviar, true);
      clearTimeout(tope);
    };
  }, []);

  if (!cargando) return null;
  return (
    <div
      role="progressbar"
      aria-label="Cargando la página"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]"
    >
      <div className={cn("progreso-navegacion h-full rounded-r-full bg-lago-600", className)} />
    </div>
  );
}
