import "server-only";
import { comoUsuario, esUuid, type Tx } from "./db";
import type { Rol } from "./jwt";
import type { EstadoReporte, MotivoReporte, TipoObjetivo } from "./taxonomia";

/**
 * Lecturas de CercaPuno Admin. Corren como el administrador: las políticas RLS
 * (es_admin()) le dejan ver todo, incluido lo oculto. Las escrituras van por
 * las funciones admin_* de la BD (ver app/acciones/admin.ts).
 */

export const POR_PAGINA_ADMIN = 20;
const desplazamiento = (pagina: number) => (Math.max(1, pagina) - 1) * POR_PAGINA_ADMIN;
const paginas = (total: number) => Math.max(1, Math.ceil(total / POR_PAGINA_ADMIN));
const patron = (q?: string | null) => (q?.trim() ? `%${q.trim()}%` : null);

export type Pagina<T> = { filas: T[]; total: number; paginas: number };

function paginar<T extends { total?: number | string }>(filas: T[]): Pagina<Omit<T, "total">> {
  const total = Number(filas[0]?.total ?? 0);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  return { filas: filas.map(({ total: _t, ...f }) => f), total, paginas: paginas(total) };
}

// ---------------------------------------------------------------- Resumen

export type Metricas = {
  usuarios: number;
  consumidores: number;
  comerciantes: number;
  administradores: number;
  altas_7d: number;
  usuarios_suspendidos: number;
  tiendas: number;
  tiendas_suspendidas: number;
  tiendas_sin_productos: number;
  productos_publicados: number;
  productos_desactualizados: number;
  productos_ocultos: number;
  solicitudes_abiertas: number;
  solicitudes_sin_respuesta: number;
  contenido_oculto: number;
  reportes_pendientes: number;
  reportes_7d: number;
};

export async function metricas(adminId: string): Promise<Metricas> {
  const [f] = await comoUsuario(adminId, (tx) => tx<{ m: Metricas }[]>`select admin_metricas() as m`);
  return f.m;
}

export async function contarReportesPendientes(adminId: string): Promise<number> {
  const [f] = await comoUsuario(
    adminId,
    (tx) => tx<{ n: number }[]>`select count(*)::int n from reportes where estado = 'pendiente'`,
  );
  return f?.n ?? 0;
}

/** Pedidos abiertos que llevan más de 3 días sin respuesta (para "Requiere atención"). */
export async function solicitudesSinRespuesta(adminId: string, limite = 5) {
  return comoUsuario(
    adminId,
    (tx) => tx<{ id: string; nombre: string; creado_en: Date; categoria: string | null }[]>`
      select s.id, s.nombre, s.creado_en, c.nombre as categoria
      from solicitudes s left join categorias c on c.id = s.categoria_id
      where s.estado = 'abierta' and s.expira_en > now() and s.oculto_en is null
        and s.creado_en < now() - interval '3 days'
        and not exists (select 1 from respuestas r where r.solicitud_id = s.id)
      order by s.creado_en
      limit ${limite}`,
  );
}

// ---------------------------------------------------------------- Reportes

/** Nombre, dueño y estado de moderación de cualquier objeto reportable. */
const objetivoSql = `
  case r.tipo
    when 'producto'  then (select p.nombre from productos p where p.id = r.objetivo_id)
    when 'tienda'    then (select t.nombre from tiendas t where t.id = r.objetivo_id)
    when 'solicitud' then (select s.nombre from solicitudes s where s.id = r.objetivo_id)
    when 'respuesta' then (select 'Respuesta de ' || t.nombre || ' a «' || s.nombre || '»'
                           from respuestas x join tiendas t on t.id = x.tienda_id join solicitudes s on s.id = x.solicitud_id
                           where x.id = r.objetivo_id)
    when 'valoracion' then (select 'Reseña sobre «' || t.nombre || '»'
                            from valoraciones x join tiendas t on t.id = x.tienda_id where x.id = r.objetivo_id)
  end`;

