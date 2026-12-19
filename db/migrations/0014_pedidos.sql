-- =====================================================================
-- 0014 · Pedidos (antes "solicitudes" en la interfaz; el esquema conserva el nombre)
--   1. El autor de un pedido no se puede leer desde la API pública.
--   2. Resumen público de respuestas (comercio, disponibilidad, producto) y precio público opcional.
--   3. "Yo también lo busco": interesados que reciben avisos.
--   4. "No lo tenía": marcas sobre respuestas incorrectas.
--   5. Contacto opcional del comprador, visible solo para los comercios que respondieron.
--   6. Estadísticas públicas y enlaces de avisos con las rutas nuevas.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 5 (columna primero: la lista de permisos de abajo la excluye)
alter table public.solicitudes
  add column if not exists contacto_whatsapp text
    constraint solicitudes_contacto_formato check (contacto_whatsapp is null or contacto_whatsapp ~ '^51[0-9]{9}$');

-- ---------------------------------------------------------------------
-- 1. Lectura por columnas: todas menos autor y contacto_whatsapp.
-- Las columnas nuevas deben agregarse aquí de forma explícita.
revoke select on public.solicitudes from anon, authenticated;
grant select (id, nombre, caracteristicas, foto_url, categoria_id, zona_id, estado,
              creado_en, actualizado_en, expira_en, oculto_en, oculto_motivo)
  on public.solicitudes to anon, authenticated;

create or replace function public.es_mi_solicitud(p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.solicitudes s where s.id = p_id and s.autor = auth.uid())
$$;
grant execute on function public.es_mi_solicitud(uuid) to anon, authenticated, service_role;

