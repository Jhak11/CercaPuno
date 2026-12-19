-- Galería del producto: además de la foto principal (foto_url), hasta 3 fotos adicionales.
-- Hereda las políticas RLS y los permisos de la tabla productos.
alter table public.productos
  add column if not exists fotos_extra text[] not null default '{}'
    constraint productos_fotos_extra_max check (cardinality(fotos_extra) <= 3);
