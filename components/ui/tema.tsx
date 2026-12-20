"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export type PreferenciaTema = "claro" | "oscuro" | "sistema";
const CLAVE = "cercapuno-tema";

/**
 * Se ejecuta en <head> antes de pintar: aplica el tema guardado (o el del sistema)
 * para que no haya destello de tema claro al cargar.
 */
export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem("${CLAVE}");var o=t==="oscuro"||(t!=="claro"&&matchMedia("(prefers-color-scheme: dark)").matches);if(o)document.documentElement.dataset.tema="oscuro"}catch(e){}})()`;

function leerPreferencia(): PreferenciaTema {
  try {
    const t = localStorage.getItem(CLAVE);
    return t === "claro" || t === "oscuro" ? t : "sistema";
  } catch {
    return "sistema";
  }
}

const sistemaOscuro = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

function aplicar(pref: PreferenciaTema) {
  const html = document.documentElement;
  const oscuro = pref === "oscuro" || (pref === "sistema" && sistemaOscuro());
  // Transición breve de colores solo durante el cambio (retroalimentación sin saltos)
  html.classList.add("cambiando-tema");
  if (oscuro) html.dataset.tema = "oscuro";
  else delete html.dataset.tema;
  window.setTimeout(() => html.classList.remove("cambiando-tema"), 300);
  oyentes.forEach((f) => f());
}

export function elegirTema(pref: PreferenciaTema) {
  try {
    if (pref === "sistema") localStorage.removeItem(CLAVE);
    else localStorage.setItem(CLAVE, pref);
  } catch {}
  aplicar(pref);
}

const oyentes = new Set<() => void>();
function suscribir(f: () => void) {
  oyentes.add(f);
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const alCambiarSistema = () => leerPreferencia() === "sistema" && aplicar("sistema");
  mq.addEventListener("change", alCambiarSistema);
  // Otra pestaña cambió el tema
  const alAlmacenar = (e: StorageEvent) => e.key === CLAVE && aplicar(leerPreferencia());
  window.addEventListener("storage", alAlmacenar);
  return () => {
    oyentes.delete(f);
    mq.removeEventListener("change", alCambiarSistema);
    window.removeEventListener("storage", alAlmacenar);
  };
}

const useTemaOscuro = () =>
  useSyncExternalStore(
    suscribir,
    () => document.documentElement.dataset.tema === "oscuro",
    () => false,
  );

/** Único control de tema (en la cabecera): alterna claro/oscuro. Sin elección guardada se sigue al sistema. Los íconos se muestran por CSS (sin salto al hidratar). */
export function BotonTema({ className }: { className?: string }) {
  const oscuro = useTemaOscuro();
  return (
    <button
      type="button"
      onClick={() => elegirTema(oscuro ? "claro" : "oscuro")}
      aria-pressed={oscuro}
      aria-label="Modo oscuro"
      title={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      className={cn(
        "interactivo pulsable relative grid size-10 shrink-0 place-items-center sm:size-11 rounded-xl text-piedra-700 hover:bg-piedra-100 hover:text-piedra-900",
        className,
      )}
    >
      <Moon aria-hidden className="size-5 interactivo dark:-rotate-90 dark:scale-0 dark:opacity-0" />
      <Sun
        aria-hidden
        className="absolute size-5 rotate-90 scale-0 opacity-0 interactivo dark:rotate-0 dark:scale-100 dark:opacity-100"
      />
    </button>
  );
}
