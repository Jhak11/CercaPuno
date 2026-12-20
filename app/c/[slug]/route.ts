import { type NextRequest } from "next/server";

/**
 * Enlace corto del comercio (para el QR del mostrador y para compartir): /c/textiles-wari.
 * Redirige al perfil; «?ref=qr» distingue de dónde vino sin guardar datos de nadie.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/c/[slug]">) {
  const { slug } = await params;
  const limpio = slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 80);
  const destino = new URL(limpio ? `/comercios/${limpio}` : "/comercios", request.url);
  const ref = request.nextUrl.searchParams.get("ref");
  if (ref === "qr") destino.searchParams.set("ref", "qr");
  return Response.redirect(destino, 308);
}
