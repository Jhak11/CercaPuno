"use server";

import { revalidatePath, updateTag } from "next/cache";
import { ETIQUETA_CATALOGO } from "@/lib/datos";
import { esUuid } from "@/lib/db";
import { esMiComercio, miTienda } from "@/lib/datos-negocios";
import {
  comentarTienda,
  miValoracion,
  quitarValoracion,
  responderResena,
  valorarTienda,
} from "@/lib/datos-valoraciones";
import { obtenerSesionVigente } from "@/lib/sesion";

export type ResultadoValoracion = { ok: true } | { ok: false; error: string; ingresar?: boolean };

export async function valorarTiendaAccion(tiendaId: string, puntuacion: number | null): Promise<ResultadoValoracion> {
  const s = await obtenerSesionVigente();
  if (!s) return { ok: false, error: "Ingresa para calificar.", ingresar: true };
  if (!esUuid(tiendaId)) return { ok: false, error: "Comercio no válido." };
  try {
    if (puntuacion === null) await quitarValoracion(s.id, tiendaId);
    else if (Number.isInteger(puntuacion) && puntuacion >= 1 && puntuacion <= 5)
      await valorarTienda(s.id, tiendaId, puntuacion);
    else return { ok: false, error: "Elige de 1 a 5 estrellas." };
  } catch {
    // RLS rechaza calificar la propia tienda.
    return { ok: false, error: "No puedes calificar tu propia tienda." };
  }
  updateTag(ETIQUETA_CATALOGO); // el promedio del comercio está en caché
  return { ok: true };
}

/** Comentario de la reseña: de 3 a 500 caracteres; vacío lo borra. Requiere haber puesto estrellas. */
export async function comentarTiendaAccion(
  tiendaId: string,
  texto: string,
  slug: string,
): Promise<ResultadoValoracion> {
  const s = await obtenerSesionVigente();
  if (!s) return { ok: false, error: "Ingresa para comentar.", ingresar: true };
  if (!esUuid(tiendaId)) return { ok: false, error: "Comercio no válido." };
  const comentario = texto.trim().replace(/\s+\n/g, "\n") || null;
  if (comentario && comentario.length < 3) return { ok: false, error: "Escribe al menos 3 caracteres." };
  if (comentario && comentario.length > 500) return { ok: false, error: "Máximo 500 caracteres." };
  let existia: boolean;
  try {
    existia = await comentarTienda(s.id, tiendaId, comentario);
  } catch {
    return { ok: false, error: "No pudimos guardar tu comentario. Inténtalo otra vez." };
  }
  if (!existia) return { ok: false, error: "Primero elige cuántas estrellas le das." };
  revalidatePath(`/comercios/${slug}`);
  return { ok: true };
}

/** Respuesta del comerciante a una reseña de su comercio. */
export async function responderResenaAccion(id: string, texto: string): Promise<ResultadoValoracion> {
  const s = await obtenerSesionVigente();
  if (!s || s.rol !== "comerciante") return { ok: false, error: "Necesitas una cuenta de comerciante." };
  if (!esUuid(id)) return { ok: false, error: "Reseña no válida." };
  const respuesta = texto.trim() || null;
  if (respuesta && respuesta.length < 2) return { ok: false, error: "Escribe al menos 2 caracteres." };
  if (respuesta && respuesta.length > 500) return { ok: false, error: "Máximo 500 caracteres." };
  try {
    await responderResena(s.id, id, respuesta);
  } catch {
    return { ok: false, error: "No pudimos publicar la respuesta. Inténtalo otra vez." };
  }
  const t = await miTienda(s.id);
  revalidatePath("/negocios/valoraciones");
  if (t) revalidatePath(`/comercios/${t.slug}`);
  return { ok: true };
}

/** Para la sugerencia tras WhatsApp: ¿tiene sesión, ya calificó o es su propia tienda? */
export async function estadoSugerenciaAccion(tiendaId: string): Promise<{ conSesion: boolean; mostrar: boolean }> {
  const s = await obtenerSesionVigente();
  if (!s || !esUuid(tiendaId)) return { conSesion: !!s, mostrar: true };
  const [ya, propia] = await Promise.all([
    miValoracion(s.id, tiendaId),
    s.rol === "comerciante" ? esMiComercio(s.id, tiendaId) : false,
  ]);
  return { conSesion: true, mostrar: ya === null && !propia };
}
