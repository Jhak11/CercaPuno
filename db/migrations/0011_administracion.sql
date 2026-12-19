-- =====================================================================
-- 0011 · CercaPuno Admin: moderación, reportes, bitácora y taxonomía
--   * El administrador NO se salta RLS: lee lo que las políticas le
--     permiten (es_admin()) y escribe solo mediante funciones admin_*
--     que verifican el rol y dejan constancia en la bitácora.
--   * Nada se borra: el contenido se "oculta" y se puede "restaurar".
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Cerrar la escalada de privilegios en el registro
-- El rol venía de raw_user_meta_data: cualquiera podía registrarse como
-- administrador. Ahora solo se aceptan consumidor y comerciante.
-- ---------------------------------------------------------------------
create or replace function public.crear_perfil_desde_auth() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre, rol)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data ->> 'rol' = 'comerciante' then 'comerciante'::public.rol_usuario
         else 'consumidor'::public.rol_usuario end
  );
  return new;
end $$;
revoke execute on function public.crear_perfil_desde_auth() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. Columnas de moderación
-- ---------------------------------------------------------------------
alter table public.perfiles
  add column if not exists suspendido_en     timestamptz,
  add column if not exists suspendido_motivo text;

alter table public.tiendas
  add column if not exists suspendida_en     timestamptz,
  add column if not exists suspendida_motivo text;

alter table public.productos
  add column if not exists oculto_en     timestamptz,
  add column if not exists oculto_motivo text;

alter table public.solicitudes
  add column if not exists oculto_en     timestamptz,
  add column if not exists oculto_motivo text;

alter table public.respuestas
  add column if not exists oculto_en     timestamptz,
  add column if not exists oculto_motivo text;

-- ---------------------------------------------------------------------
-- 3. Funciones auxiliares
-- ---------------------------------------------------------------------
create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.perfiles p
    where p.id = auth.uid() and p.rol = 'administrador' and p.suspendido_en is null
  )
$$;

-- La cuenta del usuario actual no está suspendida.
create or replace function public.cuenta_activa() returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.perfiles p where p.id = auth.uid() and p.suspendido_en is not null)
$$;

create or replace function public.tienda_visible(p_tienda uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tiendas t where t.id = p_tienda and t.suspendida_en is null)
$$;

grant execute on function public.es_admin(), public.cuenta_activa(), public.tienda_visible(uuid)
  to anon, authenticated, service_role;

-- La marca "Actualizado hace X" refleja cambios del comercio, no de la moderación
-- ni de una fusión de taxonomía: estas funciones activan cercapuno.sin_tocar.
create or replace function public.tocar_actualizado() returns trigger
language plpgsql set search_path = public, extensions as $$
begin
  if coalesce(current_setting('cercapuno.sin_tocar', true), '') = 'on' then
    return new;
  end if;
  new.actualizado_en := now();
  return new;
end $$;
revoke execute on function public.tocar_actualizado() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Protecciones: solo las funciones admin_* cambian rol, suspensión u ocultamiento
-- (current_user es "authenticated"/"anon" cuando escribe la app o PostgREST;
--  dentro de una función SECURITY DEFINER es el dueño, postgres).
-- ---------------------------------------------------------------------
create or replace function public.proteger_perfil() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon')
     and (new.rol is distinct from old.rol
          or new.suspendido_en is distinct from old.suspendido_en
          or new.suspendido_motivo is distinct from old.suspendido_motivo) then
    raise exception 'CAMPO_PROTEGIDO: el rol y la suspensión solo los cambia un administrador'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;

drop trigger if exists perfiles_proteger on public.perfiles;
create trigger perfiles_proteger before update on public.perfiles
  for each row execute function public.proteger_perfil();

