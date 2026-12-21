-- =====================================================================
-- Datos de demostración de CercaPuno (ficticios) para pruebas de usabilidad.
-- Simula una plataforma "viva": 12 comercios, ~100 productos con foto,
-- compradores, pedidos con respuestas, reseñas, ofertas y estadísticas.
--
-- Requiere la taxonomía (zonas y categorías) de db/seed.sql.
-- Contraseña de todas las cuentas: cercapuno123
--   Comprador de prueba:   prueba@cercapuno.pe
--   Comerciante de prueba: comercio@cercapuno.pe  (Ferretería El Altiplano)
--   Administrador:         admin@cercapuno.pe
-- Fotos: public/productos y public/comercios (créditos en public/productos/creditos.json).
-- =====================================================================

-- ---------- Cuentas (el trigger crea los perfiles) ----------
insert into auth.users (id, email, encrypted_password, raw_user_meta_data)
select v.id::uuid, v.email, extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)),
       jsonb_build_object('nombre', v.nombre, 'rol', v.rol)
from (values
  -- Comerciantes (uno por comercio)
  ('00000000-0000-4000-a000-000000000101', 'comercio@cercapuno.pe',   'Rosa Mamani',      'comerciante'),
  ('00000000-0000-4000-a000-000000000102', 'tecnopuno@cercapuno.pe',  'Luis Quispe',      'comerciante'),
  ('00000000-0000-4000-a000-000000000103', 'titicaca@cercapuno.pe',   'Elena Condori',    'comerciante'),
  ('00000000-0000-4000-a000-000000000104', 'wari@cercapuno.pe',       'Marco Apaza',      'comerciante'),
  ('00000000-0000-4000-a000-000000000105', 'saludandina@cercapuno.pe','Carmen Ticona',    'comerciante'),
  ('00000000-0000-4000-a000-000000000106', 'laykakota@cercapuno.pe',  'Jorge Choque',     'comerciante'),
  ('00000000-0000-4000-a000-000000000107', 'lagosagrado@cercapuno.pe','Ana Huanca',       'comerciante'),
  ('00000000-0000-4000-a000-000000000108', 'patitas@cercapuno.pe',    'Diego Pari',       'comerciante'),
  ('00000000-0000-4000-a000-000000000109', 'salcedo@cercapuno.pe',    'Wilber Coaquira',  'comerciante'),
  ('00000000-0000-4000-a000-000000000110', 'compured@cercapuno.pe',   'Milagros Yupanqui','comerciante'),
  ('00000000-0000-4000-a000-000000000111', 'candelaria@cercapuno.pe', 'Rocío Mendoza',    'comerciante'),
  ('00000000-0000-4000-a000-000000000112', 'electrohogar@cercapuno.pe','Hernán Cutipa',   'comerciante'),
  -- Compradores
  ('00000000-0000-4000-a000-000000000201', 'lucia@cercapuno.pe',      'Lucía Flores',     'consumidor'),
  ('00000000-0000-4000-a000-000000000202', 'kevin@cercapuno.pe',      'Kevin Calla',      'consumidor'),
  ('00000000-0000-4000-a000-000000000203', 'sofia@cercapuno.pe',      'Sofía Ccama',      'consumidor'),
  ('00000000-0000-4000-a000-000000000204', 'nadia@cercapuno.pe',      'Nadia Arapa',      'consumidor'),
  ('00000000-0000-4000-a000-000000000205', 'renzo@cercapuno.pe',      'Renzo Vilca',      'consumidor'),
  ('00000000-0000-4000-a000-000000000206', 'gabriela@cercapuno.pe',   'Gabriela Pilco',   'consumidor'),
  ('00000000-0000-4000-a000-000000000207', 'fernando@cercapuno.pe',   'Fernando Ramos',   'consumidor'),
  ('00000000-0000-4000-a000-000000000208', 'yesenia@cercapuno.pe',    'Yesenia Chambi',   'consumidor'),
  ('00000000-0000-4000-a000-000000000209', 'abel@cercapuno.pe',       'Abel Turpo',       'consumidor'),
  ('00000000-0000-4000-a000-000000000210', 'mariela@cercapuno.pe',    'Mariela Callo',    'consumidor'),
  ('00000000-0000-4000-a000-000000000250', 'prueba@cercapuno.pe',     'Usuario de prueba','consumidor')
) as v(id, email, nombre, rol)
where not exists (select 1 from auth.users u where u.email = v.email);

-- Administrador (en producción ya existe: no se duplica)
insert into auth.users (id, email, encrypted_password, raw_user_meta_data)
select '00000000-0000-4000-a000-000000000301', 'admin@cercapuno.pe',
       extensions.crypt('cercapuno123', extensions.gen_salt('bf', 10)), '{"nombre":"Equipo CercaPuno"}'
where not exists (select 1 from auth.users where email = 'admin@cercapuno.pe');
update public.perfiles p set rol = 'administrador'
from auth.users u where u.id = p.id and u.email = 'admin@cercapuno.pe';

-- ---------- Comercios ----------
insert into public.tiendas (propietario, nombre, slug, rubro_id, zona_id, direccion, referencia, lat, lng, whatsapp, horario, descripcion, portada_url, creado_en)
select v.propietario::uuid, v.nombre, v.slug, c.id, z.id, v.direccion, v.referencia, v.lat, v.lng, v.whatsapp, v.horario, v.descripcion,
       '/comercios/' || v.slug || '.jpg', now() - make_interval(days => v.dias)
