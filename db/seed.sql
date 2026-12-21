-- =====================================================================
-- Datos semilla de CercaPuno (ficticios, para desarrollo y pruebas de usabilidad)
-- Contraseña de todas las cuentas: cercapuno123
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

-- ---------- Usuarios (el trigger crea sus perfiles) ----------
insert into auth.users (id, email, encrypted_password, raw_user_meta_data) values
  ('00000000-0000-4000-a000-000000000101', 'altiplano@cercapuno.pe',  extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Rosa Mamani","rol":"comerciante"}'),
  ('00000000-0000-4000-a000-000000000102', 'tecnopuno@cercapuno.pe',  extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Luis Quispe","rol":"comerciante"}'),
  ('00000000-0000-4000-a000-000000000103', 'titicaca@cercapuno.pe',   extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Elena Condori","rol":"comerciante"}'),
  ('00000000-0000-4000-a000-000000000104', 'wari@cercapuno.pe',       extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Marco Apaza","rol":"comerciante"}'),
  ('00000000-0000-4000-a000-000000000105', 'saludandina@cercapuno.pe',extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Carmen Ticona","rol":"comerciante"}'),
  ('00000000-0000-4000-a000-000000000106', 'laykakota@cercapuno.pe',  extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Jorge Choque","rol":"comerciante"}'),
  ('00000000-0000-4000-a000-000000000107', 'lagosagrado@cercapuno.pe',extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Ana Huanca","rol":"comerciante"}'),
  ('00000000-0000-4000-a000-000000000108', 'patitas@cercapuno.pe',    extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Diego Pari","rol":"comerciante"}'),
  ('00000000-0000-4000-a000-000000000201', 'lucia@cercapuno.pe',      extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Lucía Flores","rol":"consumidor"}'),
  ('00000000-0000-4000-a000-000000000202', 'kevin@cercapuno.pe',      extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Kevin Calla","rol":"consumidor"}'),
  ('00000000-0000-4000-a000-000000000203', 'sofia@cercapuno.pe',      extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Sofía Ccama","rol":"consumidor"}');

-- ---------- Tiendas ----------
insert into public.tiendas (propietario, nombre, slug, rubro_id, zona_id, direccion, referencia, lat, lng, whatsapp, horario, descripcion)
select v.propietario::uuid, v.nombre, v.slug, c.id, z.id, v.direccion, v.referencia, v.lat, v.lng, v.whatsapp, v.horario, v.descripcion
from (values
  ('00000000-0000-4000-a000-000000000101', 'Ferretería El Altiplano', 'ferreteria-el-altiplano', 'ferreteria', 'mercado-central',
   'Jr. Lampa 345', 'A media cuadra del Mercado Central', -15.843100, -70.025700, '51951000101', 'Lun–Sáb 8:00–19:30',
   'Herramientas, material eléctrico y gasfitería. Más de 15 años atendiendo a Puno.'),
  ('00000000-0000-4000-a000-000000000102', 'TecnoPuno Accesorios', 'tecnopuno-accesorios', 'tecnologia', 'centro',
   'Jr. Deustua 210, int. 4', 'Galería frente a la Plaza de Armas', -15.840700, -70.027300, '51951000102', 'Lun–Sáb 9:30–20:00 · Dom 10:00–14:00',
   'Accesorios de celular, cargadores, cables y repuestos de PC.'),
  ('00000000-0000-4000-a000-000000000103', 'Librería Bazar Titicaca', 'libreria-bazar-titicaca', 'libreria', 'orkopata',
   'Av. El Sol 820', 'Cerca al colegio San Carlos', -15.836400, -70.029600, '51951000103', 'Lun–Sáb 8:00–20:00',
   'Útiles escolares, oficina, impresiones y fotocopias.'),
  ('00000000-0000-4000-a000-000000000104', 'Textiles Wari', 'textiles-wari', 'moda', 'centro',
   'Jr. Lima 455', 'Calle peatonal Jr. Lima', -15.841500, -70.027900, '51951000104', 'Todos los días 9:00–21:00',
   'Chompas, chalinas y textiles de alpaca hechos por artesanos de la región.'),
  ('00000000-0000-4000-a000-000000000105', 'Botica Salud Andina', 'botica-salud-andina', 'salud', 'bellavista',
   'Av. Floral 1020', 'Frente al parque Bellavista', -15.833600, -70.019400, '51951000105', 'Lun–Dom 7:00–23:00',
   'Medicamentos, cuidado personal y productos para el frío.'),
  ('00000000-0000-4000-a000-000000000106', 'Repuestos Laykakota', 'repuestos-laykakota', 'autopartes', 'laykakota',
   'Av. Laykakota 615', 'Al costado del grifo', -15.846300, -70.020600, '51951000106', 'Lun–Sáb 8:00–18:30',
   'Repuestos y lubricantes para autos, mototaxis y motos.'),
  ('00000000-0000-4000-a000-000000000107', 'Hogar Lago Sagrado', 'hogar-lago-sagrado', 'hogar', 'barrio-manazo',
   'Jr. Cajamarca 330', 'Barrio Mañazo, cerca al puerto', -15.838300, -70.032600, '51951000107', 'Lun–Sáb 9:00–19:00',
   'Menaje, limpieza y decoración para el hogar.'),
  ('00000000-0000-4000-a000-000000000108', 'Patitas del Lago', 'patitas-del-lago', 'mascotas', 'ciudad-universitaria',
   'Av. Sesquicentenario 1180', 'A dos cuadras de la puerta de la UNA', -15.824900, -70.016400, '51951000108', 'Lun–Sáb 9:00–20:00',
   'Alimento, accesorios y abrigo para mascotas.')
) as v(propietario, nombre, slug, rubro, zona, direccion, referencia, lat, lng, whatsapp, horario, descripcion)
join public.categorias c on c.slug = v.rubro
join public.zonas z on z.slug = v.zona;

-- ---------- Productos ----------
-- horas = hace cuántas horas se actualizó. Los disponibles con más de 15 días (360 h) se muestran «Por confirmar» (migración 0021)
insert into public.productos (tienda_id, categoria_id, nombre, descripcion, precio, disponibilidad, etiquetas, creado_en, actualizado_en)
select t.id, c.id, v.nombre, v.descripcion, v.precio, v.disp::public.disponibilidad, v.etiquetas,
       now() - make_interval(hours => v.horas + 240), now() - make_interval(hours => v.horas)
from (values
  -- Ferretería El Altiplano
  ('ferreteria-el-altiplano', 'herramientas', 'Taladro percutor 650 W', 'Taladro percutor con maletín, incluye 5 brocas para concreto y madera. Garantía de 6 meses.', 189.90, 'disponible', array['taladro','herramienta eléctrica'], 20),
  ('ferreteria-el-altiplano', 'herramientas', 'Juego de destornilladores 6 piezas', 'Punta plana y estrella, mango antideslizante.', 24.50, 'disponible', array['desarmador'], 50),
  ('ferreteria-el-altiplano', 'herramientas', 'Tornillo autorroscante 1" x 100 unidades', 'Tornillos para drywall y madera, cabeza estrella.', 9.00, 'disponible', array['tornillos','pernos'], 8),
  ('ferreteria-el-altiplano', 'electricos', 'Foco LED 12 W luz cálida', 'Rosca E27, ahorro de energía, 1050 lúmenes.', 7.50, 'disponible', array['foco','bombilla','led'], 30),
  ('ferreteria-el-altiplano', 'electricos', 'Extensión eléctrica 5 m con 3 tomas', 'Cable vulcanizado con interruptor.', 28.00, 'disponible', array['alargador'], 400),
  ('ferreteria-el-altiplano', 'gasfiteria', 'Llave de paso 1/2" PVC', 'Para tubería de agua fría.', 6.50, 'disponible', array['válvula'], 72),
  ('ferreteria-el-altiplano', 'gasfiteria', 'Terma eléctrica 50 litros', 'Terma de acumulación, ideal para el frío de Puno.', 459.00, 'agotado', array['calentador','ducha'], 400),
  ('ferreteria-el-altiplano', 'herramientas', 'Wincha métrica 5 m', 'Cinta metálica con freno.', 12.00, 'disponible', array['flexómetro','metro'], 120),
  -- TecnoPuno
  ('tecnopuno-accesorios', 'cables-cargadores', 'Cargador rápido USB tipo C 25 W', 'Compatible con Samsung y otros Android. Incluye cable.', 35.00, 'disponible', array['cargador','usb-c'], 5),
  ('tecnopuno-accesorios', 'cables-cargadores', 'Cable USB tipo C a tipo C 2 m', 'Cable trenzado reforzado, carga rápida.', 18.00, 'disponible', array['cable'], 26),
  ('tecnopuno-accesorios', 'cables-cargadores', 'Cable Lightning para iPhone 1 m', 'Carga y sincronización.', 22.00, 'disponible', array['iphone','cable'], 400),
  ('tecnopuno-accesorios', 'accesorios-celular', 'Protector de pantalla de vidrio templado', 'Varios modelos: Samsung A, Redmi, Motorola. Consultar disponibilidad del modelo.', 10.00, 'disponible', array['mica','vidrio'], 15),
  ('tecnopuno-accesorios', 'accesorios-celular', 'Audífonos inalámbricos Bluetooth 5.3', 'Estuche de carga, 20 h de batería.', 59.90, 'disponible', array['audifonos','bluetooth'], 44),
  ('tecnopuno-accesorios', 'accesorios-celular', 'Power bank 10 000 mAh', 'Dos salidas USB, indicador LED.', 49.00, 'agotado', array['batería portátil'], 170),
  ('tecnopuno-accesorios', 'repuestos-pc', 'Memoria RAM DDR4 8 GB 3200 MHz', 'Para PC de escritorio.', 95.00, 'disponible', array['ram'], 60),
  ('tecnopuno-accesorios', 'repuestos-pc', 'Disco sólido SSD 480 GB SATA', 'Mejora la velocidad de tu laptop o PC.', 135.00, 'disponible', array['ssd','disco'], 90),
  ('tecnopuno-accesorios', 'repuestos-pc', 'Cámara web Full HD 1080p', 'Con micrófono integrado, ideal para clases virtuales.', 79.00, 'disponible', array['webcam','camara'], 400),
  -- Librería Bazar Titicaca
  ('libreria-bazar-titicaca', 'utiles', 'Cuaderno cuadriculado A4 100 hojas', 'Tapa dura, varios diseños.', 6.50, 'disponible', array['cuaderno'], 10),
  ('libreria-bazar-titicaca', 'utiles', 'Caja de colores 24 unidades', 'Lápices de colores largos.', 14.90, 'disponible', array['colores'], 35),
  ('libreria-bazar-titicaca', 'utiles', 'Calculadora científica 240 funciones', 'Aprobada para exámenes de admisión.', 45.00, 'disponible', array['calculadora'], 80),
  ('libreria-bazar-titicaca', 'oficina', 'Papel bond A4 75 g millar', 'Paquete de 500 hojas.', 19.00, 'disponible', array['papel'], 18),
  ('libreria-bazar-titicaca', 'oficina', 'Tóner compatible HP 85A', 'Rinde aprox. 1600 páginas.', 65.00, 'disponible', array['impresora','toner'], 400),
  ('libreria-bazar-titicaca', 'oficina', 'Archivador de palanca lomo ancho', 'Tamaño oficio.', 8.50, 'agotado', array['file'], 300),
  ('libreria-bazar-titicaca', 'oficina', 'Anillado y empastado de tesis', 'Empastado en tapa dura con letras doradas. Entrega en 24 h.', 35.00, 'disponible', array['tesis','servicio'], 40),
  -- Textiles Wari
  ('textiles-wari', 'textiles-andinos', 'Chompa de alpaca tejida a mano', 'Tallas S a XL, colores naturales.', 120.00, 'disponible', array['alpaca','suéter'], 12),
  ('textiles-wari', 'textiles-andinos', 'Chalina de baby alpaca', 'Suave y abrigadora, 1.80 m.', 65.00, 'disponible', array['bufanda','alpaca'], 28),
  ('textiles-wari', 'textiles-andinos', 'Chullo tradicional de Puno', 'Con orejeras y diseños de la región.', 25.00, 'disponible', array['gorro'], 55),
  ('textiles-wari', 'ropa', 'Guantes térmicos de lana', 'Talla única.', 18.00, 'disponible', array['guantes'], 400),
  ('textiles-wari', 'textiles-andinos', 'Manta aguayo multicolor', 'Ideal para decoración o cargar.', 45.00, 'disponible', array['aguayo','lliclla'], 90),
  ('textiles-wari', 'ropa', 'Pollera para danza (alquiler)', 'Para festividad de la Candelaria. Consultar tallas.', 80.00, 'agotado', array['candelaria','traje'], 500),
  -- Botica Salud Andina
  ('botica-salud-andina', 'farmacia', 'Pastillas para el soroche (caja x 12)', 'Ayuda a aliviar el mal de altura.', 15.00, 'disponible', array['soroche','altura'], 6),
  ('botica-salud-andina', 'farmacia', 'Oxímetro de pulso digital', 'Mide saturación de oxígeno y pulso.', 55.00, 'disponible', array['oximetro','saturación'], 20),
  ('botica-salud-andina', 'farmacia', 'Termómetro digital', 'Lectura en 60 segundos.', 12.00, 'disponible', array['termometro'], 70),
  ('botica-salud-andina', 'cuidado-personal', 'Bloqueador solar FPS 50+ 120 ml', 'Alta radiación UV del altiplano.', 39.90, 'disponible', array['protector solar'], 34),
  ('botica-salud-andina', 'cuidado-personal', 'Bálsamo labial con protección solar', 'Para labios resecos por el frío.', 8.00, 'disponible', array['labios'], 400),
  ('botica-salud-andina', 'cuidado-personal', 'Crema hidratante para piel seca 200 ml', 'Con manteca de karité.', 22.50, 'disponible', array['crema'], 48),
  -- Repuestos Laykakota
  ('repuestos-laykakota', 'repuestos-auto', 'Batería 12 V 13 placas', 'Para autos sedán, con garantía de 1 año.', 320.00, 'disponible', array['bateria','acumulador'], 30),
  ('repuestos-laykakota', 'repuestos-auto', 'Pastillas de freno Toyota Yaris', 'Juego delantero.', 85.00, 'disponible', array['frenos'], 400),
  ('repuestos-laykakota', 'repuestos-auto', 'Bujía para mototaxi Bajaj', 'Original.', 14.00, 'disponible', array['bujia','mototaxi'], 16),
  ('repuestos-laykakota', 'lubricantes', 'Aceite de motor 20W-50 galón', 'Mineral, para motores gasolineros.', 75.00, 'disponible', array['aceite'], 22),
  ('repuestos-laykakota', 'lubricantes', 'Refrigerante anticongelante 1 L', 'Protege el motor en temperaturas bajo cero.', 18.00, 'disponible', array['anticongelante'], 64),
  ('repuestos-laykakota', 'repuestos-auto', 'Filtro de aire Hyundai Accent', 'Compatible 2012–2019.', 38.00, 'agotado', array['filtro'], 400),
  -- Hogar Lago Sagrado
  ('hogar-lago-sagrado', 'menaje', 'Olla a presión 6 litros', 'Acero inoxidable, cocina más rápido en la altura.', 145.00, 'disponible', array['olla'], 14),
  ('hogar-lago-sagrado', 'menaje', 'Termo de acero 1 litro', 'Mantiene el calor 12 horas.', 39.00, 'disponible', array['termo'], 40),
  ('hogar-lago-sagrado', 'menaje', 'Juego de tazas de cerámica x 6', 'Diseño andino.', 42.00, 'disponible', array['tazas'], 400),
  ('hogar-lago-sagrado', 'limpieza', 'Escoba y recogedor con mango largo', 'Recogedor con borde de goma.', 19.90, 'disponible', array['escoba'], 54),
  ('hogar-lago-sagrado', 'decoracion', 'Frazada polar 2 plazas', 'Extra abrigadora.', 69.00, 'disponible', array['frazada','cobija'], 25),
  ('hogar-lago-sagrado', 'decoracion', 'Torito de Pucará de cerámica', 'Artesanía tradicional, tamaño mediano.', 35.00, 'disponible', array['artesania'], 110),
  ('hogar-lago-sagrado', 'menaje', 'Estufa eléctrica de cuarzo', 'Dos niveles de potencia.', 99.00, 'agotado', array['calefactor'], 330),
  -- Patitas del Lago
  ('patitas-del-lago', 'alimento-mascotas', 'Alimento para perro adulto 15 kg', 'Croquetas sabor carne.', 115.00, 'disponible', array['croquetas','perro'], 9),
  ('patitas-del-lago', 'alimento-mascotas', 'Alimento para gato 3 kg', 'Sabor pescado.', 42.00, 'disponible', array['gato'], 38),
  ('patitas-del-lago', 'accesorios-mascotas', 'Chompa abrigadora para perro', 'Tallas S, M y L.', 28.00, 'disponible', array['ropa','perro'], 20),
  ('patitas-del-lago', 'accesorios-mascotas', 'Collar con placa grabada', 'Grabado de nombre incluido.', 25.00, 'disponible', array['collar'], 400),
  ('patitas-del-lago', 'accesorios-mascotas', 'Cama acolchada para mascota', 'Lavable, tamaño mediano.', 65.00, 'disponible', array['cama'], 75),
  ('patitas-del-lago', 'accesorios-mascotas', 'Arenero cerrado para gato', 'Con filtro de olores.', 58.00, 'agotado', array['arena','gato'], 420)
) as v(tienda, cat, nombre, descripcion, precio, disp, etiquetas, horas)
join public.tiendas t on t.slug = v.tienda
join public.categorias c on c.slug = v.cat;

-- ---------- Solicitudes (búsqueda inversa) ----------
insert into public.solicitudes (id, autor, nombre, caracteristicas, categoria_id, zona_id, estado, creado_en, expira_en)
select v.id::uuid, v.autor::uuid, v.nombre, v.caracteristicas, c.id, z.id, v.estado::public.estado_solicitud,
       now() - make_interval(hours => v.horas), now() - make_interval(hours => v.horas) + interval '30 days'
from (values
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000201', 'Cargador para laptop Lenovo IdeaPad',
   'Punta rectangular (slim tip), 65 W. Lo necesito esta semana.', 'cables-cargadores', 'centro', 'abierta', 30),
  ('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000201', 'Traje de diablada para niño de 8 años',
   'Para la Candelaria, compra o alquiler.', 'ropa', 'centro', 'abierta', 70),
  ('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-a000-000000000202', 'Repuesto de licuadora Oster (vaso)',
   'Vaso de vidrio de 1.25 L con cuchilla.', 'menaje', 'bellavista', 'abierta', 12),
  ('00000000-0000-4000-b000-000000000004', '00000000-0000-4000-a000-000000000202', 'Libro "Cien años de soledad" usado',
   'En buen estado, para plan lector.', 'utiles', 'orkopata', 'cerrada', 300),
  ('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-000000000203', 'Pernos de acero inoxidable M8',
   'Unas 50 unidades con tuerca.', 'herramientas', 'mercado-central', 'abierta', 5)
) as v(id, autor, nombre, caracteristicas, cat, zona, estado, horas)
join public.categorias c on c.slug = v.cat
join public.zonas z on z.slug = v.zona;

-- ---------- Respuestas ----------
insert into public.respuestas (solicitud_id, tienda_id, mensaje, precio, disponibilidad, creado_en)
select v.sol::uuid, t.id, v.mensaje, v.precio, v.disp::public.disponibilidad, now() - make_interval(hours => v.horas)
from (values
  ('00000000-0000-4000-b000-000000000001', 'tecnopuno-accesorios', 'Tenemos cargador genérico de 65 W compatible con IdeaPad. Puede pasar a probarlo.', 85.00, 'disponible', 20),
  ('00000000-0000-4000-b000-000000000003', 'hogar-lago-sagrado', 'Nos llega el vaso original el jueves, se lo podemos separar.', 55.00, 'por_confirmar', 6),
  ('00000000-0000-4000-b000-000000000005', 'ferreteria-el-altiplano', 'Sí tenemos pernos M8 inoxidables con tuerca, a S/ 0.80 la unidad.', 40.00, 'disponible', 2),
  ('00000000-0000-4000-b000-000000000004', 'libreria-bazar-titicaca', 'Tenemos una edición nueva de bolsillo.', 29.00, 'disponible', 280)
) as v(sol, tienda, mensaje, precio, disp, horas)
join public.tiendas t on t.slug = v.tienda;

-- Precio público (opt-in del comercio) y una persona más que busca el cargador
update public.respuestas r set precio_publico = true
from public.tiendas t
where t.id = r.tienda_id and t.slug = 'ferreteria-el-altiplano' and r.solicitud_id = '00000000-0000-4000-b000-000000000005';
insert into public.interesados_solicitud (solicitud_id, usuario_id) values
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000202');

-- ---------- Guardados ----------
insert into public.guardados (usuario, producto_id)
select '00000000-0000-4000-a000-000000000201'::uuid, p.id from public.productos p
where p.nombre in ('Chompa de alpaca tejida a mano', 'Cargador rápido USB tipo C 25 W');

-- ---------- Horarios estructurados (a partir del texto de cada tienda) ----------
select public.importar_horario_texto(id) from public.tiendas;

-- ---------- Fotos referenciales (créditos: public/productos/creditos.json y /creditos) ----------
alter table public.productos disable trigger t_productos_actualizado;  -- conservar las fechas de frescura
update public.productos p set foto_url = v.url
from (values
  ('Bloqueador solar FPS 50+ 120 ml', '/productos/bloqueador-solar-fps-50-120-ml.jpg'),
  ('Bálsamo labial con protección solar', '/productos/balsamo-labial-con-proteccion-solar.jpg'),
  ('Crema hidratante para piel seca 200 ml', '/productos/crema-hidratante-para-piel-seca-200-ml.jpg'),
  ('Oxímetro de pulso digital', '/productos/oximetro-de-pulso-digital.jpg'),
  ('Termómetro digital', '/productos/termometro-digital.jpg'),
  ('Extensión eléctrica 5 m con 3 tomas', '/productos/extension-electrica-5-m-con-3-tomas.jpg'),
  ('Foco LED 12 W luz cálida', '/productos/foco-led-12-w-luz-calida.jpg'),
  ('Juego de destornilladores 6 piezas', '/productos/juego-de-destornilladores-6-piezas.jpg'),
  ('Llave de paso 1/2" PVC', '/productos/llave-de-paso-1-2-pvc.jpg'),
  ('Taladro percutor 650 W', '/productos/taladro-percutor-650-w.jpg'),
  ('Terma eléctrica 50 litros', '/productos/terma-electrica-50-litros.jpg'),
  ('Tornillo autorroscante 1" x 100 unidades', '/productos/tornillo-autorroscante-1-x-100-unidades.jpg'),
  ('Wincha métrica 5 m', '/productos/wincha-metrica-5-m.jpg'),
  ('Escoba y recogedor con mango largo', '/productos/escoba-y-recogedor-con-mango-largo.jpg'),
  ('Estufa eléctrica de cuarzo', '/productos/estufa-electrica-de-cuarzo.jpg'),
  ('Juego de tazas de cerámica x 6', '/productos/juego-de-tazas-de-ceramica-x-6.jpg'),
  ('Olla a presión 6 litros', '/productos/olla-a-presion-6-litros.jpg'),
  ('Termo de acero 1 litro', '/productos/termo-de-acero-1-litro.jpg'),
  ('Torito de Pucará de cerámica', '/productos/torito-de-pucara-de-ceramica.jpg'),
  ('Anillado y empastado de tesis', '/productos/anillado-y-empastado-de-tesis.jpg'),
  ('Archivador de palanca lomo ancho', '/productos/archivador-de-palanca-lomo-ancho.jpg'),
  ('Caja de colores 24 unidades', '/productos/caja-de-colores-24-unidades.jpg'),
  ('Calculadora científica 240 funciones', '/productos/calculadora-cientifica-240-funciones.jpg'),
  ('Cuaderno cuadriculado A4 100 hojas', '/productos/cuaderno-cuadriculado-a4-100-hojas.jpg'),
  ('Papel bond A4 75 g millar', '/productos/papel-bond-a4-75-g-millar.jpg'),
  ('Tóner compatible HP 85A', '/productos/toner-compatible-hp-85a.jpg'),
  ('Alimento para gato 3 kg', '/productos/alimento-para-gato-3-kg.jpg'),
  ('Alimento para perro adulto 15 kg', '/productos/alimento-para-perro-adulto-15-kg.jpg'),
  ('Arenero cerrado para gato', '/productos/arenero-cerrado-para-gato.jpg'),
  ('Cama acolchada para mascota', '/productos/cama-acolchada-para-mascota.jpg'),
  ('Chompa abrigadora para perro', '/productos/chompa-abrigadora-para-perro.jpg'),
  ('Collar con placa grabada', '/productos/collar-con-placa-grabada.jpg'),
  ('Aceite de motor 20W-50 galón', '/productos/aceite-de-motor-20w-50-galon.jpg'),
  ('Batería 12 V 13 placas', '/productos/bateria-12-v-13-placas.jpg'),
  ('Bujía para mototaxi Bajaj', '/productos/bujia-para-mototaxi-bajaj.jpg'),
  ('Filtro de aire Hyundai Accent', '/productos/filtro-de-aire-hyundai-accent.jpg'),
  ('Pastillas de freno Toyota Yaris', '/productos/pastillas-de-freno-toyota-yaris.jpg'),
  ('Refrigerante anticongelante 1 L', '/productos/refrigerante-anticongelante-1-l.jpg'),
  ('Audífonos inalámbricos Bluetooth 5.3', '/productos/audifonos-inalambricos-bluetooth-5-3.jpg'),
  ('Cable Lightning para iPhone 1 m', '/productos/cable-lightning-para-iphone-1-m.jpg'),
  ('Cable USB tipo C a tipo C 2 m', '/productos/cable-usb-tipo-c-a-tipo-c-2-m.jpg'),
  ('Cargador rápido USB tipo C 25 W', '/productos/cargador-rapido-usb-tipo-c-25-w.jpg'),
  ('Disco sólido SSD 480 GB SATA', '/productos/disco-solido-ssd-480-gb-sata.jpg'),
  ('Memoria RAM DDR4 8 GB 3200 MHz', '/productos/memoria-ram-ddr4-8-gb-3200-mhz.jpg'),
  ('Power bank 10 000 mAh', '/productos/power-bank-10-000-mah.jpg'),
  ('Chalina de baby alpaca', '/productos/chalina-de-baby-alpaca.jpg'),
  ('Chompa de alpaca tejida a mano', '/productos/chompa-de-alpaca-tejida-a-mano.jpg'),
  ('Chullo tradicional de Puno', '/productos/chullo-tradicional-de-puno.jpg'),
  ('Guantes térmicos de lana', '/productos/guantes-termicos-de-lana.jpg'),
  ('Manta aguayo multicolor', '/productos/manta-aguayo-multicolor.jpg'),
  ('Pollera para danza (alquiler)', '/productos/pollera-para-danza-alquiler.jpg')
) as v(nombre, url)
where p.nombre = v.nombre and p.foto_url is null
  and p.tienda_id in (select id from public.tiendas where propietario::text like '00000000-0000-4000-a000-0000000001%');
alter table public.productos enable trigger t_productos_actualizado;

-- Portadas de demostración de los comercios (imágenes ilustrativas del catálogo) y un aviso de ejemplo
update public.tiendas t set portada_url = v.url
from (values
  ('ferreteria-el-altiplano', '/productos/taladro-percutor-650-w.jpg'),
  ('tecnopuno-accesorios',    '/productos/audifonos-inalambricos-bluetooth-5-3.jpg'),
  ('libreria-bazar-titicaca', '/productos/caja-de-colores-24-unidades.jpg'),
  ('textiles-wari',           '/productos/manta-aguayo-multicolor.jpg'),
  ('botica-salud-andina',     '/productos/bloqueador-solar-fps-50-120-ml.jpg'),
  ('repuestos-laykakota',     '/productos/bateria-12-v-13-placas.jpg'),
  ('hogar-lago-sagrado',      '/productos/juego-de-tazas-de-ceramica-x-6.jpg'),
  ('patitas-del-lago',        '/productos/cama-acolchada-para-mascota.jpg')
) as v(slug, url)
where t.slug = v.slug;
update public.tiendas set aviso = 'Campaña de frío: 10 % de descuento en chompas y chalinas esta semana.' where slug = 'textiles-wari';

-- ---------- CercaPuno Admin ----------
-- El registro nunca crea administradores: se promueve la cuenta directamente (como postgres).
insert into auth.users (id, email, encrypted_password, raw_user_meta_data) values
  ('00000000-0000-4000-a000-000000000301', 'admin@cercapuno.pe', extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Equipo CercaPuno"}');
update public.perfiles set rol = 'administrador' where id = '00000000-0000-4000-a000-000000000301';

-- Reportes de ejemplo para las pruebas de usabilidad del panel
insert into public.reportes (autor, tipo, objetivo_id, motivo, detalle)
select v.autor::uuid, 'producto', p.id, v.motivo::public.motivo_reporte, v.detalle
from (values
  ('00000000-0000-4000-a000-000000000201', 'Cargador rápido USB tipo C 25 W', 'precio_enganoso', 'En la tienda me cobraron S/ 45, no S/ 35.'),
  ('00000000-0000-4000-a000-000000000202', 'Cargador rápido USB tipo C 25 W', 'informacion_falsa', 'Dice que es original y es genérico.'),
  ('00000000-0000-4000-a000-000000000203', 'Taladro percutor 650 W', 'informacion_falsa', 'Fui y me dijeron que ya no lo venden hace un mes.')
) as v(autor, producto, motivo, detalle)
join public.productos p on p.nombre = v.producto;

insert into public.reportes (autor, tipo, objetivo_id, motivo, detalle)
select '00000000-0000-4000-a000-000000000102', 'solicitud', s.id, 'spam', 'Publicaron lo mismo varias veces.'
from public.solicitudes s where s.id = '00000000-0000-4000-b000-000000000001';
