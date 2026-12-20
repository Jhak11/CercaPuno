"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { TiendaEnMapa } from "@/lib/datos";
import { describirApertura } from "@/lib/horario";
import { precioCorto, tiempoAPie, type Punto } from "@/lib/mapa";
import { DISPONIBILIDAD } from "@/lib/taxonomia";
import { enlaceMapa, formatearDistancia, formatearPrecio, plural } from "@/lib/utils";

export type TiendaMapa = TiendaEnMapa & {
  lat: number;
  lng: number;
  distancia: number | null;
};

type Props = {
  tiendas: TiendaMapa[];
  usuario: Punto | null;
  radioKm: number | null;
  seleccionada: string | null;
  resaltada: string | null;
  alSeleccionar: (id: string | null, origen: "mapa") => void;
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const etiquetaMarcador = (t: TiendaMapa) =>
  `${t.nombre}, desde ${precioCorto(t.desde)}, ${plural(t.productos.length, "producto")}, ${DISPONIBILIDAD[t.mejorDisp].corta.toLowerCase()}`;

function icono(t: TiendaMapa) {
  const n = t.productos.length;
  return L.divIcon({
    className: "marcador-precio-envoltura",
    html: `<span class="marcador-precio marcador-precio--${t.mejorDisp}">${esc(precioCorto(t.desde))}${n > 1 ? `<span class="marcador-precio__n">· ${n}</span>` : ""}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -38],
  });
}

function popup(t: TiendaMapa) {
  const ap = describirApertura(t.apertura);
  const dist = t.distancia !== null ? `${formatearDistancia(t.distancia)} · ${tiempoAPie(t.distancia)}` : "";
  const prods = t.productos
    .slice(0, 3)
    .map(
      (p) =>
        `<li><a data-interno href="/producto/${p.id}">${esc(p.nombre)}</a><span class="popup-precio">${esc(formatearPrecio(p.precio))}${p.descuento !== null ? ` · −${p.descuento} %` : ""}</span><span class="popup-disp popup-disp--${p.disponibilidad}">${DISPONIBILIDAD[p.disponibilidad].corta}</span></li>`,
    )
    .join("");
  const mas =
    t.productos.length > 3
      ? `<a data-interno class="popup-mas" href="/comercios/${t.slug}#catalogo">y ${t.productos.length - 3} más en el comercio</a>`
      : "";
  return `<div class="popup-tienda">
    <a data-interno class="popup-nombre" href="/comercios/${t.slug}">${esc(t.nombre)}</a>
    <p class="popup-meta"><span class="popup-ap popup-ap--${ap.tono}">${esc(ap.titulo)}</span>${t.zona ? ` · ${esc(t.zona)}` : ""}</p>
    ${dist ? `<p class="popup-dist">${esc(dist)}</p>` : ""}
    <ul>${prods}</ul>${mas}
    <a class="popup-llegar" href="${enlaceMapa(t.lat, t.lng)}" target="_blank" rel="noopener noreferrer">Cómo llegar ↗</a>
  </div>`;
}

/** Mapa de resultados con Leaflet directo (mismo patrón que mapa-leaflet: el efecto crea y destruye). */
export default function MapaResultadosLeaflet({
  tiendas,
  usuario,
  radioKm,
  seleccionada,
  resaltada,
  alSeleccionar,
}: Props) {
  const router = useRouter();
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const marcadores = useRef(new Map<string, L.Marker>());
  const capaUsuario = useRef<L.LayerGroup | null>(null);
  const alSel = useRef(alSeleccionar);
  const sel = useRef(seleccionada);
  useEffect(() => {
    alSel.current = alSeleccionar;
    sel.current = seleccionada;
  });

  // Crear el mapa con los marcadores
  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    const m = L.map(el, {
      scrollWheelZoom: window.matchMedia("(min-width: 1024px)").matches,
      zoomControl: true,
    });
    mapa.current = m;
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(m);
    const regs = marcadores.current;
    for (const t of tiendas) {
      const mk = L.marker([t.lat, t.lng], {
        icon: icono(t),
        alt: etiquetaMarcador(t),
        title: etiquetaMarcador(t),
        keyboard: true,
        riseOnHover: true,
      })
        .addTo(m)
        .bindPopup(popup(t), {
          maxWidth: 280,
          minWidth: 220,
          autoPanPadding: [24, 24],
        });
      mk.on("click", () => alSel.current(t.id, "mapa"));
      // Solo deselecciona si se cerró el popup del comercio seleccionado (no al cambiar a otra)
      mk.on("popupclose", () => {
        if (sel.current === t.id) alSel.current(null, "mapa");
      });
      regs.set(t.id, mk);
    }
    capaUsuario.current = L.layerGroup().addTo(m);
    // Enlaces internos del popup: navegación del lado del cliente
    const clic = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-interno]");
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      router.push(a.getAttribute("href")!);
    };
    el.addEventListener("click", clic);
    // Si el contenedor cambia de tamaño (sticky, rotación del móvil), recalcular las teselas
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      el.removeEventListener("click", clic);
      regs.clear();
      m.remove();
      mapa.current = null;
    };
  }, [tiendas, router]);

  // Ubicación del usuario y radio de búsqueda; encuadre que incluye al usuario
  useEffect(() => {
    const m = mapa.current;
    const capa = capaUsuario.current;
    if (!m || !capa) return;
    capa.clearLayers();
    const puntos: L.LatLngExpression[] = tiendas.map((t) => [t.lat, t.lng]);
    if (usuario) {
      if (radioKm)
        L.circle([usuario.lat, usuario.lng], {
          radius: radioKm * 1000,
          className: "radio-busqueda",
          interactive: false,
        }).addTo(capa);
      L.marker([usuario.lat, usuario.lng], {
        icon: L.divIcon({
          className: "punto-usuario-envoltura",
          html: '<span class="punto-usuario"></span>',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        }),
        alt: "Tu ubicación",
        title: "Tú estás aquí",
        keyboard: false,
        zIndexOffset: 1000,
      })
        .addTo(capa)
        .bindTooltip("Tú estás aquí", { direction: "top", offset: [0, -10] });
      puntos.push([usuario.lat, usuario.lng]);
    }
    if (puntos.length === 1) m.setView(puntos[0], 16);
    else if (puntos.length) m.fitBounds(L.latLngBounds(puntos), { padding: [48, 48], maxZoom: 17 });
  }, [tiendas, usuario, radioKm]);

  // Selección y resaltado sin reconstruir el mapa
  useEffect(() => {
    for (const t of tiendas) {
      const mk = marcadores.current.get(t.id);
      if (!mk) continue;
      const activo = t.id === seleccionada || t.id === resaltada;
      // Cambiar la clase (no el ícono) conserva el foco del teclado sobre el marcador
      mk.getElement()?.querySelector(".marcador-precio")?.classList.toggle("marcador-precio--activo", activo);
      mk.setZIndexOffset(activo ? 900 : 0);
    }
  }, [tiendas, seleccionada, resaltada]);

  useEffect(() => {
    if (!seleccionada) return;
    const mk = marcadores.current.get(seleccionada);
    if (mk && !mk.isPopupOpen()) mk.openPopup();
  }, [seleccionada]);

  return <div ref={contenedor} className="h-full w-full" />;
}
