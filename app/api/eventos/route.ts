import { type NextRequest } from "next/server";
import { comoServicio, esUuid } from "@/lib/db";
import { obtenerSesion } from "@/lib/sesion";

const TIPOS = new Set(["visita_comercio", "visita_producto", "como_llegar"]); // WhatsApp no: abrirlo no asegura que escribieron
const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp/i;

/**
 * Registro anónimo de estadísticas. Solo se usa la sesión para descartar al dueño y para
 * saber si quien visita ya sigue al comercio; no se guarda ni el usuario, ni la IP, ni el navegador.
 */
export async function POST(request: NextRequest) {
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204 });
  let datos: { tienda?: unknown; producto?: unknown; tipo?: unknown };
  try {
    datos = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const tienda = typeof datos.tienda === "string" && esUuid(datos.tienda) ? datos.tienda : null;
  const producto = typeof datos.producto === "string" && esUuid(datos.producto) ? datos.producto : null;
  const tipo = typeof datos.tipo === "string" && TIPOS.has(datos.tipo) ? datos.tipo : null;
  if (!tienda || !tipo) return new Response(null, { status: 400 });

  const movil = request.headers.get("sec-ch-ua-mobile") === "?1" || /Mobi|Android|iPhone|iPad/i.test(ua);
  const sesion = await obtenerSesion();
  await comoServicio(
    (tx) =>
      tx`select registrar_evento(${tienda}::uuid, ${producto}::uuid, ${tipo}, ${movil}, ${sesion?.id ?? null}::uuid)`,
  );
  return new Response(null, { status: 204 });
}
