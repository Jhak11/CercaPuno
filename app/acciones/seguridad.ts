"use server";

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { refresh, revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AVISOS_CONFIGURABLES, fijarSilenciados, type GrupoAvisos } from "@/lib/datos-cuenta";
import { comoServicio, comoUsuario } from "@/lib/db";
import { cerrarSesion, iniciarSesion, obtenerSesionVigente } from "@/lib/sesion";
import type { EstadoFormulario } from "./auth";

type Estado = EstadoFormulario & { ok?: boolean };

const nuevaContrasena = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(72, "Máximo 72 caracteres");

const errores = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));

async function contrasenaCorrecta(usuarioId: string, password: string) {
  const [f] = await comoServicio((tx) => tx<{ hash: string | null }[]>`select hash_de(${usuarioId}::uuid) as hash`);
  return f?.hash ? bcrypt.compare(password, f.hash) : false;
}

function revalidarAjustes() {
  revalidatePath("/cuenta/perfil");
  revalidatePath("/negocios/perfil");
  revalidatePath("/admin/perfil");
}

// ------------------------------------------------------------------ 1. Cambiar contraseña

const esquemaCambio = z
  .object({ actual: z.string().min(1, "Escribe tu contraseña actual"), nueva: nuevaContrasena, confirmar: z.string() })
  .refine((d) => d.nueva === d.confirmar, { path: ["confirmar"], message: "Las contraseñas no coinciden" })
  .refine((d) => d.nueva !== d.actual, { path: ["nueva"], message: "Elige una contraseña distinta de la actual" });

export async function cambiarContrasena(_prev: Estado, form: FormData): Promise<Estado> {
  const sesion = await obtenerSesionVigente();
  if (!sesion) return { error: "Tu sesión expiró. Vuelve a ingresar." };
  const datos = esquemaCambio.safeParse({
    actual: form.get("actual") ?? "",
    nueva: form.get("nueva") ?? "",
    confirmar: form.get("confirmar") ?? "",
  });
  if (!datos.success) return { errores: errores(datos.error) };
  if (!(await contrasenaCorrecta(sesion.id, datos.data.actual))) {
    return { errores: { actual: "La contraseña actual no es correcta" } };
  }
  const hash = await bcrypt.hash(datos.data.nueva, 10);
  await comoServicio((tx) => tx`select cambiar_password(${sesion.id}::uuid, ${hash})`);
  revalidarAjustes();
  return { ok: true };
}

// ------------------------------------------------------------------ 2. Recuperar contraseña

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export type EstadoRecuperacion = EstadoFormulario & { enviado?: boolean; enlaceDev?: string };

export async function solicitarRecuperacion(_prev: EstadoRecuperacion, form: FormData): Promise<EstadoRecuperacion> {
  const email = z.email("Escribe un correo válido, por ejemplo nombre@correo.com").trim().toLowerCase();
  const datos = email.safeParse(form.get("email"));
  const campos = { email: String(form.get("email") ?? "") };
  if (!datos.success) return { campos, errores: { email: datos.error.issues[0].message } };

  const token = randomBytes(32).toString("base64url");
  const [f] = await comoServicio(
    (tx) => tx<{ nombre: string | null }[]>`select crear_recuperacion(${datos.data}, ${hashToken(token)}) as nombre`,
  );

  let enlaceDev: string | undefined;
  if (f?.nombre) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? "cercapuno.vercel.app";
    const protocolo = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    const enlace = `${protocolo}://${host}/recuperar/${token}`;
    // Aún no hay envío de correo: en desarrollo el enlace se muestra en consola y en pantalla.
    // En producción se enviará por correo (Supabase Auth: resetPasswordForEmail) y nunca se muestra.
    if (process.env.NODE_ENV !== "production") {
      console.info(`[recuperar] Enlace para ${datos.data}: ${enlace}`);
      enlaceDev = enlace;
    }
  }
  // Misma respuesta exista o no la cuenta: no revela qué correos están registrados
  return { enviado: true, campos, enlaceDev };
}