from (values
  ('00000000-0000-4000-a000-000000000101', 'Ferretería El Altiplano', 'ferreteria-el-altiplano', 'ferreteria', 'mercado-central',
   'Jr. Lampa 345', 'A media cuadra del Mercado Central', -15.843100, -70.025700, '51951000101', 'Lun–Sáb 8:00–19:30',
   'Herramientas, material eléctrico y gasfitería. Más de 15 años atendiendo a Puno.', 160),
  ('00000000-0000-4000-a000-000000000102', 'TecnoPuno Accesorios', 'tecnopuno-accesorios', 'tecnologia', 'centro',
   'Jr. Deustua 210, int. 4', 'Galería frente a la Plaza de Armas', -15.840700, -70.027300, '51951000102', 'Lun–Sáb 9:30–20:00 · Dom 10:00–14:00',
   'Accesorios de celular, cargadores, cables y repuestos de PC. Instalamos el protector al momento.', 150),
  ('00000000-0000-4000-a000-000000000103', 'Librería Bazar Titicaca', 'libreria-bazar-titicaca', 'libreria', 'orkopata',
   'Av. El Sol 820', 'Cerca al colegio San Carlos', -15.836400, -70.029600, '51951000103', 'Lun–Sáb 8:00–20:00',
   'Útiles escolares, artículos de oficina, impresiones y empastados.', 140),
  ('00000000-0000-4000-a000-000000000104', 'Textiles Wari', 'textiles-wari', 'moda', 'centro',
   'Jr. Lima 455', 'Calle peatonal Jr. Lima', -15.841500, -70.027900, '51951000104', 'Todos los días 9:00–21:00',
   'Chompas, chalinas y textiles de alpaca hechos por artesanos de la región.', 130),
  ('00000000-0000-4000-a000-000000000105', 'Botica Salud Andina', 'botica-salud-andina', 'salud', 'bellavista',
   'Av. Floral 1020', 'Frente al parque Bellavista', -15.833600, -70.019400, '51951000105', 'Lun–Dom 7:00–23:00',
   'Medicamentos de venta libre, cuidado personal y productos para el frío y la altura.', 120),
  ('00000000-0000-4000-a000-000000000106', 'Repuestos Laykakota', 'repuestos-laykakota', 'autopartes', 'laykakota',
   'Av. Laykakota 615', 'Al costado del grifo', -15.846300, -70.020600, '51951000106', 'Lun–Sáb 8:00–18:30',
   'Repuestos y lubricantes para autos, mototaxis y motos.', 110),
  ('00000000-0000-4000-a000-000000000107', 'Hogar Lago Sagrado', 'hogar-lago-sagrado', 'hogar', 'barrio-manazo',
   'Jr. Cajamarca 330', 'Barrio Mañazo, cerca al puerto', -15.838300, -70.032600, '51951000107', 'Lun–Sáb 9:00–19:00',
   'Menaje, limpieza y decoración para el hogar, con artesanía de Pucará.', 100),
  ('00000000-0000-4000-a000-000000000108', 'Patitas del Lago', 'patitas-del-lago', 'mascotas', 'ciudad-universitaria',
   'Av. Sesquicentenario 1180', 'A dos cuadras de la puerta de la UNA', -15.824900, -70.016400, '51951000108', 'Lun–Sáb 9:00–20:00',
   'Alimento, accesorios y abrigo para mascotas.', 90),
  ('00000000-0000-4000-a000-000000000109', 'Ferretería Salcedo', 'ferreteria-salcedo', 'ferreteria', 'salcedo',
   'Av. Circunvalación Sur 1450', 'Frente al paradero de Salcedo', -15.870600, -70.010400, '51951000109', 'Lun–Sáb 7:30–19:00 · Dom 8:00–13:00',
   'Ferretería de barrio: pinturas, herramientas y todo para la obra.', 75),
  ('00000000-0000-4000-a000-000000000110', 'CompuRed Universitaria', 'compured-universitaria', 'tecnologia', 'ciudad-universitaria',
   'Av. Floral 1340, of. 2', 'Frente a la puerta principal de la UNA', -15.824100, -70.017100, '51951000110', 'Lun–Vie 8:30–20:30 · Sáb 9:00–14:00',
   'Cómputo para estudiantes: periféricos, memorias, repuestos e impresiones.', 60),
  ('00000000-0000-4000-a000-000000000111', 'Botica Virgen de la Candelaria', 'botica-virgen-de-la-candelaria', 'salud', 'huajsapata',
   'Jr. Ilave 512', 'Subiendo al mirador de Huajsapata', -15.844200, -70.031600, '51951000111', 'Todos los días 7:30–22:00',
   'Botica de confianza en Huajsapata. Atención amable y precios justos.', 45),
  ('00000000-0000-4000-a000-000000000112', 'Electro Hogar Puno', 'electro-hogar-puno', 'hogar', 'alto-puno',
   'Av. Juliaca 2210', 'Al lado del mercado de Alto Puno', -15.815400, -70.029500, '51951000112', 'Lun–Sáb 9:00–19:30',
   'Electrodomésticos y calefacción para el hogar. Garantía y delivery en Puno.', 30)
) as v(propietario, nombre, slug, rubro, zona, direccion, referencia, lat, lng, whatsapp, horario, descripcion, dias)
join public.categorias c on c.slug = v.rubro
join public.zonas z on z.slug = v.zona;

-- Sin foto propia de fachada: usan una foto de su catálogo
update public.tiendas t set portada_url = v.url
from (values
  ('repuestos-laykakota', '/productos/llanta-para-mototaxi.jpg'),
  ('patitas-del-lago',    '/productos/cama-acolchada-para-mascota.jpg'),
  ('ferreteria-salcedo',  '/productos/martillo-de-carpintero.jpg')
) as v(slug, url)
where t.slug = v.slug;

update public.tiendas set aviso = 'Campaña de frío: 15 % de descuento en textiles andinos hasta fin de mes.', aviso_hasta = current_date + 21
where slug = 'textiles-wari';
update public.tiendas set aviso = 'Delivery gratis en Puno por compras desde S/ 150.', aviso_hasta = current_date + 30
where slug = 'electro-hogar-puno';

-- ---------- Productos ----------
-- horas = hace cuántas horas se actualizó. Más de 360 h (15 días) → el comprador lo ve «Por confirmar».
-- foto = nombre del archivo en public/productos (el mismo producto en dos comercios comparte foto).
insert into public.productos (tienda_id, categoria_id, nombre, descripcion, precio, disponibilidad, etiquetas, foto_url, creado_en, actualizado_en)
select t.id, c.id, v.nombre, v.descripcion, v.precio, v.disp::public.disponibilidad, v.etiquetas,
       case when v.foto is null then null else '/productos/' || v.foto || '.jpg' end,
       now() - make_interval(hours => v.horas + 240), now() - make_interval(hours => v.horas)
