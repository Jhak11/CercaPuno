import "server-only";
import { comoAnon, comoUsuario, esUuid, type Tx } from "./db";
import type { Disponibilidad } from "./taxonomia";

export type EstadoSolicitud = "abierta" | "cerrada" | "expirada";

export type SolicitudResumen = {
  id: string;
  /** El usuario actual es el autor (el autor nunca sale de la BD: columna sin permiso de lectura). */
  mia: boolean;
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
  /** Personas que tocaron "Yo también lo busco". */
  interesados: number;
  /** El usuario actual sigue este pedido. */
  sigo: boolean;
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
  precio_publico: boolean;
  oculto_en: Date | null;
  oculto_motivo: string | null;
};

/** Resumen público de una respuesta: nunca el mensaje; el precio solo si el comercio lo permitió. */
export type RespuestaPublica = {
  id: string;
  tienda_id: string;
  tienda: string;
  tienda_slug: string;
  tienda_whatsapp: string;
  zona: string | null;
  disponibilidad: Disponibilidad;
  producto_id: string | null;
  producto: string | null;
  precio: number | null;
  creado_en: Date;
  no_tenia: number;
  marcada_por_mi: boolean;
};

const columnas = (tx: Tx) => tx`
  s.id, es_mi_solicitud(s.id) as mia, s.nombre, s.caracteristicas, s.foto_url, s.categoria_id, c.nombre as categoria, c.icono as categoria_icono,
  s.zona_id, z.nombre as zona, s.estado, s.creado_en, s.expira_en, contar_respuestas(s.id) as num_respuestas,
  contar_interesados(s.id) as interesados, soy_interesado(s.id) as sigo,
  s.oculto_en, s.oculto_motivo`;

export type FiltroSolicitudes = {
  cat?: number | null;
  zona?: number | null;
  q?: string;
  excluirRespondidasPor?: string | null;
  /** con = al menos una respuesta visible; sin = ninguna */
  respuestas?: "con" | "sin" | null;
};

/** Pedidos abiertos (público). */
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
        and (${f.respuestas ?? null}::text is null
             or (${f.respuestas ?? null}::text = 'con') = (contar_respuestas(s.id) > 0))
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
      where es_mi_solicitud(s.id)
      order by (s.estado = 'abierta') desc, s.creado_en desc`;
  });
}

export async function obtenerSolicitud(id: string, usuarioId?: string | null) {
  if (!esUuid(id)) return null;
  const consulta = async (tx: Tx) => {
    await tx`select expirar_solicitudes()`;
    // antiguo: las respuestas envejecen ("lo tengo" de hace un mes puede no seguir siendo cierto)
    const [s] = await tx<(SolicitudResumen & { antiguo: boolean })[]>`
      select ${columnas(tx)}, (s.estado <> 'abierta' or s.creado_en < now() - interval '30 days') as antiguo
      from solicitudes s
      left join categorias c on c.id = s.categoria_id
      left join zonas z on z.id = s.zona_id
      where s.id = ${id}::uuid`;
    if (!s) return null;
    // RLS decide qué respuestas ve cada quien: el autor ve todas, un comercio solo la suya.
    const respuestas = await tx<Respuesta[]>`
      select r.id, r.solicitud_id, r.mensaje, r.precio::float8 as precio, r.disponibilidad, r.creado_en,
             t.id as tienda_id, t.nombre as tienda, t.slug as tienda_slug, t.whatsapp as tienda_whatsapp, z.nombre as zona,
             r.producto_id, p.nombre as producto, r.precio_publico, r.oculto_en, r.oculto_motivo
      from respuestas r
      join tiendas t on t.id = r.tienda_id
      left join zonas z on z.id = t.zona_id
      left join productos p on p.id = r.producto_id
      where r.solicitud_id = ${id}::uuid
      order by r.precio asc nulls last, r.creado_en`;
    const resumen = await tx<RespuestaPublica[]>`
      select id, tienda_id, tienda, tienda_slug, tienda_whatsapp, zona, disponibilidad, producto_id, producto,
             precio::float8 as precio, creado_en, no_tenia, marcada_por_mi
      from resumen_respuestas(${id}::uuid)`;
    const [{ contacto }] = usuarioId
      ? await tx<{ contacto: string | null }[]>`select contacto_de_solicitud(${id}::uuid) as contacto`
      : [{ contacto: null }];
    return { ...s, respuestas, resumen, contacto };
  };
  return usuarioId ? comoUsuario(usuarioId, consulta) : comoAnon(consulta);
}

export type DatosSolicitud = {
  nombre: string;
  caracteristicas: string | null;
  categoria_id: number | null;
  zona_id: number | null;
  /** WhatsApp del comprador, solo si aceptó que los comercios que respondan le escriban. */
  contacto_whatsapp: string | null;
  foto_url?: string | null; // undefined = no cambiar
};

export async function crearSolicitud(usuarioId: string, d: DatosSolicitud) {
  const [fila] = await comoUsuario(
    usuarioId,
    (tx) => tx<{ id: string }[]>`
      insert into solicitudes (autor, nombre, caracteristicas, categoria_id, zona_id, foto_url, contacto_whatsapp)
      values (${usuarioId}::uuid, ${d.nombre}, ${d.caracteristicas}, ${d.categoria_id}, ${d.zona_id}, ${d.foto_url ?? null}, ${d.contacto_whatsapp})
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
        categoria_id = ${d.categoria_id}, zona_id = ${d.zona_id}, contacto_whatsapp = ${d.contacto_whatsapp},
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
  precio_publico: boolean;
};