export async function recuperacionVigente(token: string) {
  if (!/^[\w-]{20,100}$/.test(token)) return false;
  const [f] = await comoServicio((tx) => tx<{ ok: boolean }[]>`select recuperacion_vigente(${hashToken(token)}) as ok`);
  return !!f?.ok;
}

const esquemaRestablecer = z
  .object({ token: z.string().regex(/^[\w-]{20,100}$/), nueva: nuevaContrasena, confirmar: z.string() })
  .refine((d) => d.nueva === d.confirmar, { path: ["confirmar"], message: "Las contraseñas no coinciden" });

export async function restablecerContrasena(_prev: EstadoFormulario, form: FormData): Promise<EstadoFormulario> {
  const datos = esquemaRestablecer.safeParse({
    token: form.get("token") ?? "",
    nueva: form.get("nueva") ?? "",
    confirmar: form.get("confirmar") ?? "",
  });
  if (!datos.success) return { errores: errores(datos.error) };
  const hash = await bcrypt.hash(datos.data.nueva, 10);
  const [f] = await comoServicio(
    (tx) => tx<{ ok: boolean }[]>`select usar_recuperacion(${hashToken(datos.data.token)}, ${hash}) as ok`,
  );
  if (!f?.ok) return { error: "Este enlace venció o ya se usó. Pide uno nuevo." };
  await cerrarSesion(); // se ingresa de nuevo con la contraseña nueva
  redirect("/ingresar?aviso=contrasena-restablecida");
}

// ------------------------------------------------------------------ 3. Preferencias de notificaciones

export async function fijarAvisoAccion(grupo: GrupoAvisos, clave: string, activo: boolean) {
  const sesion = await obtenerSesionVigente();
  if (!sesion) return { ok: false as const };
  const opcion = AVISOS_CONFIGURABLES[grupo]?.find((o) => o.clave === clave);
  if (!opcion) return { ok: false as const };
  // Los avisos de Negocios solo los configura una cuenta con comercio
  if (grupo === "negocios" && sesion.rol !== "comerciante") return { ok: false as const };
  await fijarSilenciados(sesion.id, opcion.tipos, activo === true);
  refresh();
  return { ok: true as const };
}

// ------------------------------------------------------------------ 4. Abrir mi comercio

export async function abrirMiComercio() {
  const sesion = await obtenerSesionVigente();
  if (!sesion) redirect("/ingresar?siguiente=/cuenta/perfil");
  if (sesion.rol === "consumidor") {
    await comoUsuario(sesion.id, (tx) => tx`select abrir_mi_comercio()`);
    // El token lleva el rol: se renueva para que el proxy deje entrar a Negocios
    await iniciarSesion({ ...sesion, rol: "comerciante" });
  }
  redirect("/negocios?cambio=panel");
}

// ------------------------------------------------------------------ 5. Eliminar la cuenta

export async function eliminarCuenta(_prev: EstadoFormulario, form: FormData): Promise<EstadoFormulario> {
  const sesion = await obtenerSesionVigente();
  if (!sesion) return { error: "Tu sesión expiró. Vuelve a ingresar." };
  if (sesion.rol === "administrador") {
    return { error: "Una cuenta de administrador no se elimina desde aquí. Pide a otro administrador que cambie tu rol primero." };
  }
  const password = String(form.get("password") ?? "");
  if (String(form.get("confirmacion") ?? "").trim().toUpperCase() !== "ELIMINAR") {
    return { errores: { confirmacion: "Escribe ELIMINAR para confirmar" } };
  }
  if (!password) return { errores: { password: "Escribe tu contraseña" } };
  if (!(await contrasenaCorrecta(sesion.id, password))) {
    return { errores: { password: "La contraseña no es correcta" } };
  }
  await comoServicio((tx) => tx`select eliminar_cuenta(${sesion.id}::uuid)`);
  await cerrarSesion();
  redirect("/cuenta-eliminada");
}
