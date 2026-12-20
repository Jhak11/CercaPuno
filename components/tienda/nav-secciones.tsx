"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Línea de lectura bajo el encabezado y la barra de anclas. */
const LINEA = 150;

/** Navegación por anclas del perfil, con la sección que se está leyendo resaltada (dónde estoy). */
export function NavSecciones({ secciones }: { secciones: { id: string; etiqueta: string }[] }) {
  const [actual, setActual] = useState<string | null>(null);

  useEffect(() => {
    let rq = 0;
    const medir = () => {
      rq = 0;
      const en = secciones.find((s) => {
        const r = document.getElementById(s.id)?.getBoundingClientRect();
        return r && r.top <= LINEA && r.bottom > LINEA;
      });
      setActual(en?.id ?? null);
    };
    const alDesplazar = () => {
      if (!rq) rq = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", alDesplazar, { passive: true });
    return () => {
      window.removeEventListener("scroll", alDesplazar);
      cancelAnimationFrame(rq);
    };
  }, [secciones]);

  return (
    <nav
      aria-label="Secciones del comercio"
      className="z-30 -mx-4 mt-6 border-y border-borde bg-piedra-50/95 px-4 backdrop-blur sm:sticky sm:top-16 sm:mx-0 sm:rounded-xl sm:border sm:px-2"
    >
      <ul className="flex gap-1 overflow-x-auto py-1.5">
        {secciones.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              aria-current={actual === s.id ? "location" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-medium interactivo motion-reduce:transition-none",
                actual === s.id ? "bg-lago-700 text-white" : "text-piedra-700 hover:bg-piedra-100",
              )}
            >
              {s.etiqueta}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
