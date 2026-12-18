-- 0007 · "Mis tiendas": tiendas favoritas del comprador + avisos de novedades
-- Reconocer en vez de recordar: la tienda de confianza queda a un toque.

create table if not exists public.tiendas_favoritas (
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  tienda_id  uuid not null references public.tiendas(id) on delete cascade,
  notificar  boolean not null default true,  -- "Avisarme novedades" (por tienda)
  creado_en  timestamptz not null default now(),
  primary key (usuario_id, tienda_id)
);
create index if not exists tiendas_favoritas_tienda_idx on public.tiendas_favoritas (tienda_id) where notificar;

alter table public.tiendas_favoritas enable row level security;
grant select, insert, update, delete on public.tiendas_favoritas to authenticated, service_role;

drop policy if exists favoritas_propias on public.tiendas_favoritas;
create policy favoritas_propias on public.tiendas_favoritas for all
  using (usuario_id = auth.uid())
  with check (usuario_id = auth.uid() and not public.es_mi_tienda(tienda_id));

-- El comerciante solo ve cuántas personas guardaron su tienda (nunca quiénes).
create or replace function public.seguidores_de_tienda(p_tienda uuid) returns int
language sql stable security definer set search_path = public as $$
  select case when public.es_mi_tienda(p_tienda)
              then (select count(*)::int from public.tiendas_favoritas where tienda_id = p_tienda)
              else null end
$$;
grant execute on function public.seguidores_de_tienda(uuid) to authenticated, service_role;

-- ---------- Avisos de novedades ----------
alter table public.notificaciones drop constraint if exists notificaciones_tipo_check;
alter table public.notificaciones add constraint notificaciones_tipo_check
  check (tipo in ('respuesta_nueva', 'respuesta_actualizada', 'solicitud_nueva', 'solicitud_cerrada', 'valoracion_nueva', 'tienda_novedad'));

-- Para agrupar avisos de una misma tienda
alter table public.notificaciones add column if not exists tienda_id uuid references public.tiendas(id) on delete cascade;

create or replace function public.notificar_novedad_tienda() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  t record;
  titulo_nuevo text;
begin
  if not new.activo then
    return new;
  end if;
  if tg_op = 'INSERT' then
    null;
  elsif not old.activo then
    null;  -- volvió a publicarse
  elsif old.disponibilidad = 'agotado' and new.disponibilidad <> 'agotado' then
    null;  -- volvió a tener stock
  else
    return new;
  end if;

  select id, nombre, slug, propietario into t from public.tiendas where id = new.tienda_id;
  titulo_nuevo := case
    when tg_op = 'UPDATE' and old.disponibilidad = 'agotado' and new.disponibilidad <> 'agotado'
      then '«' || new.nombre || '» volvió a estar disponible en ' || t.nombre
    else t.nombre || ' publicó «' || new.nombre || '»'
  end;

  -- Agrupar: si el seguidor tiene un aviso sin leer de esta tienda en las últimas 12 h, se actualiza
  update public.notificaciones n
     set titulo = t.nombre || ' tiene novedades',
         cuerpo = 'Lo último: ' || new.nombre || ' · ' || public.f_precio_texto(new.precio),
         enlace = '/tiendas/' || t.slug || '#catalogo',
         creado_en = now()
   where n.tipo = 'tienda_novedad' and n.tienda_id = t.id and not n.leida
     and n.creado_en > now() - interval '12 hours'
     and n.usuario_id in (select usuario_id from public.tiendas_favoritas where tienda_id = t.id and notificar);

  insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, enlace, tienda_id)
  select f.usuario_id, 'tienda_novedad', titulo_nuevo,
         public.f_precio_texto(new.precio) || ' · ' || case new.disponibilidad when 'disponible' then 'Disponible' when 'por_confirmar' then 'Por confirmar' else 'Agotado' end,
         '/producto/' || new.id, t.id
  from public.tiendas_favoritas f
  where f.tienda_id = t.id and f.notificar and f.usuario_id <> t.propietario
    and not exists (
      select 1 from public.notificaciones n
      where n.usuario_id = f.usuario_id and n.tipo = 'tienda_novedad' and n.tienda_id = t.id
        and not n.leida and n.creado_en > now() - interval '12 hours'
    );
  return new;
end $$;

drop trigger if exists productos_notificar_novedad on public.productos;
create trigger productos_notificar_novedad
  after insert or update of activo, disponibilidad on public.productos
  for each row execute function public.notificar_novedad_tienda();
