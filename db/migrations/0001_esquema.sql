-- =====================================================================
-- 0001 · Esquema base de CercaPuno (compatible con Supabase)
-- =====================================================================

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm  with schema extensions;

-- ---------- Tipos (vocabulario controlado) ----------
create type public.rol_usuario      as enum ('consumidor', 'comerciante');
create type public.disponibilidad   as enum ('disponible', 'por_confirmar', 'agotado');
create type public.estado_solicitud as enum ('abierta', 'cerrada', 'expirada');

-- unaccent no es IMMUTABLE; esta envoltura sí, para poder indexar.
create or replace function public.f_unaccent(text) returns text
language sql immutable parallel safe strict
set search_path = extensions, public
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;

-- array_to_string es STABLE; para la columna generada se necesita IMMUTABLE.
create or replace function public.f_unir_texto(text[]) returns text
language sql immutable parallel safe
as $$ select coalesce(array_to_string($1, ' '), '') $$;

-- ---------- Catálogos ----------
create table public.zonas (
  id     smallserial primary key,
  nombre text not null unique,
  slug   text not null unique,
  lat    numeric(9,6),
  lng    numeric(9,6)
);

create table public.categorias (
  id       smallserial primary key,
  nombre   text not null,
  slug     text not null unique,
  icono    text not null default 'package',
  padre_id smallint references public.categorias(id) on delete restrict,
  orden    smallint not null default 0
);
create index categorias_padre_idx on public.categorias(padre_id);

-- ---------- Perfiles (1:1 con auth.users) ----------
create table public.perfiles (
  id        uuid primary key references auth.users(id) on delete cascade,
  nombre    text not null,
  rol       public.rol_usuario not null default 'consumidor',
  telefono  text,
  creado_en timestamptz not null default now()
);

-- Crea el perfil automáticamente al registrarse (patrón estándar en Supabase).
create or replace function public.crear_perfil_desde_auth() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre, rol)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data ->> 'rol')::public.rol_usuario, 'consumidor')
  );
  return new;
end $$;

create trigger t_auth_user_creado
after insert on auth.users
for each row execute function public.crear_perfil_desde_auth();

-- ---------- Tiendas ----------
create table public.tiendas (
  id          uuid primary key default gen_random_uuid(),
  propietario uuid not null unique references public.perfiles(id) on delete cascade,
  nombre      text not null check (char_length(nombre) between 2 and 80),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  rubro_id    smallint references public.categorias(id),
  zona_id     smallint references public.zonas(id),
  direccion   text,
  referencia  text,
  lat         numeric(9,6),
  lng         numeric(9,6),
  whatsapp    text not null check (whatsapp ~ '^51[0-9]{9}$'),
  horario     text,
  logo_url    text,
  descripcion text,
  creado_en   timestamptz not null default now()
);
create index tiendas_zona_idx  on public.tiendas(zona_id);
create index tiendas_rubro_idx on public.tiendas(rubro_id);

-- ---------- Productos ----------
create table public.productos (
  id             uuid primary key default gen_random_uuid(),
  tienda_id      uuid not null references public.tiendas(id) on delete cascade,
  categoria_id   smallint not null references public.categorias(id),
  nombre         text not null check (char_length(nombre) between 2 and 120),
  descripcion    text,
  precio         numeric(10,2) check (precio >= 0),
  foto_url       text,
  disponibilidad public.disponibilidad not null default 'disponible',
  etiquetas      text[] not null default '{}',
  activo         boolean not null default true,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  busqueda       tsvector generated always as (
    setweight(to_tsvector('spanish'::regconfig, public.f_unaccent(coalesce(nombre, ''))), 'A') ||
    setweight(to_tsvector('spanish'::regconfig, public.f_unaccent(public.f_unir_texto(etiquetas))), 'B') ||
    setweight(to_tsvector('spanish'::regconfig, public.f_unaccent(coalesce(descripcion, ''))), 'C')
  ) stored
);
create index productos_busqueda_idx on public.productos using gin (busqueda);
create index productos_trgm_idx     on public.productos using gin (public.f_unaccent(lower(nombre)) extensions.gin_trgm_ops);
create index productos_filtros_idx  on public.productos (categoria_id, disponibilidad, precio);
create index productos_tienda_idx   on public.productos (tienda_id);

-- ---------- Solicitudes (búsqueda inversa) ----------
create table public.solicitudes (
  id              uuid primary key default gen_random_uuid(),
  autor           uuid not null references public.perfiles(id) on delete cascade,
  nombre          text not null check (char_length(nombre) between 2 and 120),
  caracteristicas text,
  foto_url        text,
  categoria_id    smallint references public.categorias(id),
  zona_id         smallint references public.zonas(id),
  estado          public.estado_solicitud not null default 'abierta',
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  expira_en       timestamptz not null default now() + interval '30 days'
);
create index solicitudes_filtros_idx on public.solicitudes (estado, categoria_id, zona_id);
create index solicitudes_autor_idx   on public.solicitudes (autor);

-- ---------- Respuestas / cotizaciones ----------
create table public.respuestas (
  id             uuid primary key default gen_random_uuid(),
  solicitud_id   uuid not null references public.solicitudes(id) on delete cascade,
  tienda_id      uuid not null references public.tiendas(id) on delete cascade,
  producto_id    uuid references public.productos(id) on delete set null,
  mensaje        text not null check (char_length(mensaje) between 2 and 600),
  precio         numeric(10,2) check (precio >= 0),
  disponibilidad public.disponibilidad not null default 'disponible',
  creado_en      timestamptz not null default now(),
  unique (solicitud_id, tienda_id)
);
create index respuestas_tienda_idx on public.respuestas (tienda_id);

-- ---------- Guardados ----------
create table public.guardados (
  usuario     uuid not null references public.perfiles(id) on delete cascade,
  producto_id uuid not null references public.productos(id) on delete cascade,
  creado_en   timestamptz not null default now(),
  primary key (usuario, producto_id)
);

-- ---------- Marca temporal de actualización ----------
create or replace function public.tocar_actualizado() returns trigger
language plpgsql as $$
begin
  new.actualizado_en := now();
  return new;
end $$;

create trigger t_productos_actualizado   before update on public.productos
  for each row execute function public.tocar_actualizado();
create trigger t_solicitudes_actualizado before update on public.solicitudes
  for each row execute function public.tocar_actualizado();
