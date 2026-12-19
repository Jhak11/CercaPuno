import "server-only";
import { comoUsuario, esUuid, type Tx } from "./db";
import type { TiendaDetalle, Turno } from "./datos";
import type { Disponibilidad } from "./taxonomia";

/** Todas las operaciones corren como el comerciante: RLS impide tocar lo ajeno. */

export type MiTienda = TiendaDetalle & { turnos: number; productos_con_foto: number };

export async function miTienda(usuarioId: string): Promise<MiTienda | null> {
  const [t] = await comoUsuario(
    usuarioId,
    (tx) => tx<MiTienda[]>`
      select t.id, t.nombre, t.slug, t.descripcion, t.horario, t.whatsapp, t.direccion, t.referencia,
             t.lat::float8 as lat, t.lng::float8 as lng, t.zona_id, t.rubro_id,
             c.nombre as rubro, c.icono as rubro_icono, z.nombre as zona,
             (select count(*)::int from productos p where p.tienda_id = t.id and p.activo) as productos_activos,
             (select max(actualizado_en) from productos p where p.tienda_id = t.id) as actualizado_en,
             t.valoracion_promedio::float8 as valoracion_promedio, t.valoraciones_total,
             (select to_jsonb(ea) from estado_apertura(t.id) ea) as apertura,
             (select count(*)::int from productos p where p.tienda_id = t.id and p.activo and p.disponibilidad = 'disponible') as productos_disponibles,
             t.portada_url, t.logo_url,
             case when t.aviso_hasta is null or t.aviso_hasta >= (now() at time zone 'America/Lima')::date then t.aviso end as aviso,
             t.aviso as aviso_texto, to_char(t.aviso_hasta, 'YYYY-MM-DD') as aviso_hasta,
             (select count(*)::int from horarios_tienda h where h.tienda_id = t.id) as turnos,
             (select count(*)::int from productos p where p.tienda_id = t.id and p.activo and p.foto_url is not null) as productos_con_foto,
             t.suspendida_en, t.suspendida_motivo
      from tiendas t
      left join categorias c on c.id = t.rubro_id
      left join zonas z on z.id = t.zona_id
      where t.propietario = ${usuarioId}::uuid`,
  );
  return t ?? null;
}

export type DatosTienda = {
  nombre: string;
  rubro_id: number | null;
  zona_id: number | null;
  direccion: string | null;
  referencia: string | null;
  whatsapp: string;
  horario: string | null;
  descripcion: string | null;
  lat: number | null;
  lng: number | null;
  aviso: string | null;
  aviso_hasta: string | null;
  /** undefined = conservar; null = quitar. */
  portada_url?: string | null;
  logo_url?: string | null;
};

function slugificar(texto: string) {
  return (
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "tienda"
  );
}

/** Guardal comercio y, si se envían, reemplaza sus turnos de horario en la misma transacción. */
export async function guardarTienda(usuarioId: string, d: DatosTienda, horarios?: Turno[]) {
  return comoUsuario(usuarioId, async (tx) => {
    const id = await guardarDatosTienda(tx, usuarioId, d);
    if (horarios) {
      await tx`delete from horarios_tienda where tienda_id = ${id}::uuid`;
      for (const h of horarios) {
        await tx`insert into horarios_tienda (tienda_id, dia, abre, cierra) values (${id}::uuid, ${h.dia}, ${h.abre}::time, ${h.cierra}::time)`;
      }
    }
    return id;
  });
}

