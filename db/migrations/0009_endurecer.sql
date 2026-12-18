-- 0009 · Endurecimiento para Supabase (Security Advisor)
-- En Supabase, PostgREST expone el esquema public con la clave pública (anon).
-- La app no lo usa, pero cerramos lo que no debe ser invocable desde ahí.

-- Solo la usa la semilla/migraciones (como postgres): reescribe horarios.
revoke execute on function public.importar_horario_texto(uuid) from public, anon, authenticated;

-- Funciones de trigger: PostgreSQL no exige EXECUTE al dispararlas, así que no se pueden llamar por RPC.
do $$
declare f text;
begin
  foreach f in array array[
    'crear_perfil_desde_auth()', 'limitar_productos_publicados()', 'notificar_novedad_tienda()',
    'notificar_respuesta()', 'notificar_solicitud_cerrada()', 'notificar_solicitud_nueva()',
    'notificar_valoracion()', 'recalcular_valoracion()', 'tocar_valoracion()', 'tocar_actualizado()'
  ] loop
    if to_regprocedure('public.' || f) is not null then
      execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    end if;
  end loop;
end $$;

-- Tabla interna de control de migraciones
alter table public.migraciones_aplicadas enable row level security;

-- search_path fijo (lint 0011)
do $$
declare f text;
begin
  foreach f in array array['tocar_valoracion()', 'f_unir_texto', 'tocar_actualizado()', 'distancia_km', 'f_precio_texto(numeric)'] loop
    for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = split_part(f, '(', 1) loop
      execute format('alter function %s set search_path = public, extensions', f);
    end loop;
  end loop;
end $$;
