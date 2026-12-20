"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleHelp } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Toggletip: el "?" ahora sí es un botón. Al pulsarlo explica qué significa el estado;
 * se cierra con Escape, con un clic fuera o al volver a pulsar. Se anuncia con aria-live.
 */
export function AyudaDisponibilidad({
  etiqueta,
  descripcion,
  className,
}: {
  etiqueta: string;
  descripcion: string;
  className?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLSpanElement>(null);
  const id = useId();

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <span ref={caja} className={cn("relative z-10 inline-flex", className)}>
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-expanded={abierto}
        aria-controls={id}
        aria-label={`¿Qué significa «${etiqueta}»?`}
        className="interactivo grid size-7 place-items-center rounded-full text-piedra-500 hover:bg-piedra-100 hover:text-lago-700"
      >
        <CircleHelp aria-hidden className="size-4" />
      </button>
      <span id={id} role="status" aria-live="polite">
        {abierto && (
          <span className="animar-pop absolute left-0 top-full z-20 mt-1.5 block w-64 rounded-xl border border-borde bg-white p-3 text-sm font-normal text-piedra-700 shadow-flotante">
            <strong className="block font-semibold text-piedra-900">{etiqueta}</strong>
            {descripcion}
          </span>
        )}
      </span>
    </span>
  );
}
