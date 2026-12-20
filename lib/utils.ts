import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { DIAS_FRESCURA } from "./taxonomia";

export function cn(...clases: ClassValue[]) {
  return twMerge(clsx(clases));
}

const formatoSoles = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

export function formatearPrecio(precio: number | string | null | undefined): string {
  if (precio === null || precio === undefined || precio === "") return "Precio a consultar";
  return formatoSoles.format(Number(precio));
}

const relativo = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

/** "hace 3 días", "hace 2 horas"… */
export function tiempoRelativo(fecha: Date | string, ahora = Date.now()): string {
  const seg = Math.round((new Date(fecha).getTime() - ahora) / 1000);
  const abs = Math.abs(seg);
  if (abs < 60) return "hace un momento";
  if (abs < 3600) return relativo.format(Math.round(seg / 60), "minute");
  if (abs < 86400) return relativo.format(Math.round(seg / 3600), "hour");
  if (abs < 86400 * 30) return relativo.format(Math.round(seg / 86400), "day");
  if (abs < 86400 * 365) return relativo.format(Math.round(seg / (86400 * 30)), "month");
  return relativo.format(Math.round(seg / (86400 * 365)), "year");
}

export function diasDesde(fecha: Date | string, ahora = Date.now()): number {
  return (ahora - new Date(fecha).getTime()) / 86_400_000;
}

export function estaDesactualizado(fecha: Date | string, ahora = Date.now()): boolean {
  return diasDesde(fecha, ahora) > DIAS_FRESCURA;
}

export function fechaLarga(fecha: Date | string): string {
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeStyle: "short", timeZone: "America/Lima" }).format(
    new Date(fecha),
  );
}

/** Enlace real de WhatsApp con mensaje precargado. */
export function enlaceWhatsApp(numero: string, mensaje: string): string {
  return `https://wa.me/${numero.replace(/\D/g, "")}?text=${encodeURIComponent(mensaje)}`;
}

export function formatearTelefono(numero: string): string {
  const n = numero.replace(/\D/g, "").replace(/^51/, "");
  return `+51 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
}

export function formatearDistancia(km: number | null | undefined): string | null {
  if (km === null || km === undefined) return null;
  return km < 1 ? `a ${Math.round(km * 1000)} m` : `a ${km.toFixed(1).replace(".", ",")} km`;
}

export function plural(n: number, singular: string, pluralTxt = `${singular}s`) {
  return `${n} ${n === 1 ? singular : pluralTxt}`;
}

/** Enlace al mapa externo (Google Maps abre la app nativa en móvil). */
export function enlaceMapa(lat: number, lng: number) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

/** Fecha de hoy en Puno (YYYY-MM-DD). */
export function hoyEnPuno() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
}

/**
 * Fecha sin hora (columna `date`): "24 dic". postgres.js la entrega como medianoche UTC,
 * por eso se formatea en UTC y no en la hora de Puno (que la correría al día anterior).
 */
export function formatearDia(fecha: Date | string, conAnio = false): string {
  const d = typeof fecha === "string" ? new Date(`${fecha.slice(0, 10)}T00:00:00Z`) : fecha;
  return new Intl.DateTimeFormat("es-PE", {
    day: "numeric",
    month: "short",
    ...(conAnio ? { year: "numeric" } : {}),
    timeZone: "UTC",
  })
    .format(d)
    .replace(".", "");
}

/** YYYY-MM-DD de una fecha sin hora (para inputs type="date"). */
export function diaIso(fecha: Date | string): string {
  return typeof fecha === "string" ? fecha.slice(0, 10) : fecha.toISOString().slice(0, 10);
}
