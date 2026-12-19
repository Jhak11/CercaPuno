-- Imagen del comercio (portada; el logo usa la columna logo_url existente)
-- y un aviso corto con vencimiento opcional.
alter table public.tiendas
  add column if not exists portada_url text,
  add column if not exists aviso text
    constraint tiendas_aviso_largo check (aviso is null or char_length(aviso) between 3 and 120),
  add column if not exists aviso_hasta date;