from (values
  -- Ferretería El Altiplano
  ('ferreteria-el-altiplano', 'herramientas', 'Taladro percutor 650 W', 'Taladro percutor con maletín, incluye 5 brocas para concreto y madera. Garantía de 6 meses.', 189.90, 'disponible', array['taladro','herramienta eléctrica'], 'taladro-percutor-650-w', 20),
  ('ferreteria-el-altiplano', 'herramientas', 'Juego de destornilladores 6 piezas', 'Punta plana y estrella, mango antideslizante.', 24.50, 'disponible', array['desarmador'], 'juego-de-destornilladores-6-piezas', 50),
  ('ferreteria-el-altiplano', 'herramientas', 'Tornillo autorroscante 1" x 100 unidades', 'Tornillos para drywall y madera, cabeza estrella.', 9.00, 'disponible', array['tornillos','pernos'], 'tornillo-autorroscante-1-x-100-unidades', 8),
  ('ferreteria-el-altiplano', 'electricos', 'Foco LED 12 W luz cálida', 'Rosca E27, ahorro de energía, 1050 lúmenes.', 7.50, 'disponible', array['foco','bombilla','led'], 'foco-led-12-w-luz-calida', 30),
  ('ferreteria-el-altiplano', 'electricos', 'Extensión eléctrica 5 m con 3 tomas', 'Cable vulcanizado con interruptor.', 28.00, 'disponible', array['alargador'], 'extension-electrica-5-m-con-3-tomas', 400),
  ('ferreteria-el-altiplano', 'gasfiteria', 'Llave de paso 1/2" PVC', 'Para tubería de agua fría.', 6.50, 'disponible', array['válvula'], 'llave-de-paso-1-2-pvc', 72),
  ('ferreteria-el-altiplano', 'gasfiteria', 'Terma eléctrica 50 litros', 'Terma de acumulación, ideal para el frío de Puno.', 459.00, 'agotado', array['calentador','ducha'], 'terma-electrica-50-litros', 400),
  ('ferreteria-el-altiplano', 'herramientas', 'Wincha métrica 5 m', 'Cinta metálica con freno.', 12.00, 'disponible', array['flexómetro','metro'], 'wincha-metrica-5-m', 120),
  ('ferreteria-el-altiplano', 'herramientas', 'Candado de bronce 40 mm', 'Cuerpo de bronce macizo con 3 llaves.', 22.00, 'disponible', array['candado','seguridad'], 'candado-de-bronce-40-mm', 36),
  -- TecnoPuno Accesorios
  ('tecnopuno-accesorios', 'cables-cargadores', 'Cargador rápido USB tipo C 25 W', 'Compatible con Samsung y otros Android. Incluye cable.', 35.00, 'disponible', array['cargador','usb-c'], 'cargador-rapido-usb-tipo-c-25-w', 5),
  ('tecnopuno-accesorios', 'cables-cargadores', 'Cable USB tipo C a tipo C 2 m', 'Cable trenzado reforzado, carga rápida.', 18.00, 'disponible', array['cable'], 'cable-usb-tipo-c-a-tipo-c-2-m', 26),
  ('tecnopuno-accesorios', 'cables-cargadores', 'Cable Lightning para iPhone 1 m', 'Carga y sincronización.', 22.00, 'disponible', array['iphone','cable'], 'cable-lightning-para-iphone-1-m', 400),
  ('tecnopuno-accesorios', 'accesorios-celular', 'Protector de pantalla de vidrio templado', 'Varios modelos: Samsung A, Redmi, Motorola. Lo instalamos al momento.', 10.00, 'disponible', array['mica','vidrio'], 'protector-de-pantalla-de-vidrio-templado', 14),
  ('tecnopuno-accesorios', 'accesorios-celular', 'Audífonos inalámbricos Bluetooth 5.3', 'Estuche de carga, 20 h de batería.', 59.90, 'disponible', array['audifonos','bluetooth'], 'audifonos-inalambricos-bluetooth-5-3', 44),
  ('tecnopuno-accesorios', 'accesorios-celular', 'Power bank 10 000 mAh', 'Dos salidas USB, indicador LED.', 49.00, 'agotado', array['batería portátil'], 'power-bank-10-000-mah', 170),
  ('tecnopuno-accesorios', 'accesorios-celular', 'Funda de silicona para celular', 'Modelos Samsung, Xiaomi y iPhone. Varios colores.', 15.00, 'disponible', array['case','carcasa'], 'funda-de-silicona-para-celular', 60),
  ('tecnopuno-accesorios', 'repuestos-pc', 'Memoria RAM DDR4 8 GB 3200 MHz', 'Para PC de escritorio.', 95.00, 'disponible', array['ram'], 'memoria-ram-ddr4-8-gb-3200-mhz', 60),
  ('tecnopuno-accesorios', 'repuestos-pc', 'Disco sólido SSD 480 GB SATA', 'Mejora la velocidad de tu laptop o PC.', 135.00, 'disponible', array['ssd','disco'], 'disco-solido-ssd-480-gb-sata', 90),
  -- Librería Bazar Titicaca
  ('libreria-bazar-titicaca', 'utiles', 'Cuaderno cuadriculado A4 100 hojas', 'Tapa dura, varios diseños.', 6.50, 'disponible', array['cuaderno'], 'cuaderno-cuadriculado-a4-100-hojas', 10),
  ('libreria-bazar-titicaca', 'utiles', 'Caja de colores 24 unidades', 'Lápices de colores largos.', 14.90, 'disponible', array['colores'], 'caja-de-colores-24-unidades', 35),
  ('libreria-bazar-titicaca', 'utiles', 'Calculadora científica 240 funciones', 'Aprobada para exámenes de admisión.', 45.00, 'disponible', array['calculadora'], 'calculadora-cientifica-240-funciones', 80),
  ('libreria-bazar-titicaca', 'utiles', 'Mochila escolar', 'Dos compartimentos, espaldar acolchado.', 69.00, 'disponible', array['mochila','escolar'], 'mochila-escolar', 48),
  ('libreria-bazar-titicaca', 'oficina', 'Papel bond A4 75 g millar', 'Paquete de 500 hojas.', 19.00, 'disponible', array['papel'], 'papel-bond-a4-75-g-millar', 18),
  ('libreria-bazar-titicaca', 'oficina', 'Tóner compatible HP 85A', 'Rinde aprox. 1600 páginas.', 65.00, 'disponible', array['impresora','toner'], 'toner-compatible-hp-85a', 400),
  ('libreria-bazar-titicaca', 'oficina', 'Archivador de palanca lomo ancho', 'Tamaño oficio.', 8.50, 'agotado', array['file'], 'archivador-de-palanca-lomo-ancho', 300),
  ('libreria-bazar-titicaca', 'oficina', 'Anillado y empastado de tesis', 'Empastado en tapa dura con letras doradas. Entrega en 24 h.', 35.00, 'disponible', array['tesis','servicio'], 'anillado-y-empastado-de-tesis', 40),
  -- Textiles Wari
  ('textiles-wari', 'textiles-andinos', 'Chompa de alpaca tejida a mano', 'Tallas S a XL, colores naturales.', 120.00, 'disponible', array['alpaca','suéter'], 'chompa-de-alpaca-tejida-a-mano', 12),
  ('textiles-wari', 'textiles-andinos', 'Chalina de baby alpaca', 'Suave y abrigadora, 1.80 m.', 65.00, 'disponible', array['bufanda','alpaca'], 'chalina-de-baby-alpaca', 28),
  ('textiles-wari', 'textiles-andinos', 'Chullo tradicional de Puno', 'Con orejeras y diseños de la región.', 25.00, 'disponible', array['gorro'], 'chullo-tradicional-de-puno', 55),
  ('textiles-wari', 'textiles-andinos', 'Poncho de alpaca', 'Tejido en telar, diseños tradicionales.', 180.00, 'disponible', array['poncho','alpaca'], 'poncho-de-alpaca', 34),
  ('textiles-wari', 'ropa', 'Guantes térmicos de lana', 'Talla única.', 18.00, 'disponible', array['guantes'], 'guantes-termicos-de-lana', 400),
  ('textiles-wari', 'ropa', 'Medias de lana de alpaca', 'Par, tallas 36 a 43. Ideales para el frío.', 16.00, 'disponible', array['medias','calcetines'], 'medias-de-lana-de-alpaca', 20),
  ('textiles-wari', 'textiles-andinos', 'Manta aguayo multicolor', 'Ideal para decoración o cargar.', 45.00, 'disponible', array['aguayo','lliclla'], 'manta-aguayo-multicolor', 90),
  ('textiles-wari', 'ropa', 'Pollera para danza (alquiler)', 'Para la festividad de la Candelaria. Consultar tallas.', 80.00, 'agotado', array['candelaria','traje'], 'pollera-para-danza-alquiler', 500),
  -- Botica Salud Andina
  ('botica-salud-andina', 'farmacia', 'Pastillas para el soroche (caja x 12)', 'Ayuda a aliviar el mal de altura.', 15.00, 'disponible', array['soroche','altura'], 'pastillas-para-el-soroche-caja-x-12', 6),
  ('botica-salud-andina', 'farmacia', 'Oxímetro de pulso digital', 'Mide saturación de oxígeno y pulso.', 55.00, 'disponible', array['oximetro','saturación'], 'oximetro-de-pulso-digital', 20),
  ('botica-salud-andina', 'farmacia', 'Termómetro digital', 'Lectura en 60 segundos.', 12.00, 'disponible', array['termometro'], 'termometro-digital', 70),
  ('botica-salud-andina', 'farmacia', 'Vitamina C efervescente x 10', 'Tabletas de 1 g sabor naranja.', 14.50, 'disponible', array['vitamina','defensas'], 'vitamina-c-efervescente', 26),
  ('botica-salud-andina', 'cuidado-personal', 'Bloqueador solar FPS 50+ 120 ml', 'Alta radiación UV del altiplano.', 39.90, 'disponible', array['protector solar'], 'bloqueador-solar-fps-50-120-ml', 34),
  ('botica-salud-andina', 'cuidado-personal', 'Bálsamo labial con protección solar', 'Para labios resecos por el frío.', 8.00, 'disponible', array['labios'], 'balsamo-labial-con-proteccion-solar', 400),
  ('botica-salud-andina', 'cuidado-personal', 'Crema hidratante para piel seca 200 ml', 'Con manteca de karité.', 22.50, 'disponible', array['crema'], 'crema-hidratante-para-piel-seca-200-ml', 48),
  ('botica-salud-andina', 'cuidado-personal', 'Alcohol en gel 1 litro', 'Al 70 %, con válvula dosificadora.', 18.00, 'disponible', array['alcohol','desinfectante'], 'alcohol-en-gel-1-litro', 16),
  -- Repuestos Laykakota
  ('repuestos-laykakota', 'repuestos-auto', 'Batería 12 V 13 placas', 'Para autos sedán, con garantía de 1 año.', 320.00, 'disponible', array['bateria','acumulador'], 'bateria-12-v-13-placas', 30),
  ('repuestos-laykakota', 'repuestos-auto', 'Pastillas de freno Toyota Yaris', 'Juego delantero.', 85.00, 'disponible', array['frenos'], 'pastillas-de-freno-toyota-yaris', 400),
  ('repuestos-laykakota', 'repuestos-auto', 'Bujía para mototaxi Bajaj', 'Original.', 14.00, 'disponible', array['bujia','mototaxi'], 'bujia-para-mototaxi-bajaj', 16),
  ('repuestos-laykakota', 'repuestos-auto', 'Llanta para mototaxi 4.00-8', 'Con cámara, para uso en ciudad.', 95.00, 'disponible', array['llanta','neumático','mototaxi'], 'llanta-para-mototaxi', 52),
  ('repuestos-laykakota', 'repuestos-auto', 'Casco para moto certificado', 'Cerrado, con visor. Tallas M y L.', 120.00, 'disponible', array['casco','moto'], 'casco-para-moto', 70),
  ('repuestos-laykakota', 'lubricantes', 'Aceite de motor 20W-50 galón', 'Mineral, para motores gasolineros.', 75.00, 'disponible', array['aceite'], 'aceite-de-motor-20w-50-galon', 22),
  ('repuestos-laykakota', 'lubricantes', 'Refrigerante anticongelante 1 L', 'Protege el motor en temperaturas bajo cero.', 18.00, 'disponible', array['anticongelante'], 'refrigerante-anticongelante-1-l', 64),
  ('repuestos-laykakota', 'repuestos-auto', 'Filtro de aire Hyundai Accent', 'Compatible 2012–2019.', 38.00, 'agotado', array['filtro'], 'filtro-de-aire-hyundai-accent', 400),
  -- Hogar Lago Sagrado
  ('hogar-lago-sagrado', 'menaje', 'Olla a presión 6 litros', 'Acero inoxidable, cocina más rápido en la altura.', 145.00, 'disponible', array['olla'], 'olla-a-presion-6-litros', 14),
  ('hogar-lago-sagrado', 'menaje', 'Termo de acero 1 litro', 'Mantiene el calor 12 horas.', 39.00, 'disponible', array['termo'], 'termo-de-acero-1-litro', 40),
  ('hogar-lago-sagrado', 'menaje', 'Juego de tazas de cerámica x 6', 'Diseño andino.', 42.00, 'disponible', array['tazas'], 'juego-de-tazas-de-ceramica-x-6', 400),
  ('hogar-lago-sagrado', 'menaje', 'Sartén antiadherente 24 cm', 'Apta para cocina a gas y eléctrica.', 49.00, 'disponible', array['sartén','cocina'], 'sarten-antiadherente-24-cm', 30),
  ('hogar-lago-sagrado', 'limpieza', 'Escoba y recogedor con mango largo', 'Recogedor con borde de goma.', 19.90, 'disponible', array['escoba'], 'escoba-y-recogedor-con-mango-largo', 54),
  ('hogar-lago-sagrado', 'decoracion', 'Torito de Pucará de cerámica', 'Artesanía tradicional, tamaño mediano.', 35.00, 'disponible', array['artesania'], 'torito-de-pucara-de-ceramica', 110),
  ('hogar-lago-sagrado', 'menaje', 'Estufa eléctrica de cuarzo', 'Dos niveles de potencia.', 99.00, 'agotado', array['calefactor'], 'estufa-electrica-de-cuarzo', 330),
  -- Patitas del Lago
  ('patitas-del-lago', 'alimento-mascotas', 'Alimento para perro adulto 15 kg', 'Croquetas sabor carne.', 115.00, 'disponible', array['croquetas','perro'], 'alimento-para-perro-adulto-15-kg', 9),
  ('patitas-del-lago', 'alimento-mascotas', 'Alimento para gato 3 kg', 'Sabor pescado.', 42.00, 'disponible', array['gato'], 'alimento-para-gato-3-kg', 38),
  ('patitas-del-lago', 'accesorios-mascotas', 'Chompa abrigadora para perro', 'Tallas S, M y L.', 28.00, 'disponible', array['ropa','perro'], 'chompa-abrigadora-para-perro', 20),
  ('patitas-del-lago', 'accesorios-mascotas', 'Collar con placa grabada', 'Grabado de nombre incluido.', 25.00, 'disponible', array['collar'], 'collar-con-placa-grabada', 400),
  ('patitas-del-lago', 'accesorios-mascotas', 'Cama acolchada para mascota', 'Lavable, tamaño mediano.', 65.00, 'disponible', array['cama'], 'cama-acolchada-para-mascota', 75),
  ('patitas-del-lago', 'accesorios-mascotas', 'Arenero cerrado para gato', 'Con filtro de olores.', 58.00, 'agotado', array['arena','gato'], 'arenero-cerrado-para-gato', 420),
  ('patitas-del-lago', 'accesorios-mascotas', 'Arena sanitaria para gato 5 kg', 'Aglomerante, control de olores.', 24.00, 'disponible', array['arena','gato'], 'arena-sanitaria-para-gato', 18),
  ('patitas-del-lago', 'accesorios-mascotas', 'Plato doble de acero para mascota', 'Agua y comida, base antideslizante.', 19.00, 'disponible', array['plato','comedero'], 'plato-doble-para-mascota', 66),
  -- Ferretería Salcedo (comparte productos con El Altiplano, a otro precio)
  ('ferreteria-salcedo', 'electricos', 'Foco LED 12 W luz cálida', 'Rosca E27, 1000 lúmenes. Caja x 1.', 6.90, 'disponible', array['foco','bombilla','led'], 'foco-led-12-w-luz-calida', 12),
  ('ferreteria-salcedo', 'electricos', 'Extensión eléctrica 5 m con 3 tomas', 'Con protector de sobrecarga.', 32.00, 'disponible', array['alargador'], 'extension-electrica-5-m-con-3-tomas', 26),
  ('ferreteria-salcedo', 'herramientas', 'Wincha métrica 5 m', 'Cinta metálica, carcasa de goma.', 10.50, 'disponible', array['flexómetro','metro'], 'wincha-metrica-5-m', 40),
  ('ferreteria-salcedo', 'herramientas', 'Martillo de carpintero 16 oz', 'Mango de fibra de vidrio.', 29.00, 'disponible', array['martillo'], 'martillo-de-carpintero', 30),
  ('ferreteria-salcedo', 'herramientas', 'Candado de bronce 40 mm', 'Con 3 llaves.', 19.50, 'disponible', array['candado','seguridad'], 'candado-de-bronce-40-mm', 64),
  ('ferreteria-salcedo', 'gasfiteria', 'Llave de paso 1/2" PVC', 'Para agua fría.', 6.00, 'disponible', array['válvula'], 'llave-de-paso-1-2-pvc', 96),
  ('ferreteria-salcedo', 'herramientas', 'Tornillo autorroscante 1" x 100 unidades', 'Cabeza estrella, para drywall.', 8.50, 'agotado', array['tornillos','pernos'], 'tornillo-autorroscante-1-x-100-unidades', 150),
  ('ferreteria-salcedo', 'herramientas', 'Juego de destornilladores 6 piezas', 'Punta imantada.', 22.00, 'disponible', array['desarmador'], 'juego-de-destornilladores-6-piezas', 450),
  -- CompuRed Universitaria
  ('compured-universitaria', 'repuestos-pc', 'Teclado USB en español', 'Con ñ y teclas silenciosas.', 35.00, 'disponible', array['teclado'], 'teclado-usb', 10),
  ('compured-universitaria', 'repuestos-pc', 'Mouse inalámbrico', 'Receptor USB, pila incluida.', 29.00, 'disponible', array['mouse','ratón'], 'mouse-inalambrico', 14),
  ('compured-universitaria', 'repuestos-pc', 'Memoria USB 32 GB', 'USB 3.0, llavero metálico.', 25.00, 'disponible', array['usb','pendrive'], 'memoria-usb-32-gb', 6),
  ('compured-universitaria', 'repuestos-pc', 'Disco sólido SSD 480 GB SATA', 'Instalación y migración de datos incluida.', 129.00, 'disponible', array['ssd','disco'], 'disco-solido-ssd-480-gb-sata', 22),
  ('compured-universitaria', 'repuestos-pc', 'Memoria RAM DDR4 8 GB 3200 MHz', 'Para laptop (SO-DIMM) y PC.', 99.00, 'disponible', array['ram'], 'memoria-ram-ddr4-8-gb-3200-mhz', 36),
  ('compured-universitaria', 'repuestos-pc', 'Cámara web Full HD 1080p', 'Con micrófono, ideal para clases virtuales.', 75.00, 'disponible', array['webcam','camara'], 'camara-web-full-hd-1080p', 50),
  ('compured-universitaria', 'cables-cargadores', 'Cargador rápido USB tipo C 25 W', 'Incluye cable de 1 m.', 32.00, 'disponible', array['cargador','usb-c'], 'cargador-rapido-usb-tipo-c-25-w', 28),
  ('compured-universitaria', 'accesorios-celular', 'Audífonos inalámbricos Bluetooth 5.3', 'Con micrófono para llamadas.', 55.00, 'agotado', array['audifonos','bluetooth'], 'audifonos-inalambricos-bluetooth-5-3', 200),
  ('compured-universitaria', 'oficina', 'Impresión a color A4', 'Por hoja. Desde USB, correo o WhatsApp.', 0.80, 'disponible', array['impresión','servicio'], 'papel-bond-a4-75-g-millar', 3),
  -- Botica Virgen de la Candelaria
  ('botica-virgen-de-la-candelaria', 'farmacia', 'Pastillas para el soroche (caja x 12)', 'Para el mal de altura de quienes llegan a Puno.', 13.50, 'disponible', array['soroche','altura'], 'pastillas-para-el-soroche-caja-x-12', 4),
  ('botica-virgen-de-la-candelaria', 'farmacia', 'Termómetro digital', 'Punta flexible.', 13.00, 'disponible', array['termometro'], 'termometro-digital', 30),
  ('botica-virgen-de-la-candelaria', 'farmacia', 'Oxímetro de pulso digital', 'Pantalla a color, incluye pilas.', 59.00, 'disponible', array['oximetro','saturación'], 'oximetro-de-pulso-digital', 52),
  ('botica-virgen-de-la-candelaria', 'farmacia', 'Mascarillas KN95 x 10', 'Cinco capas, empaque individual.', 15.00, 'disponible', array['mascarilla','tapaboca'], 'mascarillas-kn95-x-10', 24),
  ('botica-virgen-de-la-candelaria', 'farmacia', 'Suero de rehidratación oral', 'Sobres para preparar 1 litro.', 3.50, 'disponible', array['suero','rehidratante'], 'suero-de-rehidratacion-oral', 18),
  ('botica-virgen-de-la-candelaria', 'cuidado-personal', 'Bloqueador solar FPS 50+ 120 ml', 'Resistente al agua.', 36.00, 'disponible', array['protector solar'], 'bloqueador-solar-fps-50-120-ml', 40),
  ('botica-virgen-de-la-candelaria', 'cuidado-personal', 'Bálsamo labial con protección solar', 'Con manteca de cacao.', 7.50, 'disponible', array['labios'], 'balsamo-labial-con-proteccion-solar', 60),
  ('botica-virgen-de-la-candelaria', 'cuidado-personal', 'Alcohol en gel 1 litro', 'Con aloe vera.', 16.50, 'disponible', array['alcohol','desinfectante'], 'alcohol-en-gel-1-litro', 400),
  ('botica-virgen-de-la-candelaria', 'farmacia', 'Vitamina C efervescente x 10', 'Sabor naranja.', 13.90, 'agotado', array['vitamina','defensas'], 'vitamina-c-efervescente', 120),
  -- Electro Hogar Puno
  ('electro-hogar-puno', 'menaje', 'Hervidor eléctrico 1.7 L', 'Acero inoxidable, apagado automático.', 79.00, 'disponible', array['hervidor','tetera'], 'hervidor-electrico-1-7-l', 6),
  ('electro-hogar-puno', 'menaje', 'Plancha a vapor', 'Base antiadherente, 1200 W.', 89.00, 'disponible', array['plancha'], 'plancha-a-vapor', 36),
  ('electro-hogar-puno', 'menaje', 'Estufa eléctrica de cuarzo', 'Tres barras, apagado de seguridad.', 105.00, 'disponible', array['calefactor'], 'estufa-electrica-de-cuarzo', 12),
  ('electro-hogar-puno', 'gasfiteria', 'Ducha eléctrica', 'Tres temperaturas, instalación sencilla.', 69.00, 'disponible', array['ducha','terma'], 'ducha-electrica', 28),
  ('electro-hogar-puno', 'gasfiteria', 'Terma eléctrica 50 litros', 'Con instalación gratis en Puno.', 489.00, 'disponible', array['calentador','ducha'], 'terma-electrica-50-litros', 44),
  ('electro-hogar-puno', 'menaje', 'Olla a presión 6 litros', 'Aluminio reforzado.', 129.00, 'disponible', array['olla'], 'olla-a-presion-6-litros', 60),
  ('electro-hogar-puno', 'menaje', 'Termo de acero 1 litro', 'Doble pared.', 42.00, 'disponible', array['termo'], 'termo-de-acero-1-litro', 400)
) as v(tienda, cat, nombre, descripcion, precio, disp, etiquetas, foto, horas)
join public.tiendas t on t.slug = v.tienda
join public.categorias c on c.slug = v.cat;

