-- =====================================================================
-- 0004 · Apoyo a la búsqueda inversa
-- =====================================================================

-- Cuántas respuestas tiene una solicitud. Las respuestas son privadas (RLS),
-- pero el número sí es público: ayuda a comprador y tiendas a decidir.
create or replace function public.contar_respuestas(p_solicitud uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.respuestas where solicitud_id = p_solicitud
$$;
grant execute on function public.contar_respuestas(uuid) to anon, authenticated, service_role;

-- No se responde a solicitudes cerradas ni vencidas.
drop policy if exists respuestas_insertar on public.respuestas;
create policy respuestas_insertar on public.respuestas for insert with check (
  public.es_mi_tienda(tienda_id)
  and exists (select 1 from public.solicitudes s
              where s.id = solicitud_id and s.estado = 'abierta' and s.expira_en > now())
);

-- Marca como expiradas las solicitudes vencidas (se invoca al listar).
create or replace function public.expirar_solicitudes() returns void
language sql volatile security definer set search_path = public as $$
  update public.solicitudes set estado = 'expirada'
  where estado = 'abierta' and expira_en <= now()
$$;
grant execute on function public.expirar_solicitudes() to anon, authenticated, service_role;
