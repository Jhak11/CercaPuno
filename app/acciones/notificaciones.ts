"use server";

import { refresh } from "next/cache";
import { borrarLeidas, marcarLeida, marcarLeidasPorEnlace, marcarTodasLeidas } from "@/lib/datos-notificaciones";
import { perfilDeAvisos } from "@/lib/modo";
import { obtenerSesion } from "@/lib/sesion";

export async function marcarLeidaAccion(id: string) {
  const s = await obtenerSesion();
  if (!s) return;
  await marcarLeida(s.id, id);
  refresh();
}

export async function marcarLeidasPorEnlaceAccion(enlace: string) {
  const s = await obtenerSesion();
  if (!s || !enlace.startsWith("/")) return;
  // Solo se refresca la interfaz si de verdad había avisos pendientes.
  if ((await marcarLeidasPorEnlace(s.id, enlace)) > 0) refresh();
}

/** `enPanel`: cada perfil (comprador o panel) limpia solo sus propios avisos. */
export async function marcarTodasLeidasAccion(enPanel = false) {
  const s = await obtenerSesion();
  if (!s) return;
  await marcarTodasLeidas(s.id, perfilDeAvisos(s.rol, enPanel === true));
  refresh();
}

export async function borrarLeidasAccion(enPanel = false) {
  const s = await obtenerSesion();
  if (!s) return;
  await borrarLeidas(s.id, perfilDeAvisos(s.rol, enPanel === true));
  refresh();
}