-- ---------- Ofertas vigentes ----------
-- Al crearse, el precio cuenta como "recién subido" y bloquearía ofertas 7 días: en la demo no aplica.
select set_config('cercapuno.sin_tocar', 'on', true);  -- conserva las fechas de frescura
update public.productos set precio_subio_en = null;
select set_config('cercapuno.sin_tocar', '', true);
insert into public.ofertas (tienda_id, alcance, producto_id, tipo, valor, titulo, desde, hasta)
select p.tienda_id, 'producto', p.id, v.tipo, v.valor, v.titulo, current_date - 2, current_date + v.dias
from (values
  ('tecnopuno-accesorios',     'Audífonos inalámbricos Bluetooth 5.3', 'porcentaje', 20, 'Fin de año',          14),
  ('ferreteria-el-altiplano',  'Taladro percutor 650 W',               'precio',     169, null,                 10),
  ('hogar-lago-sagrado',       'Olla a presión 6 litros',              'porcentaje', 15, null,                  12),
  ('patitas-del-lago',         'Alimento para perro adulto 15 kg',     'precio',     105, 'Semana de mascotas', 7),
  ('electro-hogar-puno',       'Hervidor eléctrico 1.7 L',             'porcentaje', 10, 'Inauguración',        21),
  ('compured-universitaria',   'Memoria USB 32 GB',                    'precio',     20, 'Vuelta a clases',     20)
) as v(tienda, producto, tipo, valor, titulo, dias)
join public.tiendas t on t.slug = v.tienda
join public.productos p on p.tienda_id = t.id and p.nombre = v.producto;