create or replace function public.proteger_moderacion() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if tg_table_name = 'tiendas' then
    if tg_op = 'INSERT' then
      new.suspendida_en := null;
      new.suspendida_motivo := null;
    elsif new.suspendida_en is distinct from old.suspendida_en
       or new.suspendida_motivo is distinct from old.suspendida_motivo then
      raise exception 'CAMPO_PROTEGIDO: solo un administrador suspende o reactiva tiendas'
        using errcode = 'insufficient_privilege';
    end if;
  else
    if tg_op = 'INSERT' then
      new.oculto_en := null;
      new.oculto_motivo := null;
    elsif new.oculto_en is distinct from old.oculto_en
       or new.oculto_motivo is distinct from old.oculto_motivo then
      raise exception 'CAMPO_PROTEGIDO: solo un administrador oculta o restaura contenido'
        using errcode = 'insufficient_privilege';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists tiendas_proteger_moderacion on public.tiendas;
create trigger tiendas_proteger_moderacion before insert or update on public.tiendas
  for each row execute function public.proteger_moderacion();
drop trigger if exists productos_proteger_moderacion on public.productos;
create trigger productos_proteger_moderacion before insert or update on public.productos
  for each row execute function public.proteger_moderacion();
drop trigger if exists solicitudes_proteger_moderacion on public.solicitudes;
create trigger solicitudes_proteger_moderacion before insert or update on public.solicitudes
  for each row execute function public.proteger_moderacion();
drop trigger if exists respuestas_proteger_moderacion on public.respuestas;
create trigger respuestas_proteger_moderacion before insert or update on public.respuestas
  for each row execute function public.proteger_moderacion();

revoke execute on function public.proteger_perfil(), public.proteger_moderacion() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Políticas RLS: lo oculto no se ve en público; el dueño y el admin sí
-- ((select f()) se evalúa una sola vez por consulta)
-- ---------------------------------------------------------------------
drop policy if exists perfiles_admin_select on public.perfiles;
create policy perfiles_admin_select on public.perfiles for select using ((select public.es_admin()));

drop policy if exists tiendas_lectura on public.tiendas;
create policy tiendas_lectura on public.tiendas for select
  using (suspendida_en is null or propietario = auth.uid() or (select public.es_admin()));
drop policy if exists tiendas_insertar on public.tiendas;
create policy tiendas_insertar on public.tiendas for insert
  with check (propietario = auth.uid() and public.es_comerciante() and (select public.cuenta_activa()));
drop policy if exists tiendas_actualizar on public.tiendas;
create policy tiendas_actualizar on public.tiendas for update
  using (propietario = auth.uid()) with check (propietario = auth.uid() and (select public.cuenta_activa()));

drop policy if exists productos_lectura on public.productos;
create policy productos_lectura on public.productos for select
  using ((activo and oculto_en is null and public.tienda_visible(tienda_id))
         or public.es_mi_tienda(tienda_id) or (select public.es_admin()));
drop policy if exists productos_insertar on public.productos;
create policy productos_insertar on public.productos for insert
  with check (public.es_mi_tienda(tienda_id) and (select public.cuenta_activa()));
drop policy if exists productos_actualizar on public.productos;
create policy productos_actualizar on public.productos for update
  using (public.es_mi_tienda(tienda_id)) with check (public.es_mi_tienda(tienda_id) and (select public.cuenta_activa()));

drop policy if exists solicitudes_lectura on public.solicitudes;
create policy solicitudes_lectura on public.solicitudes for select
  using (oculto_en is null or autor = auth.uid() or (select public.es_admin()));
drop policy if exists solicitudes_insertar on public.solicitudes;
create policy solicitudes_insertar on public.solicitudes for insert
  with check (autor = auth.uid() and (select public.cuenta_activa()));
drop policy if exists solicitudes_actualizar on public.solicitudes;
create policy solicitudes_actualizar on public.solicitudes for update
  using (autor = auth.uid()) with check (autor = auth.uid() and (select public.cuenta_activa()));

drop policy if exists respuestas_lectura on public.respuestas;
create policy respuestas_lectura on public.respuestas for select using (
  public.es_mi_tienda(tienda_id)
  or (oculto_en is null and public.tienda_visible(tienda_id)
      and exists (select 1 from public.solicitudes s where s.id = solicitud_id and s.autor = auth.uid()))
  or (select public.es_admin())
);
drop policy if exists respuestas_insertar on public.respuestas;
create policy respuestas_insertar on public.respuestas for insert with check (
  public.es_mi_tienda(tienda_id)
  and (select public.cuenta_activa())
  and public.tienda_visible(tienda_id)
  and exists (select 1 from public.solicitudes s
              where s.id = solicitud_id and s.estado = 'abierta' and s.expira_en > now() and s.oculto_en is null)
);
drop policy if exists respuestas_actualizar on public.respuestas;
create policy respuestas_actualizar on public.respuestas for update
  using (public.es_mi_tienda(tienda_id)) with check (public.es_mi_tienda(tienda_id) and (select public.cuenta_activa()));

