-- =====================================================================
-- 0017 · CercaPuno Negocios (propuestas P1.1, P1.2 y P1.4 de docs/PropuestasComerciante.md)
--   1. Estadísticas del comercio: eventos AGREGADOS por día y hora, sin identificar a nadie.
--   2. Ofertas y descuentos: por producto, por categoría o en todo el comercio, con vigencia.
--   3. Reseñas: comentario junto a la valoración, respuesta del comercio y moderación.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Estadísticas
--    Una fila por (comercio, producto, día, hora, tipo, móvil, seguidor) con un contador.
--    No se guarda quién visita: ni usuario, ni IP, ni navegador (Ley 29733).
-- ---------------------------------------------------------------------
create table if not exists public.eventos_tienda (
  tienda_id   uuid     not null references public.tiendas(id) on delete cascade,
  producto_id uuid     references public.productos(id) on delete cascade,
  dia         date     not null,
  hora        smallint not null check (hora between 0 and 23),
  tipo        text     not null check (tipo in ('visita_comercio', 'visita_producto', 'whatsapp', 'como_llegar')),
  movil       boolean  not null,
  seguidor    boolean  not null,
  conteo      int      not null default 1 check (conteo > 0),
  constraint eventos_tienda_clave unique nulls not distinct (tienda_id, producto_id, dia, hora, tipo, movil, seguidor)
);
create index if not exists eventos_tienda_dia_idx on public.eventos_tienda (tienda_id, dia);

alter table public.eventos_tienda enable row level security;
revoke all on public.eventos_tienda from anon, authenticated;
grant select on public.eventos_tienda to authenticated;
grant all on public.eventos_tienda to service_role;
-- Solo el dueño lee las cifras de su comercio. Nadie escribe directo: solo registrar_evento().
drop policy if exists eventos_dueno on public.eventos_tienda;
create policy eventos_dueno on public.eventos_tienda for select using (public.es_mi_tienda(tienda_id));

