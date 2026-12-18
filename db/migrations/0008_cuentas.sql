-- 0008 · Acceso a auth.users mediante funciones (compatible con Supabase)
-- En Supabase el esquema auth lo administra la plataforma: la app no debe leer ni
-- escribir auth.users directamente. Estas funciones SECURITY DEFINER (dueño: postgres)
-- encapsulan lo único que necesitamos y solo las puede ejecutar service_role.

create or replace function public.registrar_usuario(p_email text, p_hash text, p_meta jsonb)
returns uuid
language plpgsql security definer set search_path = public, auth as $$
declare
  v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, encrypted_password, raw_user_meta_data)
  values (v_id, lower(trim(p_email)), p_hash, coalesce(p_meta, '{}'::jsonb));
  return v_id;
end $$;

create or replace function public.credenciales_de(p_email text)
returns table (id uuid, encrypted_password text, nombre text, rol public.rol_usuario)
language sql stable security definer set search_path = public, auth as $$
  select u.id, u.encrypted_password::text, p.nombre, p.rol
  from auth.users u join public.perfiles p on p.id = u.id
  where u.email = lower(trim(p_email))
$$;

revoke all on function public.registrar_usuario(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.credenciales_de(text) from public, anon, authenticated;
grant execute on function public.registrar_usuario(text, text, jsonb) to service_role;
grant execute on function public.credenciales_de(text) to service_role;
