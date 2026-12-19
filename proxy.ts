import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, verificarSesion } from "@/lib/jwt";
import { COOKIE_MODO, MODO_COMPRADOR, PARAM_PREVIA, esRutaDeComprador, panelDe } from "@/lib/modo";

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

  // Comerciante o administrador fuera de su panel: solo en modo comprador o como vista previa.
  const panel = panelDe(sesion.rol);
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