-- Lo llama el servidor de la app (service_role). p_usuario solo sirve para descartar
-- al dueño y para saber si quien visita ya sigue al comercio; no se guarda.
create or replace function public.registrar_evento(
  p_tienda uuid, p_producto uuid, p_tipo text, p_movil boolean, p_usuario uuid
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ahora    timestamp := now() at time zone 'America/Lima';
  v_seguidor boolean := false;
begin
  if p_tipo not in ('visita_comercio', 'visita_producto', 'whatsapp', 'como_llegar') then return; end if;
  if p_tipo = 'visita_producto' and p_producto is null then return; end if;
  if p_tipo = 'visita_comercio' then p_producto := null; end if;
  if not exists (select 1 from tiendas t where t.id = p_tienda and t.suspendida_en is null) then return; end if;
  if p_producto is not null
     and not exists (select 1 from productos p where p.id = p_producto and p.tienda_id = p_tienda) then
    return;
  end if;
  if p_usuario is not null then
    -- Las visitas del propio dueño (p. ej. "Ver como comprador") no cuentan
    if exists (select 1 from tiendas t where t.id = p_tienda and t.propietario = p_usuario) then return; end if;
    v_seguidor := exists (select 1 from tiendas_favoritas f where f.tienda_id = p_tienda and f.usuario_id = p_usuario);
  end if;
  insert into eventos_tienda (tienda_id, producto_id, dia, hora, tipo, movil, seguidor)
  values (p_tienda, p_producto, v_ahora::date, extract(hour from v_ahora)::smallint, p_tipo, coalesce(p_movil, false), v_seguidor)
  on conflict on constraint eventos_tienda_clave do update set conteo = eventos_tienda.conteo + 1;
end $$;
revoke execute on function public.registrar_evento(uuid, uuid, text, boolean, uuid) from public, anon, authenticated;
grant execute on function public.registrar_evento(uuid, uuid, text, boolean, uuid) to service_role;

-- Seguidores: el dueño ve cuántos y cuántos nuevos por período, nunca quiénes.
create or replace function public.seguidores_por_periodo(p_tienda uuid, p_dias int)
returns table (total int, nuevos int, nuevos_previos int)
language sql stable security definer set search_path = public as $$
  select count(*)::int,
         count(*) filter (where f.creado_en >= now() - make_interval(days => p_dias))::int,
         count(*) filter (where f.creado_en <  now() - make_interval(days => p_dias)
                            and f.creado_en >= now() - make_interval(days => p_dias * 2))::int
  from public.tiendas_favoritas f
  where f.tienda_id = p_tienda and public.es_mi_tienda(p_tienda)
$$;
revoke execute on function public.seguidores_por_periodo(uuid, int) from public, anon;
grant execute on function public.seguidores_por_periodo(uuid, int) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- 2. Ofertas
-- ---------------------------------------------------------------------
-- Regla anti engaño: un descuento solo se aplica sobre un precio que no subió en los
-- últimos 7 días (evita "subir el precio y luego rebajarlo"). Los productos que ya
-- existían quedan sin fecha de subida; los nuevos parten de su fecha de creación.
alter table public.productos add column if not exists precio_subio_en timestamptz;
alter table public.productos alter column precio_subio_en set default now();

create or replace function public.marcar_subida_precio() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.precio is not null and (old.precio is null or new.precio > old.precio) then
    new.precio_subio_en := now();
  end if;
  return new;
end $$;
drop trigger if exists productos_subida_precio on public.productos;
create trigger productos_subida_precio before update of precio on public.productos
  for each row when (new.precio is distinct from old.precio)
  execute function public.marcar_subida_precio();

create table if not exists public.ofertas (
  id           uuid primary key default gen_random_uuid(),
  tienda_id    uuid not null references public.tiendas(id) on delete cascade,
  alcance      text not null check (alcance in ('producto', 'categoria', 'comercio')),
  producto_id  uuid references public.productos(id) on delete cascade,
  categoria_id smallint references public.categorias(id) on delete cascade,
  tipo         text not null check (tipo in ('porcentaje', 'precio')),
  valor        numeric(10,2) not null check (valor > 0),
  titulo       text check (titulo is null or char_length(titulo) between 3 and 60),
  desde        date not null,
  hasta        date not null,
  creado_en    timestamptz not null default now(),
  constraint ofertas_alcance_valido check (
    (alcance = 'producto'  and producto_id is not null and categoria_id is null) or
    (alcance = 'categoria' and categoria_id is not null and producto_id is null) or
    (alcance = 'comercio'  and producto_id is null and categoria_id is null)),
  -- Precio fijo solo para un producto; el porcentaje, entre 1 % y 90 %
  constraint ofertas_tipo_valido check (
    (tipo = 'porcentaje' and valor between 1 and 90) or (tipo = 'precio' and alcance = 'producto')),
  constraint ofertas_fechas check (hasta >= desde and hasta <= desde + 60)
);
-- Una oferta por producto (editarla la reemplaza)
create unique index if not exists ofertas_un_producto on public.ofertas (producto_id) where alcance = 'producto';
create index if not exists ofertas_tienda_idx on public.ofertas (tienda_id, hasta);

create or replace function public.validar_oferta() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_precio  numeric;
  v_tienda  uuid;
  v_subio   timestamptz;
  v_activas int;
begin
  new.titulo := nullif(btrim(new.titulo), '');
  if tg_op = 'UPDATE' then
    new.tienda_id := old.tienda_id; -- una oferta no cambia de comercio
  end if;
  if new.alcance = 'producto' then
    select p.precio, p.tienda_id, p.precio_subio_en into v_precio, v_tienda, v_subio
    from productos p where p.id = new.producto_id;
    if v_tienda is distinct from new.tienda_id then
      raise exception 'OFERTA_PRODUCTO: el producto no es de este comercio' using errcode = 'check_violation';
    end if;
    if v_precio is null or v_precio <= 0 then
      raise exception 'OFERTA_SIN_PRECIO: el producto necesita un precio para ponerlo en oferta' using errcode = 'check_violation';
    end if;
    if new.tipo = 'precio' and new.valor >= v_precio then
      raise exception 'OFERTA_PRECIO: el precio de oferta debe ser menor que el precio actual' using errcode = 'check_violation';
    end if;
    if v_subio is not null and v_subio > now() - interval '7 days' then
      raise exception 'OFERTA_SUBIDA: %', to_char((v_subio + interval '7 days') at time zone 'America/Lima', 'DD/MM/YYYY')
        using errcode = 'check_violation';
    end if;
  else
    select count(*) into v_activas from ofertas o
    where o.tienda_id = new.tienda_id and o.alcance <> 'producto' and o.id <> new.id
      and o.hasta >= (now() at time zone 'America/Lima')::date;
    if v_activas >= 5 then
      raise exception 'OFERTA_LIMITE: máximo 5 ofertas de comercio vigentes o programadas' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.validar_oferta() from public, anon, authenticated;
drop trigger if exists ofertas_validar on public.ofertas;
create trigger ofertas_validar before insert or update on public.ofertas
  for each row execute function public.validar_oferta();

alter table public.ofertas enable row level security;
revoke all on public.ofertas from anon, authenticated;
grant select on public.ofertas to anon, authenticated;
grant insert, update, delete on public.ofertas to authenticated;
grant all on public.ofertas to service_role;
drop policy if exists ofertas_lectura on public.ofertas;
create policy ofertas_lectura on public.ofertas for select using (true);
drop policy if exists ofertas_insertar on public.ofertas;
create policy ofertas_insertar on public.ofertas for insert
  with check (public.es_mi_tienda(tienda_id) and (select public.cuenta_activa()));
drop policy if exists ofertas_actualizar on public.ofertas;
create policy ofertas_actualizar on public.ofertas for update
  using (public.es_mi_tienda(tienda_id)) with check (public.es_mi_tienda(tienda_id) and (select public.cuenta_activa()));
drop policy if exists ofertas_borrar on public.ofertas;
create policy ofertas_borrar on public.ofertas for delete using (public.es_mi_tienda(tienda_id));

-- La mejor oferta vigente hoy (hora de Puno) para un producto. Sin oferta: ninguna fila.
create or replace function public.oferta_vigente(p_producto uuid)
returns table (precio_oferta double precision, descuento int, oferta_hasta date, oferta_titulo text)
language sql stable set search_path = public as $$
  select x.precio_oferta, round((x.precio - x.precio_oferta) / x.precio * 100)::int, x.hasta, x.titulo
  from (
    select p.precio::double precision as precio,
           round(case when o.tipo = 'precio' then o.valor else p.precio * (100 - o.valor) / 100 end, 2)::double precision
             as precio_oferta,
           o.hasta, o.titulo
    from public.productos p
    join public.categorias c on c.id = p.categoria_id
    join public.ofertas o on o.tienda_id = p.tienda_id
     and (o.alcance = 'comercio'
          or (o.alcance = 'producto'  and o.producto_id = p.id)
          or (o.alcance = 'categoria' and (o.categoria_id = p.categoria_id or o.categoria_id = c.padre_id)))
    where p.id = p_producto
      and p.precio is not null and p.precio > 0
      and (now() at time zone 'America/Lima')::date between o.desde and o.hasta
      and (p.precio_subio_en is null or p.precio_subio_en <= now() - interval '7 days')
  ) x
  where x.precio_oferta < x.precio
  order by x.precio_oferta asc, x.hasta asc
  limit 1
$$;
grant execute on function public.oferta_vigente(uuid) to anon, authenticated, service_role;

-- Búsqueda: precio vigente (con oferta), filtro "En oferta" y orden "Mayor descuento".
drop function if exists public.buscar_productos(text, smallint, public.disponibilidad, smallint, numeric, numeric,
  double precision, double precision, double precision, uuid, text, int, int, boolean);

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
      p.id, p.nombre, p.precio::double precision as precio, p.foto_url, p.disponibilidad,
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
      and (p_disp   is null or p.disponibilidad = p_disp)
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

-- ---------------------------------------------------------------------
-- 3. Reseñas: comentario, respuesta del comercio y moderación
-- ---------------------------------------------------------------------
alter table public.valoraciones
  add column if not exists id            uuid not null default gen_random_uuid(),
  add column if not exists comentario    text check (comentario is null or char_length(comentario) between 3 and 500),
  add column if not exists comentado_en  timestamptz,
  add column if not exists respuesta     text check (respuesta is null or char_length(respuesta) between 2 and 500),
  add column if not exists respondida_en timestamptz,
  add column if not exists oculto_en     timestamptz,
  add column if not exists oculto_motivo text;
create unique index if not exists valoraciones_id_idx on public.valoraciones (id);
create index if not exists valoraciones_resenas_idx on public.valoraciones (tienda_id, comentado_en desc)
  where comentario is not null;

-- El administrador lee las reseñas para moderarlas (el resto, solo la propia o vía resenas_de_tienda).
drop policy if exists valoraciones_admin on public.valoraciones;
create policy valoraciones_admin on public.valoraciones for select using ((select public.es_admin()));

-- El comprador solo escribe sus estrellas y su comentario; la respuesta y la moderación
-- pasan por funciones (responder_valoracion, admin_moderar).
revoke insert, update on public.valoraciones from authenticated;
grant insert (tienda_id, usuario_id, puntuacion, comentario) on public.valoraciones to authenticated;
grant update (puntuacion, comentario) on public.valoraciones to authenticated;

create or replace function public.tocar_valoracion() returns trigger
language plpgsql set search_path = public as $$
begin
  new.comentario := nullif(btrim(new.comentario), '');
  if tg_op = 'INSERT' then
    new.comentado_en := case when new.comentario is not null then now() end;
  else
    new.actualizado_en := now();
    if new.comentario is distinct from old.comentario then
      new.comentado_en := case when new.comentario is not null then now() end;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists valoraciones_tocar on public.valoraciones;
create trigger valoraciones_tocar before insert or update on public.valoraciones
  for each row execute function public.tocar_valoracion();

-- Aviso al comerciante: valoración nueva o comentario nuevo/cambiado.
create or replace function public.notificar_valoracion() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_titulo text;
begin
  if tg_op = 'UPDATE' and (new.comentario is null or new.comentario is not distinct from old.comentario) then
    return new;
  end if;
  v_titulo := case
    when tg_op = 'INSERT' then 'Tu comercio recibió ' || new.puntuacion || ' estrella' || case when new.puntuacion = 1 then '' else 's' end
    else 'Nuevo comentario en tu comercio (' || new.puntuacion || ' ★)' end;
  insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, enlace)
  select t.propietario, 'valoracion_nueva', v_titulo,
         coalesce('«' || left(new.comentario, 120) || case when char_length(new.comentario) > 120 then '…' else '' end || '»',
                  'Promedio actual: ' || coalesce(t.valoracion_promedio::text, '—') || ' de 5'),
         '/negocios/valoraciones'
  from public.tiendas t where t.id = new.tienda_id;
  return new;
