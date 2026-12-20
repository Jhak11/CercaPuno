-- =====================================================================
-- 0018 · Planes: varios comercios por cuenta y límite de productos
--
-- Plan «Básico» (el único por ahora): hasta 2 comercios por cuenta y hasta
-- 20 productos por comercio, contando también los ocultos. Los límites viven
-- en la tabla «planes» para poder ofrecer planes con más capacidad en el futuro
-- sin tocar el código: bastará con asignar otro plan en «suscripciones».
-- =====================================================================

create table if not exists public.planes (
  id text primary key,
  nombre text not null,
  descripcion text,
  max_comercios smallint not null check (max_comercios between 1 and 50),
  max_productos smallint not null check (max_productos between 1 and 5000),
  disponible boolean not null default true,
  orden smallint not null default 0
);

insert into public.planes (id, nombre, descripcion, max_comercios, max_productos, orden)
values ('basico', 'Básico', 'Gratis. Para empezar a mostrar tu catálogo en CercaPuno.', 2, 20, 1)
on conflict (id) do update set max_comercios = excluded.max_comercios, max_productos = excluded.max_productos;

alter table public.planes enable row level security;
drop policy if exists planes_lectura on public.planes;
create policy planes_lectura on public.planes for select using (true);
grant select on public.planes to anon, authenticated;

-- Sin fila = plan «basico». Solo el servicio (o un administrador, a futuro) asigna planes.
create table if not exists public.suscripciones (
  usuario_id uuid primary key references public.perfiles(id) on delete cascade,
  plan_id text not null references public.planes(id),
  desde timestamptz not null default now()
);
alter table public.suscripciones enable row level security;
drop policy if exists suscripciones_propia on public.suscripciones;
create policy suscripciones_propia on public.suscripciones for select
  using (usuario_id = auth.uid() or (select public.es_admin()));
grant select on public.suscripciones to authenticated;

create or replace function public.plan_de(p_usuario uuid)
returns table (plan_id text, nombre text, max_comercios smallint, max_productos smallint)
language sql stable security definer set search_path = public as $$
  select pl.id, pl.nombre, pl.max_comercios, pl.max_productos
  from public.planes pl
  where pl.id = coalesce((select s.plan_id from public.suscripciones s where s.usuario_id = p_usuario), 'basico')
