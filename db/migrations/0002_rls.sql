-- =====================================================================
-- 0002 · Privilegios y políticas RLS
-- Criterio de aceptación: nadie modifica productos, tiendas o
-- solicitudes de otro propietario.
-- =====================================================================

grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

-- Los catálogos solo se leen desde la app
revoke insert, update, delete on public.zonas, public.categorias from authenticated;

alter table public.zonas       enable row level security;
alter table public.categorias  enable row level security;
alter table public.perfiles    enable row level security;
alter table public.tiendas     enable row level security;
alter table public.productos   enable row level security;
alter table public.solicitudes enable row level security;
alter table public.respuestas  enable row level security;
alter table public.guardados   enable row level security;

-- Función auxiliar: ¿la tienda pertenece al usuario actual?
-- SECURITY DEFINER evita recursión de políticas entre tablas.
create or replace function public.es_mi_tienda(p_tienda uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tiendas t where t.id = p_tienda and t.propietario = auth.uid())
$$;

create or replace function public.es_comerciante() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'comerciante')
$$;

-- ---------- Catálogos: lectura pública ----------
create policy zonas_lectura      on public.zonas      for select using (true);
create policy categorias_lectura on public.categorias for select using (true);

-- ---------- Perfiles: cada uno el suyo ----------
create policy perfiles_propio_select on public.perfiles for select using (id = auth.uid());
create policy perfiles_propio_update on public.perfiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- ---------- Tiendas ----------
create policy tiendas_lectura on public.tiendas for select using (true);
create policy tiendas_insertar on public.tiendas for insert
  with check (propietario = auth.uid() and public.es_comerciante());
create policy tiendas_actualizar on public.tiendas for update
  using (propietario = auth.uid()) with check (propietario = auth.uid());
create policy tiendas_eliminar on public.tiendas for delete
  using (propietario = auth.uid());

-- ---------- Productos ----------
create policy productos_lectura on public.productos for select
  using (activo or public.es_mi_tienda(tienda_id));
create policy productos_insertar on public.productos for insert
  with check (public.es_mi_tienda(tienda_id));
create policy productos_actualizar on public.productos for update
  using (public.es_mi_tienda(tienda_id)) with check (public.es_mi_tienda(tienda_id));
create policy productos_eliminar on public.productos for delete
  using (public.es_mi_tienda(tienda_id));

-- ---------- Solicitudes ----------
create policy solicitudes_lectura on public.solicitudes for select using (true);
create policy solicitudes_insertar on public.solicitudes for insert
  with check (autor = auth.uid());
create policy solicitudes_actualizar on public.solicitudes for update
  using (autor = auth.uid()) with check (autor = auth.uid());
create policy solicitudes_eliminar on public.solicitudes for delete
  using (autor = auth.uid());

-- ---------- Respuestas ----------
-- Las ve el autor de la solicitud y la tienda que respondió.
create policy respuestas_lectura on public.respuestas for select using (
  public.es_mi_tienda(tienda_id)
  or exists (select 1 from public.solicitudes s where s.id = solicitud_id and s.autor = auth.uid())
);
create policy respuestas_insertar on public.respuestas for insert with check (
  public.es_mi_tienda(tienda_id)
  and exists (select 1 from public.solicitudes s where s.id = solicitud_id and s.estado = 'abierta')
);
create policy respuestas_actualizar on public.respuestas for update
  using (public.es_mi_tienda(tienda_id)) with check (public.es_mi_tienda(tienda_id));
create policy respuestas_eliminar on public.respuestas for delete
  using (public.es_mi_tienda(tienda_id));

-- ---------- Guardados: privados ----------
create policy guardados_propios on public.guardados for all
  using (usuario = auth.uid()) with check (usuario = auth.uid());
