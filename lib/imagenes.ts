import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Almacenamiento de imágenes.
 * - Producción: Supabase Storage (bucket público "imagenes"), si hay SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.
 * - Desarrollo: disco local en storage/uploads, servido por /api/imagenes.
 */
const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const BUCKET = "imagenes";
export const DIR_SUBIDAS = join(process.cwd(), "storage", "uploads");
export const CARPETAS = ["productos", "solicitudes", "comercios", "categorias"] as const;
export type Carpeta = (typeof CARPETAS)[number];

const TIPOS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_BYTES = 4 * 1024 * 1024;

export class ErrorImagen extends Error {}

/**
 * Vuelve a codificar la imagen para quitar EXIF (GPS, modelo del celular, fecha) y demás metadatos.
 * Aplica la rotación EXIF antes de descartarla y limita el tamaño a 1600 px.
 */
async function limpiar(datos: Buffer, ext: string): Promise<Buffer> {
  const { default: sharp } = await import("sharp");
  let img;
  try {
    img = sharp(datos, { failOn: "error" })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true });
    if (ext === "png") return await img.png({ compressionLevel: 9 }).toBuffer();
    if (ext === "webp") return await img.webp({ quality: 82 }).toBuffer();
    return await img.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  } catch {
    throw new ErrorImagen("No pudimos leer la foto. Prueba con otra imagen.");
  }
}

/** Guarda la imagen si viene en el formulario. Devuelve la URL pública o null. */
export async function guardarImagen(valor: FormDataEntryValue | null, carpeta: Carpeta): Promise<string | null> {
  if (!(valor instanceof File) || valor.size === 0) return null;
  const ext = TIPOS[valor.type];
  if (!ext) throw new ErrorImagen("La foto debe ser JPG, PNG o WEBP.");
  if (valor.size > MAX_BYTES) throw new ErrorImagen("La foto pesa más de 4 MB. Prueba con otra más liviana.");
  const nombre = `${randomUUID()}.${ext}`;
  const datos = await limpiar(Buffer.from(await valor.arrayBuffer()), ext);
  if (SUPABASE_URL && SUPABASE_KEY) {
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${carpeta}/${nombre}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SUPABASE_KEY}`,
        apikey: SUPABASE_KEY,
        "Content-Type": valor.type,
        "Cache-Control": "31536000",
      },
      body: new Uint8Array(datos),
    });
    if (!r.ok) throw new ErrorImagen("No pudimos subir la foto. Inténtalo otra vez.");
    return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${carpeta}/${nombre}`;
  }
  await mkdir(join(DIR_SUBIDAS, carpeta), { recursive: true });
  await writeFile(join(DIR_SUBIDAS, carpeta, nombre), datos);
  return `/api/imagenes/${carpeta}/${nombre}`;
}
