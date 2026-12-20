import { ORDENES, type Disponibilidad, type Orden } from "./taxonomia";

/**
 * Estado de la búsqueda en la URL (compartible y navegable con "atrás").
 * /buscar?q=&cat=&disp=&zona=&min=&max=&orden=&lat=&lng=&radio=&abierto=&oferta=&vista=&pag=
 */
export type FiltrosBusqueda = {
  q: string;
  cat: number | null;
  disp: Disponibilidad | null;
  zona: number | null;
  min: number | null;
  max: number | null;
  orden: Orden;
  lat: number | null;
  lng: number | null;
  radio: number | null;
  abierto: boolean;
  /** Solo productos con oferta vigente */
  oferta: boolean;
  vista: "lista" | "mapa";
  pag: number;
};

export type ParamsUrl = Record<string, string | string[] | undefined>;

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const entero = (v: string) => (/^\d+$/.test(v) ? Number(v) : null);
const decimal = (v: string) => {
  const n = Number(v.replace(",", "."));
  return v !== "" && Number.isFinite(n) ? n : null;
};

export function leerFiltros(sp: ParamsUrl): FiltrosBusqueda {
  const disp = uno(sp.disp);
  const orden = uno(sp.orden);
  const lat = decimal(uno(sp.lat));
  const lng = decimal(uno(sp.lng));
  const tieneUbicacion = lat !== null && lng !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  return {
    q: uno(sp.q).trim().slice(0, 100),
    cat: entero(uno(sp.cat)),
    disp: disp === "disponible" || disp === "por_confirmar" || disp === "agotado" ? disp : null,
    zona: entero(uno(sp.zona)),
    min: decimal(uno(sp.min)),
    max: decimal(uno(sp.max)),
    orden: orden in ORDENES && (orden !== "cercania" || tieneUbicacion) ? (orden as Orden) : "relevancia",
    lat: tieneUbicacion ? lat : null,
    lng: tieneUbicacion ? lng : null,
    radio: tieneUbicacion ? decimal(uno(sp.radio)) : null,
    abierto: uno(sp.abierto) === "1",
    oferta: uno(sp.oferta) === "1",
    vista: uno(sp.vista) === "mapa" ? "mapa" : "lista",
    pag: Math.max(1, entero(uno(sp.pag)) ?? 1),
  };
}

/** Construye la URL de /buscar con cambios sobre los filtros actuales. */
export function urlBusqueda(
  f: Partial<FiltrosBusqueda>,
  cambios: Partial<Record<keyof FiltrosBusqueda, unknown>> = {},
) {
  const todo = { ...f, ...cambios } as Record<string, unknown>;
  const p = new URLSearchParams();
  for (const clave of [
    "q",
    "cat",
    "disp",
    "zona",
    "min",
    "max",
    "orden",
    "lat",
    "lng",
    "radio",
    "abierto",
    "oferta",
    "vista",
    "pag",
  ]) {
    const v = todo[clave];
    if (v === null || v === undefined || v === "" || v === false) continue;
    if (v === true) {
      p.set(clave, "1");
      continue;
    }
    if (clave === "orden" && v === "relevancia") continue;
    if (clave === "pag" && (v === 1 || todo.vista === "mapa")) continue;
    if (clave === "vista" && v === "lista") continue;
    p.set(clave, String(v));
  }
  const qs = p.toString();
  return qs ? `/buscar?${qs}` : "/buscar";
}

export const POR_PAGINA = 24;
/** La vista de mapa muestra todos los resultados (panorama espacial), hasta este tope. */
export const MAX_MAPA = 300;
