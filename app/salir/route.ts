import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION } from "@/lib/jwt";

/** Cierra la sesión desde un enlace o una redirección (las páginas no pueden borrar cookies). */
export function GET(request: NextRequest) {
  const expirada = request.nextUrl.searchParams.get("motivo") === "sesion-expirada";
  const res = NextResponse.redirect(new URL(expirada ? "/ingresar?aviso=sesion-expirada" : "/", request.url));
  res.cookies.delete(COOKIE_SESION);
  return res;
}
