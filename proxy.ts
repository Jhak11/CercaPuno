import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, verificarSesion } from "@/lib/jwt";

/**
 * Comprobación optimista de acceso (la autorización real está en el
 * servidor y en las políticas RLS de PostgreSQL).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const sesion = await verificarSesion(request.cookies.get(COOKIE_SESION)?.value);

  if (!sesion) {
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

  return NextResponse.next();
}

export const config = {
  matcher: ["/cuenta/:path*", "/negocios/:path*", "/admin/:path*", "/admin", "/solicitudes/nueva", "/solicitudes/:id/editar"],
};
