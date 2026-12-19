/** Filtros del directorio de comercios: viven en la URL (compartibles, compatibles con Atrás). Seguro en cliente. */

export const ORDENES = {
  relevancia: "Más productos",
  cerca: "Más cerca",
  abiertos: "Abiertos primero",
  valoracion: "Mejor valorados",
} as const;
export type OrdenComercios = keyof typeof ORDENES;

export type FiltrosComercios = {
  q: string;
  rubro: number | null;
  zona: number | null;
  abierto: boolean;
  orden: OrdenComercios;
  lat: number | null;
  lng: number | null;
  vista: "lista" | "mapa";
};

type Params = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
const entero = (v: string) => (/^\d{1,5}$/.test(v) ? Number(v) : null);
const coord = (v: string, max: number) => {
  const n = Number(v);
  return v !== "" && Number.isFinite(n) && Math.abs(n) <= max ? n : null;
};

export function leerFiltrosComercios(sp: Params): FiltrosComercios {
  const orden = uno(sp.orden);
  const lat = coord(uno(sp.lat), 90);
  const lng = coord(uno(sp.lng), 180);
  const conPunto = lat !== null && lng !== null;
  return {
    q: uno(sp.q).trim().slice(0, 60),
    rubro: entero(uno(sp.rubro)),
    zona: entero(uno(sp.zona)),
    abierto: uno(sp.abierto) === "1",
    // "Más cerca" solo tiene sentido con un punto de referencia
    orden: orden in ORDENES && (orden !== "cerca" || conPunto) ? (orden as OrdenComercios) : "relevancia",
    lat: conPunto ? lat : null,
    lng: conPunto ? lng : null,
    vista: uno(sp.vista) === "mapa" ? "mapa" : "lista",
  };
}

export function urlComercios(f: FiltrosComercios, cambios: Partial<FiltrosComercios> = {}) {
  const n = { ...f, ...cambios };
  const p = new URLSearchParams();
  if (n.q) p.set("q", n.q);
  if (n.rubro) p.set("rubro", String(n.rubro));
  if (n.zona) p.set("zona", String(n.zona));
  if (n.abierto) p.set("abierto", "1");
  if (n.orden !== "relevancia") p.set("orden", n.orden);
  if (n.lat !== null && n.lng !== null) {
    p.set("lat", String(n.lat));
    p.set("lng", String(n.lng));
  }
  if (n.vista === "mapa") p.set("vista", "mapa");
  return `/comercios${p.size ? `?${p}` : ""}`;
}

export const hayFiltrosComercios = (f: FiltrosComercios) => !!(f.q || f.rubro || f.zona || f.abierto);
