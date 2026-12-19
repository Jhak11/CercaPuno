-- 0010 · Tercer rol: administrador (CercaPuno Admin)
-- Va en un archivo aparte: un valor nuevo de enum no puede usarse en la misma
-- transacción en que se crea, y 0011 ya lo usa.
alter type public.rol_usuario add value if not exists 'administrador';
