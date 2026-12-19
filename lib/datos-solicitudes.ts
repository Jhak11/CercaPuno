import "server-only";
import { comoAnon, comoUsuario, esUuid, type Tx } from "./db";
import type { Disponibilidad } from "./taxonomia";

export type EstadoSolicitud = "abierta" | "cerrada" | "expirada";

export type SolicitudResumen = {
  id: string;
  autor: string;
  nombre: string;
  caracteristicas: string | null;
  foto_url: string | null;
  categoria_id: number | null;
  categoria: string | null;
  categoria_icono: string | null;
  zona_id: number | null;
  zona: string | null;
  estado: EstadoSolicitud;
  creado_en: Date;
  expira_en: Date;
  num_respuestas: number;
  oculto_en: Date | null; // solo lo ven su autor y el admin (RLS)
  oculto_motivo: string | null;
};

export type Respuesta = {
  id: string;
  solicitud_id: string;
  mensaje: string;
  precio: number | null;
  disponibilidad: Disponibilidad;
  creado_en: Date;
  tienda_id: string;
  tienda: string;
  tienda_slug: string;
  tienda_whatsapp: string;
  zona: string | null;
  producto_id: string | null;
  producto: string | null;
  oculto_en: Date | null;
  oculto_motivo: string | null;
};

const columnas = (tx: Tx) => tx`
  s.id, s.autor, s.nombre, s.caracteristicas, s.foto_url, s.categoria_id, c.nombre as categoria, c.icono as categoria_icono,
  s.zona_id, z.nombre as zona, s.estado, s.creado_en, s.expira_en, contar_respuestas(s.id) as num_respuestas,
  s.oculto_en, s.oculto_motivo`;

export type FiltroSolicitudes = { cat?: number | null; zona?: number | null; q?: string; excluirRespondidasPor?: string | null };

/** Solicitudes abiertas (público). */
export async function listarSolicitudesAbiertas(f: FiltroSolicitudes = {}, usuarioId?: string) {
  const consulta = async (tx: Tx) => {
    await tx`select expirar_solicitudes()`;
    const q = f.q?.trim() || null;
    return tx<(SolicitudResumen & { respondida: boolean })[]>`
      select ${columnas(tx)},
             ${f.excluirRespondidasPor ?? null}::uuid is not null and exists (
               select 1 from respuestas r where r.solicitud_id = s.id and r.tienda_id = ${f.excluirRespondidasPor ?? null}::uuid
             ) as respondida
      from solicitudes s
      left join categorias c on c.id = s.categoria_id
      left join zonas z on z.id = s.zona_id
      where s.estado = 'abierta'
        and (${f.cat ?? null}::smallint is null or s.categoria_id = ${f.cat ?? null}::smallint or c.padre_id = ${f.cat ?? null}::smallint)
        and (${f.zona ?? null}::smallint is null or s.zona_id = ${f.zona ?? null}::smallint)
        and (${q}::text is null or f_unaccent(lower(s.nombre)) like '%' || f_unaccent(lower(${q}::text)) || '%')
      order by s.creado_en desc
      limit 60`;
  };
  return usuarioId ? comoUsuario(usuarioId, consulta) : comoAnon(consulta);
}

export async function misSolicitudes(usuarioId: string) {
  return comoUsuario(usuarioId, async (tx) => {
    await tx`select expirar_solicitudes()`;
    return tx<SolicitudResumen[]>`
      select ${columnas(tx)}
      from solicitudes s
      left join categorias c on c.id = s.categoria_id
      left join zonas z on z.id = s.zona_id
      where s.autor = ${usuarioId}::uuid
      order by (s.estado = 'abierta') desc, s.creado_en desc`;
  });
}

export async function obtenerSolicitud(id: string, usuarioId?: string | null) {
  if (!esUuid(id)) return null;
  const consulta = async (tx: Tx) => {
    await tx`select expirar_solicitudes()`;
    const [s] = await tx<SolicitudResumen[]>`
      select ${columnas(tx)}
      from solicitudes s
      left join categorias c on c.id = s.categoria_id
      left join zonas z on z.id = s.zona_id
      where s.id = ${id}::uuid`;
    if (!s) return null;
    // RLS decide qué respuestas ve cada quien: el autor ve todas, un comercio solo la suya.
    const respuestas = await tx<Respuesta[]>`
      select r.id, r.solicitud_id, r.mensaje, r.precio::float8 as precio, r.disponibilidad, r.creado_en,
             t.id as tienda_id, t.nombre as tienda, t.slug as tienda_slug, t.whatsapp as tienda_whatsapp, z.nombre as zona,
             r.producto_id, p.nombre as producto, r.oculto_en, r.oculto_motivo
      from respuestas r
      join tiendas t on t.id = r.tienda_id
      left join zonas z on z.id = t.zona_id
      left join productos p on p.id = r.producto_id
      where r.solicitud_id = ${id}::uuid
      order by r.precio asc nulls last, r.creado_en`;
    return { ...s, respuestas };
  };
  return usuarioId ? comoUsuario(usuarioId, consulta) : comoAnon(consulta);
}

