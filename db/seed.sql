-- =====================================================================
-- Taxonomía de CercaPuno: zonas de Puno y categorías de productos.
-- =====================================================================

-- ---------- Zonas de Puno (coordenadas aproximadas) ----------
insert into public.zonas (nombre, slug, lat, lng) values
  ('Centro (Plaza de Armas)', 'centro',               -15.840200, -70.028000),
  ('Mercado Central',         'mercado-central',      -15.843500, -70.026200),
  ('Bellavista',              'bellavista',           -15.834000, -70.019000),
  ('Barrio Mañazo',           'barrio-manazo',        -15.838000, -70.033000),
  ('Orkopata',                'orkopata',             -15.836000, -70.030000),
  ('Huajsapata',              'huajsapata',           -15.844500, -70.032000),
  ('Laykakota',               'laykakota',            -15.846000, -70.021000),
  ('Chanu Chanu',             'chanu-chanu',          -15.829000, -70.014000),
  ('Ciudad Universitaria',    'ciudad-universitaria', -15.824500, -70.016000),
  ('Alto Puno',               'alto-puno',            -15.815000, -70.030000),
  ('Salcedo',                 'salcedo',              -15.871000, -70.010000),
  ('Jayllihuaya',             'jayllihuaya',          -15.882000, -70.008000),
  ('Otras zonas',             'otras',                null,        null);

-- ---------- Categorías (2 niveles) ----------
insert into public.categorias (nombre, slug, icono, orden) values
  ('Tecnología',         'tecnologia',  'smartphone',     1),
  ('Ferretería',         'ferreteria',  'wrench',         2),
  ('Hogar',              'hogar',       'house',          3),
  ('Moda y textiles',    'moda',        'shirt',          4),
  ('Salud y belleza',    'salud',       'heart-pulse',    5),
  ('Librería y oficina', 'libreria',    'book-open',      6),
  ('Autopartes',         'autopartes',  'car',            7),
  ('Mascotas',           'mascotas',    'paw-print',      8),
  ('Otros',              'otros',       'package',        9);

insert into public.categorias (nombre, slug, icono, padre_id, orden)
select v.nombre, v.slug, p.icono, p.id, v.orden
from (values
  ('Accesorios de celular', 'accesorios-celular', 'tecnologia', 1),
  ('Cables y cargadores',   'cables-cargadores',  'tecnologia', 2),
  ('Repuestos de PC',       'repuestos-pc',       'tecnologia', 3),
  ('Herramientas',          'herramientas',       'ferreteria', 1),
  ('Material eléctrico',    'electricos',         'ferreteria', 2),
  ('Gasfitería',            'gasfiteria',         'ferreteria', 3),
  ('Menaje y cocina',       'menaje',             'hogar',      1),
  ('Limpieza',              'limpieza',           'hogar',      2),
  ('Decoración',            'decoracion',         'hogar',      3),
  ('Ropa',                  'ropa',               'moda',       1),
  ('Textiles andinos',      'textiles-andinos',   'moda',       2),
  ('Farmacia',              'farmacia',           'salud',      1),
  ('Cuidado personal',      'cuidado-personal',   'salud',      2),
  ('Útiles escolares',      'utiles',             'libreria',   1),
  ('Oficina e impresión',   'oficina',            'libreria',   2),
  ('Repuestos',             'repuestos-auto',     'autopartes', 1),
  ('Lubricantes',           'lubricantes',        'autopartes', 2),
  ('Alimento para mascotas','alimento-mascotas',  'mascotas',   1),
  ('Accesorios de mascotas','accesorios-mascotas','mascotas',   2)
) as v(nombre, slug, padre, orden)
join public.categorias p on p.slug = v.padre;

-- Los datos de demostración (cuentas, comercios, productos, pedidos, reseñas…) están en db/demo.sql.