end $$;
drop trigger if exists valoraciones_notificar on public.valoraciones;
create trigger valoraciones_notificar
  after insert or update of comentario on public.valoraciones
  for each row execute function public.notificar_valoracion();

alter table public.notificaciones drop constraint if exists notificaciones_tipo_check;
alter table public.notificaciones add constraint notificaciones_tipo_check
  check (tipo in ('respuesta_nueva', 'respuesta_actualizada', 'solicitud_nueva', 'solicitud_cerrada',
                  'valoracion_nueva', 'tienda_novedad', 'moderacion', 'reporte_resuelto', 'valoracion_respondida'));

-- Reseñas públicas de un comercio: solo las que tienen comentario y no fueron ocultadas.
-- El autor se muestra como "Nombre I." (sin apellido completo).
create or replace function public.resenas_de_tienda(
  p_tienda uuid, p_sin_responder boolean default false, p_limite int default 10, p_offset int default 0
)
returns table (
  id uuid, autor text, puntuacion smallint, comentario text, comentado_en timestamptz,
  respuesta text, respondida_en timestamptz, mia boolean, total bigint
)
language sql stable security definer set search_path = public as $$
  select v.id,
         split_part(btrim(pf.nombre), ' ', 1)
           || coalesce(' ' || nullif(left(split_part(btrim(pf.nombre), ' ', 2), 1), '') || '.', ''),
         v.puntuacion, v.comentario, v.comentado_en, v.respuesta, v.respondida_en,
         v.usuario_id = auth.uid(),
         count(*) over ()
  from public.valoraciones v
  join public.perfiles pf on pf.id = v.usuario_id
  where v.tienda_id = p_tienda and v.comentario is not null and v.oculto_en is null
    and public.tienda_visible(p_tienda)
    and (not p_sin_responder or v.respuesta is null)
  order by v.comentado_en desc
  limit greatest(1, least(p_limite, 50)) offset greatest(0, p_offset)