insert into public.ofertas (tienda_id, alcance, categoria_id, tipo, valor, titulo, desde, hasta)
select t.id, 'categoria', c.id, 'porcentaje', 15, 'Campaña de frío', current_date - 3, current_date + 21
from public.tiendas t, public.categorias c
where t.slug = 'textiles-wari' and c.slug = 'textiles-andinos';

-- ---------- Horarios estructurados ----------
select public.importar_horario_texto(id) from public.tiendas;

-- ---------- Pedidos (búsqueda inversa) ----------
insert into public.solicitudes (id, autor, nombre, caracteristicas, categoria_id, zona_id, estado, creado_en, expira_en)
select v.id::uuid, v.autor::uuid, v.nombre, v.caracteristicas, c.id, z.id, v.estado::public.estado_solicitud,
       now() - make_interval(hours => v.horas), now() - make_interval(hours => v.horas) + interval '30 days'
from (values
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000201', 'Cargador para laptop Lenovo IdeaPad',
   'Punta rectangular (slim tip), 65 W. Lo necesito esta semana.', 'cables-cargadores', 'centro', 'abierta', 30),
  ('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000203', 'Traje de diablada para niño de 8 años',
   'Para la Candelaria, compra o alquiler.', 'ropa', 'centro', 'abierta', 70),
  ('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-a000-000000000202', 'Vaso de repuesto para licuadora Oster',
   'Vaso de vidrio de 1.25 L con cuchilla.', 'menaje', 'bellavista', 'abierta', 12),
  ('00000000-0000-4000-b000-000000000004', '00000000-0000-4000-a000-000000000204', 'Libro «Cien años de soledad»',
   'Puede ser usado, en buen estado, para el plan lector.', 'utiles', 'orkopata', 'cerrada', 300),
  ('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-000000000205', 'Pernos de acero inoxidable M8',
   'Unas 50 unidades con tuerca.', 'herramientas', 'mercado-central', 'abierta', 5),
  ('00000000-0000-4000-b000-000000000006', '00000000-0000-4000-a000-000000000206', 'Pila para control de garaje 23A',
   'Pila alcalina de 12 V, modelo 23A.', 'electricos', 'otras', 'abierta', 20),
  ('00000000-0000-4000-b000-000000000007', '00000000-0000-4000-a000-000000000207', 'Medicamento para la presión (losartán)',
   'Me lo recetaron. ¿Qué botica lo tiene cerca a Huajsapata?', 'farmacia', 'huajsapata', 'abierta', 8),
  ('00000000-0000-4000-b000-000000000008', '00000000-0000-4000-a000-000000000208', 'Correa de distribución para Toyota Corolla 2008',
   'Motor 1.6, original o de buena marca.', 'repuestos-auto', 'laykakota', 'abierta', 48),
  ('00000000-0000-4000-b000-000000000009', '00000000-0000-4000-a000-000000000209', 'Arnés para perro grande',
   'Para un pastor alemán, que sea resistente.', 'accesorios-mascotas', 'ciudad-universitaria', 'abierta', 26),
  ('00000000-0000-4000-b000-000000000010', '00000000-0000-4000-a000-000000000210', 'Calefactor a gas para habitación',
   'Que sea seguro y con apagado automático.', 'menaje', 'alto-puno', 'abierta', 60)
) as v(id, autor, nombre, caracteristicas, cat, zona, estado, horas)
join public.categorias c on c.slug = v.cat
join public.zonas z on z.slug = v.zona;

