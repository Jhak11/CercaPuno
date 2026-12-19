"use server";

import { updateTag } from "next/cache";
import { ETIQUETA_CATALOGO } from "@/lib/datos";
import { esUuid } from "@/lib/db";
import { miTienda } from "@/lib/datos-negocios";
import { miValoracion, quitarValoracion, valorarTienda } from "@/lib/datos-valoraciones";
import { obtenerSesionVigente } from "@/lib/sesion";

export type ResultadoValoracion = { ok: true } | { ok: false; error: string; ingresar?: boolean };

export async function valorarTiendaAccion(tiendaId: string, puntuacion: number | null): Promise<ResultadoValoracion> {
  const s = await obtenerSesionVigente();
  if (!s) return { ok: false, error: "Ingresa para calificar.", ingresar: true };
  if (!esUuid(tiendaId)) return { ok: false, error: "Comercio no válido." };
  try {
    if (puntuacion === null) await quitarValoracion(s.id, tiendaId);
    else if (Number.isInteger(puntuacion) && puntuacion >= 1 && puntuacion <= 5) await valorarTienda(s.id, tiendaId, puntuacion);
    else return { ok: false, error: "Elige de 1 a 5 estrellas." };
  } catch {
    // RLS rechaza calificar la propia tienda.
    return { ok: false, error: "No puedes calificar tu propia tienda." };
  }
  updateTag(ETIQUETA_CATALOGO); // el promedio del comercio está en caché
  return { ok: true };
}

/** Para la sugerencia tras WhatsApp: ¿tiene sesión, ya calificó o es su propia tienda? */
export async function estadoSugerenciaAccion(tiendaId: string): Promise<{ conSesion: boolean; mostrar: boolean }> {
  const s = await obtenerSesionVigente();
  if (!s || !esUuid(tiendaId)) return { conSesion: !!s, mostrar: true };
  const [ya, propia] = await Promise.all([
    miValoracion(s.id, tiendaId),
    s.rol === "comerciante" ? miTienda(s.id).then((t) => t?.id === tiendaId) : false,
  ]);
  return { conSesion: true, mostrar: ya === null && !propia };
}