const ocultoSql = `
  case r.tipo
    when 'producto'  then (select p.oculto_en is not null from productos p where p.id = r.objetivo_id)
    when 'tienda'    then (select t.suspendida_en is not null from tiendas t where t.id = r.objetivo_id)
    when 'solicitud' then (select s.oculto_en is not null from solicitudes s where s.id = r.objetivo_id)
    when 'respuesta' then (select x.oculto_en is not null from respuestas x where x.id = r.objetivo_id)
    when 'valoracion' then (select x.oculto_en is not null from valoraciones x where x.id = r.objetivo_id)
  end`;

export type GrupoReportes = {
  tipo: TipoObjetivo;
  objetivo_id: string;
  nombre: string | null;
  oculto: boolean | null;
  reportes: number;
  motivos: MotivoReporte[];
  primero: Date;
  ultimo: Date;
  estado: EstadoReporte;
};

/** Bandeja: reportes agrupados por objeto; primero los más reportados y los más antiguos. */
export async function listarReportes(
  adminId: string,
  f: { estado: EstadoReporte; tipo?: TipoObjetivo | null; pagina: number },
): Promise<Pagina<GrupoReportes>> {
  const filas = await comoUsuario(
    adminId,
    (tx) => tx<(GrupoReportes & { total: number })[]>`
      select r.tipo, r.objetivo_id, ${tx.unsafe(objetivoSql)} as nombre, ${tx.unsafe(ocultoSql)} as oculto,
             count(*)::int as reportes, array_agg(distinct r.motivo) as motivos,
             min(r.creado_en) as primero, max(r.creado_en) as ultimo, ${f.estado}::estado_reporte as estado,
             count(*) over ()::int as total
      from reportes r
      where r.estado = ${f.estado}::estado_reporte ${f.tipo ? tx`and r.tipo = ${f.tipo}::tipo_objetivo` : tx``}
      group by r.tipo, r.objetivo_id
      order by ${f.estado === "pendiente" ? tx`count(*) desc, min(r.creado_en) asc` : tx`max(r.resuelto_en) desc nulls last`}
      limit ${POR_PAGINA_ADMIN} offset ${desplazamiento(f.pagina)}`,
  );
  return paginar(filas);
}

export type ReporteDetalle = {
  id: string;
  motivo: MotivoReporte;
  detalle: string | null;
  estado: EstadoReporte;
  resolucion: string | null;
  creado_en: Date;
  resuelto_en: Date | null;
  autor_id: string;
  autor: string;
  resuelto_por: string | null;
};

export type ObjetivoModerable = {
  tipo: TipoObjetivo;
  id: string;
  nombre: string;
  descripcion: string | null;
  enlace_publico: string | null;
  oculto_en: Date | null;
  oculto_motivo: string | null;
  dueno_id: string | null;
  dueno: string | null;
  tienda: string | null;
  extra: string | null;
};