insert into public.respuestas (solicitud_id, tienda_id, mensaje, precio, disponibilidad, precio_publico, creado_en)
select v.sol::uuid, t.id, v.mensaje, v.precio, v.disp::public.disponibilidad, v.publico, now() - make_interval(hours => v.horas)
from (values
  ('00000000-0000-4000-b000-000000000001', 'tecnopuno-accesorios',   'Tenemos cargador genérico de 65 W compatible con IdeaPad. Puede pasar a probarlo.', 85.00, 'disponible', true, 20),
  ('00000000-0000-4000-b000-000000000001', 'compured-universitaria', 'Hay original Lenovo de 65 W con garantía de 3 meses.', 120.00, 'disponible', false, 16),
  ('00000000-0000-4000-b000-000000000003', 'hogar-lago-sagrado',     'Nos llega el vaso original el jueves, se lo podemos separar.', 55.00, 'por_confirmar', false, 6),
  ('00000000-0000-4000-b000-000000000003', 'electro-hogar-puno',     'Tenemos vaso compatible de 1.5 L con cuchilla.', 49.00, 'disponible', false, 4),
  ('00000000-0000-4000-b000-000000000004', 'libreria-bazar-titicaca','Tenemos una edición nueva de bolsillo.', 29.00, 'disponible', false, 280),
  ('00000000-0000-4000-b000-000000000005', 'ferreteria-el-altiplano','Sí tenemos pernos M8 inoxidables con tuerca, a S/ 0.80 la unidad.', 40.00, 'disponible', true, 2),
  ('00000000-0000-4000-b000-000000000005', 'ferreteria-salcedo',     'Tenemos M8 galvanizados; inoxidables los conseguimos para mañana.', 30.00, 'por_confirmar', false, 1),
  ('00000000-0000-4000-b000-000000000006', 'ferreteria-salcedo',     'Sí hay pila 23A, a S/ 4.50.', 4.50, 'disponible', true, 14),
  ('00000000-0000-4000-b000-000000000007', 'botica-virgen-de-la-candelaria', 'Tenemos losartán 50 mg genérico y de marca. Traiga su receta.', 12.00, 'disponible', false, 6),
  ('00000000-0000-4000-b000-000000000007', 'botica-salud-andina',    'Lo tenemos, caja x 30 tabletas. Atendemos hasta las 11 p. m.', 15.00, 'disponible', false, 5),
  ('00000000-0000-4000-b000-000000000008', 'repuestos-laykakota',    'Tenemos la correa Gates para ese modelo. Se la instalamos si desea.', 140.00, 'disponible', false, 30),
  ('00000000-0000-4000-b000-000000000009', 'patitas-del-lago',       'Hay arnés talla XL reforzado, color negro o rojo.', 55.00, 'disponible', true, 20)
) as v(sol, tienda, mensaje, precio, disp, publico, horas)
join public.tiendas t on t.slug = v.tienda;

