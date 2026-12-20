-- Datos de demostración de P1 (estadísticas, ofertas y reseñas). Solo para desarrollo local.
-- Se puede volver a ejecutar: limpia lo que inserta antes de insertarlo.

-- ---------------------------------------------------------------- Reseñas con comentario
insert into public.valoraciones (tienda_id, usuario_id, puntuacion, comentario, creado_en)
select t.id, u.id, v.puntuacion, v.comentario, now() - v.hace
from (values
  ('textiles-wari', 'kevin@cercapuno.pe', 5, 'La chalina de alpaca es suave y abriga de verdad. Me la separaron por WhatsApp y la recogí al día siguiente.', interval '3 days'),
  ('textiles-wari', 'lucia@cercapuno.pe', 4, 'Buenos tejidos y precios justos. A veces tardan en responder los mensajes por la tarde.', interval '9 days'),
  ('textiles-wari', 'sofia@cercapuno.pe', 3, 'El gorro era más pequeño de lo que parecía en la foto. Pongan las medidas, por favor.', interval '1 day'),
  ('tecnopuno-accesorios', 'lucia@cercapuno.pe', 5, 'Tenían el cargador tipo C que nadie más tenía en el centro. Atención rápida.', interval '5 days'),
  ('ferreteria-el-altiplano', 'kevin@cercapuno.pe', 4, 'Encontré todo para la instalación. El local es pequeño, pero bien surtido.', interval '12 days')
) v(slug, email, puntuacion, comentario, hace)
join public.tiendas t on t.slug = v.slug
join auth.users u on u.email = v.email
on conflict (tienda_id, usuario_id) do update
  set puntuacion = excluded.puntuacion, comentario = excluded.comentario, creado_en = excluded.creado_en,
      respuesta = null, respondida_en = null;

-- El trigger fecha el comentario «ahora»: para la demo, usar la fecha de la valoración
update public.valoraciones set comentado_en = creado_en where comentario is not null and comentado_en > creado_en;

update public.valoraciones v
set respuesta = '¡Gracias, Lucía! Ya tenemos a alguien atendiendo WhatsApp también por la tarde, hasta las 7 p. m.',
    respondida_en = now() - interval '8 days'
from public.tiendas t, auth.users u
where t.id = v.tienda_id and t.slug = 'textiles-wari' and u.id = v.usuario_id and u.email = 'lucia@cercapuno.pe';

-- ---------------------------------------------------------------- Ofertas
delete from public.ofertas o using public.tiendas t
where t.id = o.tienda_id and t.slug in ('textiles-wari', 'tecnopuno-accesorios', 'ferreteria-el-altiplano');

-- Un producto de Textiles Wari con −20 % (vigente) y otro con precio de oferta
insert into public.ofertas (tienda_id, alcance, producto_id, tipo, valor, desde, hasta)
select p.tienda_id, 'producto', p.id, 'porcentaje', 20, current_date - 2, current_date + 10
from public.productos p join public.tiendas t on t.id = p.tienda_id
where t.slug = 'textiles-wari' and p.precio is not null and p.activo
order by p.precio desc limit 1;

insert into public.ofertas (tienda_id, alcance, producto_id, tipo, valor, desde, hasta)
select p.tienda_id, 'producto', p.id, 'precio', round(p.precio * 0.85, 0) - 0.10, current_date, current_date + 5
from public.productos p join public.tiendas t on t.id = p.tienda_id
where t.slug = 'textiles-wari' and p.precio >= 20 and p.activo
order by p.precio desc offset 1 limit 1;

-- Campaña de todo el comercio en TecnoPuno y una programada en la ferretería
insert into public.ofertas (tienda_id, alcance, tipo, valor, titulo, desde, hasta)
select t.id, 'comercio', 'porcentaje', 10, 'Fin de año', current_date - 1, current_date + 12
from public.tiendas t where t.slug = 'tecnopuno-accesorios';

insert into public.ofertas (tienda_id, alcance, tipo, valor, titulo, desde, hasta)
select t.id, 'comercio', 'porcentaje', 15, 'Aniversario', current_date + 7, current_date + 14
from public.tiendas t where t.slug = 'ferreteria-el-altiplano';

-- ---------------------------------------------------------------- Estadísticas: 30 días de eventos
delete from public.eventos_tienda e using public.tiendas t
where t.id = e.tienda_id and t.slug in ('textiles-wari', 'tecnopuno-accesorios');

-- Visitas al perfil del comercio (más en la tarde, mayoría desde celular, creciendo)
insert into public.eventos_tienda (tienda_id, producto_id, dia, hora, tipo, movil, seguidor, conteo)
select t.id, null, d::date, h, 'visita_comercio', m, s,
       greatest(1, round((abs(hashtext(t.id::text || i || h || m::text || s::text || 'n')) % 1000 / 1000.0) * (case when h between 17 and 20 then 3 else 1 end) * (1 + (30 - i) / 30.0)))::int
