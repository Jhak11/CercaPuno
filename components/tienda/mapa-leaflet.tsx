"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";

const icono = () =>
  L.divIcon({
    className: "marcador-tienda",
    html: `<svg width="36" height="44" viewBox="0 0 36 44" aria-hidden="true"><path d="M18 43s15-14.1 15-25.5C33 8.9 26.3 2 18 2S3 8.9 3 17.5C3 28.9 18 43 18 43Z" fill="#1c71ad" stroke="#fff" stroke-width="2.5"/><circle cx="18" cy="17.5" r="6" fill="#fff"/></svg>`,
    iconSize: [36, 44],
    iconAnchor: [18, 43],
    popupAnchor: [0, -38],
  });

/**
 * Mapa con Leaflet directo (sin react-leaflet): el efecto crea el mapa y su limpieza lo destruye.
 * Así resiste el doble montaje de React 19 (Strict Mode y <Activity> al navegar).
 */
export default function MapaLeaflet({ lat, lng, nombre }: { lat: number; lng: number; nombre: string }) {
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    const mapa = L.map(el, {
      center: [lat, lng],
      zoom: 16,
      scrollWheelZoom: false,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa);
    L.marker([lat, lng], { icon: icono(), alt: nombre }).addTo(mapa).bindPopup(nombre);
    return () => {
      mapa.remove();
    };
  }, [lat, lng, nombre]);

  return <div ref={contenedor} className="h-full w-full" />;
}
