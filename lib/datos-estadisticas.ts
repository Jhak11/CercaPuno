import "server-only";
import { comoUsuario } from "./db";

/**
 * Estadísticas del comercio (0017): cifras agregadas por día y hora. Nunca hay datos de
 * personas: "quién visita" se responde en agregado (hora del día y si ya seguían al comercio).
 * Los clics en WhatsApp no se cuentan: abrir WhatsApp no asegura que la persona escribió.
 */

export type Tipo = "visita_comercio" | "visita_producto" | "como_llegar";
export type Totales = Record<Tipo, number>;

export type Estadisticas = {
  dias: number;
  actual: Totales;
  previo: Totales;
  porDia: { dia: string; visitas: number; como_llegar: number }[];
  /** Ventana de 3 horas con más visitas */
  franja: { desde: number; hasta: number; pct: number } | null;
  /** % de visitas de personas que ya seguían al comercio */
  seguidorPct: number | null;
  seguidores: { total: number; nuevos: number; nuevos_previos: number };
  masVistos: { id: string; nombre: string; visitas: number }[];
};

const VACIO: Totales = { visita_comercio: 0, visita_producto: 0, como_llegar: 0 };

export async function estadisticasComercio(usuarioId: string, tiendaId: string, dias: number): Promise<Estadisticas> {
  return comoUsuario(usuarioId, async (tx) => {
    const hoy = tx`(now() at time zone 'America/Lima')::date`;

    const [totales, porDia, horas, productos, [seg]] = await Promise.all([
      tx<{ tipo: Tipo; actual: number; previo: number }[]>`
        select tipo,
               coalesce(sum(conteo) filter (where dia > ${hoy} - ${dias}::int), 0)::int as actual,
               coalesce(sum(conteo) filter (where dia <= ${hoy} - ${dias}::int), 0)::int as previo
        from eventos_tienda
        where tienda_id = ${tiendaId}::uuid and dia > ${hoy} - ${dias * 2}::int
          and tipo in ('visita_comercio', 'visita_producto', 'como_llegar')
        group by tipo`,
      tx<{ dia: string; visitas: number; como_llegar: number }[]>`
        select d::date::text as dia,
               coalesce(sum(e.conteo) filter (where e.tipo in ('visita_comercio', 'visita_producto')), 0)::int as visitas,
               coalesce(sum(e.conteo) filter (where e.tipo = 'como_llegar'), 0)::int as como_llegar
        from generate_series(${hoy} - ${dias - 1}::int, ${hoy}, interval '1 day') d
        left join eventos_tienda e on e.tienda_id = ${tiendaId}::uuid and e.dia = d::date
        group by d order by d`,
      tx<{ hora: number; seguidor: boolean; conteo: number }[]>`
        select hora, seguidor, sum(conteo)::int as conteo
        from eventos_tienda
        where tienda_id = ${tiendaId}::uuid and dia > ${hoy} - ${dias}::int
          and tipo in ('visita_comercio', 'visita_producto')
        group by hora, seguidor`,
      tx<{ id: string; nombre: string; visitas: number }[]>`
        select p.id, p.nombre, sum(e.conteo)::int as visitas
        from eventos_tienda e join productos p on p.id = e.producto_id
        where e.tienda_id = ${tiendaId}::uuid and e.dia > ${hoy} - ${dias}::int and e.tipo = 'visita_producto'
        group by p.id, p.nombre
        order by visitas desc, p.nombre
        limit 5`,
      tx<
        { total: number; nuevos: number; nuevos_previos: number }[]
      >`select * from seguidores_por_periodo(${tiendaId}::uuid, ${dias})`,
    ]);

    const actual = { ...VACIO };
    const previo = { ...VACIO };
    for (const t of totales) {
      actual[t.tipo] = t.actual;
      previo[t.tipo] = t.previo;
    }

    // Quién visita, en agregado
    const totalVisitas = horas.reduce((s, h) => s + h.conteo, 0);
    const porHora = Array.from({ length: 24 }, (_, h) =>
      horas.filter((x) => x.hora === h).reduce((s, x) => s + x.conteo, 0),
    );
    const ventana = (h: number) => porHora[h] + porHora[(h + 1) % 24] + porHora[(h + 2) % 24];
    let franja: Estadisticas["franja"] = null;
    if (totalVisitas >= 5) {
      let mejor = 0;
      for (let h = 1; h < 24; h++) if (ventana(h) > ventana(mejor)) mejor = h;
      franja = { desde: mejor, hasta: (mejor + 3) % 24, pct: Math.round((ventana(mejor) / totalVisitas) * 100) };
    }
    const seguidoras = horas.filter((h) => h.seguidor).reduce((s, h) => s + h.conteo, 0);

    return {
      dias,
      actual,
      previo,
      porDia,
      franja,
      seguidorPct: totalVisitas ? Math.round((seguidoras / totalVisitas) * 100) : null,
      seguidores: seg ?? { total: 0, nuevos: 0, nuevos_previos: 0 },
      masVistos: productos,
    };
  });
}