from public.tiendas t
cross join generate_series(0, 29) i
cross join lateral (select (now() at time zone 'America/Lima')::date - i as d) dd
cross join (values (9), (12), (17), (18), (19), (20)) hh(h)
cross join (values (true), (false)) mm(m)
cross join (values (true), (false)) ss(s)
where t.slug in ('textiles-wari', 'tecnopuno-accesorios')
  and (abs(hashtext(t.id::text || i || h || m::text || s::text)) % 1000 / 1000.0) < case when m then 0.55 else 0.2 end * case when s then 0.4 else 1 end
on conflict on constraint eventos_tienda_clave do nothing;

-- Visitas a productos, WhatsApp y cómo llegar (el último producto casi sin contactos)
insert into public.eventos_tienda (tienda_id, producto_id, dia, hora, tipo, movil, seguidor, conteo)
select p.tienda_id, p.id, d, h, tipo, m, false, greatest(1, round((abs(hashtext(p.id::text || i || h || m::text || tipo || 'n')) % 1000 / 1000.0) * 2))::int
from (
  select p.*, row_number() over (partition by p.tienda_id order by p.precio desc nulls last) as rango
  from public.productos p join public.tiendas t on t.id = p.tienda_id
  where t.slug in ('textiles-wari', 'tecnopuno-accesorios') and p.activo
) p
cross join generate_series(0, 29) i
cross join lateral (select (now() at time zone 'America/Lima')::date - i as d) dd
cross join (values (10), (13), (18), (19)) hh(h)
cross join (values (true), (false)) mm(m)
cross join (values ('visita_producto'), ('whatsapp'), ('como_llegar')) tt(tipo)
where (abs(hashtext(p.id::text || i || h || m::text || tipo)) % 1000 / 1000.0) < (case tipo when 'visita_producto' then 0.35 when 'whatsapp' then 0.05 else 0.03 end)
                 * (case when m then 1 else 0.4 end)
                 * (case when p.rango = 1 then 1.6 else 1.0 / p.rango + 0.3 end)
  and not (tipo = 'whatsapp' and p.rango = 2) -- la segunda más vista: nadie escribe (para la sugerencia)
  and (tipo <> 'como_llegar' or (abs(hashtext(p.id::text || i || h || m::text || tipo || 'c')) % 1000 / 1000.0) < 0.5)
on conflict on constraint eventos_tienda_clave do nothing;

-- Nuevos seguidores repartidos en el mes
update public.tiendas_favoritas f set creado_en = now() - ((abs(hashtext(f.usuario_id::text)) % 1000 / 1000.0) * interval '25 days')
from public.tiendas t where t.id = f.tienda_id and t.slug in ('textiles-wari', 'tecnopuno-accesorios');

-- Contactos garantizados (WhatsApp y cómo llegar) en ambos comercios, salvo en el 2.º producto más caro
insert into public.eventos_tienda (tienda_id, producto_id, dia, hora, tipo, movil, seguidor, conteo)
select p.tienda_id, p.id, (now() at time zone 'America/Lima')::date - i, 18 + (i % 3), tt.tipo, i % 4 <> 0, false, 1
from (
  select p.*, row_number() over (partition by p.tienda_id order by p.precio desc nulls last) as rango
  from public.productos p join public.tiendas t on t.id = p.tienda_id
  where t.slug in ('textiles-wari', 'tecnopuno-accesorios') and p.activo
) p
cross join generate_series(0, 29) i
cross join (values ('whatsapp'), ('como_llegar')) tt(tipo)
where p.rango <> 2 and (i + p.rango) % (case when tt.tipo = 'whatsapp' then 3 else 6 end) = 0
on conflict on constraint eventos_tienda_clave do update set conteo = public.eventos_tienda.conteo + 1;

-- Para la demo: el 2.º producto más visto de cada comercio no recibe mensajes («Vistos, pero nadie te escribió»)
delete from public.eventos_tienda e
using (
  select tienda_id, producto_id from (
    select e.tienda_id, e.producto_id,
           row_number() over (partition by e.tienda_id order by sum(e.conteo) desc) as r
    from public.eventos_tienda e join public.tiendas t on t.id = e.tienda_id
    where t.slug in ('textiles-wari', 'tecnopuno-accesorios') and e.tipo = 'visita_producto'
      and e.dia > (now() at time zone 'America/Lima')::date - 7
    group by e.tienda_id, e.producto_id
  ) x where r = 2
) s
where e.tienda_id = s.tienda_id and e.producto_id = s.producto_id and e.tipo = 'whatsapp';

-- Visitas de personas que ya seguían al comercio (≈ 1 de cada 5)
insert into public.eventos_tienda (tienda_id, producto_id, dia, hora, tipo, movil, seguidor, conteo)
select t.id, null, (now() at time zone 'America/Lima')::date - i, 19, 'visita_comercio', true, true, 3 + i % 4
from public.tiendas t cross join generate_series(0, 29) i
where t.slug in ('textiles-wari', 'tecnopuno-accesorios')
on conflict on constraint eventos_tienda_clave do update set conteo = excluded.conteo;
