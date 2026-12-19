import "server-only";
import { comoUsuario, esUuid } from "./db";

export type TipoNotificacion =
  | "respuesta_nueva"
  | "respuesta_actualizada"
  | "solicitud_nueva"
  | "solicitud_cerrada"
  | "valoracion_nueva"
  | "tienda_novedad"
  | "moderacion"
  | "reporte_resuelto";

export type Notificacion = {
  id: string;
  tipo: TipoNotificacion;
  titulo: string;
  cuerpo: string | null;
  enlace: string;
  leida: boolean;
  creado_en: Date;
};

/** No leídas por apartado: alimenta la campana y las insignias de la navegación local. */
export type ConteoNotificaciones = {
  total: number;
  solicitudes: number; // respuestas a mis solicitudes (comprador)
  negocio_solicitudes: number; // solicitudes nuevas de mi rubro (comerciante)
  negocio_respuestas: number; // solicitudes cerradas que respondí (comerciante)
};

export const SIN_NOTIFICACIONES: ConteoNotificaciones = { total: 0, solicitudes: 0, negocio_solicitudes: 0, negocio_respuestas: 0 };

export async function contarNoLeidas(usuarioId: string): Promise<ConteoNotificaciones> {
  const [f] = await comoUsuario(
    usuarioId,
    (tx) => tx<{ total: number; solicitudes: number; negocio_solicitudes: number; negocio_respuestas: number }[]>`
      select count(*)::int as total,
             count(*) filter (where tipo in ('respuesta_nueva', 'respuesta_actualizada'))::int as solicitudes,
             count(*) filter (where tipo = 'solicitud_nueva')::int as negocio_solicitudes,
             count(*) filter (where tipo = 'solicitud_cerrada')::int as negocio_respuestas
      from notificaciones where usuario_id = ${usuarioId}::uuid and not leida`,
  );
  return f ?? SIN_NOTIFICACIONES;
}

export async function listarNotificaciones(usuarioId: string, opciones: { limite?: number; soloNoLeidas?: boolean } = {}) {
  return comoUsuario(
    usuarioId,
    (tx) => tx<Notificacion[]>`
      select id, tipo, titulo, cuerpo, enlace, leida, creado_en
      from notificaciones
      where usuario_id = ${usuarioId}::uuid ${opciones.soloNoLeidas ? tx`and not leida` : tx``}
      order by creado_en desc
      limit ${opciones.limite ?? 50}`,
  );
}

export async function marcarLeida(usuarioId: string, id: string) {
  if (!esUuid(id)) return;
  await comoUsuario(usuarioId, (tx) => tx`update notificaciones set leida = true where id = ${id}::uuid and not leida`);
}

/** Marca como leídas las notificaciones que apuntan a una página (p. ej. al abrir la solicitud). */
export async function marcarLeidasPorEnlace(usuarioId: string, enlace: string) {
  const filas = await comoUsuario(
    usuarioId,
    (tx) => tx`update notificaciones set leida = true where enlace = ${enlace} and not leida returning id`,
  );
  return filas.length;
}

export async function marcarTodasLeidas(usuarioId: string) {
  await comoUsuario(usuarioId, (tx) => tx`update notificaciones set leida = true where usuario_id = ${usuarioId}::uuid and not leida`);
}

export async function borrarLeidas(usuarioId: string) {
  await comoUsuario(usuarioId, (tx) => tx`delete from notificaciones where usuario_id = ${usuarioId}::uuid and leida`);
}