async function guardarDatosTienda(tx: Tx, usuarioId: string, d: DatosTienda) {
  {
    // Si no hay coordenadas, se usa el centro de la zona elegida.
    const [zona] = d.zona_id ? await tx<{ lat: number; lng: number }[]>`select lat::float8 lat, lng::float8 lng from zonas where id = ${d.zona_id}` : [];
    const lat = d.lat ?? zona?.lat ?? null;
    const lng = d.lng ?? zona?.lng ?? null;

    const [existente] = await tx<{ id: string }[]>`select id from tiendas where propietario = ${usuarioId}::uuid`;
    if (existente) {
      await tx`
        update tiendas set nombre = ${d.nombre}, rubro_id = ${d.rubro_id}, zona_id = ${d.zona_id}, direccion = ${d.direccion},
          referencia = ${d.referencia}, whatsapp = ${d.whatsapp}, horario = ${d.horario}, descripcion = ${d.descripcion},
          lat = ${lat}, lng = ${lng}, aviso = ${d.aviso}, aviso_hasta = ${d.aviso_hasta}::date,
          portada_url = case when ${d.portada_url === undefined} then portada_url else ${d.portada_url ?? null} end,
          logo_url = case when ${d.logo_url === undefined} then logo_url else ${d.logo_url ?? null} end
        where id = ${existente.id}::uuid`;
      return existente.id;
    }
    const base = slugificar(d.nombre);
    const [{ n }] = await tx<{ n: number }[]>`select count(*)::int n from tiendas where slug = ${base} or slug like ${base + "-%"}`;
    const slug = n === 0 ? base : `${base}-${n + 1}`;
    const [nueva] = await tx<{ id: string }[]>`
      insert into tiendas (propietario, nombre, slug, rubro_id, zona_id, direccion, referencia, whatsapp, horario, descripcion, lat, lng,
                           aviso, aviso_hasta, portada_url, logo_url)
      values (${usuarioId}::uuid, ${d.nombre}, ${slug}, ${d.rubro_id}, ${d.zona_id}, ${d.direccion}, ${d.referencia},
              ${d.whatsapp}, ${d.horario}, ${d.descripcion}, ${lat}, ${lng},
              ${d.aviso}, ${d.aviso_hasta}::date, ${d.portada_url ?? null}, ${d.logo_url ?? null})
      returning id`;
    return nueva.id;
  }
}

// ---------------------------------------------------------------- Productos propios

export type MiProducto = {
  id: string;
  nombre: string;
  descripcion: string | null;
  precio: number | null;
  foto_url: string | null;
  fotos_extra: string[];
  disponibilidad: Disponibilidad;
  etiquetas: string[];
  activo: boolean;
  categoria_id: number;
  categoria: string;
  categoria_icono: string;
  actualizado_en: Date;
  oculto_en: Date | null; // ocultado por moderación (CercaPuno Admin)
  oculto_motivo: string | null;
};

export async function misProductos(usuarioId: string, f: { disp?: Disponibilidad | null; q?: string } = {}) {
  const q = f.q?.trim() || null;
  return comoUsuario(
    usuarioId,
    (tx) => tx<MiProducto[]>`
      select p.id, p.nombre, p.descripcion, p.precio::float8 as precio, p.foto_url, p.fotos_extra, p.disponibilidad, p.etiquetas, p.activo,
             p.categoria_id, c.nombre as categoria, c.icono as categoria_icono, p.actualizado_en,
             p.oculto_en, p.oculto_motivo
      from productos p
      join tiendas t on t.id = p.tienda_id and t.propietario = ${usuarioId}::uuid
      join categorias c on c.id = p.categoria_id
      where (${f.disp ?? null}::disponibilidad is null or p.disponibilidad = ${f.disp ?? null}::disponibilidad)
        and (${q}::text is null or f_unaccent(lower(p.nombre)) like '%' || f_unaccent(lower(${q}::text)) || '%')
      order by p.activo desc, p.actualizado_en desc`,
  );
}

export async function miProducto(usuarioId: string, id: string) {
  if (!esUuid(id)) return null;
  const todos = await comoUsuario(
    usuarioId,
    (tx) => tx<MiProducto[]>`
      select p.id, p.nombre, p.descripcion, p.precio::float8 as precio, p.foto_url, p.fotos_extra, p.disponibilidad, p.etiquetas, p.activo,
             p.categoria_id, c.nombre as categoria, c.icono as categoria_icono, p.actualizado_en,
             p.oculto_en, p.oculto_motivo
      from productos p
      join tiendas t on t.id = p.tienda_id and t.propietario = ${usuarioId}::uuid
      join categorias c on c.id = p.categoria_id
      where p.id = ${id}::uuid`,
  );
  return todos[0] ?? null;
}

