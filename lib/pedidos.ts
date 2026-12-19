/** Filtros de la lista pública /pedidos (en la URL, para compartir y volver atrás). */
export type ConRespuestas = "con" | "sin" | null;
export type FiltrosPedidos = { q: string; cat: number | null; zona: number | null; respuestas: ConRespuestas };

const num = (v: unknown) => (typeof v === "string" && /^\d+$/.test(v) ? Number(v) : null);

export function leerFiltrosPedidos(sp: Record<string, string | string[] | undefined>): FiltrosPedidos {
  return {
    q: typeof sp.q === "string" ? sp.q.slice(0, 60) : "",
    cat: num(sp.cat),
    zona: num(sp.zona),
    respuestas: sp.respuestas === "con" || sp.respuestas === "sin" ? sp.respuestas : null,
  };
}

export function urlPedidos(f: FiltrosPedidos, cambios: Partial<FiltrosPedidos> = {}) {
  const n = { ...f, ...cambios };
  const p = new URLSearchParams();
  if (n.q) p.set("q", n.q);
  if (n.cat) p.set("cat", String(n.cat));
  if (n.zona) p.set("zona", String(n.zona));
  if (n.respuestas) p.set("respuestas", n.respuestas);
  const s = p.toString();
  return s ? `/pedidos?${s}` : "/pedidos";
}

export const hayFiltrosPedidos = (f: FiltrosPedidos) => !!(f.q || f.cat || f.zona || f.respuestas);