-- Solo el administrador obtiene el autor (moderación).
create or replace function public.autor_de_solicitud(p_id uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select s.autor from public.solicitudes s where s.id = p_id and public.es_admin()
$$;
grant execute on function public.autor_de_solicitud(uuid) to authenticated, service_role;

-- La política de respuestas consultaba solicitudes.autor: ahora usa la función.
drop policy if exists respuestas_lectura on public.respuestas;
create policy respuestas_lectura on public.respuestas for select using (
  public.es_mi_tienda(tienda_id)
  or (oculto_en is null and public.tienda_visible(tienda_id) and public.es_mi_solicitud(solicitud_id))
  or (select public.es_admin())
);

-- ---------------------------------------------------------------------
-- 2. Precio público (opt-in del comercio) y resumen público
alter table public.respuestas
  add column if not exists precio_publico boolean not null default false;

-- 4. Marcas "No lo tenía" (autor o interesados)
create table if not exists public.respuestas_no_tenia (
  respuesta_id uuid not null references public.respuestas(id) on delete cascade,
  usuario_id   uuid not null references public.perfiles(id) on delete cascade,
  creado_en    timestamptz not null default now(),
  primary key (respuesta_id, usuario_id)
);

-- 3. Interesados
create table if not exists public.interesados_solicitud (
  solicitud_id uuid not null references public.solicitudes(id) on delete cascade,
  usuario_id   uuid not null references public.perfiles(id) on delete cascade,
  creado_en    timestamptz not null default now(),
  primary key (solicitud_id, usuario_id)
);
create index if not exists interesados_usuario_idx on public.interesados_solicitud (usuario_id);

create or replace function public.contar_interesados(p_solicitud uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.interesados_solicitud where solicitud_id = p_solicitud
$$;
grant execute on function public.contar_interesados(uuid) to anon, authenticated, service_role;

create or replace function public.soy_interesado(p_solicitud uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.interesados_solicitud where solicitud_id = p_solicitud and usuario_id = auth.uid())
$$;
grant execute on function public.soy_interesado(uuid) to anon, authenticated, service_role;

alter table public.interesados_solicitud enable row level security;
grant select, insert, delete on public.interesados_solicitud to authenticated, service_role;
drop policy if exists interesados_propios on public.interesados_solicitud;
create policy interesados_propios on public.interesados_solicitud for select using (usuario_id = auth.uid());
drop policy if exists interesados_insertar on public.interesados_solicitud;
create policy interesados_insertar on public.interesados_solicitud for insert with check (
  usuario_id = auth.uid() and (select public.cuenta_activa()) and not public.es_mi_solicitud(solicitud_id)
  and exists (select 1 from public.solicitudes s where s.id = solicitud_id and s.oculto_en is null)
);
drop policy if exists interesados_eliminar on public.interesados_solicitud;
create policy interesados_eliminar on public.interesados_solicitud for delete using (usuario_id = auth.uid());

-- Quién puede marcar "No lo tenía": el autor del pedido o un interesado
create or replace function public.puede_marcar_respuesta(p_respuesta uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.respuestas r
    where r.id = p_respuesta
      and (public.es_mi_solicitud(r.solicitud_id) or public.soy_interesado(r.solicitud_id))
  )
$$;
grant execute on function public.puede_marcar_respuesta(uuid) to authenticated, service_role;

alter table public.respuestas_no_tenia enable row level security;
grant select, insert, delete on public.respuestas_no_tenia to authenticated, service_role;
drop policy if exists no_tenia_propias on public.respuestas_no_tenia;
create policy no_tenia_propias on public.respuestas_no_tenia for select using (usuario_id = auth.uid() or (select public.es_admin()));
drop policy if exists no_tenia_insertar on public.respuestas_no_tenia;
create policy no_tenia_insertar on public.respuestas_no_tenia for insert
  with check (usuario_id = auth.uid() and (select public.cuenta_activa()) and public.puede_marcar_respuesta(respuesta_id));
drop policy if exists no_tenia_eliminar on public.respuestas_no_tenia;
create policy no_tenia_eliminar on public.respuestas_no_tenia for delete using (usuario_id = auth.uid());

-- Resumen público: nunca el mensaje; el precio solo si el comercio lo permitió.
create or replace function public.resumen_respuestas(p_solicitud uuid)
returns table (
  id uuid, tienda_id uuid, tienda text, tienda_slug text, tienda_whatsapp text, zona text,
  disponibilidad public.disponibilidad, producto_id uuid, producto text, precio numeric,
  creado_en timestamptz, no_tenia int, marcada_por_mi boolean
)
language sql stable security definer set search_path = public as $$
  select r.id, t.id, t.nombre, t.slug, t.whatsapp, z.nombre, r.disponibilidad,
         case when p.activo then p.id end, case when p.activo then p.nombre end,
         case when r.precio_publico then r.precio end,
         r.creado_en,
         (select count(*)::int from public.respuestas_no_tenia n where n.respuesta_id = r.id),
         exists (select 1 from public.respuestas_no_tenia n where n.respuesta_id = r.id and n.usuario_id = auth.uid())
  from public.respuestas r
  join public.solicitudes s on s.id = r.solicitud_id and s.oculto_en is null
  join public.tiendas t on t.id = r.tienda_id and t.suspendida_en is null
  left join public.zonas z on z.id = t.zona_id
  left join public.productos p on p.id = r.producto_id
  where r.solicitud_id = p_solicitud and r.oculto_en is null
  order by 12, (r.disponibilidad = 'disponible') desc, r.creado_en
$$;
grant execute on function public.resumen_respuestas(uuid) to anon, authenticated, service_role;

-- Aviso a los interesados cuando llega una respuesta nueva (sin mensaje ni precio privado).
create or replace function public.notificar_interesados() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, enlace)
  select i.usuario_id, 'respuesta_nueva',
         t.nombre || ' respondió a un pedido que sigues: «' || s.nombre || '»',
         case new.disponibilidad when 'disponible' then 'Dice que lo tiene disponible.' else 'Dice que puede conseguirlo (por confirmar).' end,
         '/pedidos/' || s.id
  from public.interesados_solicitud i
  join public.solicitudes s on s.id = new.solicitud_id
  join public.tiendas t on t.id = new.tienda_id
  where i.solicitud_id = new.solicitud_id and i.usuario_id <> t.propietario;
  return new;
end $$;
drop trigger if exists respuestas_notificar_interesados on public.respuestas;
create trigger respuestas_notificar_interesados
  after insert on public.respuestas
  for each row execute function public.notificar_interesados();

-- ---------------------------------------------------------------------
-- 5. Contacto del comprador: lo ve el autor y los comercios que respondieron.
create or replace function public.contacto_de_solicitud(p_solicitud uuid) returns text
language sql stable security definer set search_path = public as $$
  select s.contacto_whatsapp from public.solicitudes s
  where s.id = p_solicitud
    and (s.autor = auth.uid()
         or exists (select 1 from public.respuestas r where r.solicitud_id = s.id and public.es_mi_tienda(r.tienda_id)))
$$;
grant execute on function public.contacto_de_solicitud(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- 6. Estadísticas públicas de la sección Pedidos
create or replace function public.estadisticas_pedidos() returns jsonb
language sql stable security definer set search_path = public as $$
  with recientes as (
    select s.id, exists (
      select 1 from public.respuestas r where r.solicitud_id = s.id and r.oculto_en is null and public.tienda_visible(r.tienda_id)
    ) as respondido
    from public.solicitudes s
    where s.oculto_en is null and s.creado_en > now() - interval '30 days'
  )
  select jsonb_build_object(
    'abiertos', (select count(*) from public.solicitudes where estado = 'abierta' and oculto_en is null),
    'semana', (select count(*) from public.solicitudes where oculto_en is null and creado_en > now() - interval '7 days'),
    'pct_respondidos', coalesce((select round(100.0 * count(*) filter (where respondido) / nullif(count(*), 0)) from recientes), 0)
  )
$$;
grant execute on function public.estadisticas_pedidos() to anon, authenticated, service_role;

-- Avisos: enlaces con las rutas nuevas (los antiguos también redirigen).
create or replace function public.normalizar_enlace_notificacion() returns trigger
language plpgsql as $$
begin
  new.enlace := regexp_replace(regexp_replace(new.enlace, '^/solicitudes(?=/|$)', '/pedidos'), '^/tiendas(?=/|$)', '/comercios');
  return new;
end $$;
drop trigger if exists notificaciones_normalizar_enlace on public.notificaciones;
create trigger notificaciones_normalizar_enlace
  before insert on public.notificaciones
  for each row execute function public.normalizar_enlace_notificacion();

update public.notificaciones
set enlace = regexp_replace(regexp_replace(enlace, '^/solicitudes(?=/|$)', '/pedidos'), '^/tiendas(?=/|$)', '/comercios')
where enlace ~ '^/(solicitudes|tiendas)(/|$)';