-- El contador público de respuestas no cuenta las ocultas ni las de tiendas suspendidas.
create or replace function public.contar_respuestas(p_solicitud uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.respuestas r
  where r.solicitud_id = p_solicitud and r.oculto_en is null and public.tienda_visible(r.tienda_id)
$$;

-- ---------------------------------------------------------------------
-- 6. Ingreso: la cuenta suspendida no puede iniciar sesión
-- ---------------------------------------------------------------------
drop function if exists public.credenciales_de(text);
create function public.credenciales_de(p_email text)
returns table (id uuid, encrypted_password text, nombre text, rol public.rol_usuario, suspendido_en timestamptz)
language sql stable security definer set search_path = public, auth as $$
  select u.id, u.encrypted_password::text, p.nombre, p.rol, p.suspendido_en
  from auth.users u join public.perfiles p on p.id = u.id
  where u.email = lower(trim(p_email))
$$;
revoke all on function public.credenciales_de(text) from public, anon, authenticated;
grant execute on function public.credenciales_de(text) to service_role;

-- ---------------------------------------------------------------------
-- 7. Notificaciones de moderación
-- ---------------------------------------------------------------------
alter table public.notificaciones drop constraint if exists notificaciones_tipo_check;
alter table public.notificaciones add constraint notificaciones_tipo_check
  check (tipo in ('respuesta_nueva', 'respuesta_actualizada', 'solicitud_nueva', 'solicitud_cerrada',
                  'valoracion_nueva', 'tienda_novedad', 'moderacion', 'reporte_resuelto'));

-- ---------------------------------------------------------------------
-- 8. Reportes (los usuarios señalan contenido; el admin los resuelve)
-- ---------------------------------------------------------------------
do $$ begin
  create type public.tipo_objetivo  as enum ('producto', 'tienda', 'solicitud', 'respuesta');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.motivo_reporte as enum ('informacion_falsa', 'precio_enganoso', 'contenido_inapropiado', 'spam', 'posible_estafa', 'otro');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.estado_reporte as enum ('pendiente', 'resuelto', 'descartado');
exception when duplicate_object then null; end $$;

create table if not exists public.reportes (
  id           uuid primary key default gen_random_uuid(),
  autor        uuid not null references public.perfiles(id) on delete cascade,
  tipo         public.tipo_objetivo  not null,
  objetivo_id  uuid not null,
  motivo       public.motivo_reporte not null,
  detalle      text check (detalle is null or char_length(detalle) <= 500),
  estado       public.estado_reporte not null default 'pendiente',
  resolucion   text,
  resuelto_por uuid references public.perfiles(id) on delete set null,
  resuelto_en  timestamptz,
  creado_en    timestamptz not null default now()
);
create index if not exists reportes_estado_idx   on public.reportes (estado, creado_en);
create index if not exists reportes_objetivo_idx on public.reportes (tipo, objetivo_id);
-- Un solo reporte pendiente por persona y objeto
create unique index if not exists reportes_unico_pendiente
  on public.reportes (autor, tipo, objetivo_id) where estado = 'pendiente';

-- Dueño de un objeto reportable (para notificar y para impedir autorreportes).
create or replace function public.dueno_objetivo(p_tipo public.tipo_objetivo, p_id uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select case p_tipo
    when 'producto'  then (select t.propietario from public.productos p join public.tiendas t on t.id = p.tienda_id where p.id = p_id)
    when 'tienda'    then (select t.propietario from public.tiendas t where t.id = p_id)
    when 'solicitud' then (select s.autor from public.solicitudes s where s.id = p_id)
    when 'respuesta' then (select t.propietario from public.respuestas r join public.tiendas t on t.id = r.tienda_id where r.id = p_id)
  end
$$;

-- Nombre legible de un objeto (se copia en la bitácora: sobrevive a cambios posteriores).
create or replace function public.nombre_objetivo(p_tipo public.tipo_objetivo, p_id uuid) returns text
language sql stable security definer set search_path = public as $$
  select case p_tipo
    when 'producto'  then (select p.nombre from public.productos p where p.id = p_id)
    when 'tienda'    then (select t.nombre from public.tiendas t where t.id = p_id)
    when 'solicitud' then (select s.nombre from public.solicitudes s where s.id = p_id)
    when 'respuesta' then (select 'Respuesta de ' || t.nombre || ' a «' || s.nombre || '»'
                           from public.respuestas r join public.tiendas t on t.id = r.tienda_id
                           join public.solicitudes s on s.id = r.solicitud_id where r.id = p_id)
  end
$$;
revoke execute on function public.dueno_objetivo(public.tipo_objetivo, uuid), public.nombre_objetivo(public.tipo_objetivo, uuid)
  from public, anon, authenticated;

create or replace function public.validar_reporte() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  recientes int;
begin
  -- Desde la app el reporte siempre nace pendiente y sin resolución.
  new.estado := 'pendiente';
  new.resolucion := null;
  new.resuelto_por := null;
  new.resuelto_en := null;
  new.creado_en := now();
  new.detalle := nullif(btrim(new.detalle), '');

  if public.nombre_objetivo(new.tipo, new.objetivo_id) is null then
    raise exception 'OBJETIVO_NO_EXISTE: el contenido reportado no existe' using errcode = 'foreign_key_violation';
  end if;
  if public.dueno_objetivo(new.tipo, new.objetivo_id) = new.autor then
    raise exception 'REPORTE_PROPIO: no puedes reportar tu propio contenido' using errcode = 'check_violation';
  end if;
  select count(*) into recientes from public.reportes
  where autor = new.autor and creado_en > now() - interval '24 hours';
  if recientes >= 10 then
    raise exception 'LIMITE_REPORTES: máximo 10 reportes por día' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke execute on function public.validar_reporte() from public, anon, authenticated;

drop trigger if exists reportes_validar on public.reportes;
create trigger reportes_validar before insert on public.reportes
  for each row execute function public.validar_reporte();

alter table public.reportes enable row level security;
revoke all on public.reportes from anon, authenticated;
grant select, insert on public.reportes to authenticated;
grant all on public.reportes to service_role;

drop policy if exists reportes_insertar on public.reportes;
create policy reportes_insertar on public.reportes for insert
  with check (autor = auth.uid() and (select public.cuenta_activa()));
drop policy if exists reportes_leer on public.reportes;
create policy reportes_leer on public.reportes for select
  using (autor = auth.uid() or (select public.es_admin()));

-- ---------------------------------------------------------------------
-- 9. Bitácora de administración (inmutable desde la app)
-- ---------------------------------------------------------------------
create table if not exists public.bitacora_admin (
  id              bigint generated always as identity primary key,
  admin_id        uuid references public.perfiles(id) on delete set null,
  accion          text not null,
  objetivo_tipo   text not null,
  objetivo_id     text,
  objetivo_nombre text,
  motivo          text,
  detalle         jsonb not null default '{}'::jsonb,
  creado_en       timestamptz not null default now()
);
create index if not exists bitacora_fecha_idx on public.bitacora_admin (creado_en desc);

alter table public.bitacora_admin enable row level security;
revoke all on public.bitacora_admin from anon, authenticated;
grant select on public.bitacora_admin to authenticated;
grant all on public.bitacora_admin to service_role;

drop policy if exists bitacora_leer on public.bitacora_admin;
create policy bitacora_leer on public.bitacora_admin for select using ((select public.es_admin()));

-- ---------------------------------------------------------------------
-- 10. Funciones internas del panel
-- ---------------------------------------------------------------------
create or replace function public.admin_exigir() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.es_admin() then
    raise exception 'NO_AUTORIZADO: se requiere una cuenta de administrador' using errcode = 'insufficient_privilege';
  end if;
end $$;

create or replace function public.admin_motivo(p text) returns text
language plpgsql immutable set search_path = public as $$
begin
  p := btrim(coalesce(p, ''));
  if char_length(p) < 5 or char_length(p) > 300 then
    raise exception 'MOTIVO_INVALIDO: el motivo debe tener entre 5 y 300 caracteres' using errcode = 'check_violation';
  end if;
  return p;
end $$;

create or replace function public.admin_registrar(
  p_accion text, p_tipo text, p_id text, p_nombre text, p_motivo text, p_detalle jsonb default '{}'::jsonb
) returns void
language sql security definer set search_path = public as $$
  insert into public.bitacora_admin (admin_id, accion, objetivo_tipo, objetivo_id, objetivo_nombre, motivo, detalle)
  values (auth.uid(), p_accion, p_tipo, p_id, p_nombre, p_motivo, coalesce(p_detalle, '{}'::jsonb))
$$;

create or replace function public.admin_notificar(p_usuario uuid, p_tipo text, p_titulo text, p_cuerpo text, p_enlace text)
returns void
language sql security definer set search_path = public as $$
  insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, enlace)
  select p_usuario, p_tipo, p_titulo, p_cuerpo, p_enlace where p_usuario is not null
$$;

revoke execute on function public.admin_exigir(), public.admin_motivo(text),
  public.admin_registrar(text, text, text, text, text, jsonb),
  public.admin_notificar(uuid, text, text, text, text)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 11. Moderación de contenido: ocultar / restaurar (tienda: suspender / reactivar)
-- Al ocultar, los reportes pendientes sobre ese objeto quedan resueltos.
-- ---------------------------------------------------------------------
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
    when 'producto'  then '/negocios/productos/' || p_id
    when 'solicitud' then '/solicitudes/' || p_id
    when 'respuesta' then '/negocios/respuestas'
    when 'tienda'    then '/negocios'
  end;
  v_titulo := case
    when p_tipo = 'tienda' and p_ocultar     then 'Suspendimos tu tienda «' || v_nombre || '»'
    when p_tipo = 'tienda'                   then 'Reactivamos tu tienda «' || v_nombre || '»'
    when p_tipo = 'respuesta' and p_ocultar  then 'Ocultamos tu respuesta'
    when p_tipo = 'respuesta'                then 'Restauramos tu respuesta'
    when p_ocultar                           then 'Ocultamos «' || v_nombre || '»'
    else                                          'Restauramos «' || v_nombre || '»'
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

-- Descartar los reportes pendientes de un objeto (no había infracción).
create or replace function public.admin_descartar_reportes(p_tipo public.tipo_objetivo, p_id uuid, p_motivo text)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_motivo text;
  v_nombre text;
  v_n      int := 0;
  r        record;
begin
  perform public.admin_exigir();
  v_motivo := public.admin_motivo(p_motivo);
  v_nombre := coalesce(public.nombre_objetivo(p_tipo, p_id), 'contenido eliminado');
  for r in
    update public.reportes set estado = 'descartado', resolucion = v_motivo, resuelto_por = auth.uid(), resuelto_en = now()
    where tipo = p_tipo and objetivo_id = p_id and estado = 'pendiente'
    returning autor
  loop
    v_n := v_n + 1;
    perform public.admin_notificar(r.autor, 'reporte_resuelto',
      'Revisamos tu reporte sobre «' || left(v_nombre, 80) || '»',
      'No encontramos una infracción a las normas. Gracias por avisarnos.',
      '/cuenta/notificaciones');
  end loop;
  if v_n > 0 then
    perform public.admin_registrar('descartar_reporte', p_tipo::text, p_id::text, v_nombre, v_motivo, jsonb_build_object('reportes', v_n));
  end if;
  return v_n;
end $$;

-- ---------------------------------------------------------------------
-- 12. Usuarios: rol y suspensión
-- ---------------------------------------------------------------------
create or replace function public.admin_cambiar_rol(p_usuario uuid, p_rol public.rol_usuario, p_motivo text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_motivo text;
  v_antes  public.rol_usuario;
  v_nombre text;
begin
  perform public.admin_exigir();
  v_motivo := public.admin_motivo(p_motivo);
  if p_usuario = auth.uid() then
    raise exception 'ACCION_SOBRE_SI_MISMO: no puedes cambiar tu propio rol' using errcode = 'check_violation';
  end if;
  select rol, nombre into v_antes, v_nombre from public.perfiles where id = p_usuario for update;
  if not found then
    raise exception 'NO_EXISTE: el usuario no existe' using errcode = 'no_data_found';
  end if;
  if v_antes = p_rol then
    return false;
  end if;
  if v_antes = 'administrador' and (select count(*) from public.perfiles
       where rol = 'administrador' and suspendido_en is null and id <> p_usuario) = 0 then
    raise exception 'ULTIMO_ADMIN: la plataforma necesita al menos un administrador' using errcode = 'check_violation';
  end if;

  update public.perfiles set rol = p_rol where id = p_usuario;
  perform public.admin_registrar('cambiar_rol', 'usuario', p_usuario::text, v_nombre, v_motivo,
    jsonb_build_object('antes', v_antes, 'despues', p_rol));
  perform public.admin_notificar(p_usuario, 'moderacion',
    'Tu cuenta ahora es de ' || case p_rol when 'consumidor' then 'comprador' when 'comerciante' then 'comerciante' else 'administrador' end,
    'Motivo: ' || v_motivo, '/cuenta/perfil');
  return true;
end $$;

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
    select id into v_tienda from public.tiendas where propietario = p_usuario;
    if v_tienda is not null then
      perform public.admin_moderar('tienda', v_tienda, p_suspender, v_motivo);
    end if;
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
    left join public.tiendas t on t.propietario = p.id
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

-- ---------------------------------------------------------------------
-- 13. Taxonomía: categorías (2 niveles) y zonas
-- Eliminar algo en uso exige elegir un destino ("Fusionar en…").
-- ---------------------------------------------------------------------
create or replace function public.admin_guardar_categoria(
  p_id smallint, p_nombre text, p_slug text, p_icono text, p_padre smallint, p_orden smallint
) returns smallint
language plpgsql security definer set search_path = public as $$
declare
  v_id smallint;
begin
  perform public.admin_exigir();
  p_nombre := btrim(p_nombre);
  if char_length(p_nombre) not between 2 and 60 then
    raise exception 'NOMBRE_INVALIDO: el nombre debe tener entre 2 y 60 caracteres' using errcode = 'check_violation';
  end if;
  if p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'SLUG_INVALIDO' using errcode = 'check_violation';
  end if;
  if p_padre is not null then
    if p_padre = p_id or not exists (select 1 from public.categorias where id = p_padre and padre_id is null) then
      raise exception 'PADRE_INVALIDO: la categoría padre debe ser de primer nivel' using errcode = 'check_violation';
    end if;
    if p_id is not null and exists (select 1 from public.categorias where padre_id = p_id) then
      raise exception 'TIENE_SUBCATEGORIAS: una categoría con subcategorías no puede ser subcategoría' using errcode = 'check_violation';
    end if;
  end if;

  if p_id is null then
    insert into public.categorias (nombre, slug, icono, padre_id, orden)
    values (p_nombre, p_slug, coalesce(nullif(p_icono, ''), 'package'), p_padre, coalesce(p_orden, 0))
    returning id into v_id;
    perform public.admin_registrar('crear_categoria', 'categoria', v_id::text, p_nombre, null,
      jsonb_build_object('slug', p_slug, 'padre_id', p_padre));
  else
    update public.categorias set nombre = p_nombre, slug = p_slug, icono = coalesce(nullif(p_icono, ''), 'package'),
           padre_id = p_padre, orden = coalesce(p_orden, 0)
     where id = p_id returning id into v_id;
    if v_id is null then
      raise exception 'NO_EXISTE: la categoría no existe' using errcode = 'no_data_found';
    end if;
    perform public.admin_registrar('editar_categoria', 'categoria', v_id::text, p_nombre, null,
      jsonb_build_object('slug', p_slug, 'padre_id', p_padre));
  end if;
  return v_id;
end $$;

create or replace function public.admin_eliminar_categoria(p_id smallint, p_destino smallint default null, p_motivo text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_nombre text;
  v_uso    int;
  v_dest   text;
begin
  perform public.admin_exigir();
  select nombre into v_nombre from public.categorias where id = p_id;
  if v_nombre is null then
    raise exception 'NO_EXISTE: la categoría no existe' using errcode = 'no_data_found';
  end if;
  if exists (select 1 from public.categorias where padre_id = p_id) then
    raise exception 'TIENE_SUBCATEGORIAS: primero mueve o elimina sus subcategorías' using errcode = 'check_violation';
  end if;
  v_uso := (select count(*) from public.productos where categoria_id = p_id)
         + (select count(*) from public.solicitudes where categoria_id = p_id)
         + (select count(*) from public.tiendas where rubro_id = p_id);
  if v_uso > 0 and p_destino is null then
    raise exception 'EN_USO: la categoría tiene contenido; elige en cuál fusionarla' using errcode = 'check_violation';
  end if;
  if p_destino is not null then
    select nombre into v_dest from public.categorias where id = p_destino and id <> p_id;
    if v_dest is null then
      raise exception 'DESTINO_INVALIDO' using errcode = 'check_violation';
    end if;
    perform set_config('cercapuno.sin_tocar', 'on', true);
    update public.productos   set categoria_id = p_destino where categoria_id = p_id;
    update public.solicitudes set categoria_id = p_destino where categoria_id = p_id;
    update public.tiendas     set rubro_id     = p_destino where rubro_id = p_id;
    perform set_config('cercapuno.sin_tocar', 'off', true);
  end if;
  delete from public.categorias where id = p_id;
  perform public.admin_registrar(case when p_destino is null then 'eliminar_categoria' else 'fusionar_categoria' end,
    'categoria', p_id::text, v_nombre, nullif(btrim(coalesce(p_motivo, '')), ''),
    jsonb_build_object('destino_id', p_destino, 'destino', v_dest, 'reasignados', v_uso));
end $$;

create or replace function public.admin_guardar_zona(
  p_id smallint, p_nombre text, p_slug text, p_lat numeric, p_lng numeric
) returns smallint
language plpgsql security definer set search_path = public as $$
declare
  v_id smallint;
begin
  perform public.admin_exigir();
  p_nombre := btrim(p_nombre);
  if char_length(p_nombre) not between 2 and 60 then
    raise exception 'NOMBRE_INVALIDO: el nombre debe tener entre 2 y 60 caracteres' using errcode = 'check_violation';
  end if;
  if p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'SLUG_INVALIDO' using errcode = 'check_violation';
  end if;
  if (p_lat is null) <> (p_lng is null) or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'COORDENADAS_INVALIDAS' using errcode = 'check_violation';
  end if;

  if p_id is null then
    insert into public.zonas (nombre, slug, lat, lng) values (p_nombre, p_slug, p_lat, p_lng) returning id into v_id;
    perform public.admin_registrar('crear_zona', 'zona', v_id::text, p_nombre, null, jsonb_build_object('slug', p_slug));
  else
    update public.zonas set nombre = p_nombre, slug = p_slug, lat = p_lat, lng = p_lng where id = p_id returning id into v_id;
    if v_id is null then
      raise exception 'NO_EXISTE: la zona no existe' using errcode = 'no_data_found';
    end if;
    perform public.admin_registrar('editar_zona', 'zona', v_id::text, p_nombre, null, jsonb_build_object('slug', p_slug));
  end if;
  return v_id;
end $$;

create or replace function public.admin_eliminar_zona(p_id smallint, p_destino smallint default null, p_motivo text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_nombre text;
  v_uso    int;
  v_dest   text;
begin
  perform public.admin_exigir();
  select nombre into v_nombre from public.zonas where id = p_id;
  if v_nombre is null then
    raise exception 'NO_EXISTE: la zona no existe' using errcode = 'no_data_found';
  end if;
  v_uso := (select count(*) from public.tiendas where zona_id = p_id)
         + (select count(*) from public.solicitudes where zona_id = p_id);
  if v_uso > 0 and p_destino is null then
    raise exception 'EN_USO: la zona tiene tiendas o solicitudes; elige en cuál fusionarla' using errcode = 'check_violation';
  end if;
  if p_destino is not null then
    select nombre into v_dest from public.zonas where id = p_destino and id <> p_id;
    if v_dest is null then
      raise exception 'DESTINO_INVALIDO' using errcode = 'check_violation';
    end if;
    perform set_config('cercapuno.sin_tocar', 'on', true);
    update public.tiendas     set zona_id = p_destino where zona_id = p_id;
    update public.solicitudes set zona_id = p_destino where zona_id = p_id;
    perform set_config('cercapuno.sin_tocar', 'off', true);
  end if;
  delete from public.zonas where id = p_id;
  perform public.admin_registrar(case when p_destino is null then 'eliminar_zona' else 'fusionar_zona' end,
    'zona', p_id::text, v_nombre, nullif(btrim(coalesce(p_motivo, '')), ''),
    jsonb_build_object('destino_id', p_destino, 'destino', v_dest, 'reasignados', v_uso));
end $$;

-- ---------------------------------------------------------------------
-- 14. Indicadores del Resumen
-- ---------------------------------------------------------------------
create or replace function public.admin_metricas() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_exigir();
  return jsonb_build_object(
    'usuarios',          (select count(*) from public.perfiles),
    'consumidores',      (select count(*) from public.perfiles where rol = 'consumidor'),
    'comerciantes',      (select count(*) from public.perfiles where rol = 'comerciante'),
    'administradores',   (select count(*) from public.perfiles where rol = 'administrador'),
    'altas_7d',          (select count(*) from public.perfiles where creado_en > now() - interval '7 days'),
    'usuarios_suspendidos', (select count(*) from public.perfiles where suspendido_en is not null),
    'tiendas',           (select count(*) from public.tiendas),
    'tiendas_suspendidas', (select count(*) from public.tiendas where suspendida_en is not null),
    'tiendas_sin_productos', (select count(*) from public.tiendas t where t.suspendida_en is null
                                and not exists (select 1 from public.productos p where p.tienda_id = t.id and p.activo and p.oculto_en is null)),
    'productos_publicados', (select count(*) from public.productos where activo and oculto_en is null),
    'productos_desactualizados', (select count(*) from public.productos
                                   where activo and oculto_en is null and actualizado_en < now() - interval '15 days'),
    'productos_ocultos', (select count(*) from public.productos where oculto_en is not null),
    'solicitudes_abiertas', (select count(*) from public.solicitudes
                              where estado = 'abierta' and expira_en > now() and oculto_en is null),
    'solicitudes_sin_respuesta', (select count(*) from public.solicitudes s
                                   where s.estado = 'abierta' and s.expira_en > now() and s.oculto_en is null
                                     and s.creado_en < now() - interval '3 days'
                                     and not exists (select 1 from public.respuestas r where r.solicitud_id = s.id)),
    'contenido_oculto',  (select (select count(*) from public.productos where oculto_en is not null)
                               + (select count(*) from public.solicitudes where oculto_en is not null)
                               + (select count(*) from public.respuestas where oculto_en is not null)),
    'reportes_pendientes', (select count(*) from public.reportes where estado = 'pendiente'),
    'reportes_7d',       (select count(*) from public.reportes where creado_en > now() - interval '7 days')
  );
end $$;

-- Solo usuarios autenticados (y adentro se exige es_admin()).
do $$
declare f text;
begin
  foreach f in array array[
    'admin_moderar(public.tipo_objetivo, uuid, boolean, text)',
    'admin_descartar_reportes(public.tipo_objetivo, uuid, text)',
    'admin_cambiar_rol(uuid, public.rol_usuario, text)',
    'admin_suspender_usuario(uuid, boolean, text, boolean)',
    'admin_listar_usuarios(text, public.rol_usuario, text, uuid, int, int)',
    'admin_guardar_categoria(smallint, text, text, text, smallint, smallint)',
    'admin_eliminar_categoria(smallint, smallint, text)',
    'admin_guardar_zona(smallint, text, text, numeric, numeric)',
    'admin_eliminar_zona(smallint, smallint, text)',
    'admin_metricas()'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated, service_role', f);
  end loop;
end $$;