/** Vista previa del objeto + todos sus reportes. */
export async function obtenerObjetivo(adminId: string, tipo: TipoObjetivo, id: string) {
  if (!esUuid(id)) return null;
  return comoUsuario(adminId, async (tx) => {
    let objetivo: ObjetivoModerable | undefined;
    if (tipo === "producto") {
      [objetivo] = await tx<ObjetivoModerable[]>`
        select 'producto' as tipo, p.id, p.nombre, p.descripcion, '/producto/' || p.id as enlace_publico,
               p.oculto_en, p.oculto_motivo, t.propietario as dueno_id, pf.nombre as dueno, t.nombre as tienda,
               public.f_precio_texto(p.precio) || case when p.activo then '' else ' · Oculto por el comercio' end as extra
        from productos p join tiendas t on t.id = p.tienda_id join perfiles pf on pf.id = t.propietario
        where p.id = ${id}::uuid`;
    } else if (tipo === "tienda") {
      [objetivo] = await tx<ObjetivoModerable[]>`
        select 'tienda' as tipo, t.id, t.nombre, t.descripcion, '/comercios/' || t.slug as enlace_publico,
               t.suspendida_en as oculto_en, t.suspendida_motivo as oculto_motivo, t.propietario as dueno_id, pf.nombre as dueno,
               null as tienda, coalesce(t.direccion, '') as extra
        from tiendas t join perfiles pf on pf.id = t.propietario where t.id = ${id}::uuid`;
    } else if (tipo === "solicitud") {
      [objetivo] = await tx<ObjetivoModerable[]>`
        select 'solicitud' as tipo, s.id, s.nombre, s.caracteristicas as descripcion, '/pedidos/' || s.id as enlace_publico,
               s.oculto_en, s.oculto_motivo, autor_de_solicitud(s.id) as dueno_id, pf.nombre as dueno, null as tienda, s.estado::text as extra
        from solicitudes s join perfiles pf on pf.id = autor_de_solicitud(s.id) where s.id = ${id}::uuid`;
    } else if (tipo === "valoracion") {
      [objetivo] = await tx<ObjetivoModerable[]>`
        select 'valoracion' as tipo, v.id, 'Reseña sobre «' || t.nombre || '»' as nombre, v.comentario as descripcion,
               '/comercios/' || t.slug || '#valoraciones' as enlace_publico, v.oculto_en, v.oculto_motivo,
               v.usuario_id as dueno_id, pf.nombre as dueno, t.nombre as tienda, v.puntuacion || ' de 5 estrellas' as extra
        from valoraciones v join tiendas t on t.id = v.tienda_id join perfiles pf on pf.id = v.usuario_id
        where v.id = ${id}::uuid`;
    } else {
      [objetivo] = await tx<ObjetivoModerable[]>`
        select 'respuesta' as tipo, r.id, 'Respuesta a «' || s.nombre || '»' as nombre, r.mensaje as descripcion,
               '/pedidos/' || s.id as enlace_publico, r.oculto_en, r.oculto_motivo, t.propietario as dueno_id,
               pf.nombre as dueno, t.nombre as tienda, public.f_precio_texto(r.precio) as extra
        from respuestas r join solicitudes s on s.id = r.solicitud_id join tiendas t on t.id = r.tienda_id
        join perfiles pf on pf.id = t.propietario where r.id = ${id}::uuid`;
    }
    const reportes = await tx<ReporteDetalle[]>`
      select r.id, r.motivo, r.detalle, r.estado, r.resolucion, r.creado_en, r.resuelto_en,
             r.autor as autor_id, a.nombre as autor, rp.nombre as resuelto_por
      from reportes r join perfiles a on a.id = r.autor left join perfiles rp on rp.id = r.resuelto_por
      where r.tipo = ${tipo}::tipo_objetivo and r.objetivo_id = ${id}::uuid
      order by (r.estado = 'pendiente') desc, r.creado_en desc`;
    return objetivo ? { objetivo, reportes } : null;
  });
}

// ---------------------------------------------------------------- Usuarios

export type UsuarioAdmin = {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  telefono: string | null;
  creado_en: Date;
  suspendido_en: Date | null;
  suspendido_motivo: string | null;
  tienda_id: string | null;
  tienda_nombre: string | null;
  tienda_slug: string | null;
  tienda_suspendida: boolean | null;
  solicitudes: number;
  reportes_hechos: number;
  reportes_recibidos: number;
};

export async function listarUsuarios(
  adminId: string,
  f: { q?: string; rol?: Rol | null; estado?: "activa" | "suspendida" | null; pagina: number },
): Promise<Pagina<UsuarioAdmin>> {
  const filas = await comoUsuario(
    adminId,
    (tx) => tx<(UsuarioAdmin & { total: number })[]>`
      select * from admin_listar_usuarios(
        p_q => ${f.q?.trim() || null}, p_rol => ${f.rol ?? null}::rol_usuario, p_estado => ${f.estado ?? null},
        p_limite => ${POR_PAGINA_ADMIN}, p_offset => ${desplazamiento(f.pagina)})`,
  );
  return paginar(filas);
}

export async function obtenerUsuario(adminId: string, id: string): Promise<UsuarioAdmin | null> {
  if (!esUuid(id)) return null;
  const [u] = await comoUsuario(
    adminId,
    (tx) => tx<UsuarioAdmin[]>`select * from admin_listar_usuarios(p_id => ${id}::uuid)`,
  );
  return u ?? null;
}