$$;
revoke all on function public.plan_de(uuid) from public;
grant execute on function public.plan_de(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Varios comercios por cuenta
-- ---------------------------------------------------------------------
alter table public.tiendas drop constraint if exists tiendas_propietario_key;
create index if not exists tiendas_propietario_idx on public.tiendas (propietario);

create or replace function public.limitar_comercios() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_max int;
  v_n   int;
begin
  if tg_op = 'INSERT' or new.propietario <> old.propietario then
    select max_comercios into v_max from public.plan_de(new.propietario);
    select count(*) into v_n from public.tiendas where propietario = new.propietario and id <> new.id;
    if v_n >= v_max then
      raise exception 'LIMITE_COMERCIOS: tu plan permite % comercios por cuenta', v_max using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists tiendas_limite on public.tiendas;
create trigger tiendas_limite before insert or update of propietario on public.tiendas
  for each row execute function public.limitar_comercios();

-- ---------------------------------------------------------------------
-- Límite de productos: ahora cuentan todos (publicados y ocultos)
-- ---------------------------------------------------------------------
create or replace function public.limitar_productos_publicados() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_max int;
  v_n   int;
begin
  if tg_op = 'INSERT' or new.tienda_id <> old.tienda_id then
    select pl.max_productos into v_max
    from public.tiendas t, lateral public.plan_de(t.propietario) pl where t.id = new.tienda_id;
    select count(*) into v_n from public.productos where tienda_id = new.tienda_id and id <> new.id;
    if v_n >= coalesce(v_max, 20) then
      raise exception 'LIMITE_PRODUCTOS: el comercio ya tiene % productos', coalesce(v_max, 20)
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists productos_limite on public.productos;
create trigger productos_limite before insert or update of tienda_id on public.productos
  for each row execute function public.limitar_productos_publicados();

-- ---------------------------------------------------------------------
-- Administración: funciones que asumían un solo comercio por cuenta
-- ---------------------------------------------------------------------
create or replace function public.admin_suspender_usuario(
  p_usuario uuid, p_suspender boolean, p_motivo text, p_incluir_tienda boolean default true
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_motivo text;
  v_nombre text;
  v_rol    public.rol_usuario;
  v_n      int;
  v_tienda uuid;
begin
  perform public.admin_exigir();
  v_motivo := public.admin_motivo(p_motivo);
  if p_usuario = auth.uid() then
    raise exception 'ACCION_SOBRE_SI_MISMO: no puedes suspender tu propia cuenta' using errcode = 'check_violation';
  end if;
  select nombre, rol into v_nombre, v_rol from public.perfiles where id = p_usuario for update;
  if not found then
    raise exception 'NO_EXISTE: el usuario no existe' using errcode = 'no_data_found';
  end if;
  if p_suspender and v_rol = 'administrador' and (select count(*) from public.perfiles
       where rol = 'administrador' and suspendido_en is null and id <> p_usuario) = 0 then
    raise exception 'ULTIMO_ADMIN: la plataforma necesita al menos un administrador' using errcode = 'check_violation';
  end if;

  update public.perfiles
     set suspendido_en = case when p_suspender then now() end,
         suspendido_motivo = case when p_suspender then v_motivo end
   where id = p_usuario and (suspendido_en is null) = p_suspender;
  get diagnostics v_n = row_count;
  if v_n = 0 then
    return false;
  end if;
  perform public.admin_registrar(case when p_suspender then 'suspender_usuario' else 'reactivar_usuario' end,
    'usuario', p_usuario::text, v_nombre, v_motivo);
  if not p_suspender then
    perform public.admin_notificar(p_usuario, 'moderacion', 'Reactivamos tu cuenta',
      'Ya puedes volver a publicar en CercaPuno.', '/cuenta/perfil');
  end if;

  if p_incluir_tienda then
    -- Todos sus comercios (una cuenta puede tener varios)
    for v_tienda in select id from public.tiendas where propietario = p_usuario loop
      perform public.admin_moderar('tienda', v_tienda, p_suspender, v_motivo);
    end loop;
  end if;
  return true;
end $$;

-- Lista y detalle de usuarios (el correo vive en auth.users: solo por esta función).
create or replace function public.admin_listar_usuarios(
  p_q text default null, p_rol public.rol_usuario default null, p_estado text default null,
  p_id uuid default null, p_limite int default 20, p_offset int default 0
) returns table (
  id uuid, nombre text, email text, rol public.rol_usuario, telefono text, creado_en timestamptz,
  suspendido_en timestamptz, suspendido_motivo text,
  tienda_id uuid, tienda_nombre text, tienda_slug text, tienda_suspendida boolean,
  solicitudes int, reportes_hechos int, reportes_recibidos int, total bigint
)
language plpgsql stable security definer set search_path = public, auth, extensions as $$
#variable_conflict use_column
begin
  perform public.admin_exigir();
  return query
  with base as (
    select p.id, p.nombre, u.email::text as email, p.rol, p.telefono, p.creado_en, p.suspendido_en, p.suspendido_motivo,
           t.id as tienda_id, t.nombre as tienda_nombre, t.slug as tienda_slug, (t.suspendida_en is not null) as tienda_suspendida
    from public.perfiles p
    join auth.users u on u.id = p.id
    -- Varios comercios por cuenta: se muestra el primero (el detalle del usuario los lista todos)
    left join lateral (
      select t2.* from public.tiendas t2 where t2.propietario = p.id order by t2.creado_en limit 1
    ) t on true
    where (p_id is null or p.id = p_id)
      and (p_rol is null or p.rol = p_rol)
      and (p_estado is null or (p_estado = 'suspendida') = (p.suspendido_en is not null))
      and (nullif(btrim(p_q), '') is null
           or public.f_unaccent(lower(p.nombre)) like '%' || public.f_unaccent(lower(btrim(p_q))) || '%'
           or u.email ilike '%' || btrim(p_q) || '%'
           or public.f_unaccent(lower(coalesce(t.nombre, ''))) like '%' || public.f_unaccent(lower(btrim(p_q))) || '%')
  )
  select b.id, b.nombre, b.email, b.rol, b.telefono, b.creado_en, b.suspendido_en, b.suspendido_motivo,
         b.tienda_id, b.tienda_nombre, b.tienda_slug, b.tienda_suspendida,
         (select count(*)::int from public.solicitudes s where s.autor = b.id),
         (select count(*)::int from public.reportes r where r.autor = b.id),
         (select count(*)::int from public.reportes r
           where (r.tipo = 'solicitud' and r.objetivo_id in (select s.id from public.solicitudes s where s.autor = b.id))
              or (b.tienda_id is not null and (
                    (r.tipo = 'tienda' and r.objetivo_id = b.tienda_id)
                 or (r.tipo = 'producto' and r.objetivo_id in (select pr.id from public.productos pr where pr.tienda_id = b.tienda_id))
                 or (r.tipo = 'respuesta' and r.objetivo_id in (select re.id from public.respuestas re where re.tienda_id = b.tienda_id))))),
         count(*) over ()
  from base b
  order by b.suspendido_en desc nulls last, b.creado_en desc
  limit greatest(1, least(p_limite, 100)) offset greatest(0, p_offset);
end $$;
