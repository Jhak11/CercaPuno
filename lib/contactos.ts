/** Contactos por WhatsApp registrados en el navegador, para sugerir calificar a la tienda. */
const CLAVE = "cp_contactos";
const DIA = 24 * 60 * 60 * 1000;
export const ESPERA_MS = 10_000; // tiempo mínimo fuera de la pestaña
const NO_VOLVER_A_PREGUNTAR = 30 * DIA;

export type Contacto = {
  tiendaId: string;
  slug: string;
  nombre: string;
  t: number; // momento del contacto
  estado: "pendiente" | "descartado" | "valorado";
  hasta?: number; // no volver a preguntar antes de esta fecha
};

function leer(): Contacto[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function escribir(c: Contacto[]) {
  // Se guardan los 30 más recientes como máximo.
  localStorage.setItem(CLAVE, JSON.stringify(c.sort((a, b) => b.t - a.t).slice(0, 30)));
}

export function registrarContacto(tienda: { tiendaId: string; slug: string; nombre: string }) {
  const ahora = Date.now();
  const lista = leer();
  const previo = lista.find((c) => c.tiendaId === tienda.tiendaId);
  if (previo && previo.estado !== "pendiente" && (previo.hasta ?? 0) > ahora) return;
  escribir([{ ...tienda, t: ahora, estado: "pendiente" }, ...lista.filter((c) => c.tiendaId !== tienda.tiendaId)]);
}

/** Contacto pendiente de calificar (reciente y tras haber salido de la pestaña). */
export function contactoPendiente(): Contacto | null {
  const ahora = Date.now();
  return leer().find((c) => c.estado === "pendiente" && ahora - c.t >= ESPERA_MS && ahora - c.t <= DIA) ?? null;
}

export function cerrarContacto(tiendaId: string, estado: "descartado" | "valorado") {
  escribir(leer().map((c) => (c.tiendaId === tiendaId ? { ...c, estado, hasta: Date.now() + NO_VOLVER_A_PREGUNTAR } : c)));
}