export async function solicitudesDeUsuario(adminId: string, id: string) {
  return comoUsuario(
    adminId,
    (tx) => tx<{ id: string; nombre: string; estado: string; oculto_en: Date | null; creado_en: Date }[]>`
      select id, nombre, estado::text, oculto_en, creado_en from solicitudes
      where autor_de_solicitud(id) = ${id}::uuid order by creado_en desc limit 10`,
  );
}

// ---------------------------------------------------------------- Tiendas

export type TiendaAdmin = {
  id: string;
  nombre: string;
  slug: string;
  propietario: string;
  dueno: string;
  zona: string | null;
  rubro: string | null;
  suspendida_en: Date | null;
  suspendida_motivo: string | null;
  productos: number;
  desactualizados: number;
  valoracion_promedio: number | null;
  valoraciones_total: number;
  reportes_pendientes: number;
  creado_en: Date;
};

const selectTiendaAdmin = (tx: Tx) => tx`
  select t.id, t.nombre, t.slug, t.propietario, pf.nombre as dueno, z.nombre as zona, c.nombre as rubro,
         t.suspendida_en, t.suspendida_motivo, t.creado_en,
         (select count(*)::int from productos p where p.tienda_id = t.id and p.activo and p.oculto_en is null) as productos,
         (select count(*)::int from productos p where p.tienda_id = t.id and p.activo and p.oculto_en is null
            and p.actualizado_en < now() - interval '15 days') as desactualizados,
         t.valoracion_promedio::float8 as valoracion_promedio, t.valoraciones_total,
         (select count(*)::int from reportes r where r.estado = 'pendiente' and (
            (r.tipo = 'tienda' and r.objetivo_id = t.id)
            or (r.tipo = 'producto' and r.objetivo_id in (select p.id from productos p where p.tienda_id = t.id)))) as reportes_pendientes
  from tiendas t
  join perfiles pf on pf.id = t.propietario
  left join zonas z on z.id = t.zona_id
  left join categorias c on c.id = t.rubro_id`;

export async function listarTiendasAdmin(
  adminId: string,
  f: {
    q?: string;
    zona?: number | null;
    rubro?: number | null;
    estado?: "activa" | "suspendida" | null;
    pagina: number;
  },
): Promise<Pagina<TiendaAdmin>> {
  const q = patron(f.q);
  const filas = await comoUsuario(
    adminId,
    (tx) => tx<(TiendaAdmin & { total: number })[]>`
      select x.*, count(*) over ()::int as total from (${selectTiendaAdmin(tx)}
        where (${q}::text is null or public.f_unaccent(t.nombre) ilike public.f_unaccent(${q}::text)
               or public.f_unaccent(pf.nombre) ilike public.f_unaccent(${q}::text))
          and (${f.zona ?? null}::smallint is null or t.zona_id = ${f.zona ?? null}::smallint)
          and (${f.rubro ?? null}::smallint is null or t.rubro_id = ${f.rubro ?? null}::smallint)
          ${f.estado === "suspendida" ? tx`and t.suspendida_en is not null` : f.estado === "activa" ? tx`and t.suspendida_en is null` : tx``}
      ) x
      order by x.reportes_pendientes desc, x.suspendida_en desc nulls last, x.nombre
      limit ${POR_PAGINA_ADMIN} offset ${desplazamiento(f.pagina)}`,
  );
  return paginar(filas);
}

export async function obtenerTiendaAdmin(adminId: string, id: string): Promise<TiendaAdmin | null> {
  if (!esUuid(id)) return null;
  const [t] = await comoUsuario(adminId, (tx) => tx<TiendaAdmin[]>`${selectTiendaAdmin(tx)} where t.id = ${id}::uuid`);
  return t ?? null;
}

// ---------------------------------------------------------------- Contenido

export type FiltroContenido = { q?: string; estado?: "visible" | "oculto" | null; pagina: number };

export type ContenidoAdmin = {
  id: string;
  nombre: string;
  detalle: string | null;
  contexto: string | null;
  contexto_href: string | null;
  enlace_publico: string;
  oculto_en: Date | null;
  oculto_motivo: string | null;
  reportes_pendientes: number;
  fecha: Date;
};

