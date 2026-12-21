-- =====================================================================
-- Vacía el contenido y las cuentas para recargar db/demo.sql.
-- Conserva: taxonomía (zonas, categorías), planes, migraciones y los administradores.
-- Lo usa `node scripts/db.mjs demo --confirmar` (en una transacción).
-- =====================================================================
truncate public.eventos_tienda, public.guardados, public.horarios_tienda, public.interesados_solicitud,
         public.notificaciones, public.notificaciones_silenciadas, public.ofertas, public.recuperaciones_password,
         public.reportes, public.respuestas_no_tenia, public.respuestas, public.solicitudes, public.suscripciones,
         public.tiendas_favoritas, public.valoraciones, public.productos, public.tiendas, public.bitacora_admin;

-- Cuentas: el perfil se borra en cascada desde auth.users
delete from auth.users u
where not exists (select 1 from public.perfiles p where p.id = u.id and p.rol = 'administrador');
