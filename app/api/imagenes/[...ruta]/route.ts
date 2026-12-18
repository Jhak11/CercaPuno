import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CARPETAS, DIR_SUBIDAS } from "@/lib/imagenes";

const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_req: Request, { params }: RouteContext<"/api/imagenes/[...ruta]">) {
  const { ruta } = await params;
  const [carpeta, archivo] = ruta;
  // Solo carpeta conocida + nombre generado por nosotros (evita salir del directorio)
  if (ruta.length !== 2 || !(CARPETAS as readonly string[]).includes(carpeta) || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(archivo)) {
    return new Response("No encontrado", { status: 404 });
  }
  try {
    const datos = await readFile(join(DIR_SUBIDAS, carpeta, archivo));
    return new Response(datos, {
      headers: { "Content-Type": MIME[archivo.split(".").pop()!], "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}