const filtroEstado = (tx: Tx, estado: FiltroContenido["estado"], col: string) =>
  estado === "oculto" ? tx`and ${tx(col)} is not null` : estado === "visible" ? tx`and ${tx(col)} is null` : tx``;

const reportesDe = (tipo: TipoObjetivo, col: string) =>
  `(select count(*)::int from reportes r where r.estado = 'pendiente' and r.tipo = '${tipo}' and r.objetivo_id = ${col})`;

export async function listarProductosAdmin(adminId: string, f: FiltroContenido): Promise<Pagina<ContenidoAdmin>> {
  const q = patron(f.q);
  const filas = await comoUsuario(
    adminId,
    (tx) => tx<(ContenidoAdmin & { total: number })[]>`
      select p.id, p.nombre, public.f_precio_texto(p.precio) as detalle, t.nombre as contexto,
             '/admin/tiendas/' || t.id as contexto_href, '/producto/' || p.id as enlace_publico,
             p.oculto_en, p.oculto_motivo, ${tx.unsafe(reportesDe("producto", "p.id"))} as reportes_pendientes,
             p.actualizado_en as fecha, count(*) over ()::int as total
      from productos p join tiendas t on t.id = p.tienda_id
      where (${q}::text is null or public.f_unaccent(p.nombre) ilike public.f_unaccent(${q}::text)
             or public.f_unaccent(t.nombre) ilike public.f_unaccent(${q}::text))
        ${filtroEstado(tx, f.estado, "p.oculto_en")}
      order by reportes_pendientes desc, p.oculto_en desc nulls last, p.actualizado_en desc
      limit ${POR_PAGINA_ADMIN} offset ${desplazamiento(f.pagina)}`,
  );
  return paginar(filas);
}

export async function listarSolicitudesAdmin(adminId: string, f: FiltroContenido): Promise<Pagina<ContenidoAdmin>> {
  const q = patron(f.q);
  const filas = await comoUsuario(
    adminId,
    (tx) => tx<(ContenidoAdmin & { total: number })[]>`
      select s.id, s.nombre, left(s.caracteristicas, 140) as detalle, pf.nombre as contexto,
             '/admin/usuarios/' || autor_de_solicitud(s.id) as contexto_href, '/pedidos/' || s.id as enlace_publico,
             s.oculto_en, s.oculto_motivo, ${tx.unsafe(reportesDe("solicitud", "s.id"))} as reportes_pendientes,
             s.creado_en as fecha, count(*) over ()::int as total
      from solicitudes s join perfiles pf on pf.id = autor_de_solicitud(s.id)
      where (${q}::text is null or public.f_unaccent(s.nombre) ilike public.f_unaccent(${q}::text)
             or public.f_unaccent(pf.nombre) ilike public.f_unaccent(${q}::text))
        ${filtroEstado(tx, f.estado, "s.oculto_en")}
      order by reportes_pendientes desc, s.oculto_en desc nulls last, s.creado_en desc
      limit ${POR_PAGINA_ADMIN} offset ${desplazamiento(f.pagina)}`,
  );
  return paginar(filas);
}

export async function listarRespuestasAdmin(adminId: string, f: FiltroContenido): Promise<Pagina<ContenidoAdmin>> {
  const q = patron(f.q);
  const filas = await comoUsuario(
    adminId,
    (tx) => tx<(ContenidoAdmin & { total: number })[]>`
      select r.id, 'A «' || s.nombre || '»' as nombre,
             public.f_precio_texto(r.precio) || ' · ' || left(r.mensaje, 120) as detalle, t.nombre as contexto,
             '/admin/tiendas/' || t.id as contexto_href, '/pedidos/' || s.id as enlace_publico,
             r.oculto_en, r.oculto_motivo, ${tx.unsafe(reportesDe("respuesta", "r.id"))} as reportes_pendientes,
             r.creado_en as fecha, count(*) over ()::int as total
      from respuestas r join solicitudes s on s.id = r.solicitud_id join tiendas t on t.id = r.tienda_id
      where (${q}::text is null or public.f_unaccent(s.nombre) ilike public.f_unaccent(${q}::text)
             or public.f_unaccent(t.nombre) ilike public.f_unaccent(${q}::text)
             or public.f_unaccent(r.mensaje) ilike public.f_unaccent(${q}::text))
        ${filtroEstado(tx, f.estado, "r.oculto_en")}
      order by reportes_pendientes desc, r.oculto_en desc nulls last, r.creado_en desc
      limit ${POR_PAGINA_ADMIN} offset ${desplazamiento(f.pagina)}`,
  );
  return paginar(filas);
}

