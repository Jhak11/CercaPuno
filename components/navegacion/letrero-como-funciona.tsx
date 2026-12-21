"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, CircleHelp, X } from "lucide-react";

const DESTINO = "como";

const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;


/**
 * Letrero que cuelga del navbar en la primera visita y lleva a «Cómo funciona».
 * - Affordance: un letrero colgado "se toca"; es un enlace real (#como), funciona sin JS.
 * - Control y libertad: × o Esc lo ocultan en esta visita; al volver a cargar el inicio, reaparece.
 * - Retroalimentación: la sección de destino se ilumina al llegar y el letrero se recoge.
 * - Si el usuario llega solo a la sección, se recoge: la meta ya se cumplió.
 */
export function LetreroComoFunciona() {
  const [estado, setEstado] = useState<"oculto" | "visible" | "recogiendo">("visible");
  const [asentado, setAsentado] = useState(false);
  const hecho = useRef(false);
  // Borde inferior REAL del encabezado: encima puede haber otras bandas (p. ej. BandaModo),
  // así que no basta con su altura (--alto-cabecera). Se recalcula al desplazar y al compactarse.
  const [tope, setTope] = useState<number | null>(null);

  // useLayoutEffect: la primera medida ocurre antes de pintar, así el letrero aparece sin espera
  useLayoutEffect(() => {
    const cabecera = document.querySelector<HTMLElement>("body > header, header.sticky");
    let raf = 0;
    const leer = () => Math.max(0, cabecera?.getBoundingClientRect().bottom ?? 0);
    const medir = () => {
      raf = 0;
      setTope(leer());
    };
    const programar = () => {
      if (!raf) raf = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", programar, { passive: true });
    window.addEventListener("resize", programar);
    const ro = cabecera ? new ResizeObserver(programar) : null;
    if (cabecera) ro!.observe(cabecera);
    return () => {
      window.removeEventListener("scroll", programar);
      window.removeEventListener("resize", programar);
      ro?.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const recoger = useCallback(() => {
    if (hecho.current) return;
    hecho.current = true;
    setEstado(reducido() ? "oculto" : "recogiendo");
  }, []);

  // Llegó por su cuenta a la sección
  useEffect(() => {
    if (estado !== "visible") return;
    const el = document.getElementById(DESTINO);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && recoger(), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [estado, recoger]);

  function ir(e: React.MouseEvent<HTMLAnchorElement>) {
    const el = document.getElementById(DESTINO);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: reducido() ? "auto" : "smooth", block: "start" });
    el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
    el.classList.remove("resaltar-seccion");
    void el.offsetWidth; // reinicia la animación si ya se había resaltado
    el.classList.add("resaltar-seccion");
    setTimeout(() => el.classList.remove("resaltar-seccion"), 2400);
    recoger();
  }

  // Hasta medir el encabezado no se dibuja (evita que aparezca tapado)
  if (estado === "oculto" || tope === null) return null;

  return (
    <aside
      aria-label="Guía para la primera visita"
      onKeyDown={(e) => e.key === "Escape" && recoger()}
      className="pointer-events-none fixed left-4 z-30 sm:left-6 lg:left-10"
      style={{ top: tope }}
    >
      <div
        className="letrero pointer-events-auto relative pt-3.5 sm:pt-5"
        data-recogiendo={estado === "recogiendo" || undefined}
        data-asentado={(asentado && estado === "visible") || undefined}
        onAnimationEnd={(e) => {
          if (e.animationName === "letrero-caer") setAsentado(true);
          if (e.animationName === "letrero-recoger") setEstado("oculto");
        }}
      >
        {/* Cordeles: salen de debajo del navbar hasta los ojales */}
        <span aria-hidden className="absolute left-6 top-0 h-[1.1rem] w-px bg-gradient-to-b from-piedra-600 to-piedra-400 sm:h-[1.6rem]" />
        <span aria-hidden className="absolute right-6 top-0 h-[1.1rem] w-px bg-gradient-to-b from-piedra-600 to-piedra-400 sm:h-[1.6rem]" />

        {/* Cara del letrero: degradado + bisel (luz arriba, sombra abajo) + sombra proyectada */}
        <div className="relative rounded-xl bg-gradient-to-b from-white to-cielo-50 ring-1 ring-cielo-200 shadow-[inset_0_1px_0_rgb(255_255_255/0.95),inset_0_-3px_0_rgb(14_118_137/0.14),0_14px_28px_-10px_rgb(9_51_84/0.55),0_3px_6px_-2px_rgb(9_51_84/0.25)]">
          <span
            aria-hidden
            className="absolute left-[1.3rem] top-1.5 size-2 rounded-full bg-piedra-300 shadow-[inset_0_1px_1.5px_rgb(0_0_0/0.45)]"
          />
          <span
            aria-hidden
            className="absolute right-[1.3rem] top-1.5 size-2 rounded-full bg-piedra-300 shadow-[inset_0_1px_1.5px_rgb(0_0_0/0.45)]"
          />

          <a
            href={`#${DESTINO}`}
            onClick={ir}
            className="group/letrero flex items-center gap-1.5 whitespace-nowrap rounded-xl pb-2.5 pl-3 pr-10 pt-4 outline-none focus-visible:ring-2 focus-visible:ring-lago-600 sm:block sm:pb-3 sm:pt-5"
          >
            {/* Celular: una sola línea compacta (la portada es estrecha). Escritorio: dos líneas */}
            <span className="flex items-center gap-1.5 text-sm font-semibold text-lago-900">
              <CircleHelp aria-hidden className="size-[1.125rem] shrink-0 text-cielo-600" />
              <span className="hidden sm:inline">¿Primera vez?</span>
              <span className="sm:hidden">¿Cómo funciona?</span>
            </span>
            <span className="flex items-center gap-1 text-[0.8125rem] font-medium text-cielo-700 group-hover/letrero:underline sm:mt-0.5">
              <span className="hidden sm:inline">Mira cómo funciona</span>
              <ArrowDown aria-hidden className="size-3.5 interactivo group-hover/letrero:translate-y-0.5" />
            </span>
          </a>

          <button
            type="button"
            onClick={recoger}
            aria-label="Ocultar guía"
            title="Ocultar"
            className="interactivo absolute bottom-1 right-1 grid size-8 sm:bottom-1.5 place-items-center rounded-full text-piedra-500 after:absolute after:-inset-1.5 hover:bg-cielo-100 hover:text-lago-800 focus-visible:ring-2 focus-visible:ring-lago-600"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