/** Crea o actualiza la respuesta de mi comercio (una por solicitud). */
export async function guardarRespuesta(usuarioId: string, tiendaId: string, solicitudId: string, d: DatosRespuesta) {
  await comoUsuario(
    usuarioId,
    (tx) => tx`
      insert into respuestas (solicitud_id, tienda_id, mensaje, precio, disponibilidad, producto_id, precio_publico)
      values (${solicitudId}::uuid, ${tiendaId}::uuid, ${d.mensaje}, ${d.precio}, ${d.disponibilidad}, ${d.producto_id}::uuid, ${d.precio_publico})
      on conflict (solicitud_id, tienda_id) do update set
        mensaje = excluded.mensaje, precio = excluded.precio, precio_publico = excluded.precio_publico,
        disponibilidad = excluded.disponibilidad, producto_id = excluded.producto_id`,
  );
}

export async function eliminarRespuesta(usuarioId: string, respuestaId: string) {
  await comoUsuario(usuarioId, (tx) => tx`delete from respuestas where id = ${respuestaId}::uuid`);
}

/** Respuestas enviadas desde un comercio de la cuenta (el activo del panel). */
export async function misRespuestas(usuarioId: string, tiendaId: string) {
  return comoUsuario(
    usuarioId,
    (tx) => tx<(Respuesta & { solicitud: string; solicitud_estado: EstadoSolicitud; solicitud_zona: string | null })[]>`
      select r.id, r.solicitud_id, r.mensaje, r.precio::float8 as precio, r.disponibilidad, r.creado_en,
             t.id as tienda_id, t.nombre as tienda, t.slug as tienda_slug, t.whatsapp as tienda_whatsapp, null as zona,
             r.producto_id, p.nombre as producto, r.precio_publico,
             s.nombre as solicitud, s.estado as solicitud_estado, z.nombre as solicitud_zona,
             r.oculto_en, r.oculto_motivo
      from respuestas r
      join tiendas t on t.id = r.tienda_id and t.propietario = ${usuarioId}::uuid and t.id = ${tiendaId}::uuid
      join solicitudes s on s.id = r.solicitud_id
      left join zonas z on z.id = s.zona_id
      left join productos p on p.id = r.producto_id
      order by r.creado_en desc`,
  );
}

// ---------------------------------------------------------------- Interesados y calidad

/** "Yo también lo busco": seguir o dejar de seguir un pedido ajeno. Devuelve el estado final. */
export async function alternarInteres(usuarioId: string, solicitudId: string) {
  return comoUsuario(usuarioId, async (tx) => {
    const borradas =
      await tx`delete from interesados_solicitud where solicitud_id = ${solicitudId}::uuid and usuario_id = ${usuarioId}::uuid returning 1`;
    if (borradas.length) return false;
    await tx`insert into interesados_solicitud (solicitud_id, usuario_id) values (${solicitudId}::uuid, ${usuarioId}::uuid)`;
    return true;
  });
}

/** "No lo tenía": marca (o desmarca) una respuesta que resultó incorrecta. */
export async function alternarNoTenia(usuarioId: string, respuestaId: string) {
  return comoUsuario(usuarioId, async (tx) => {
    const borradas =
      await tx`delete from respuestas_no_tenia where respuesta_id = ${respuestaId}::uuid and usuario_id = ${usuarioId}::uuid returning 1`;
    if (borradas.length) return false;
    await tx`insert into respuestas_no_tenia (respuesta_id, usuario_id) values (${respuestaId}::uuid, ${usuarioId}::uuid)`;
    return true;
  });
}

export type PedidoParecido = Pick<
  SolicitudResumen,
  "id" | "nombre" | "estado" | "creado_en" | "num_respuestas" | "zona"
> & { lo_tienen: number };

/**
 * Pedidos parecidos a un texto (abiertos, o cerrados/vencidos de los últimos 60 días con respuestas):
 * evita duplicar pedidos y permite comprar con lo que ya respondieron los comercios.
 */
export async function pedidosParecidos(texto: string, limite = 3): Promise<PedidoParecido[]> {
  const t = texto.trim().slice(0, 80);
  if (t.length < 3) return [];
  return comoAnon(
    (tx) => tx<PedidoParecido[]>`
      with b as (select f_unaccent(lower(${t}::text)) as t)
      select s.id, s.nombre, s.estado, s.creado_en, z.nombre as zona,
             contar_respuestas(s.id) as num_respuestas,
             (select count(*)::int from resumen_respuestas(s.id) rr where rr.disponibilidad = 'disponible' and rr.no_tenia = 0) as lo_tienen
      from solicitudes s
      cross join b
      left join zonas z on z.id = s.zona_id
      where (s.estado = 'abierta' or (s.creado_en > now() - interval '60 days' and contar_respuestas(s.id) > 0))
        and (extensions.word_similarity(b.t, f_unaccent(lower(s.nombre))) >= 0.5 or f_unaccent(lower(s.nombre)) like '%' || b.t || '%')
      order by extensions.word_similarity(b.t, f_unaccent(lower(s.nombre))) desc, (s.estado = 'abierta') desc, s.creado_en desc
      limit ${limite}`,
  );
}

export type EstadisticasPedidos = { abiertos: number; semana: number; pct_respondidos: number };

export async function estadisticasPedidos(): Promise<EstadisticasPedidos> {
  const [{ e }] = await comoAnon((tx) => tx<{ e: EstadisticasPedidos }[]>`select estadisticas_pedidos() as e`);
  return e;
}
