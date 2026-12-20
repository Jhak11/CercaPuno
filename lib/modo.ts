import type { Rol } from "./jwt";

/**
 * Entornos por rol. El comerciante y el administrador trabajan en su panel;
 * para usar el sitio como comprador eligen "Explorar como comprador" (cookie cp_modo).
 */
export const COOKIE_MODO = "cp_modo";
export const MODO_COMPRADOR = "comprador";
/** Parámetro que abre una página pública como vista previa desde un panel. */
export const PARAM_PREVIA = "vista";

export function panelDe(rol: Rol): string | null {
  return rol === "comerciante" ? "/negocios" : rol === "administrador" ? "/admin" : null;
}

export const NOMBRE_PANEL: Partial<Record<Rol, string>> = {
  comerciante: "CercaPuno Negocios",
  administrador: "CercaPuno Admin",
};

/** Rutas del entorno del comprador: un rol con panel solo entra en modo comprador o vista previa. */
export function esRutaDeComprador(ruta: string) {
  return ruta === "/" || /^\/(buscar|comercios|pedidos|producto|comparar|cuenta)(\/|$)/.test(ruta);
}

/**
 * Los avisos guardan el enlace público. Dentro de un panel se abren en su lugar del panel:
 * un pedido → /negocios/pedidos/:id; el resto de páginas de comprador, como vista previa.
 */
export function enlaceEnPanel(enlace: string, rol: Rol): string {
  const panel = panelDe(rol);
  if (!panel) return enlace;
  const pedido = enlace.match(/^\/pedidos\/([0-9a-f-]{36})(.*)$/);
  if (pedido && rol === "comerciante") return `/negocios/pedidos/${pedido[1]}${pedido[2]}`;
  if (enlace === "/") return panel;
  if (!esRutaDeComprador(enlace.split(/[?#]/)[0])) return enlace;
  return urlPrevia(enlace);
}

/** Abre una página pública como vista previa desde un panel (conserva el ancla). */
export function urlPrevia(enlace: string): string {
  const [ruta, ancla = ""] = enlace.split("#");
  return `${ruta}${ruta.includes("?") ? "&" : "?"}${PARAM_PREVIA}=previa${ancla ? `#${ancla}` : ""}`;
}

/** Parámetro de llegada tras cambiar de perfil: muestra el aviso "Ahora estás en…". */
export const PARAM_CAMBIO = "cambio";
export type Perfil = "comprador" | "panel";

/**
 * Cada perfil tiene sus propios avisos (como las cuentas de TikTok o Instagram):
 * el comprador ve lo de sus pedidos, guardados y comercios que sigue; el panel, lo del comercio o la moderación.
 * Los de moderación y reportes llegan a ambos: pueden tocar a cualquiera de los dos perfiles.
 */
export const TIPOS_SOLO_COMPRADOR = ["respuesta_nueva", "respuesta_actualizada", "tienda_novedad", "valoracion_respondida"];

/** Destino de "Volver a mi panel": solo rutas internas del panel del rol (evita redirecciones abiertas). */
export function destinoDePanel(rol: Rol, destino?: string | null): string | null {
  const panel = panelDe(rol);
  if (!panel) return null;
  if (destino && (destino === panel || destino.startsWith(`${panel}/`) || destino.startsWith(`${panel}?`))) return destino;
  return panel;
}

/** Añade ?cambio=… a una ruta interna, conservando su consulta y su ancla. */
export function conAvisoCambio(ruta: string, perfil: Perfil): string {
  const [base, ancla = ""] = ruta.split("#");
  return `${base}${base.includes("?") ? "&" : "?"}${PARAM_CAMBIO}=${perfil}${ancla ? `#${ancla}` : ""}`;
}

/** Qué avisos ve una sesión en un entorno: solo los roles con panel separan sus perfiles. */
export function perfilDeAvisos(rol: Rol, enPanel: boolean): Perfil | undefined {
  return panelDe(rol) ? (enPanel ? "panel" : "comprador") : undefined;
}
