import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, verificarSesion } from "@/lib/jwt";
import { COOKIE_MODO, MODO_COMPRADOR, PARAM_CAMBIO, PARAM_PREVIA, esRutaDeComprador, panelDe } from "@/lib/modo";

/**
 * Comprobación optimista de acceso (la autorización real está en el
 * servidor y en las políticas RLS de PostgreSQL) y separación de entornos por rol.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const sesion = await verificarSesion(request.cookies.get(COOKIE_SESION)?.value);
  const privada = /^\/(cuenta|negocios|admin)(\/|$)/.test(pathname) || /^\/pedidos\/[^/]+\/editar$/.test(pathname);

  if (!sesion) {
    if (!privada) return NextResponse.next();
    const url = new URL("/ingresar", request.url);
    url.searchParams.set("siguiente", pathname + search);
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/negocios") && sesion.rol !== "comerciante") {
    return NextResponse.redirect(new URL("/cuenta/perfil?aviso=solo-comerciantes", request.url));
  }

  if (pathname.startsWith("/admin") && sesion.rol !== "administrador") {
    return NextResponse.redirect(new URL("/cuenta/perfil?aviso=solo-administradores", request.url));
  }

  // Un enlace al panel desde el perfil de comprador ("Responder desde Negocios"…) cambia de perfil.
  // Nunca en silencio: la llegada lleva ?cambio=panel y el panel lo anuncia.
  // Solo en navegaciones de documento: ni un prefetch ni una petición RSC deben cambiar el perfil.
  // No basta con mirar "next-router-prefetch": en Vercel esa cabecera no llega al proxy, y un prefetch
  // del enlace del pie borraba la cookie (el comerciante volvía al panel con cualquier clic).
  const panel = panelDe(sesion.rol);
  const enSuPanel = panel !== null && (pathname === panel || pathname.startsWith(`${panel}/`));
  if (
    enSuPanel &&
    esNavegacionDeDocumento(request) &&
    request.cookies.get(COOKIE_MODO)?.value === MODO_COMPRADOR
  ) {
    const url = request.nextUrl.clone();
    url.searchParams.set(PARAM_CAMBIO, "panel");
    const r = NextResponse.redirect(url);
    r.cookies.delete(COOKIE_MODO);
    return r;
  }

  // Comerciante o administrador fuera de su panel: solo en su perfil de comprador o como vista previa.
  if (
    panel &&
    esRutaDeComprador(pathname) &&
    request.cookies.get(COOKIE_MODO)?.value !== MODO_COMPRADOR &&
    searchParams.get(PARAM_PREVIA) !== "previa"
  ) {
    return NextResponse.redirect(new URL(panel, request.url));
  }

  return NextResponse.next();
}

/** Carga de página completa (escribir la URL, recargar, un <a> normal), no un fetch del router. */
function esNavegacionDeDocumento(request: NextRequest) {
  if (request.method !== "GET") return false;
  const modo = request.headers.get("sec-fetch-mode");
  if (modo) return modo === "navigate";
  // Navegadores sin Fetch Metadata: las peticiones del router llevan la cabecera rsc o ?_rsc.
  return !request.headers.has("rsc") && !request.nextUrl.searchParams.has("_rsc");
}

export const config = {
  matcher: [
    "/",
    "/buscar",
    "/comparar",
    "/comercios/:path*",
    "/pedidos/:path*",
    "/producto/:path*",
    "/cuenta/:path*",
    "/negocios/:path*",
    "/admin/:path*",
    "/admin",
  ],
};
