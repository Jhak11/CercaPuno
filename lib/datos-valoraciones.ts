import "server-only";
import { comoUsuario, esUuid } from "./db";

export async function miValoracion(usuarioId: string, tiendaId: string): Promise<number | null> {
  if (!esUuid(tiendaId)) return null;
  const [f] = await comoUsuario(
    usuarioId,
    (tx) => tx<{ puntuacion: number }[]>`select puntuacion from valoraciones where tienda_id = ${tiendaId}::uuid and usuario_id = ${usuarioId}::uuid`,
  );
  return f?.puntuacion ?? null;
}

/** Tiendas que el usuario ya calificó (para no volver a sugerirlo). */
export async function tiendasValoradas(usuarioId: string): Promise<string[]> {
  const filas = await comoUsuario(usuarioId, (tx) => tx<{ tienda_id: string }[]>`select tienda_id from valoraciones where usuario_id = ${usuarioId}::uuid`);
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

export async function quitarValoracion(usuarioId: string, tiendaId: string) {
  await comoUsuario(usuarioId, (tx) => tx`delete from valoraciones where tienda_id = ${tiendaId}::uuid and usuario_id = ${usuarioId}::uuid`);
}
