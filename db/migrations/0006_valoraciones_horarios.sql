-- =====================================================================
-- 0006 · Valoraciones de tiendas y horarios estructurados ("Abierto ahora")
-- =====================================================================

-- ---------------------------------------------------------------------
-- Horarios: uno o dos turnos por día (ISO: 1 = lunes … 7 = domingo).
-- La hora de referencia es la de Puno (America/Lima).
-- ---------------------------------------------------------------------
create table if not exists public.horarios_tienda (
  tienda_id uuid     not null references public.tiendas(id) on delete cascade,
  dia       smallint not null check (dia between 1 and 7),
  abre      time     not null,
  cierra    time     not null,
  primary key (tienda_id, dia, abre),
  check (abre < cierra)
);

alter table public.horarios_tienda enable row level security;
grant select on public.horarios_tienda to anon, authenticated, service_role;
grant insert, update, delete on public.horarios_tienda to authenticated, service_role;

drop policy if exists horarios_leer on public.horarios_tienda;
create policy horarios_leer on public.horarios_tienda for select using (true);
drop policy if exists horarios_escribir on public.horarios_tienda;
create policy horarios_escribir on public.horarios_tienda for all
  using (public.es_mi_tienda(tienda_id)) with check (public.es_mi_tienda(tienda_id));

-- Estado de apertura en este momento y próxima apertura.
create or replace function public.estado_apertura(p_tienda uuid)
returns table (
  tiene_horario        boolean,
  abierta              boolean,
  cierra_a             time,
  minutos_para_cerrar  int,
  proxima_apertura     time,
  proximo_dia          smallint,
  dias_hasta_apertura  int
)
language sql stable security definer set search_path = public as $$
  with a as (
    select extract(isodow from l)::int as dia, l::time as hora
    from (select now() at time zone 'America/Lima' as l) x
  ),
  h as (select * from public.horarios_tienda where tienda_id = p_tienda),
  actual as (
    select h.cierra from h, a
    where h.dia = a.dia and a.hora >= h.abre and a.hora < h.cierra
    order by h.cierra desc limit 1
  ),
  prox as (
    select h.dia, h.abre,
           case when h.dia = a.dia and h.abre <= a.hora then 7 else (h.dia - a.dia + 7) % 7 end as dif
    from h, a
    order by 3, h.abre limit 1
  )
  select
    exists (select 1 from h),
    exists (select 1 from actual),
    (select cierra from actual),
    (select (extract(epoch from (actual.cierra - a.hora)) / 60)::int from actual, a),
    (select abre from prox),
    (select dia from prox)::smallint,
    (select dif from prox)
$$;
grant execute on function public.estado_apertura(uuid) to anon, authenticated, service_role;

create or replace function public.esta_abierta(p_tienda uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.horarios_tienda h,
         (select now() at time zone 'America/Lima' as l) x
    where h.tienda_id = p_tienda
      and h.dia = extract(isodow from x.l)
      and x.l::time >= h.abre and x.l::time < h.cierra
  )
$$;
grant execute on function public.esta_abierta(uuid) to anon, authenticated, service_role;

