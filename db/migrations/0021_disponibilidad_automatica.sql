-- =====================================================================
-- 0021 · Disponibilidad automática
-- El comerciante solo declara «disponible» o «agotado». «Por confirmar» lo
-- calcula el sistema: un producto disponible que lleva más de 15 días sin
-- actualizarse (DIAS_FRESCURA en lib/taxonomia.ts) se muestra «Por confirmar».
-- Las respuestas a pedidos siguen usando «por_confirmar» («Puedo conseguirlo»).
-- =====================================================================

-- Debe coincidir con DIAS_FRESCURA (lib/taxonomia.ts).
create or replace function public.disponibilidad_publica(d public.disponibilidad, actualizado timestamptz)
returns public.disponibilidad
language sql stable
set search_path = public
as $$
  select case when d = 'disponible' and actualizado < now() - interval '15 days'
              then 'por_confirmar'::public.disponibilidad else d end
$$;
grant execute on function public.disponibilidad_publica to anon, authenticated, service_role;

-- Datos existentes: lo marcado «por confirmar» pasa a «disponible» con fecha antigua,
-- así se sigue viendo «Por confirmar» hasta que el comercio lo revise.
select set_config('cercapuno.sin_tocar', 'on', true);
update public.productos
   set disponibilidad = 'disponible',
       actualizado_en = least(actualizado_en, now() - interval '16 days')
 where disponibilidad = 'por_confirmar';
select set_config('cercapuno.sin_tocar', '', true);

alter table public.productos drop constraint if exists productos_disp_elegible;
alter table public.productos add constraint productos_disp_elegible check (disponibilidad <> 'por_confirmar');

-- Búsqueda: devuelve y filtra por el estado público.
create or replace function public.buscar_productos(
  q            text             default null,
  p_categoria  smallint         default null,  -- categoría padre o subcategoría
  p_disp       public.disponibilidad default null,
  p_zona       smallint         default null,
  p_min        numeric          default null,  -- sobre el precio vigente (con oferta)
  p_max        numeric          default null,
  p_lat        double precision default null,
  p_lng        double precision default null,
  p_radio_km   double precision default null,
  p_tienda     uuid             default null,
  p_orden      text             default 'relevancia', -- relevancia | recientes | precio_asc | precio_desc | cercania | descuento
  p_limite     int              default 24,
  p_offset     int              default 0,
  p_abierta    boolean          default null,  -- true: solo tiendas abiertas ahora
  p_oferta     boolean          default null   -- true: solo productos con oferta vigente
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
  precio_oferta  double precision,
  descuento      int,
  oferta_hasta   date,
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
      p.id, p.nombre, p.precio::double precision as precio, p.foto_url,
      public.disponibilidad_publica(p.disponibilidad, p.actualizado_en) as disponibilidad,
      p.actualizado_en, p.categoria_id, c.nombre as categoria, c.icono as categoria_icono,
      t.id as tienda_id, t.nombre as tienda, t.slug as tienda_slug, z.nombre as zona,
      public.distancia_km(p_lat, p_lng, t.lat::double precision, t.lng::double precision) as dist,
      case when pa.texto is null then 0::real else (
        ts_rank(p.busqueda, pa.consulta) * 2 +
        word_similarity(pa.texto_norm, public.f_unaccent(lower(p.nombre)))
      )::real end as rel,
      o.precio_oferta, o.descuento, o.oferta_hasta,
      coalesce(o.precio_oferta, p.precio::double precision) as precio_vigente,
      pa.texto, pa.texto_norm, pa.consulta, p.busqueda, c.padre_id
    from public.productos p
    join public.tiendas t    on t.id = p.tienda_id
    join public.categorias c on c.id = p.categoria_id
    left join public.zonas z on z.id = t.zona_id
    left join lateral public.oferta_vigente(p.id) o on true
    cross join parametros pa
    where p.activo
      and (p_categoria is null or p.categoria_id = p_categoria or c.padre_id = p_categoria)
      and (p_disp   is null or public.disponibilidad_publica(p.disponibilidad, p.actualizado_en) = p_disp)
      and (p_zona   is null or t.zona_id = p_zona)
      and (p_tienda is null or t.id = p_tienda)
      and (p_abierta is null or not p_abierta or public.esta_abierta(t.id))
  ),
  filtrados as (
    select * from base b
    where (b.texto is null
           or b.busqueda @@ b.consulta
           or word_similarity(b.texto_norm, public.f_unaccent(lower(b.nombre))) >= 0.45
           or public.f_unaccent(lower(b.nombre)) like '%' || b.texto_norm || '%')
      and (p_radio_km is null or b.dist is null or b.dist <= p_radio_km)
      and (p_min    is null or b.precio_vigente >= p_min)
      and (p_max    is null or b.precio_vigente <= p_max)
      and (p_oferta is null or not p_oferta or b.precio_oferta is not null)
  )
  select
    f.id, f.nombre, f.precio, f.foto_url, f.disponibilidad, f.actualizado_en,
    f.categoria_id, f.categoria, f.categoria_icono, f.tienda_id, f.tienda, f.tienda_slug, f.zona,
    round(f.dist::numeric, 2)::double precision, f.rel,
    f.precio_oferta, f.descuento, f.oferta_hasta,
    count(*) over () as total
  from filtrados f
  order by
    case when p_orden = 'precio_asc'  then f.precio_vigente end asc  nulls last,
    case when p_orden = 'precio_desc' then f.precio_vigente end desc nulls last,
    case when p_orden = 'cercania'    then f.dist   end asc  nulls last,
    case when p_orden = 'recientes'   then f.actualizado_en end desc,
    case when p_orden = 'descuento'   then f.descuento end desc nulls last,
    f.rel desc,
    -- "Agotado" al final cuando no hay otro criterio
    (f.disponibilidad = 'agotado') asc,
    f.actualizado_en desc
  limit greatest(1, least(p_limite, 100)) offset greatest(0, p_offset)
$$;
grant execute on function public.buscar_productos to anon, authenticated, service_role;
