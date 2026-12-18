-- =====================================================================
-- 0003 · Búsqueda con tolerancia tipográfica y filtros facetados
--   * unaccent       → "camara" encuentra "Cámara"
--   * tsvector (es)  → "cargadores" encuentra "cargador"
--   * pg_trgm        → "tornilo" encuentra "Tornillo"
-- SECURITY INVOKER (por defecto): las políticas RLS siguen aplicando.
-- =====================================================================

create or replace function public.distancia_km(
  lat1 double precision, lng1 double precision,
  lat2 double precision, lng2 double precision
) returns double precision
language sql immutable parallel safe as $$
  select case when lat1 is null or lng1 is null or lat2 is null or lng2 is null then null else
    6371 * 2 * asin(sqrt(
      power(sin(radians(lat2 - lat1) / 2), 2) +
      cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
    ))
  end
$$;

create or replace function public.buscar_productos(
  q            text             default null,
  p_categoria  smallint         default null,  -- categoría padre o subcategoría
  p_disp       public.disponibilidad default null,
  p_zona       smallint         default null,
  p_min        numeric          default null,
  p_max        numeric          default null,
  p_lat        double precision default null,
  p_lng        double precision default null,
  p_radio_km   double precision default null,
  p_tienda     uuid             default null,
  p_orden      text             default 'relevancia', -- relevancia | recientes | precio_asc | precio_desc | cercania
  p_limite     int              default 24,
  p_offset     int              default 0
)
returns table (
  id             uuid,
  nombre         text,
  precio         double precision,
  foto_url       text,
  disponibilidad public.disponibilidad,
  actualizado_en timestamptz,
  categoria_id   smallint,
  categoria      text,
  categoria_icono text,
  tienda_id      uuid,
  tienda         text,
  tienda_slug    text,
  zona           text,
  distancia_km   double precision,
  relevancia     real,
  total          bigint
)
language sql stable
set search_path = public, extensions
as $$
  with parametros as (
    select
      nullif(btrim(q), '')                                      as texto,
      public.f_unaccent(lower(nullif(btrim(q), '')))            as texto_norm,
      case when nullif(btrim(q), '') is null then null
           else websearch_to_tsquery('spanish', public.f_unaccent(btrim(q))) end as consulta
  ),
  base as (
    select
      p.id, p.nombre, p.precio::double precision as precio, p.foto_url, p.disponibilidad,
      p.actualizado_en, p.categoria_id, c.nombre as categoria, c.icono as categoria_icono,
      t.id as tienda_id, t.nombre as tienda, t.slug as tienda_slug, z.nombre as zona,
      public.distancia_km(p_lat, p_lng, t.lat::double precision, t.lng::double precision) as dist,
      case when pa.texto is null then 0::real else (
        ts_rank(p.busqueda, pa.consulta) * 2 +
        word_similarity(pa.texto_norm, public.f_unaccent(lower(p.nombre)))
      )::real end as rel,
      pa.texto, pa.texto_norm, pa.consulta, p.busqueda, c.padre_id
    from public.productos p
    join public.tiendas t    on t.id = p.tienda_id
    join public.categorias c on c.id = p.categoria_id
    left join public.zonas z on z.id = t.zona_id
    cross join parametros pa
    where p.activo
      and (p_categoria is null or p.categoria_id = p_categoria or c.padre_id = p_categoria)
      and (p_disp   is null or p.disponibilidad = p_disp)
      and (p_zona   is null or t.zona_id = p_zona)
      and (p_tienda is null or t.id = p_tienda)
      and (p_min    is null or p.precio >= p_min)
      and (p_max    is null or p.precio <= p_max)
  ),
  filtrados as (
    select * from base b
    where (b.texto is null
           or b.busqueda @@ b.consulta
           or word_similarity(b.texto_norm, public.f_unaccent(lower(b.nombre))) >= 0.45
           or public.f_unaccent(lower(b.nombre)) like '%' || b.texto_norm || '%')
      and (p_radio_km is null or b.dist is null or b.dist <= p_radio_km)
  )
  select
    f.id, f.nombre, f.precio, f.foto_url, f.disponibilidad, f.actualizado_en,
    f.categoria_id, f.categoria, f.categoria_icono, f.tienda_id, f.tienda, f.tienda_slug, f.zona,
    round(f.dist::numeric, 2)::double precision, f.rel,
    count(*) over () as total
  from filtrados f
  order by
    case when p_orden = 'precio_asc'  then f.precio end asc  nulls last,
    case when p_orden = 'precio_desc' then f.precio end desc nulls last,
    case when p_orden = 'cercania'    then f.dist   end asc  nulls last,
    case when p_orden = 'recientes'   then f.actualizado_en end desc,
    f.rel desc,
    -- "Agotado" al final cuando no hay otro criterio
    (f.disponibilidad = 'agotado') asc,
    f.actualizado_en desc
  limit greatest(1, least(p_limite, 100)) offset greatest(0, p_offset)
$$;

-- Sugerencias para el autocompletado del buscador
create or replace function public.sugerencias_busqueda(q text, p_limite int default 6)
returns table (texto text, tipo text, ref text)
language sql stable
set search_path = public, extensions
as $$
  with n as (select public.f_unaccent(lower(btrim(q))) as t)
  (
    select distinct on (lower(p.nombre)) p.nombre, 'producto'::text, p.id::text
    from public.productos p, n
    where p.activo and char_length(n.t) >= 2
      and (public.f_unaccent(lower(p.nombre)) like '%' || n.t || '%'
           or word_similarity(n.t, public.f_unaccent(lower(p.nombre))) >= 0.5)
    order by lower(p.nombre)
    limit p_limite
  )
  union all
  (
    select c.nombre, 'categoria'::text, c.id::text
    from public.categorias c, n
    where char_length(n.t) >= 2 and public.f_unaccent(lower(c.nombre)) like '%' || n.t || '%'
    limit 3
  )
$$;

grant execute on function public.buscar_productos, public.sugerencias_busqueda, public.distancia_km
  to anon, authenticated, service_role;
