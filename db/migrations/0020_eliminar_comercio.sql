-- =====================================================================
-- 0020 · Eliminar un comercio desde CercaPuno Negocios
-- El dueño borra uno de sus comercios. En cascada se van sus productos (y fotos
-- extra), ofertas, horarios, respuestas a pedidos, valoraciones, seguidores y
-- estadísticas. La cuenta sigue siendo de comerciante (puede registrar otro).
-- Un comercio suspendido NO se puede borrar: se perdería el registro de la
-- moderación; primero hay que resolverlo con soporte.
-- =====================================================================

create or replace function public.eliminar_mi_comercio(p_tienda uuid)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_nombre     text;
  v_suspendida timestamptz;
  v_productos  integer;
begin
  select nombre, suspendida_en into v_nombre, v_suspendida
  from public.tiendas where id = p_tienda and propietario = auth.uid() for update;
  if not found then
    raise exception 'NO_EXISTE: el comercio no existe o no es tuyo' using errcode = 'no_data_found';
  end if;
  if v_suspendida is not null then
    raise exception 'SUSPENDIDA: el comercio está suspendido' using errcode = 'insufficient_privilege';
  end if;

  select count(*) into v_productos from public.productos where tienda_id = p_tienda;

  insert into public.bitacora_admin (admin_id, accion, objetivo_tipo, objetivo_id, objetivo_nombre, motivo, detalle)
  values (null, 'eliminar_comercio', 'tienda', p_tienda::text, v_nombre, 'Solicitado por el propio dueño',
          jsonb_build_object('propietario', auth.uid(), 'productos', v_productos));

  delete from public.tiendas where id = p_tienda;
  return v_productos;
end $$;

revoke all on function public.eliminar_mi_comercio(uuid) from public, anon;
grant execute on function public.eliminar_mi_comercio(uuid) to authenticated;
