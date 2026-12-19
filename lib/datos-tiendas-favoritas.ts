import "server-only";
import { comoUsuario } from "./db";
import type { TiendaResumen } from "./datos";

export type TiendaFavorita = TiendaResumen & {
  whatsapp: string;
  notificar: boolean;
  nuevos_semana: number;
  guardada_en: Date;
};

/** Agrega o quital comercio de "Mis comercios". Devuelve el estado final. */
export async function alternarTiendaFavorita(usuarioId: string, tiendaId: string) {
  return comoUsuario(usuarioId, async (tx) => {
    const borradas = await tx`delete from tiendas_favoritas where usuario_id = ${usuarioId} and tienda_id = ${tiendaId} returning 1`;
    if (borradas.length) return false;
    await tx`insert into tiendas_favoritas (usuario_id, tienda_id) values (${usuarioId}, ${tiendaId})`;
    return true;
  });
}

export async function idsTiendasFavoritas(usuarioId: string) {
  const filas = await comoUsuario(usuarioId, (tx) => tx<{ tienda_id: string }[]>`select tienda_id from tiendas_favoritas where usuario_id = ${usuarioId}`);
  return new Set(filas.map((f) => f.tienda_id));
}

export async function esTiendaFavorita(usuarioId: string, tiendaId: string) {
  const [f] = await comoUsuario(
    usuarioId,
    (tx) => tx`select 1 from tiendas_favoritas where usuario_id = ${usuarioId} and tienda_id = ${tiendaId}`,
  );
  return !!f;
}

/** Mis comercios: abiertas primero, luego las guardadas más recientemente. */
export async function listarTiendasFavoritas(usuarioId: string, limite = 50) {
  return comoUsuario(
    usuarioId,
    (tx) => tx<TiendaFavorita[]>`
      select t.id, t.nombre, t.slug, t.descripcion, t.horario, t.whatsapp,
             c.nombre as rubro, c.icono as rubro_icono, z.nombre as zona,
             (select count(*)::int from productos p where p.tienda_id = t.id and p.activo) as productos_activos,
             (select count(*)::int from productos p where p.tienda_id = t.id and p.activo and p.creado_en > now() - interval '7 days') as nuevos_semana,
             (select max(actualizado_en) from productos p where p.tienda_id = t.id) as actualizado_en,
             t.valoracion_promedio::float8 as valoracion_promedio, t.valoraciones_total,
             to_jsonb(ea) as apertura, f.notificar, f.creado_en as guardada_en
      from tiendas_favoritas f
      join tiendas t on t.id = f.tienda_id
      left join categorias c on c.id = t.rubro_id
      left join zonas z on z.id = t.zona_id
      cross join lateral estado_apertura(t.id) ea
      where f.usuario_id = ${usuarioId}
      order by ea.abierta desc nulls last, f.creado_en desc
      limit ${limite}`,
  );
}

export async function cambiarAvisoTienda(usuarioId: string, tiendaId: string, notificar: boolean) {
  await comoUsuario(
    usuarioId,
    (tx) => tx`update tiendas_favoritas set notificar = ${notificar} where usuario_id = ${usuarioId} and tienda_id = ${tiendaId}`,
  );
}

export async function seguidoresDeMiTienda(usuarioId: string, tiendaId: string) {
  const [f] = await comoUsuario(usuarioId, (tx) => tx<{ n: number | null }[]>`select seguidores_de_tienda(${tiendaId}::uuid) as n`);
  return f?.n ?? 0;
}
