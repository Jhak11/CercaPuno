import "server-only";
import { comoUsuario, esUuid } from "./db";

/**
 * Ofertas del comercio (0017). Tres alcances: un producto (porcentaje o precio fijo),
 * una categoría o todo el comercio (porcentaje, "campañas"). Al vencer se retiran solas:
 * la vigencia se calcula al consultar (oferta_vigente), no con tareas programadas.
 */

export type EstadoOferta = "vigente" | "programada" | "vencida";

export type Oferta = {
  id: string;
  alcance: "producto" | "categoria" | "comercio";
  producto_id: string | null;
  producto: string | null;
  precio: number | null;
  categoria_id: number | null;
  categoria: string | null;
  tipo: "porcentaje" | "precio";
  valor: number;
  titulo: string | null;
  desde: Date;
  hasta: Date;
  estado: EstadoOferta;
  /** Productos activos con precio a los que alcanza (campañas) */
  productos: number;
};

const columnas = (hoy: string) => `
  o.id, o.alcance, o.producto_id, p.nombre as producto, p.precio::float8 as precio,
  o.categoria_id, c.nombre as categoria, o.tipo, o.valor::float8 as valor, o.titulo, o.desde, o.hasta,
  case when o.hasta < ${hoy} then 'vencida' when o.desde > ${hoy} then 'programada' else 'vigente' end as estado,
  case when o.alcance = 'producto' then 1 else (
    select count(*)::int from productos x join categorias xc on xc.id = x.categoria_id
    where x.tienda_id = o.tienda_id and x.activo and x.precio is not null
      and (o.alcance = 'comercio' or x.categoria_id = o.categoria_id or xc.padre_id = o.categoria_id)
  ) end as productos`;

const HOY = `(now() at time zone 'America/Lima')::date`;

export async function misOfertas(usuarioId: string, tiendaId: string): Promise<Oferta[]> {
  return comoUsuario(
    usuarioId,
    (tx) => tx<Oferta[]>`
      select ${tx.unsafe(columnas(HOY))}
      from ofertas o
      left join productos p on p.id = o.producto_id
      left join categorias c on c.id = o.categoria_id
      where o.tienda_id = ${tiendaId}::uuid
      order by (o.hasta < ${tx.unsafe(HOY)}), o.desde desc, o.creado_en desc`,
  );
}

/** La oferta propia de un producto (si la tiene) y la que se le aplica hoy (puede venir de una campaña). */
export async function ofertaDeProducto(usuarioId: string, productoId: string) {
  if (!esUuid(productoId)) return { propia: null, vigente: null, bloqueadaHasta: null };
  return comoUsuario(usuarioId, async (tx) => {
    const [propia] = await tx<Oferta[]>`
      select ${tx.unsafe(columnas(HOY))}
      from ofertas o
      left join productos p on p.id = o.producto_id
      left join categorias c on c.id = o.categoria_id
      where o.alcance = 'producto' and o.producto_id = ${productoId}::uuid`;
    const [vigente] = await tx<
      { precio_oferta: number; descuento: number; oferta_hasta: Date; oferta_titulo: string | null }[]
    >`
      select * from oferta_vigente(${productoId}::uuid)`;
    // Regla de precio justo: si el precio subió hace menos de 7 días, la oferta espera hasta esta fecha
    const [p] = await tx<{ hasta: Date | null }[]>`
      select case when precio_subio_en > now() - interval '7 days' then precio_subio_en + interval '7 days' end as hasta
      from productos where id = ${productoId}::uuid`;
    return { propia: propia ?? null, vigente: vigente ?? null, bloqueadaHasta: p?.hasta ?? null };
  });
}

export type DatosOfertaProducto = { tipo: "porcentaje" | "precio"; valor: number; desde: string; hasta: string };

/** Crea o reemplaza la oferta de un producto (una por producto). */
export async function guardarOfertaProducto(
  usuarioId: string,
  tiendaId: string,
  productoId: string,
  d: DatosOfertaProducto,
) {
  await comoUsuario(
    usuarioId,
    (tx) => tx`
      insert into ofertas (tienda_id, alcance, producto_id, tipo, valor, desde, hasta)
      values (${tiendaId}::uuid, 'producto', ${productoId}::uuid, ${d.tipo}, ${d.valor}, ${d.desde}::date, ${d.hasta}::date)
      on conflict (producto_id) where alcance = 'producto'
      do update set tipo = excluded.tipo, valor = excluded.valor, desde = excluded.desde, hasta = excluded.hasta,
                    creado_en = now()`,
  );
}

