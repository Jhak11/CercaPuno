"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { TiendaResumen } from "@/lib/datos";
import { describirApertura } from "@/lib/horario";
import { tiempoAPie, type Punto } from "@/lib/mapa";
import { enlaceMapa, formatearDistancia, plural } from "@/lib/utils";

export type ComercioMapa = TiendaResumen & {
  lat: number;
  lng: number;
  distancia: number | null;
  n: number;
};

type Props = {
  comercios: ComercioMapa[];
  usuario: Punto | null;
  seleccionado: string | null;
  resaltado: string | null;
  alSeleccionar: (id: string | null) => void;
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function icono(c: ComercioMapa) {
  const tono = describirApertura(c.apertura).tono;
  const clase = tono === "abierto" || tono === "pronto" ? "disponible" : "agotado";
  return L.divIcon({
    className: "marcador-precio-envoltura",
    html: `<span class="marcador-precio marcador-precio--${clase} marcador-numero">${c.n}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -38],
  });
}

function popup(c: ComercioMapa) {
  const ap = describirApertura(c.apertura);
  const dist = c.distancia !== null ? `${formatearDistancia(c.distancia)} · ${tiempoAPie(c.distancia)}` : "";
  const foto = c.portada_url ? `<img class="popup-foto" src="${esc(c.portada_url)}" alt="" />` : "";
  return `<div class="popup-tienda">
    ${foto}
    <a data-interno class="popup-nombre" href="/comercios/${c.slug}">${c.n}. ${esc(c.nombre)}</a>
    <p class="popup-meta"><span class="popup-ap popup-ap--${ap.tono}">${esc(ap.titulo)}</span>${c.rubro ? ` · ${esc(c.rubro)}` : ""}</p>
    ${dist ? `<p class="popup-dist">${esc(dist)}</p>` : ""}
    <p class="popup-dist">${esc(plural(c.productos_activos, "producto"))}${c.productos_disponibles ? ` · ${c.productos_disponibles} disponibles` : ""}</p>
    <a data-interno class="popup-mas" href="/comercios/${c.slug}">Ver comercio →</a>
    <a class="popup-llegar" href="${enlaceMapa(c.lat, c.lng)}" target="_blank" rel="noopener noreferrer">Cómo llegar ↗</a>
  </div>`;
}

/** Mapa del directorio: marcadores numerados que coinciden con la lista (mismo patrón que el mapa de búsqueda). */
export default function MapaComerciosLeaflet({ comercios, usuario, seleccionado, resaltado, alSeleccionar }: Props) {
  const router = useRouter();
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const marcadores = useRef(new Map<string, L.Marker>());
  const capaUsuario = useRef<L.LayerGroup | null>(null);
  const encuadre = useRef<(() => void) | null>(null);
  const alSel = useRef(alSeleccionar);
  const sel = useRef(seleccionado);
  useEffect(() => {
    alSel.current = alSeleccionar;
    sel.current = seleccionado;
  });

  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    const m = L.map(el, {
      scrollWheelZoom: window.matchMedia("(min-width: 1024px)").matches,
    });
    mapa.current = m;
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(m);
    const regs = marcadores.current;
    for (const c of comercios) {
      const etiqueta = `${c.n}. ${c.nombre}, ${describirApertura(c.apertura).titulo.toLowerCase()}`;
      const mk = L.marker([c.lat, c.lng], {
        icon: icono(c),
        alt: etiqueta,
        title: etiqueta,
        keyboard: true,
        riseOnHover: true,
      })
        .addTo(m)
        .bindPopup(popup(c), {
          maxWidth: 260,
          minWidth: 220,
          autoPanPadding: [24, 24],
        });
      mk.on("click", () => alSel.current(c.id));
      mk.on("popupclose", () => {
        if (sel.current === c.id) alSel.current(null);
      });
      regs.set(c.id, mk);
    }
    capaUsuario.current = L.layerGroup().addTo(m);
    const clic = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-interno]");
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      router.push(a.getAttribute("href")!);
    };
    el.addEventListener("click", clic);
    // Si el contenedor cambia de tamaño (rejilla, rotación), recalcular y volver a encuadrar mientras el usuario no haya movido el mapa
    let movido = false;
    m.on("dragstart", () => (movido = true));
    const ro = new ResizeObserver(() => {
      m.invalidateSize();
      if (!movido && encuadre.current) encuadre.current();
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      el.removeEventListener("click", clic);
      regs.clear();
      m.remove();
      mapa.current = null;
    };
  }, [comercios, router]);

  useEffect(() => {
    const m = mapa.current;
    const capa = capaUsuario.current;
    if (!m || !capa) return;
    capa.clearLayers();
    const puntos: L.LatLngExpression[] = comercios.map((c) => [c.lat, c.lng]);
    if (usuario) {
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
    encuadre.current = () => {
      if (puntos.length === 1) m.setView(puntos[0], 16);
      else if (puntos.length) m.fitBounds(L.latLngBounds(puntos), { padding: [48, 48], maxZoom: 17 });
    };
    encuadre.current();
  }, [comercios, usuario]);

  useEffect(() => {
    for (const c of comercios) {
      const mk = marcadores.current.get(c.id);
      if (!mk) continue;
      const activo = c.id === seleccionado || c.id === resaltado;
      mk.getElement()?.querySelector(".marcador-precio")?.classList.toggle("marcador-precio--activo", activo);
      mk.setZIndexOffset(activo ? 900 : 0);
    }
  }, [comercios, seleccionado, resaltado]);

  useEffect(() => {
    if (!seleccionado) return;
    const mk = marcadores.current.get(seleccionado);
    if (mk && !mk.isPopupOpen()) mk.openPopup();
  }, [seleccionado]);

  return <div ref={contenedor} className="h-full w-full" />;
}