export type DatosSolicitud = {
  nombre: string;
  caracteristicas: string | null;
  categoria_id: number | null;
  zona_id: number | null;
  foto_url?: string | null; // undefined = no cambiar
};

export async function crearSolicitud(usuarioId: string, d: DatosSolicitud) {
  const [fila] = await comoUsuario(
    usuarioId,
    (tx) => tx<{ id: string }[]>`
      insert into solicitudes (autor, nombre, caracteristicas, categoria_id, zona_id, foto_url)
      values (${usuarioId}::uuid, ${d.nombre}, ${d.caracteristicas}, ${d.categoria_id}, ${d.zona_id}, ${d.foto_url ?? null})
      returning id`,
  );
  return fila.id;
}

export async function editarSolicitud(usuarioId: string, id: string, d: DatosSolicitud) {
  const filas = await comoUsuario(
    usuarioId,
    (tx) => tx`
      update solicitudes set
        nombre = ${d.nombre}, caracteristicas = ${d.caracteristicas},
        categoria_id = ${d.categoria_id}, zona_id = ${d.zona_id},
        foto_url = case when ${d.foto_url === undefined} then foto_url else ${d.foto_url ?? null} end
      where id = ${id}::uuid returning id`,
  );
  return filas.length > 0;
}

export async function cambiarEstadoSolicitud(usuarioId: string, id: string, estado: "abierta" | "cerrada") {
  const filas = await comoUsuario(
    usuarioId,
    (tx) => tx`
      update solicitudes set estado = ${estado},
        expira_en = case when ${estado} = 'abierta' then greatest(expira_en, now() + interval '30 days') else expira_en end
      where id = ${id}::uuid returning id`,
  );
  return filas.length > 0;
}

export async function eliminarSolicitud(usuarioId: string, id: string) {
  const filas = await comoUsuario(usuarioId, (tx) => tx`delete from solicitudes where id = ${id}::uuid returning id`);
  return filas.length > 0;
}

// ---------------------------------------------------------------- Respuestas (comerciante)

export type DatosRespuesta = {
  mensaje: string;
  precio: number | null;
  disponibilidad: Disponibilidad;
  producto_id: string | null;
};

/** Crea o actualiza la respuesta de mi comercio (una por solicitud). */
export async function guardarRespuesta(usuarioId: string, tiendaId: string, solicitudId: string, d: DatosRespuesta) {
  await comoUsuario(
    usuarioId,
    (tx) => tx`
      insert into respuestas (solicitud_id, tienda_id, mensaje, precio, disponibilidad, producto_id)
      values (${solicitudId}::uuid, ${tiendaId}::uuid, ${d.mensaje}, ${d.precio}, ${d.disponibilidad}, ${d.producto_id}::uuid)
      on conflict (solicitud_id, tienda_id) do update set
        mensaje = excluded.mensaje, precio = excluded.precio,
        disponibilidad = excluded.disponibilidad, producto_id = excluded.producto_id`,
  );
}

export async function eliminarRespuesta(usuarioId: string, respuestaId: string) {
  await comoUsuario(usuarioId, (tx) => tx`delete from respuestas where id = ${respuestaId}::uuid`);
}

export async function misRespuestas(usuarioId: string) {
  return comoUsuario(
    usuarioId,
    (tx) => tx<(Respuesta & { solicitud: string; solicitud_estado: EstadoSolicitud; solicitud_zona: string | null })[]>`
      select r.id, r.solicitud_id, r.mensaje, r.precio::float8 as precio, r.disponibilidad, r.creado_en,
             t.id as tienda_id, t.nombre as tienda, t.slug as tienda_slug, t.whatsapp as tienda_whatsapp, null as zona,
             r.producto_id, p.nombre as producto,
             s.nombre as solicitud, s.estado as solicitud_estado, z.nombre as solicitud_zona,
             r.oculto_en, r.oculto_motivo
      from respuestas r
      join tiendas t on t.id = r.tienda_id and t.propietario = ${usuarioId}::uuid
      join solicitudes s on s.id = r.solicitud_id
      left join zonas z on z.id = s.zona_id
      left join productos p on p.id = r.producto_id
      order by r.creado_en desc`,
  );
}
