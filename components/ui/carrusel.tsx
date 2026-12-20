"use client";

import { Children, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Fila horizontal que nace alineada al contenedor y sale por la derecha hasta el
 * borde de la pantalla: rompe la rigidez de la rejilla sin perder el eje.
 * Retroalimentación: flechas que se desactivan en los extremos y "1–4 de 12".
 */
export function Carrusel({
  children,
  etiqueta,
  oscuro = false,
}: {
  children: React.ReactNode;
  /** Nombre accesible de la región ("Productos actualizados recientemente"). */
  etiqueta: string;
  oscuro?: boolean;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const total = Children.count(children);
  const [rango, setRango] = useState({
    desde: 1,
    hasta: Math.min(total, 4),
    inicio: true,
    fin: total <= 4,
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const medir = () => {
      raf = 0;
      const items = Array.from(el.children) as HTMLElement[];
      if (items.length === 0) return;
      const caja = el.getBoundingClientRect();
      const visibles = items
        .map((it, i) => ({ i, r: it.getBoundingClientRect() }))
        .filter(({ r }) => r.left >= caja.left - 4 && r.right <= caja.right + 4);
      const desde = (visibles[0]?.i ?? 0) + 1;
      const hasta = (visibles.at(-1)?.i ?? 0) + 1;
      setRango({
        desde,
        hasta,
        inicio: el.scrollLeft <= 4,
        fin: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
      });
    };
    const programar = () => {
      if (!raf) raf = requestAnimationFrame(medir);
    };
    programar();
    el.addEventListener("scroll", programar, { passive: true });
    window.addEventListener("resize", programar);
    return () => {
      el.removeEventListener("scroll", programar);
      window.removeEventListener("resize", programar);
      cancelAnimationFrame(raf);
    };
  }, [total]);

  function mover(dir: 1 | -1) {
    const el = ref.current;
    if (!el) return;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: dir * el.clientWidth * 0.8,
      behavior: reducido ? "auto" : "smooth",
    });
  }

  const clasesFlecha = cn(
    "interactivo pulsable grid size-10 place-items-center rounded-full border disabled:cursor-default disabled:opacity-35",
    oscuro
      ? "border-white/25 text-white hover:bg-white/10 disabled:hover:bg-transparent"
      : "border-borde-fuerte bg-white text-piedra-800 hover:border-piedra-400 hover:bg-piedra-50 disabled:hover:bg-white",
  );

  return (
    <div role="region" aria-roledescription="carrusel" aria-label={etiqueta}>
      <ul ref={ref} className="carrusel" tabIndex={0} aria-label={etiqueta}>
        {Children.map(children, (hijo) => (
          <li
            className={cn(
              "flex",
              // Sobre una banda de color las tarjetas (sin caja) necesitan su propia superficie para el contraste
              oscuro &&
                "tema-reaplicar rounded-tarjeta bg-white p-3 text-piedra-900 shadow-tarjeta [&_article]:focus-within:ring-offset-white",
            )}
          >
            {hijo}
          </li>
        ))}
      </ul>
      {total > 1 && (
        <div className="contenedor-ancho mt-2 flex items-center justify-end gap-3">
          <p
            aria-live="polite"
            className={cn("mr-auto text-sm tabular-nums sm:mr-0", oscuro ? "text-lago-100" : "text-piedra-600")}
          >
            {rango.desde === rango.hasta ? rango.desde : `${rango.desde}–${rango.hasta}`} de {total}
          </p>
          <button
            type="button"
            className={clasesFlecha}
            onClick={() => mover(-1)}
            disabled={rango.inicio}
            aria-label="Ver anteriores"
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <button
            type="button"
            className={clasesFlecha}
            onClick={() => mover(1)}
            disabled={rango.fin}
            aria-label="Ver siguientes"
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
