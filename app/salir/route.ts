import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION } from "@/lib/jwt";

/** Cierra la sesión desde un enlace o una redirección (las páginas no pueden borrar cookies). */
export function GET(request: NextRequest) {
  const motivo = request.nextUrl.searchParams.get("motivo");
  const aviso = motivo === "sesion-expirada" || motivo === "cuenta-suspendida" ? `/ingresar?aviso=${motivo}` : "/";
  const res = NextResponse.redirect(new URL(aviso, request.url));
  res.cookies.delete(COOKIE_SESION);
  return res;
}