insert into public.interesados_solicitud (solicitud_id, usuario_id) values
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000202'),
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000206'),
  ('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000210'),
  ('00000000-0000-4000-b000-000000000010', '00000000-0000-4000-a000-000000000204');

-- ---------- Reseñas de comercios (el promedio se recalcula solo) ----------
insert into public.valoraciones (tienda_id, usuario_id, puntuacion, comentario, comentado_en, creado_en)
select t.id, v.usuario::uuid, v.estrellas, v.comentario,
       case when v.comentario is null then null else now() - make_interval(days => v.dias) end,
       now() - make_interval(days => v.dias)
from (values
  ('ferreteria-el-altiplano', '00000000-0000-4000-a000-000000000201', 5, 'Tenían el taladro que vi en la página y al mismo precio. Muy buena atención.', 12),
  ('ferreteria-el-altiplano', '00000000-0000-4000-a000-000000000205', 4, 'Encontré todo para la gasfitería. A veces hay cola los sábados.', 20),
  ('ferreteria-el-altiplano', '00000000-0000-4000-a000-000000000207', 5, null, 33),
  ('ferreteria-el-altiplano', '00000000-0000-4000-a000-000000000209', 4, 'Buenos precios en focos y extensiones.', 8),
  ('tecnopuno-accesorios',    '00000000-0000-4000-a000-000000000202', 5, 'Me instalaron la mica en 5 minutos. Recomendado.', 6),
  ('tecnopuno-accesorios',    '00000000-0000-4000-a000-000000000203', 4, 'El cargador funciona bien, aunque el cable es corto.', 18),
  ('tecnopuno-accesorios',    '00000000-0000-4000-a000-000000000208', 3, 'Les escribí por WhatsApp y respondieron al día siguiente.', 25),
  ('libreria-bazar-titicaca', '00000000-0000-4000-a000-000000000204', 5, 'Empastaron mi tesis en un día. Quedó perfecta.', 40),
  ('libreria-bazar-titicaca', '00000000-0000-4000-a000-000000000206', 4, 'Tienen de todo para el colegio. Buenos precios por mayor.', 15),
  ('libreria-bazar-titicaca', '00000000-0000-4000-a000-000000000210', 5, null, 9),
  ('textiles-wari',           '00000000-0000-4000-a000-000000000201', 5, 'Las chompas son de alpaca de verdad, muy abrigadoras.', 30),
  ('textiles-wari',           '00000000-0000-4000-a000-000000000203', 5, 'Compré un poncho para regalo; lo envolvieron muy bonito.', 11),
  ('textiles-wari',           '00000000-0000-4000-a000-000000000209', 4, 'Precios un poco altos, pero la calidad lo vale.', 22),
  ('botica-salud-andina',     '00000000-0000-4000-a000-000000000202', 5, 'Abren hasta tarde y siempre tienen lo del soroche.', 5),
  ('botica-salud-andina',     '00000000-0000-4000-a000-000000000207', 4, 'Atención rápida. Me explicaron bien cómo usar el oxímetro.', 14),
  ('botica-salud-andina',     '00000000-0000-4000-a000-000000000208', 4, null, 28),
  ('repuestos-laykakota',     '00000000-0000-4000-a000-000000000205', 5, 'Saben mucho de mototaxis. Me consiguieron la bujía original.', 10),
  ('repuestos-laykakota',     '00000000-0000-4000-a000-000000000208', 3, 'El filtro que buscaba figuraba agotado; al menos la página lo decía.', 35),
  ('repuestos-laykakota',     '00000000-0000-4000-a000-000000000209', 4, 'Buen precio en la batería, con garantía.', 19),
  ('hogar-lago-sagrado',      '00000000-0000-4000-a000-000000000204', 5, 'La olla a presión es de muy buena calidad.', 7),
  ('hogar-lago-sagrado',      '00000000-0000-4000-a000-000000000206', 4, 'Lindos toritos de Pucará para regalar.', 26),
  ('hogar-lago-sagrado',      '00000000-0000-4000-a000-000000000210', 4, null, 31),
  ('patitas-del-lago',        '00000000-0000-4000-a000-000000000201', 5, 'Mi perrito ama su chompa. Tienen todas las tallas.', 4),
  ('patitas-del-lago',        '00000000-0000-4000-a000-000000000206', 5, 'Precios justos en alimento. Me lo dejaron en casa.', 16),
  ('patitas-del-lago',        '00000000-0000-4000-a000-000000000209', 4, 'Buena variedad de accesorios.', 27),
  ('ferreteria-salcedo',      '00000000-0000-4000-a000-000000000205', 5, 'Más barato que en el centro y sin cola.', 9),
  ('ferreteria-salcedo',      '00000000-0000-4000-a000-000000000207', 4, 'Me prepararon la pintura al momento.', 17),
  ('ferreteria-salcedo',      '00000000-0000-4000-a000-000000000210', 4, null, 23),
  ('compured-universitaria',  '00000000-0000-4000-a000-000000000202', 5, 'Me instalaron el SSD y pasaron mis archivos. Mi laptop vuela.', 3),
  ('compured-universitaria',  '00000000-0000-4000-a000-000000000203', 5, 'Imprimen rapidísimo, justo frente a la U.', 12),
  ('compured-universitaria',  '00000000-0000-4000-a000-000000000204', 4, 'Buenos precios para estudiantes.', 20),
  ('botica-virgen-de-la-candelaria', '00000000-0000-4000-a000-000000000201', 5, 'Muy amables, me recomendaron algo para el soroche de mi visita.', 6),
  ('botica-virgen-de-la-candelaria', '00000000-0000-4000-a000-000000000208', 4, 'Cerca a mi casa y con buenos precios.', 13),
  ('electro-hogar-puno',      '00000000-0000-4000-a000-000000000204', 5, 'Me instalaron la terma el mismo día. Excelente servicio.', 5),
  ('electro-hogar-puno',      '00000000-0000-4000-a000-000000000207', 4, 'Buena licuadora; el delivery llegó puntual.', 10),
  ('electro-hogar-puno',      '00000000-0000-4000-a000-000000000206', 3, 'La frazada que quería estaba agotada.', 2)
) as v(tienda, usuario, estrellas, comentario, dias)
join public.tiendas t on t.slug = v.tienda;

