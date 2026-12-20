"use client";

import Link from "next/link";
import { useOptimistic, useRef, useTransition } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { valorarTiendaAccion } from "@/app/acciones/valoraciones";
import { cn } from "@/lib/utils";

const TEXTOS = ["", "Mala", "Regular", "Buena", "Muy buena", "Excelente"];

/** Selector accesible de 1 a 5 estrellas (radiogroup con flechas del teclado). */
export function SelectorEstrellas({
  valor,
  alCambiar,
  etiqueta,
  tamano = "md",
  deshabilitado,
}: {
  valor: number | null;
  alCambiar: (n: number) => void;
  etiqueta: string;
  tamano?: "md" | "lg";
  deshabilitado?: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const foco = valor ?? 1;

  function teclado(e: React.KeyboardEvent, n: number) {
    const sig =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? Math.min(5, n + 1)
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? Math.max(1, n - 1)
          : null;
    if (sig === null) return;
    e.preventDefault();
    refs.current[sig - 1]?.focus();
    alCambiar(sig);
  }

  return (
    <div role="radiogroup" aria-label={etiqueta} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const lleno = valor !== null && n <= valor;
        return (
          <button
            key={n}
            ref={(el) => {
              refs.current[n - 1] = el;
            }}
            type="button"
            role="radio"
            aria-checked={valor === n}
            aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}: ${TEXTOS[n]}`}
            tabIndex={n === foco ? 0 : -1}
            disabled={deshabilitado}
            onClick={() => alCambiar(n)}
            onKeyDown={(e) => teclado(e, n)}
            className={cn(
              "grid place-items-center rounded-lg interactivo hover:scale-110 disabled:opacity-60",
              tamano === "lg" ? "size-11" : "size-9",
            )}
          >
            <Star
              aria-hidden
              className={cn(
                tamano === "lg" ? "size-8" : "size-6",
                lleno ? "fill-estrella text-estrella" : "text-piedra-400",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

/** Calificar un comercio: cambia o quita la nota con actualización optimista. */
export function CalificarTienda({
  tiendaId,
  tiendaNombre,
  actual,
  conSesion,
  volverA,
}: {
  tiendaId: string;
  tiendaNombre: string;
  actual: number | null;
  conSesion: boolean;
  volverA: string;
}) {
  const [optimista, setOptimista] = useOptimistic(actual);
  const [pendiente, iniciar] = useTransition();

  if (!conSesion) {
    return (
      <p className="text-sm text-piedra-700">
        <Link
          href={`/ingresar?siguiente=${encodeURIComponent(volverA)}`}
          className="font-semibold text-lago-700 hover:underline"
        >
          Ingresa
        </Link>{" "}
        para calificar este comercio.
      </p>
    );
  }

  const guardar = (n: number | null) =>
    iniciar(async () => {
      setOptimista(n);
      const r = await valorarTiendaAccion(tiendaId, n);
      if (!r.ok) toast.error(r.error);
      else
        toast.success(
          n ? `Calificaste a ${tiendaNombre} con ${n} ${n === 1 ? "estrella" : "estrellas"}` : "Quitaste tu valoración",
        );
    });

  return (
    <div>
      <p className="mb-1 text-sm font-medium text-piedra-800">{optimista ? "Tu valoración" : "¿Cómo te atendieron?"}</p>
      <div className="flex flex-wrap items-center gap-3">
        <SelectorEstrellas
          valor={optimista}
          alCambiar={guardar}
          etiqueta={`Calificar ${tiendaNombre}`}
          tamano="lg"
          deshabilitado={pendiente}
        />
        {optimista && (
          <>
            <span className="text-sm font-medium text-piedra-700" aria-live="polite">
              {TEXTOS[optimista]}
            </span>
            <button
              type="button"
              onClick={() => guardar(null)}
              disabled={pendiente}
              className="text-sm font-medium text-piedra-600 underline-offset-2 hover:underline"
            >
              Quitar
            </button>
          </>
        )}
      </div>
    </div>
  );
}