-- Convierte el texto libre anterior ("Lun–Sáb 8:00–19:30 · Dom 10:00–14:00") en turnos.
create or replace function public.importar_horario_texto(p_tienda uuid) returns int
language plpgsql security definer set search_path = public, extensions as $$
declare
  texto text;
  seg text;
  m text[];
  d_ini int;
  d_fin int;
  d int;
  n int := 0;
  dias constant text[] := array['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
begin
  select horario into texto from public.tiendas where id = p_tienda;
  if texto is null or exists (select 1 from public.horarios_tienda where tienda_id = p_tienda) then
    return 0;
  end if;
  texto := regexp_replace(public.f_unaccent(lower(texto)), 'todos los dias|diario', 'lun-dom', 'g');
  foreach seg in array regexp_split_to_array(texto, '\s*[·;,]\s*') loop
    m := regexp_match(seg, '^([a-z]{3})[a-z]*\s*(?:[–-]\s*([a-z]{3})[a-z]*)?\s+(\d{1,2}[:.]\d{2})\s*[–-]\s*(\d{1,2}[:.]\d{2})');
    continue when m is null;
    d_ini := array_position(dias, m[1]);
    d_fin := coalesce(array_position(dias, m[2]), d_ini);
    continue when d_ini is null or d_fin is null;
    for d in d_ini..d_fin loop
      insert into public.horarios_tienda (tienda_id, dia, abre, cierra)
      values (p_tienda, d, replace(m[3], '.', ':')::time, replace(m[4], '.', ':')::time)
      on conflict do nothing;
      n := n + 1;
    end loop;
  end loop;
  -- El texto ya quedó como turnos: se libera el campo para la "nota del horario".
  if n > 0 then
    update public.tiendas set horario = null where id = p_tienda;
  end if;
  return n;
end $$;

select public.importar_horario_texto(id) from public.tiendas;

-- Búsqueda: filtro "Abierto ahora" (la firma cambia, por eso se recrea).
drop function if exists public.buscar_productos(text, smallint, public.disponibilidad, smallint, numeric, numeric,
  double precision, double precision, double precision, uuid, text, int, int);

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
  p_offset     int              default 0,
  p_abierta    boolean          default null  -- true: solo tiendas abiertas ahora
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
      and (p_abierta is null or not p_abierta or public.esta_abierta(t.id))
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
grant execute on function public.buscar_productos to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- Valoraciones: 1 a 5 estrellas, una por usuario y tienda (editable).
-- ---------------------------------------------------------------------
create table if not exists public.valoraciones (
  tienda_id      uuid     not null references public.tiendas(id) on delete cascade,
  usuario_id     uuid     not null references public.perfiles(id) on delete cascade,
  puntuacion     smallint not null check (puntuacion between 1 and 5),
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  primary key (tienda_id, usuario_id)
);

alter table public.valoraciones enable row level security;
grant select, insert, update, delete on public.valoraciones to authenticated, service_role;

-- Cada quien ve y gestiona solo la suya; el dueño no puede calificar su propia tienda.
drop policy if exists valoraciones_leer on public.valoraciones;
create policy valoraciones_leer on public.valoraciones for select using (usuario_id = auth.uid());
drop policy if exists valoraciones_insertar on public.valoraciones;
create policy valoraciones_insertar on public.valoraciones for insert
  with check (usuario_id = auth.uid() and not public.es_mi_tienda(tienda_id));
drop policy if exists valoraciones_actualizar on public.valoraciones;
create policy valoraciones_actualizar on public.valoraciones for update
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid() and not public.es_mi_tienda(tienda_id));
drop policy if exists valoraciones_borrar on public.valoraciones;
create policy valoraciones_borrar on public.valoraciones for delete using (usuario_id = auth.uid());

-- Resumen público en la propia tienda (barato de listar y ordenar).
alter table public.tiendas
  add column if not exists valoracion_promedio numeric(2,1),
  add column if not exists valoraciones_total  int not null default 0;

create or replace function public.recalcular_valoracion() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  t uuid := coalesce(new.tienda_id, old.tienda_id);
begin
  update public.tiendas set
    valoracion_promedio = (select round(avg(puntuacion), 1) from public.valoraciones where tienda_id = t),
    valoraciones_total  = (select count(*) from public.valoraciones where tienda_id = t)
  where id = t;
  return null;
end $$;

drop trigger if exists valoraciones_a_resumen on public.valoraciones;
create trigger valoraciones_a_resumen  -- nombre con "a_": se ejecuta antes que el de notificar (orden alfabético)
  after insert or update or delete on public.valoraciones
  for each row execute function public.recalcular_valoracion();

create or replace function public.tocar_valoracion() returns trigger
language plpgsql as $$
begin
  new.actualizado_en := now();
  return new;
end $$;
drop trigger if exists valoraciones_tocar on public.valoraciones;
create trigger valoraciones_tocar before update on public.valoraciones
  for each row execute function public.tocar_valoracion();

-- Distribución por estrellas (las filas individuales son privadas).
create or replace function public.distribucion_valoraciones(p_tienda uuid)
returns table (estrellas smallint, cantidad int)
language sql stable security definer set search_path = public as $$
  select e::smallint, count(v.puntuacion)::int
  from generate_series(1, 5) e
  left join public.valoraciones v on v.tienda_id = p_tienda and v.puntuacion = e
  group by e order by e desc
$$;
grant execute on function public.distribucion_valoraciones(uuid) to anon, authenticated, service_role;

-- Aviso al comerciante cuando recibe una valoración nueva.
alter table public.notificaciones drop constraint if exists notificaciones_tipo_check;
alter table public.notificaciones add constraint notificaciones_tipo_check
  check (tipo in ('respuesta_nueva', 'respuesta_actualizada', 'solicitud_nueva', 'solicitud_cerrada', 'valoracion_nueva'));

create or replace function public.notificar_valoracion() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, enlace)
  select t.propietario, 'valoracion_nueva',
         'Tu tienda recibió ' || new.puntuacion || ' estrella' || case when new.puntuacion = 1 then '' else 's' end,
         'Promedio actual: ' || coalesce(t.valoracion_promedio::text, '—') || ' de 5',
         '/tiendas/' || t.slug || '#valoraciones'
  from public.tiendas t where t.id = new.tienda_id;
  return new;
end $$;

drop trigger if exists valoraciones_notificar on public.valoraciones;
create trigger valoraciones_notificar
  after insert on public.valoraciones
  for each row execute function public.notificar_valoracion();
