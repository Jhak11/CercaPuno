"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, ListOrdered, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type SeccionLectura = { id: string; etiqueta: string };

const RADIO = 21;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

/**
 * Retroalimentación y orientación al recorrer el inicio:
 * - una barra fina bajo la cabecera con el porcentaje recorrido;
 * - un botón circular (anillo de progreso) que aparece pasada la portada y vuelve arriba;
 * - un índice de secciones con la actual resaltada: en escritorio aparece al pasar el cursor o enfocar
 *   "Volver arriba"; en celular se abre con el botón "Índice" (no hay hover).
 * Se calcula en requestAnimationFrame con scroll pasivo (sin trabajo por píxel).
 */
export function ProgresoLectura({
  secciones,
  alAsomar = "portada",
}: {
  secciones: SeccionLectura[];
  alAsomar?: string;
}) {
  const [estado, setEstado] = useState({
    pct: 0,
    visible: false,
    actual: null as string | null,
    tope: 0,
    // Secciones presentes en la página (una sección que llega vacía, p. ej. sin ofertas, no se lista)
    presentes: "",
  });

  useEffect(() => {
    let raf = 0;
    const calcular = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100))) : 0;
      const portada = document.getElementById(alAsomar);
      const visible = portada ? portada.getBoundingClientRect().bottom < 0 : window.scrollY > window.innerHeight * 0.6;
      let actual: string | null = null;
      const ids: string[] = [];
      for (const s of secciones) {
        const el = document.getElementById(s.id);
        if (el) ids.push(s.id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.45) actual = s.id;
      }
      const presentes = ids.join(" ");
      // La barra va pegada al borde inferior de la cabecera fija (que se compacta)
      const tope = Math.max(
        0,
        document.querySelector("body > header, header.sticky")?.getBoundingClientRect().bottom ?? 0,
      );
      setEstado((e) =>
        e.pct === pct && e.visible === visible && e.actual === actual && e.tope === tope && e.presentes === presentes
          ? e
          : { pct, visible, actual, tope, presentes },
      );
    };
    const programar = () => {
      if (!raf) raf = requestAnimationFrame(calcular);
    };
    programar();
    window.addEventListener("scroll", programar, { passive: true });
    window.addEventListener("resize", programar);
    return () => {
      window.removeEventListener("scroll", programar);
      window.removeEventListener("resize", programar);
      cancelAnimationFrame(raf);
    };
  }, [secciones, alAsomar]);

  // Índice: se abre al pasar el cursor por los botones (escritorio) o al tocar "Índice" (celular)
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const cierre = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mostrarIndice = abierto && estado.visible;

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

  const alEntrar = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(cierre.current);
    setAbierto(true);
  };
  const alSalir = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    cierre.current = setTimeout(() => setAbierto(false), 220);
  };

  const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function volverArriba() {
    window.scrollTo({ top: 0, behavior: reducido() ? "auto" : "smooth" });
    // El foco vuelve al inicio del contenido (teclado y lector de pantalla)
    const destino = document.getElementById("contenido");
    if (destino) {
      destino.setAttribute("tabindex", "-1");
      destino.focus({ preventScroll: true });
    }
  }

  function irA(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({
      behavior: reducido() ? "auto" : "smooth",
      block: "start",
    });
    el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
    setAbierto(false);
  }

  const { pct, visible, actual, tope } = estado;
  const restante = 100 - pct;

  return (
    <>
      {/* Barra de lectura */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 z-30 h-[3px]" style={{ top: tope }}>
        <div
          className="h-full origin-left bg-cielo-500 transition-transform duration-150 ease-linear"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>

      {/* El contenedor no recibe eventos: solo los botones y el panel abierto */}
      <div
        ref={caja}
        className={cn(
          "pointer-events-none fixed right-3 bottom-[8.5rem] z-30 flex flex-col items-end gap-2 interactivo sm:right-6 md:bottom-6",
          visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
        )}
      >
        {secciones.length > 0 && (
          <nav
            id="indice-inicio"
            aria-label="Secciones del inicio"
            onPointerEnter={alEntrar}
            onPointerLeave={alSalir}
            className={cn(
              "w-60 origin-bottom-right rounded-2xl border border-borde bg-white/95 p-2 shadow-flotante backdrop-blur interactivo",
              mostrarIndice ? "pointer-events-auto scale-100 opacity-100" : "invisible scale-95 opacity-0",
            )}
          >
            <div className="flex items-center justify-between px-3 pb-1 pt-1.5">
              <p className="text-meta font-semibold uppercase text-piedra-500">
                {restante === 0 ? "Llegaste al final" : `Te falta ${restante} %`}
              </p>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar índice"
                className="interactivo -mr-1 grid size-7 place-items-center rounded-full text-piedra-500 hover:bg-piedra-100"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
            <ol>
              {secciones
                .filter((s) => !estado.presentes || estado.presentes.split(" ").includes(s.id))
                .map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => irA(s.id)}
                      aria-current={actual === s.id ? "location" : undefined}
                      className={cn(
                        "interactivo flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-sm",
                        actual === s.id
                          ? "bg-lago-50 font-semibold text-lago-800"
                          : "text-piedra-700 hover:bg-piedra-100",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn("size-1.5 rounded-full", actual === s.id ? "bg-cielo-500" : "bg-piedra-300")}
                      />
                      {s.etiqueta}
                    </button>
                  </li>
                ))}
            </ol>
          </nav>
        )}

        <div
          className={cn("flex items-center gap-2", visible && "pointer-events-auto")}
          onPointerEnter={alEntrar}
          onPointerLeave={alSalir}
        >
          {secciones.length > 0 && (
            <button
              type="button"
              onClick={() => setAbierto((a) => !a)}
              tabIndex={visible ? 0 : -1}
              aria-expanded={mostrarIndice}
              aria-controls="indice-inicio"
              className="interactivo pulsable inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 md:hidden text-sm font-medium text-piedra-800 shadow-flotante ring-1 ring-borde hover:text-lago-800"
            >
              <ListOrdered aria-hidden className="size-4" /> Índice
            </button>
          )}
          <button
            type="button"
            onClick={volverArriba}
            // Escritorio: el índice se abre al pasar el cursor (fila) o al llegar con el teclado
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible") && matchMedia("(min-width: 768px)").matches) {
                clearTimeout(cierre.current);
                setAbierto(true);
              }
            }}
            onBlur={(e) => {
              if (!caja.current?.contains(e.relatedTarget as Node)) setAbierto(false);
            }}
            aria-controls={secciones.length > 0 ? "indice-inicio" : undefined}
            aria-expanded={secciones.length > 0 ? mostrarIndice : undefined}
            tabIndex={visible ? 0 : -1}
            aria-label={`Volver arriba. Has recorrido el ${pct} % de la página`}
            title="Volver arriba"
            className="group/arriba interactivo pulsable relative grid size-14 shrink-0 place-items-center rounded-full bg-white text-lago-800 shadow-flotante ring-1 ring-borde hover:text-cielo-700"
          >
            <svg aria-hidden viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90">
              <circle cx="24" cy="24" r={RADIO} fill="none" strokeWidth="3" className="stroke-piedra-200" />
              <circle
                cx="24"
                cy="24"
                r={RADIO}
                fill="none"
                strokeWidth="3"
                strokeLinecap="round"
                className="stroke-cielo-500 transition-[stroke-dashoffset] duration-150 ease-linear"
                strokeDasharray={CIRCUNFERENCIA}
                strokeDashoffset={CIRCUNFERENCIA * (1 - pct / 100)}
              />
            </svg>
            <span className="relative flex flex-col items-center leading-none">
              <ArrowUp aria-hidden className="size-4 interactivo group-hover/arriba:-translate-y-0.5" />
              <span className="mt-0.5 text-[0.625rem] font-bold tabular-nums">{pct}%</span>
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