/** Productos de un comercio, para su ficha en el panel. */
export async function productosDeTiendaAdmin(adminId: string, tiendaId: string) {
  return comoUsuario(
    adminId,
    (tx) => tx<{ id: string; nombre: string; activo: boolean; oculto_en: Date | null; actualizado_en: Date }[]>`
      select id, nombre, activo, oculto_en, actualizado_en from productos
      where tienda_id = ${tiendaId}::uuid order by oculto_en desc nulls last, actualizado_en desc limit 30`,
  );
}

// ---------------------------------------------------------------- Taxonomía

export type CategoriaAdmin = {
  id: number;
  nombre: string;
  slug: string;
  icono: string;
  padre_id: number | null;
  orden: number;
  imagen_url: string | null;
  productos: number;
  solicitudes: number;
  tiendas: number;
};

export async function listarCategoriasAdmin(adminId: string): Promise<CategoriaAdmin[]> {
  return comoUsuario(
    adminId,
    (tx) => tx<CategoriaAdmin[]>`
      select c.id, c.nombre, c.slug, c.icono, c.padre_id, c.orden, c.imagen_url,
             (select count(*)::int from productos p where p.categoria_id = c.id) as productos,
             (select count(*)::int from solicitudes s where s.categoria_id = c.id) as solicitudes,
             (select count(*)::int from tiendas t where t.rubro_id = c.id) as tiendas
      from categorias c
      order by coalesce((select o.orden from categorias o where o.id = c.padre_id), c.orden), coalesce(c.padre_id, c.id), c.padre_id nulls first, c.orden, c.nombre`,
  );
}

export type ZonaAdmin = {
  id: number;
  nombre: string;
  slug: string;
  lat: number | null;
  lng: number | null;
  tiendas: number;
  solicitudes: number;
};

export async function listarZonasAdmin(adminId: string): Promise<ZonaAdmin[]> {
  return comoUsuario(
    adminId,
    (tx) => tx<ZonaAdmin[]>`
      select z.id, z.nombre, z.slug, z.lat::float8 as lat, z.lng::float8 as lng,
             (select count(*)::int from tiendas t where t.zona_id = z.id) as tiendas,
             (select count(*)::int from solicitudes s where s.zona_id = z.id) as solicitudes
      from zonas z order by (z.slug = 'otras'), z.nombre`,
  );
}

// ---------------------------------------------------------------- Bitácora

export type EntradaBitacora = {
  id: number;
  admin: string | null;
  accion: string;
  objetivo_tipo: string;
  objetivo_id: string | null;
  objetivo_nombre: string | null;
  motivo: string | null;
  detalle: Record<string, unknown>;
  creado_en: Date;
};

export async function listarBitacora(
  adminId: string,
  f: { accion?: string | null; objetivo?: string | null; pagina: number },
): Promise<Pagina<EntradaBitacora>> {
  const filas = await comoUsuario(
    adminId,
    (tx) => tx<(EntradaBitacora & { total: number })[]>`
      select b.id::int, pf.nombre as admin, b.accion, b.objetivo_tipo, b.objetivo_id, b.objetivo_nombre, b.motivo, b.detalle,
             b.creado_en, count(*) over ()::int as total
      from bitacora_admin b left join perfiles pf on pf.id = b.admin_id
      where (${f.accion ?? null}::text is null or b.accion = ${f.accion ?? null}::text)
        and (${f.objetivo ?? null}::text is null or b.objetivo_id = ${f.objetivo ?? null}::text)
      order by b.creado_en desc, b.id desc
      limit ${POR_PAGINA_ADMIN} offset ${desplazamiento(f.pagina)}`,
  );
  return paginar(filas);
}
