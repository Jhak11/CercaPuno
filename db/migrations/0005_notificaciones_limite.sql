-- =====================================================================
-- 0005 · Límite de productos publicados y notificaciones en la app
-- =====================================================================

-- ---------------------------------------------------------------------
-- Límite: cada tienda puede tener como máximo 20 productos publicados
-- (activos). Los ocultos no cuentan. Se valida en la BD para que ningún
-- cliente pueda saltarse la regla.
-- ---------------------------------------------------------------------
create or replace function public.limitar_productos_publicados() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  publicados int;
begin
  if new.activo and (tg_op = 'INSERT' or not old.activo or new.tienda_id <> old.tienda_id) then
    select count(*) into publicados
    from public.productos
    where tienda_id = new.tienda_id and activo and id <> new.id;
    if publicados >= 20 then
      raise exception 'LIMITE_PRODUCTOS: la tienda ya tiene 20 productos publicados'
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists productos_limite on public.productos;
create trigger productos_limite
  before insert or update of activo, tienda_id on public.productos
  for each row execute function public.limitar_productos_publicados();

-- ---------------------------------------------------------------------
-- Notificaciones
-- ---------------------------------------------------------------------
create table if not exists public.notificaciones (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references public.perfiles(id) on delete cascade,
  tipo        text not null check (tipo in ('respuesta_nueva', 'respuesta_actualizada', 'solicitud_nueva', 'solicitud_cerrada')),
  titulo      text not null,
  cuerpo      text,
  enlace      text not null,
  leida       boolean not null default false,
  creado_en   timestamptz not null default now()
);
create index if not exists notificaciones_usuario_idx on public.notificaciones (usuario_id, leida, creado_en desc);

alter table public.notificaciones enable row level security;
grant select, update, delete on public.notificaciones to authenticated, service_role;
grant insert on public.notificaciones to service_role;

-- Cada usuario solo ve y marca las suyas. Nadie las crea desde la app:
-- las generan los disparadores de abajo (security definer).
drop policy if exists notificaciones_leer on public.notificaciones;
create policy notificaciones_leer on public.notificaciones for select using (usuario_id = auth.uid());
drop policy if exists notificaciones_marcar on public.notificaciones;
create policy notificaciones_marcar on public.notificaciones for update
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
drop policy if exists notificaciones_borrar on public.notificaciones;
create policy notificaciones_borrar on public.notificaciones for delete using (usuario_id = auth.uid());

create or replace function public.f_precio_texto(p numeric) returns text
language sql immutable as $$
  select case when p is null then 'Precio a consultar' else 'S/ ' || to_char(p, 'FM999990.00') end
$$;

-- Una tienda responde (o actualiza su respuesta) → aviso al autor de la solicitud.
create or replace function public.notificar_respuesta() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  s record;
  t record;
begin
  if tg_op = 'UPDATE' and new.mensaje = old.mensaje and new.precio is not distinct from old.precio
     and new.disponibilidad = old.disponibilidad then
    return new;
  end if;
  select id, autor, nombre into s from public.solicitudes where id = new.solicitud_id;
  select nombre into t from public.tiendas where id = new.tienda_id;
  insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, enlace)
  values (
    s.autor,
    case when tg_op = 'INSERT' then 'respuesta_nueva' else 'respuesta_actualizada' end,
    case when tg_op = 'INSERT' then t.nombre || ' respondió a «' || s.nombre || '»'
         else t.nombre || ' actualizó su respuesta a «' || s.nombre || '»' end,
    public.f_precio_texto(new.precio) || ' · ' || left(new.mensaje, 120),
    '/solicitudes/' || s.id
  );
  return new;
end $$;

drop trigger if exists respuestas_notificar on public.respuestas;
create trigger respuestas_notificar
  after insert or update on public.respuestas
  for each row execute function public.notificar_respuesta();

-- Nueva solicitud → aviso a las tiendas de ese rubro (categoría o su categoría padre).
create or replace function public.notificar_solicitud_nueva() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.categoria_id is null then
    return new;
  end if;
  insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, enlace)
  select t.propietario, 'solicitud_nueva',
         'Un comprador busca «' || new.nombre || '»',
         coalesce((select 'En ' || z.nombre from public.zonas z where z.id = new.zona_id), 'Cualquier zona de Puno')
           || coalesce(' · ' || left(new.caracteristicas, 100), ''),
         '/solicitudes/' || new.id
  from public.tiendas t
  join public.categorias c on c.id = new.categoria_id
  where t.rubro_id in (c.id, c.padre_id)
    and t.propietario <> new.autor;
  return new;
end $$;

drop trigger if exists solicitudes_notificar_nueva on public.solicitudes;
create trigger solicitudes_notificar_nueva
  after insert on public.solicitudes
  for each row execute function public.notificar_solicitud_nueva();

-- El comprador cierra su solicitud → aviso a las tiendas que respondieron.
create or replace function public.notificar_solicitud_cerrada() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.estado = 'cerrada' and old.estado <> 'cerrada' then
    insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, enlace)
    select t.propietario, 'solicitud_cerrada',
           'El comprador cerró «' || new.nombre || '»',
           'Ya encontró el producto. Gracias por responder.',
           '/solicitudes/' || new.id
    from public.respuestas r
    join public.tiendas t on t.id = r.tienda_id
    where r.solicitud_id = new.id;
  end if;
  return new;
end $$;

drop trigger if exists solicitudes_notificar_cerrada on public.solicitudes;
create trigger solicitudes_notificar_cerrada
  after update of estado on public.solicitudes
  for each row execute function public.notificar_solicitud_cerrada();

-- Relleno para bases ya pobladas: avisos de las respuestas existentes.
insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, enlace, creado_en)
select s.autor, 'respuesta_nueva',
       t.nombre || ' respondió a «' || s.nombre || '»',
       public.f_precio_texto(r.precio) || ' · ' || left(r.mensaje, 120),
       '/solicitudes/' || s.id, r.creado_en
from public.respuestas r
join public.solicitudes s on s.id = r.solicitud_id
join public.tiendas t on t.id = r.tienda_id
where not exists (select 1 from public.notificaciones);
