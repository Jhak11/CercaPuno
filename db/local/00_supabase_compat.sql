-- =====================================================================
-- Capa de compatibilidad con Supabase — SOLO PARA EL POSTGRES LOCAL (Docker)
-- NO ejecutar en Supabase: allí estos roles, esquemas y funciones ya existen.
--
-- Replica lo mínimo que usan nuestras migraciones:
--   * roles anon / authenticated / service_role
--   * esquema extensions
--   * auth.users y auth.uid() (lee el claim "sub" igual que Supabase)
-- La app se conecta como cercapuno_app (NOINHERIT): para leer o escribir
-- debe hacer SET LOCAL ROLE, así que las políticas RLS siempre se aplican.
-- =====================================================================

do $$
begin
  if not exists (select from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
  if not exists (select from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
  if not exists (select from pg_roles where rolname = 'cercapuno_app') then
    create role cercapuno_app login password 'cercapuno_app' noinherit;
  end if;
end $$;

grant anon, authenticated, service_role to cercapuno_app;

create schema if not exists extensions;
grant usage on schema extensions to anon, authenticated, service_role;

create extension if not exists pgcrypto with schema extensions;

create schema if not exists auth;
grant usage on schema auth to anon, authenticated, service_role;

create table if not exists auth.users (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null unique,
  encrypted_password text,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
grant select, insert, update on auth.users to service_role;

-- Igual que en Supabase: el id del usuario viene del claim "sub" del JWT.
create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(
    coalesce(
      current_setting('request.jwt.claim.sub', true),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
    ), ''
  )::uuid
$$;

create or replace function auth.role() returns text
language sql stable as $$
  select coalesce(
    current_setting('request.jwt.claim.role', true),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  )
$$;

grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;

-- Privilegios por defecto (Supabase los trae configurados)
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated, service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
