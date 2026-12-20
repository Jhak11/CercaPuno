import "server-only";
import { comoAnon, comoUsuario, esUuid } from "./db";

export async function miValoracion(usuarioId: string, tiendaId: string): Promise<number | null> {
  if (!esUuid(tiendaId)) return null;
  const [f] = await comoUsuario(
    usuarioId,
    (tx) =>
      tx<
        { puntuacion: number }[]
      >`select puntuacion from valoraciones where tienda_id = ${tiendaId}::uuid and usuario_id = ${usuarioId}::uuid`,
  );
  return f?.puntuacion ?? null;
}

export type MiResena = { puntuacion: number; comentario: string | null; oculto: boolean; respuesta: string | null };

/** La valoración propia con su comentario (y si la moderación lo ocultó). */
export async function miResena(usuarioId: string, tiendaId: string): Promise<MiResena | null> {
  if (!esUuid(tiendaId)) return null;
  const [f] = await comoUsuario(usuarioId, (tx) => tx<MiResena[]>`select * from mi_resena(${tiendaId}::uuid)`);
  return f ?? null;
}

/** Tiendas que el usuario ya calificó (para no volver a sugerirlo). */
export async function tiendasValoradas(usuarioId: string): Promise<string[]> {
  const filas = await comoUsuario(
    usuarioId,
    (tx) => tx<{ tienda_id: string }[]>`select tienda_id from valoraciones where usuario_id = ${usuarioId}::uuid`,
  );
  return filas.map((f) => f.tienda_id);
}

export async function valorarTienda(usuarioId: string, tiendaId: string, puntuacion: number) {
  await comoUsuario(
    usuarioId,
    (tx) => tx`
      insert into valoraciones (tienda_id, usuario_id, puntuacion) values (${tiendaId}::uuid, ${usuarioId}::uuid, ${puntuacion})
      on conflict (tienda_id, usuario_id) do update set puntuacion = excluded.puntuacion`,
  );
}

/** Comentario de la reseña (requiere haber puesto estrellas). null lo borra. Devuelve si existía la valoración. */
export async function comentarTienda(usuarioId: string, tiendaId: string, comentario: string | null) {
  const filas = await comoUsuario(
    usuarioId,
    (tx) => tx`
      update valoraciones set comentario = ${comentario}
      where tienda_id = ${tiendaId}::uuid and usuario_id = ${usuarioId}::uuid returning 1`,
  );
  return filas.length > 0;
}

export async function quitarValoracion(usuarioId: string, tiendaId: string) {
  await comoUsuario(
    usuarioId,
    (tx) => tx`delete from valoraciones where tienda_id = ${tiendaId}::uuid and usuario_id = ${usuarioId}::uuid`,
  );
}

export type Resena = {
  id: string;
  /** "Nombre I.": sin apellido completo */
  autor: string;
  puntuacion: number;
  comentario: string;
  comentado_en: Date;
  respuesta: string | null;
  respondida_en: Date | null;
  mia: boolean;
};

/** Reseñas públicas (con comentario y no ocultadas), de la más reciente a la más antigua. */
export async function resenasDeTienda(
  tiendaId: string,
  f: { sinResponder?: boolean; limite?: number; offset?: number; usuarioId?: string | null } = {},
): Promise<{ resenas: Resena[]; total: number }> {
  if (!esUuid(tiendaId)) return { resenas: [], total: 0 };
  const consulta = (tx: Parameters<Parameters<typeof comoAnon>[0]>[0]) => tx<(Resena & { total: string })[]>`
    select * from resenas_de_tienda(${tiendaId}::uuid, ${f.sinResponder ?? false}, ${f.limite ?? 10}, ${f.offset ?? 0})`;
  const filas = f.usuarioId ? await comoUsuario(f.usuarioId, consulta) : await comoAnon(consulta);
  return { resenas: filas, total: filas.length ? Number(filas[0].total) : 0 };
}

/** Respuesta pública del comercio a una reseña (vacía = quitarla). */
export async function responderResena(usuarioId: string, id: string, respuesta: string | null) {
  await comoUsuario(usuarioId, (tx) => tx`select responder_valoracion(${id}::uuid, ${respuesta})`);
}
