-- =====================================================================
-- 0019 · Cuenta y ajustes: seguridad, recuperación de contraseña,
-- preferencias de notificaciones, "Abrir mi comercio" y eliminar la cuenta.
--
-- Todo lo que toca auth.users (correo, contraseña, borrado) va en funciones
-- SECURITY DEFINER que solo ejecuta service_role: la app las llama después de
-- verificar la sesión en el servidor. En Supabase, el equivalente es Supabase Auth
-- (updateUser, resetPasswordForEmail, admin.deleteUser).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Metadato de seguridad: cuándo se cambió la contraseña por última vez
-- ---------------------------------------------------------------------
alter table public.perfiles add column if not exists password_cambiada_en timestamptz;

-- Correo y fecha de la cuenta (solo lectura, para la cabecera de "Cuenta y ajustes")
create or replace function public.correo_de(p_usuario uuid)
returns text
language sql stable security definer set search_path = public, auth as $$
  select email from auth.users where id = p_usuario
$$;

-- Hash actual, para comprobar la contraseña antes de un cambio sensible
create or replace function public.hash_de(p_usuario uuid)
returns text
language sql stable security definer set search_path = public, auth as $$
  select encrypted_password::text from auth.users where id = p_usuario
$$;

create or replace function public.cambiar_password(p_usuario uuid, p_hash text)
returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  update auth.users set encrypted_password = p_hash, updated_at = now() where id = p_usuario;
  update public.perfiles set password_cambiada_en = now() where id = p_usuario;
end $$;

-- ---------------------------------------------------------------------
-- 2. Recuperación de contraseña: enlace de un solo uso, vence en 30 minutos.
-- Se guarda solo el hash (sha256) del token: una fuga de la tabla no permite usarlos.
-- ---------------------------------------------------------------------
create table if not exists public.recuperaciones_password (
  id         bigint generated always as identity primary key,
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  token_hash text not null unique,
  expira_en  timestamptz not null,
  usado_en   timestamptz,
  creado_en  timestamptz not null default now()
);
create index if not exists recuperaciones_usuario_idx on public.recuperaciones_password (usuario_id);
alter table public.recuperaciones_password enable row level security;
-- Sin políticas: ni anon ni authenticated la leen. Solo las funciones de abajo.
revoke all on public.recuperaciones_password from anon, authenticated;

/** Crea un enlace para el correo dado. Devuelve el nombre (para el saludo) o null si no hay cuenta. */
create or replace function public.crear_recuperacion(p_email text, p_token_hash text)
returns text
language plpgsql security definer set search_path = public, auth as $$
declare
  v_id uuid;
  v_nombre text;
begin
  select u.id, p.nombre into v_id, v_nombre
  from auth.users u join public.perfiles p on p.id = u.id
  where u.email = lower(trim(p_email)) and p.suspendido_en is null;
  if v_id is null then
    return null;
  end if;
  -- Un enlace vigente por cuenta: pedir otro invalida los anteriores
  delete from public.recuperaciones_password where usuario_id = v_id and usado_en is null;
  insert into public.recuperaciones_password (usuario_id, token_hash, expira_en)
  values (v_id, p_token_hash, now() + interval '30 minutes');
  return v_nombre;
end $$;

/** ¿El enlace sigue sirviendo? (para mostrar el formulario o el aviso de vencido) */
create or replace function public.recuperacion_vigente(p_token_hash text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.recuperaciones_password
    where token_hash = p_token_hash and usado_en is null and expira_en > now()
  )
$$;

/** Usa el enlace: cambia la contraseña y lo marca como usado. Devuelve false si venció o ya se usó. */
create or replace function public.usar_recuperacion(p_token_hash text, p_hash text)
returns boolean
language plpgsql security definer set search_path = public, auth as $$
declare
  v_usuario uuid;
begin
  update public.recuperaciones_password set usado_en = now()
  where token_hash = p_token_hash and usado_en is null and expira_en > now()
  returning usuario_id into v_usuario;
  if v_usuario is null then
    return false;
  end if;
  perform public.cambiar_password(v_usuario, p_hash);
  return true;
end $$;

-- ---------------------------------------------------------------------
-- 3. Preferencias de notificaciones: tipos que el usuario silenció.
-- Cada tipo pertenece a un perfil (comprador o Negocios), así que la preferencia
-- es por perfil. Moderación y reportes no se pueden silenciar.
-- ---------------------------------------------------------------------
create table if not exists public.notificaciones_silenciadas (
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  tipo       text not null check (tipo in ('respuesta_nueva', 'respuesta_actualizada', 'tienda_novedad',
                                           'valoracion_respondida', 'solicitud_nueva', 'solicitud_cerrada',
                                           'valoracion_nueva')),
  creado_en  timestamptz not null default now(),
  primary key (usuario_id, tipo)
);
alter table public.notificaciones_silenciadas enable row level security;
drop policy if exists silenciadas_propias on public.notificaciones_silenciadas;
create policy silenciadas_propias on public.notificaciones_silenciadas for all
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
grant select, insert, delete on public.notificaciones_silenciadas to authenticated;