/** Fotos adicionales por producto (además de la principal). Igual que el check de la BD. */
export const MAX_FOTOS_EXTRA = 3;

export type DatosProducto = {
  nombre: string;
  categoria_id: number;
  precio: number | null;
  descripcion: string | null;
  disponibilidad: Disponibilidad;
  etiquetas: string[];
  foto_url?: string | null; // undefined = no cambiar
  fotos_extra: string[];
};

export async function guardarProducto(usuarioId: string, tiendaId: string, id: string | null, d: DatosProducto) {
  return comoUsuario(usuarioId, async (tx) => {
    if (id) {
      const filas = await tx<{ id: string }[]>`
        update productos set nombre = ${d.nombre}, categoria_id = ${d.categoria_id}, precio = ${d.precio},
          descripcion = ${d.descripcion}, disponibilidad = ${d.disponibilidad}, etiquetas = ${d.etiquetas as string[]}::text[],
          foto_url = case when ${d.foto_url === undefined} then foto_url else ${d.foto_url ?? null} end,
          fotos_extra = ${d.fotos_extra}::text[]
        where id = ${id}::uuid returning id`;
      return filas[0]?.id ?? null;
    }
    const [nuevo] = await tx<{ id: string }[]>`
      insert into productos (tienda_id, categoria_id, nombre, precio, descripcion, disponibilidad, etiquetas, foto_url, fotos_extra)
      values (${tiendaId}::uuid, ${d.categoria_id}, ${d.nombre}, ${d.precio}, ${d.descripcion}, ${d.disponibilidad},
              ${d.etiquetas as string[]}::text[], ${d.foto_url ?? null}, ${d.fotos_extra}::text[])
      returning id`;
    return nuevo.id;
  });
}

/** Cambio rápido de stock: también renueva la fecha de actualización (trigger). */
export async function cambiarDisponibilidad(usuarioId: string, id: string, disp: Disponibilidad) {
  await comoUsuario(usuarioId, (tx) => tx`update productos set disponibilidad = ${disp} where id = ${id}::uuid`);
}

/** Confirmar que la información sigue vigente sin cambiar nada. */
export async function confirmarVigencia(usuarioId: string, id: string) {
  await comoUsuario(usuarioId, (tx) => tx`update productos set actualizado_en = now() where id = ${id}::uuid`);
}

export async function cambiarActivo(usuarioId: string, id: string, activo: boolean) {
  await comoUsuario(usuarioId, (tx) => tx`update productos set activo = ${activo} where id = ${id}::uuid`);
}

export async function eliminarProducto(usuarioId: string, id: string) {
  await comoUsuario(usuarioId, (tx) => tx`delete from productos where id = ${id}::uuid`);
}

export async function resumenNegocio(usuarioId: string, tiendaId: string) {
  const [r] = await comoUsuario(
    usuarioId,
    (tx) => tx<{ activos: number; agotados: number; por_confirmar: number; desactualizados: number; respuestas: number }[]>`
      select
        count(*) filter (where p.activo)::int as activos,
        count(*) filter (where p.activo and p.disponibilidad = 'agotado')::int as agotados,
        count(*) filter (where p.activo and p.disponibilidad = 'por_confirmar')::int as por_confirmar,
        count(*) filter (where p.activo and p.actualizado_en < now() - interval '15 days')::int as desactualizados,
        (select count(*)::int from respuestas r where r.tienda_id = ${tiendaId}::uuid) as respuestas
      from productos p where p.tienda_id = ${tiendaId}::uuid`,
  );
  return r;
}