$$;
grant execute on function public.resenas_de_tienda(uuid, boolean, int, int) to anon, authenticated, service_role;

-- Respuesta pública del comercio (una por reseña, editable; vacía = quitarla).
create or replace function public.responder_valoracion(p_id uuid, p_respuesta text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v        record;
  v_texto  text := nullif(btrim(p_respuesta), '');
begin
  select x.usuario_id, x.tienda_id, x.comentario, x.respuesta, t.nombre, t.slug into v
  from valoraciones x join tiendas t on t.id = x.tienda_id where x.id = p_id;
  if not found or not public.es_mi_tienda(v.tienda_id) then
    raise exception 'NO_EXISTE: la reseña no existe' using errcode = 'no_data_found';
  end if;
  if not (select public.cuenta_activa()) then
    raise exception 'CUENTA_SUSPENDIDA' using errcode = 'insufficient_privilege';
  end if;
  if v.comentario is null then
    raise exception 'SIN_COMENTARIO: solo se responden reseñas con comentario' using errcode = 'check_violation';
  end if;
  if v_texto is not null and char_length(v_texto) > 500 then
    raise exception 'RESPUESTA_LARGA: máximo 500 caracteres' using errcode = 'check_violation';
  end if;
  update valoraciones set respuesta = v_texto, respondida_en = case when v_texto is null then null else now() end
  where id = p_id;
  -- Solo la primera respuesta avisa al comprador (editarla no vuelve a notificar)
  if v_texto is not null and v.respuesta is null then
    insert into notificaciones (usuario_id, tipo, titulo, cuerpo, enlace)
    values (v.usuario_id, 'valoracion_respondida', v.nombre || ' respondió tu reseña',
            '«' || left(v_texto, 120) || case when char_length(v_texto) > 120 then '…' else '' end || '»',
            '/comercios/' || v.slug || '#valoraciones');
  end if;
end $$;
revoke execute on function public.responder_valoracion(uuid, text) from public, anon;
grant execute on function public.responder_valoracion(uuid, text) to authenticated, service_role;

-- Estado de la reseña propia (incluye si fue ocultada por moderación).
create or replace function public.mi_resena(p_tienda uuid)
returns table (puntuacion smallint, comentario text, oculto boolean, respuesta text)
language sql stable security definer set search_path = public as $$
  select v.puntuacion, v.comentario, v.oculto_en is not null, v.respuesta
  from public.valoraciones v where v.tienda_id = p_tienda and v.usuario_id = auth.uid()
$$;
revoke execute on function public.mi_resena(uuid) from public, anon;
grant execute on function public.mi_resena(uuid) to authenticated, service_role;

-- ---------- Moderación: la reseña es un objeto reportable más ----------
create or replace function public.dueno_objetivo(p_tipo public.tipo_objetivo, p_id uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select case p_tipo
    when 'producto'   then (select t.propietario from public.productos p join public.tiendas t on t.id = p.tienda_id where p.id = p_id)
    when 'tienda'     then (select t.propietario from public.tiendas t where t.id = p_id)
    when 'solicitud'  then (select s.autor from public.solicitudes s where s.id = p_id)
    when 'respuesta'  then (select t.propietario from public.respuestas r join public.tiendas t on t.id = r.tienda_id where r.id = p_id)
    when 'valoracion' then (select v.usuario_id from public.valoraciones v where v.id = p_id)
  end
$$;

create or replace function public.nombre_objetivo(p_tipo public.tipo_objetivo, p_id uuid) returns text
language sql stable security definer set search_path = public as $$
  select case p_tipo
    when 'producto'   then (select p.nombre from public.productos p where p.id = p_id)
    when 'tienda'     then (select t.nombre from public.tiendas t where t.id = p_id)
    when 'solicitud'  then (select s.nombre from public.solicitudes s where s.id = p_id)
    when 'respuesta'  then (select 'Respuesta de ' || t.nombre || ' a «' || s.nombre || '»'
                            from public.respuestas r join public.tiendas t on t.id = r.tienda_id
                            join public.solicitudes s on s.id = r.solicitud_id where r.id = p_id)
    when 'valoracion' then (select 'Reseña sobre «' || t.nombre || '»'
                            from public.valoraciones v join public.tiendas t on t.id = v.tienda_id
                            where v.id = p_id and v.comentario is not null)
  end
$$;
revoke execute on function public.dueno_objetivo(public.tipo_objetivo, uuid), public.nombre_objetivo(public.tipo_objetivo, uuid)
  from public, anon, authenticated;

create or replace function public.admin_moderar(
  p_tipo public.tipo_objetivo, p_id uuid, p_ocultar boolean, p_motivo text
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_motivo text;
  v_nombre text;
  v_dueno  uuid;
  v_n      int;
  v_enlace text;
  v_accion text;
  v_titulo text;
  r        record;
begin
  perform public.admin_exigir();
  v_motivo := public.admin_motivo(p_motivo);
  v_nombre := public.nombre_objetivo(p_tipo, p_id);
  if v_nombre is null then
    raise exception 'NO_EXISTE: el contenido no existe' using errcode = 'no_data_found';
  end if;
  v_dueno := public.dueno_objetivo(p_tipo, p_id);

  perform set_config('cercapuno.sin_tocar', 'on', true);
  case p_tipo
    when 'producto' then
      update public.productos set oculto_en = case when p_ocultar then now() end, oculto_motivo = case when p_ocultar then v_motivo end
      where id = p_id and (oculto_en is null) = p_ocultar;
    when 'solicitud' then
      update public.solicitudes set oculto_en = case when p_ocultar then now() end, oculto_motivo = case when p_ocultar then v_motivo end
      where id = p_id and (oculto_en is null) = p_ocultar;
    when 'respuesta' then
      update public.respuestas set oculto_en = case when p_ocultar then now() end, oculto_motivo = case when p_ocultar then v_motivo end
      where id = p_id and (oculto_en is null) = p_ocultar;
    when 'valoracion' then
      update public.valoraciones set oculto_en = case when p_ocultar then now() end, oculto_motivo = case when p_ocultar then v_motivo end
      where id = p_id and (oculto_en is null) = p_ocultar;
    when 'tienda' then
      update public.tiendas set suspendida_en = case when p_ocultar then now() end, suspendida_motivo = case when p_ocultar then v_motivo end
      where id = p_id and (suspendida_en is null) = p_ocultar;
  end case;
  get diagnostics v_n = row_count;
  perform set_config('cercapuno.sin_tocar', 'off', true);
  if v_n = 0 then
    return false; -- ya estaba en ese estado
  end if;

  v_accion := case when p_tipo = 'tienda' then case when p_ocultar then 'suspender_tienda' else 'reactivar_tienda' end
                   else case when p_ocultar then 'ocultar' else 'restaurar' end end;
  perform public.admin_registrar(v_accion, p_tipo::text, p_id::text, v_nombre, v_motivo);

  v_enlace := case p_tipo
    when 'producto'   then '/negocios/productos/' || p_id
    when 'solicitud'  then '/solicitudes/' || p_id
    when 'respuesta'  then '/negocios/respuestas'
    when 'tienda'     then '/negocios'
    when 'valoracion' then (select '/comercios/' || t.slug || '#valoraciones'
                            from public.valoraciones v join public.tiendas t on t.id = v.tienda_id where v.id = p_id)
  end;
  v_titulo := case
    when p_tipo = 'tienda' and p_ocultar      then 'Suspendimos tu tienda «' || v_nombre || '»'
    when p_tipo = 'tienda'                    then 'Reactivamos tu tienda «' || v_nombre || '»'
    when p_tipo = 'respuesta' and p_ocultar   then 'Ocultamos tu respuesta'
    when p_tipo = 'respuesta'                 then 'Restauramos tu respuesta'
    when p_tipo = 'valoracion' and p_ocultar  then 'Ocultamos el comentario de tu reseña'
    when p_tipo = 'valoracion'                then 'Restauramos el comentario de tu reseña'
    when p_ocultar                            then 'Ocultamos «' || v_nombre || '»'
    else                                           'Restauramos «' || v_nombre || '»'
  end;
  perform public.admin_notificar(v_dueno, 'moderacion', v_titulo,
    case when p_ocultar then 'Motivo: ' || v_motivo || '. Si crees que es un error, escríbenos desde Ayuda.'
         else 'Vuelve a estar visible en CercaPuno.' end,
    v_enlace);

  if p_ocultar then
    for r in
      update public.reportes set estado = 'resuelto', resolucion = v_motivo, resuelto_por = auth.uid(), resuelto_en = now()
      where tipo = p_tipo and objetivo_id = p_id and estado = 'pendiente'
      returning autor
    loop
      perform public.admin_notificar(r.autor, 'reporte_resuelto',
        'Revisamos tu reporte sobre «' || left(v_nombre, 80) || '»',
        case when p_tipo = 'tienda' then 'Suspendimos la tienda.' else 'Lo ocultamos de CercaPuno.' end
          || ' Gracias por ayudar a cuidar la comunidad.',
        '/cuenta/notificaciones');
    end loop;
  end if;
  return true;
end $$;
revoke all on function public.admin_moderar(public.tipo_objetivo, uuid, boolean, text) from public, anon;
grant execute on function public.admin_moderar(public.tipo_objetivo, uuid, boolean, text) to authenticated, service_role;