-- Un solo punto de control: cualquier función que inserte un aviso respeta la preferencia.
create or replace function public.respetar_silenciadas() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.notificaciones_silenciadas s
             where s.usuario_id = new.usuario_id and s.tipo = new.tipo) then
    return null; -- se descarta en silencio
  end if;
  return new;
end $$;
revoke execute on function public.respetar_silenciadas() from public, anon, authenticated;

drop trigger if exists notificaciones_silenciadas_filtro on public.notificaciones;
create trigger notificaciones_silenciadas_filtro before insert on public.notificaciones
  for each row execute function public.respetar_silenciadas();

-- ---------------------------------------------------------------------
-- 4. "Abrir mi comercio": un comprador pasa a tener también el perfil de Negocios,
-- con la misma cuenta. Solo de consumidor a comerciante; queda en la bitácora.
-- ---------------------------------------------------------------------
create or replace function public.abrir_mi_comercio()
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_rol public.rol_usuario;
  v_nombre text;
  v_suspendida timestamptz;
begin
  select rol, nombre, suspendido_en into v_rol, v_nombre, v_suspendida
  from public.perfiles where id = auth.uid() for update;
  if not found then
    raise exception 'NO_EXISTE: la cuenta no existe' using errcode = 'no_data_found';
  end if;
  if v_suspendida is not null then
    raise exception 'SUSPENDIDA: la cuenta está suspendida' using errcode = 'insufficient_privilege';
  end if;
  if v_rol <> 'consumidor' then
    return false; -- ya es comerciante (o administrador): nada que hacer
  end if;
  update public.perfiles set rol = 'comerciante' where id = auth.uid();
  insert into public.bitacora_admin (admin_id, accion, objetivo_tipo, objetivo_id, objetivo_nombre, motivo, detalle)
  values (null, 'abrir_comercio', 'usuario', auth.uid()::text, v_nombre, 'Solicitado por el propio usuario',
          jsonb_build_object('antes', 'consumidor', 'despues', 'comerciante'));
  return true;
end $$;
revoke all on function public.abrir_mi_comercio() from public, anon;
grant execute on function public.abrir_mi_comercio() to authenticated;

-- ---------------------------------------------------------------------
-- 5. Eliminar la cuenta (derecho de cancelación, Ley 29733).
-- Borra auth.users: en cascada se van el perfil, sus comercios y productos,
-- pedidos, guardados, seguidos, valoraciones y notificaciones.
-- Los administradores no se eliminan desde aquí (la plataforma necesita al menos uno).
-- ---------------------------------------------------------------------
create or replace function public.eliminar_cuenta(p_usuario uuid)
returns boolean
language plpgsql security definer set search_path = public, auth as $$
declare
  v_rol public.rol_usuario;
  v_nombre text;
begin
  select rol, nombre into v_rol, v_nombre from public.perfiles where id = p_usuario;
  if not found then
    return false;
  end if;
  if v_rol = 'administrador' then
    raise exception 'ES_ADMIN: una cuenta de administrador no se elimina desde la app' using errcode = 'check_violation';
  end if;
  insert into public.bitacora_admin (admin_id, accion, objetivo_tipo, objetivo_id, objetivo_nombre, motivo, detalle)
  values (null, 'eliminar_cuenta', 'usuario', p_usuario::text, v_nombre, 'Solicitado por el propio usuario',
          jsonb_build_object('rol', v_rol));
  delete from auth.users where id = p_usuario;
  return true;
end $$;


-- ---------------------------------------------------------------------
-- Permisos: solo el servidor (service_role) usa las funciones de cuenta
-- ---------------------------------------------------------------------
revoke all on function public.correo_de(uuid) from public, anon, authenticated;
revoke all on function public.hash_de(uuid) from public, anon, authenticated;
revoke all on function public.cambiar_password(uuid, text) from public, anon, authenticated;
revoke all on function public.crear_recuperacion(text, text) from public, anon, authenticated;
revoke all on function public.recuperacion_vigente(text) from public, anon, authenticated;
revoke all on function public.usar_recuperacion(text, text) from public, anon, authenticated;
revoke all on function public.eliminar_cuenta(uuid) from public, anon, authenticated;
grant execute on function public.correo_de(uuid) to service_role;
grant execute on function public.hash_de(uuid) to service_role;
grant execute on function public.cambiar_password(uuid, text) to service_role;
grant execute on function public.crear_recuperacion(text, text) to service_role;
grant execute on function public.recuperacion_vigente(text) to service_role;
grant execute on function public.usar_recuperacion(text, text) to service_role;
grant execute on function public.eliminar_cuenta(uuid) to service_role;