-- Respuestas de los comercios a algunas reseñas
update public.valoraciones v set respuesta = r.texto, respondida_en = v.comentado_en + interval '6 hours'
from (values
  ('ferreteria-el-altiplano', '00000000-0000-4000-a000-000000000205', '¡Gracias! Desde enero abrimos una segunda caja los sábados.'),
  ('tecnopuno-accesorios',    '00000000-0000-4000-a000-000000000208', 'Disculpe la demora. Ahora respondemos el WhatsApp hasta las 8 p. m.'),
  ('repuestos-laykakota',     '00000000-0000-4000-a000-000000000208', 'Ya repusimos el filtro para Accent; le avisamos por aquí.'),
  ('textiles-wari',           '00000000-0000-4000-a000-000000000209', 'Gracias por valorar el trabajo de nuestros artesanos.'),
  ('electro-hogar-puno',      '00000000-0000-4000-a000-000000000206', 'Llegan más frazadas esta semana. ¡Gracias por la paciencia!')
) as r(tienda, usuario, texto)
join public.tiendas t on t.slug = r.tienda
where v.tienda_id = t.id and v.usuario_id = r.usuario::uuid;

-- ---------- Guardados y comercios seguidos ----------
insert into public.guardados (usuario, producto_id)
select v.usuario::uuid, p.id
from (values
  ('00000000-0000-4000-a000-000000000201', 'textiles-wari',          'Chompa de alpaca tejida a mano'),
  ('00000000-0000-4000-a000-000000000201', 'tecnopuno-accesorios',   'Cargador rápido USB tipo C 25 W'),
  ('00000000-0000-4000-a000-000000000250', 'electro-hogar-puno',     'Hervidor eléctrico 1.7 L'),
  ('00000000-0000-4000-a000-000000000250', 'botica-salud-andina',    'Pastillas para el soroche (caja x 12)')
) as v(usuario, tienda, producto)
join public.tiendas t on t.slug = v.tienda
join public.productos p on p.tienda_id = t.id and p.nombre = v.producto;

insert into public.tiendas_favoritas (usuario_id, tienda_id)
select v.usuario::uuid, t.id
from (values
  ('00000000-0000-4000-a000-000000000201', 'textiles-wari'),
  ('00000000-0000-4000-a000-000000000201', 'patitas-del-lago'),
  ('00000000-0000-4000-a000-000000000202', 'tecnopuno-accesorios'),
  ('00000000-0000-4000-a000-000000000202', 'compured-universitaria'),
  ('00000000-0000-4000-a000-000000000204', 'electro-hogar-puno'),
  ('00000000-0000-4000-a000-000000000205', 'ferreteria-el-altiplano'),
  ('00000000-0000-4000-a000-000000000206', 'patitas-del-lago'),
  ('00000000-0000-4000-a000-000000000207', 'botica-virgen-de-la-candelaria'),
  ('00000000-0000-4000-a000-000000000209', 'ferreteria-el-altiplano'),
  ('00000000-0000-4000-a000-000000000210', 'libreria-bazar-titicaca'),
  ('00000000-0000-4000-a000-000000000250', 'textiles-wari')
) as v(usuario, tienda)
join public.tiendas t on t.slug = v.tienda;

-- ---------- Estadísticas de los últimos 30 días (panel del comerciante) ----------
-- Visitas y contactos deterministas por comercio, con más movimiento en horario comercial.
insert into public.eventos_tienda (tienda_id, producto_id, dia, hora, tipo, movil, seguidor, conteo)
select t.id, null, d::date, h, e.tipo, (h % 3 <> 0), false,
       1 + (abs(hashtext(t.slug || d::date || h || e.tipo)) % e.max)
from public.tiendas t
cross join generate_series(current_date - 29, current_date - 1, interval '1 day') d
cross join (values (10), (12), (16), (18), (20)) as hs(h)
cross join (values ('visita_comercio', 6), ('whatsapp', 2), ('como_llegar', 2)) as e(tipo, max)
where abs(hashtext(t.slug || d::date || h)) % 4 <> 0;

insert into public.eventos_tienda (tienda_id, producto_id, dia, hora, tipo, movil, seguidor, conteo)
select p.tienda_id, p.id, d::date, 17, 'visita_producto', true, false, 1 + (abs(hashtext(p.id::text || d::date)) % 5)
from public.productos p
cross join generate_series(current_date - 29, current_date - 1, interval '1 day') d
where abs(hashtext(p.id::text || d::date)) % 3 = 0;

-- ---------- Un reporte para el panel de administración ----------
insert into public.reportes (autor, tipo, objetivo_id, motivo, detalle)
select '00000000-0000-4000-a000-000000000203', 'producto', p.id, 'precio_enganoso', 'En la tienda me cobraron S/ 45, no S/ 35.'
from public.productos p join public.tiendas t on t.id = p.tienda_id
where t.slug = 'tecnopuno-accesorios' and p.nombre = 'Cargador rápido USB tipo C 25 W';

-- Las notificaciones que generaron los triggers al cargar estos datos se marcan como leídas,
-- salvo las más recientes (así la campana muestra pocas novedades, como en uso real).
update public.notificaciones set leida = true where creado_en < now() - interval '1 minute' or tipo <> 'respuesta';
