import { useSyncExternalStore } from "react";

/** Selección del comparador en el navegador (no requiere sesión). */
export const MAX_COMPARAR = 4;
const CLAVE = "cp_comparar";
const EVENTO = "cp-comparar";

export type ItemComparar = { id: string; nombre: string; foto_url: string | null };

const VACIO: ItemComparar[] = [];
let ultimoCrudo: string | null = null;
let ultimo: ItemComparar[] = VACIO;

function leer(): ItemComparar[] {
  const crudo = localStorage.getItem(CLAVE);
  if (crudo === ultimoCrudo) return ultimo; // misma referencia: evita renders infinitos
  ultimoCrudo = crudo;
  try {
    const v = JSON.parse(crudo ?? "[]");
    ultimo = Array.isArray(v) ? v.filter((x) => x && typeof x.id === "string").slice(0, MAX_COMPARAR) : VACIO;
  } catch {
    ultimo = VACIO;
  }
  return ultimo;
}

function escribir(items: ItemComparar[]) {
  localStorage.setItem(CLAVE, JSON.stringify(items.slice(0, MAX_COMPARAR)));
  window.dispatchEvent(new Event(EVENTO));
}

function suscribir(cb: () => void) {
  window.addEventListener("storage", cb); // otras pestañas
  window.addEventListener(EVENTO, cb); // esta pestaña
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENTO, cb);
  };
}

export const comparador = {
  /** Agrega o quita. Devuelve false si se alcanzó el máximo. */
  alternar(item: ItemComparar): boolean {
    const items = leer();
    if (items.some((i) => i.id === item.id)) {
      escribir(items.filter((i) => i.id !== item.id));
      return true;
    }
    if (items.length >= MAX_COMPARAR) return false;
    escribir([...items, item]);
    return true;
  },
  quitar(id: string) {
    escribir(leer().filter((i) => i.id !== id));
  },
  reemplazar(items: ItemComparar[]) {
    escribir(items);
  },
  vaciar() {
    escribir([]);
  },
};

export function useComparador() {
  return useSyncExternalStore(suscribir, leer, () => VACIO);
}

export const urlComparar = (ids: string[]) => `/comparar?ids=${ids.join(",")}`;