export type DatosCampana = {
  alcance: "categoria" | "comercio";
  categoria_id: number | null;
  valor: number;
  titulo: string;
  desde: string;
  hasta: string;
};

export async function guardarCampana(usuarioId: string, tiendaId: string, id: string | null, d: DatosCampana) {
  await comoUsuario(usuarioId, async (tx) => {
    if (id) {
      await tx`
        update ofertas set alcance = ${d.alcance}, categoria_id = ${d.categoria_id}, valor = ${d.valor}, titulo = ${d.titulo},
               desde = ${d.desde}::date, hasta = ${d.hasta}::date
        where id = ${id}::uuid and alcance <> 'producto'`;
    } else {
      await tx`
        insert into ofertas (tienda_id, alcance, categoria_id, tipo, valor, titulo, desde, hasta)
        values (${tiendaId}::uuid, ${d.alcance}, ${d.categoria_id}, 'porcentaje', ${d.valor}, ${d.titulo},
                ${d.desde}::date, ${d.hasta}::date)`;
    }
  });
}

export async function eliminarOferta(usuarioId: string, id: string) {
  if (!esUuid(id)) return;
  await comoUsuario(usuarioId, (tx) => tx`delete from ofertas where id = ${id}::uuid`);
}

/**
 * Terminar una oferta ya. Si empezó antes de hoy queda en el historial como vencida (vence ayer);
 * si empieza hoy o más adelante, no llegó a verse: se borra.
 */
export async function terminarOferta(usuarioId: string, id: string) {
  if (!esUuid(id)) return;
  await comoUsuario(usuarioId, async (tx) => {
    await tx`delete from ofertas where id = ${id}::uuid and desde >= ${tx.unsafe(HOY)}`;
    await tx`update ofertas set hasta = ${tx.unsafe(HOY)} - 1 where id = ${id}::uuid and hasta >= ${tx.unsafe(HOY)}`;
  });
}

/** Categorías en las que el comercio tiene productos (y sus categorías padre), para las campañas. */
export async function categoriasDelComercio(usuarioId: string, tiendaId: string) {
  return comoUsuario(
    usuarioId,
    (tx) => tx<{ id: number; nombre: string; padre: string | null }[]>`
      with usadas as (
        select distinct c.id, c.padre_id from productos p join categorias c on c.id = p.categoria_id
        where p.tienda_id = ${tiendaId}::uuid and p.activo
      )
      select c.id, c.nombre, cp.nombre as padre
      from categorias c left join categorias cp on cp.id = c.padre_id
      where c.id in (select id from usadas) or c.id in (select padre_id from usadas)
      order by coalesce(cp.nombre, c.nombre), cp.nombre nulls first, c.nombre`,
  );
}

/** Traduce el rechazo de la base (validar_oferta y checks) a un mensaje para el formulario. */
export function mensajeErrorOferta(e: unknown): { campo: string; mensaje: string } | null {
  const m = e instanceof Error ? e.message : "";
  if (m.startsWith("OFERTA_SUBIDA:"))
    return {
      campo: "valor",
      mensaje: `Subiste el precio hace menos de 7 días. Para que el descuento sea real, podrás ponerlo en oferta desde el ${m.split(":")[1].trim()}.`,
    };
  if (m.startsWith("OFERTA_PRECIO"))
    return { campo: "valor", mensaje: "El precio de oferta debe ser menor que el precio actual." };
  if (m.startsWith("OFERTA_SIN_PRECIO"))
    return { campo: "valor", mensaje: "Este producto no tiene precio. Agrégale uno para ponerlo en oferta." };
  if (m.startsWith("OFERTA_LIMITE"))
    return {
      campo: "titulo",
      mensaje: "Puedes tener hasta 5 campañas vigentes o programadas. Termina o borra una antes.",
    };
  if (m.includes("ofertas_fechas")) return { campo: "hasta", mensaje: "La oferta puede durar como máximo 60 días." };
  if (m.includes("ofertas_tipo_valido"))
    return { campo: "valor", mensaje: "El descuento debe estar entre 1 % y 90 %." };
  return null;
}
