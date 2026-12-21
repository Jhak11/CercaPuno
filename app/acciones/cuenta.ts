"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { esUuid } from "@/lib/db";
import { actualizarPerfil, alternarGuardado, idsGuardados } from "@/lib/datos";
import { iniciarSesion, obtenerSesion, obtenerSesionVigente } from "@/lib/sesion";
import type { EstadoFormulario } from "./auth";

export type ResultadoGuardar = { ok: true; guardado: boolean } | { ok: false; motivo: "sin_sesion" | "invalido" };

export async function alternarGuardadoAccion(productoId: string): Promise<ResultadoGuardar> {
  const sesion = await obtenerSesionVigente(); // se verifica en el servidor, nunca se confía en el cliente
  if (!sesion) return { ok: false, motivo: "sin_sesion" };
  if (!esUuid(productoId)) return { ok: false, motivo: "invalido" };
  const guardado = await alternarGuardado(sesion.id, productoId);
  revalidatePath("/cuenta/guardados");
  refresh(); // la página actual recibe el estado nuevo en la misma respuesta
  return { ok: true, guardado };
}

const esquemaPerfil = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre (mínimo 2 letras)").max(60),
  telefono: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || /^9\d{8}$/.test(v), "Escribe un celular de 9 dígitos que empiece con 9"),
});

export async function guardarPerfil(_prev: EstadoFormulario, form: FormData): Promise<EstadoFormulario & { ok?: boolean }> {
  const sesion = await obtenerSesionVigente();
  if (!sesion) return { error: "Tu sesión expiró. Vuelve a ingresar." };
  const campos = { nombre: String(form.get("nombre") ?? ""), telefono: String(form.get("telefono") ?? "") };
  const datos = esquemaPerfil.safeParse(campos);
  if (!datos.success) {
    return { campos, errores: Object.fromEntries(datos.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  await actualizarPerfil(sesion.id, { nombre: datos.data.nombre, telefono: datos.data.telefono || null });
  await iniciarSesion({ ...sesion, nombre: datos.data.nombre });
  revalidatePath("/cuenta/perfil");
  revalidatePath("/negocios/perfil");
  revalidatePath("/admin/perfil");
  return { ok: true, campos };
}

/** Ids guardados de quien navega: los corazones de las tarjetas los piden una sola vez por visita. */
export async function misGuardadosAccion(): Promise<{ conSesion: boolean; ids: string[] }> {
  const sesion = await obtenerSesion();
  if (!sesion) return { conSesion: false, ids: [] };
  return { conSesion: true, ids: [...(await idsGuardados(sesion.id))] };
}
