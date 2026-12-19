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
