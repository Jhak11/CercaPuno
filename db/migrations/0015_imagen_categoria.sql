-- =====================================================================
-- 0015 · Imagen de categoría (portada del inicio)
--   El administrador elige una foto por categoría de primer nivel. Sin foto,
--   el inicio usa el patrón andino con el ícono.
-- =====================================================================

alter table public.categorias
  add column if not exists imagen_url text
    constraint categorias_imagen_url_formato check (
      imagen_url is null or (char_length(imagen_url) <= 500 and (imagen_url like '/%' or imagen_url like 'https://%'))
    );

create or replace function public.admin_imagen_categoria(p_id smallint, p_url text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_nombre text;
begin
  perform public.admin_exigir();
  update public.categorias set imagen_url = nullif(btrim(p_url), '')
   where id = p_id returning nombre into v_nombre;
  if v_nombre is null then
    raise exception 'NO_EXISTE: la categoría no existe' using errcode = 'no_data_found';
  end if;
  perform public.admin_registrar(
    case when nullif(btrim(p_url), '') is null then 'quitar_imagen_categoria' else 'imagen_categoria' end,
    'categoria', p_id::text, v_nombre, null, jsonb_build_object('imagen_url', p_url));
end $$;

revoke all on function public.admin_imagen_categoria(smallint, text) from public, anon;
grant execute on function public.admin_imagen_categoria(smallint, text) to authenticated, service_role;

-- Fotos iniciales (del catálogo de ejemplo) para que el inicio se vea completo
update public.categorias c set imagen_url = v.url
from (values
  ('tecnologia', '/productos/audifonos-inalambricos-bluetooth-5-3.jpg'),
  ('ferreteria', '/productos/taladro-percutor-650-w.jpg'),
  ('hogar',      '/productos/juego-de-tazas-de-ceramica-x-6.jpg'),
  ('moda',       '/productos/chullo-tradicional-de-puno.jpg'),
  ('salud',      '/productos/bloqueador-solar-fps-50-120-ml.jpg'),
  ('libreria',   '/productos/caja-de-colores-24-unidades.jpg'),
  ('autopartes', '/productos/bateria-12-v-13-placas.jpg'),
  ('mascotas',   '/productos/collar-con-placa-grabada.jpg'),
  ('otros',      '/productos/torito-de-pucara-de-ceramica.jpg')
) as v(slug, url)
where c.slug = v.slug and c.imagen_url is null;
