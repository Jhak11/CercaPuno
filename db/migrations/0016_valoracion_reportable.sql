-- 0016 · Las reseñas (comentarios de valoraciones) se pueden reportar y moderar.
-- Va en un archivo aparte: un valor nuevo de enum no puede usarse en la misma
-- transacción en que se crea, y 0017 ya lo usa.
alter type public.tipo_objetivo add value if not exists 'valoracion';
