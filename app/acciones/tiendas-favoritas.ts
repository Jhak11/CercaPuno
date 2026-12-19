"use server";

import { refresh } from "next/cache";
import { esUuid } from "@/lib/db";
import { alternarTiendaFavorita, cambiarAvisoTienda } from "@/lib/datos-tiendas-favoritas";
import { obtenerSesionVigente } from "@/lib/sesion";

export type ResultadoMisTiendas = { ok: true; favorita: boolean } | { ok: false; motivo: "sin_sesion" | "invalido" | "propia" };

export async function alternarTiendaFavoritaAccion(tiendaId: string): Promise<ResultadoMisTiendas> {
  const sesion = await obtenerSesionVigente();
  if (!sesion) return { ok: false, motivo: "sin_sesion" };
  if (!esUuid(tiendaId)) return { ok: false, motivo: "invalido" };
  try {
    const favorita = await alternarTiendaFavorita(sesion.id, tiendaId);
    refresh();
    return { ok: true, favorita };
  } catch {
    // La política RLS impide guardar el comercio propio
    return { ok: false, motivo: "propia" };
  }
}

export async function cambiarAvisoTiendaAccion(tiendaId: string, notificar: boolean) {
  const sesion = await obtenerSesionVigente();
  if (!sesion || !esUuid(tiendaId)) return { ok: false };
  await cambiarAvisoTienda(sesion.id, tiendaId, notificar);
  refresh();
  return { ok: true };
}
