/** Utilidades de la vista de mapa (seguras en cliente). */

export type Punto = { lat: number; lng: number };

/** Distancia en km entre dos puntos (fórmula del haversine). */
export function distanciaKm(a: Punto, b: Punto) {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Convierte la distancia en algo que se siente: minutos caminando a 5 km/h. */
export function tiempoAPie(km: number) {
  const min = Math.max(1, Math.round((km / 5) * 60));
  return min < 60 ? `~${min} min a pie` : `~${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min ` : ""}a pie`;
}

/** Precio compacto para la etiqueta del marcador: "S/ 35" o "S/ 7.50". */
export function precioCorto(precio: number | null) {
  if (precio === null) return "Consultar";
  return `S/ ${Number.isInteger(precio) ? precio : precio.toFixed(2)}`;
}
