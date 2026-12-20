"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { comoServicio } from "@/lib/db";
import { COOKIE_MODO, MODO_COMPRADOR, conAvisoCambio, destinoDePanel, esRutaDeComprador, panelDe } from "@/lib/modo";
import { cerrarSesion, iniciarSesion, obtenerSesionVigente } from "@/lib/sesion";
import type { Rol } from "@/lib/jwt";

export type EstadoFormulario = {
  error?: string;
  campos?: Record<string, string>;
  errores?: Partial<Record<string, string>>;
};

/** Solo rutas internas (evita redirecciones abiertas) y acordes al rol. */
function destinoSeguro(valor: FormDataEntryValue | null, rol: Rol) {
  const porDefecto = rol === "comerciante" ? "/negocios" : rol === "administrador" ? "/admin" : "/";
  const v = typeof valor === "string" ? valor : "";
  if (!v.startsWith("/") || v.startsWith("//")) return porDefecto;
  if (v.startsWith("/negocios") && rol !== "comerciante") return "/cuenta/perfil?aviso=solo-comerciantes";
  if (v.startsWith("/admin") && rol !== "administrador") return "/cuenta/perfil?aviso=solo-administradores";
  return v;
}

const esquemaIngreso = z.object({
  email: z.email("Escribe un correo válido, por ejemplo nombre@correo.com").trim().toLowerCase(),
  password: z.string().min(1, "Escribe tu contraseña"),
});

export async function ingresar(_prev: EstadoFormulario, form: FormData): Promise<EstadoFormulario> {
  const datos = esquemaIngreso.safeParse({ email: form.get("email"), password: form.get("password") });
  const campos = { email: String(form.get("email") ?? "") };
  if (!datos.success) {
    return { campos, errores: Object.fromEntries(datos.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }

  const [usuario] = await comoServicio(
    (tx) => tx<{ id: string; encrypted_password: string; nombre: string; rol: Rol; suspendido_en: Date | null }[]>`
      select * from credenciales_de(${datos.data.email})`,
  );

  const valido = usuario ? await bcrypt.compare(datos.data.password, usuario.encrypted_password) : false;
  if (!usuario || !valido) {
    return { campos, error: "El correo o la contraseña no coinciden. Revisa e inténtalo de nuevo." };
  }

  if (usuario.suspendido_en) {
    return {
      campos,
      error: "Tu cuenta está suspendida por incumplir las normas de CercaPuno. Si crees que es un error, escríbenos desde la página de Ayuda.",
    };
  }

  await iniciarSesion({ id: usuario.id, nombre: usuario.nombre, rol: usuario.rol });
  redirect(destinoSeguro(form.get("siguiente"), usuario.rol));
}

const esquemaRegistro = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre (mínimo 2 letras)").max(60, "Máximo 60 caracteres"),
  email: z.email("Escribe un correo válido, por ejemplo nombre@correo.com").trim().toLowerCase(),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(72),
  rol: z.enum(["consumidor", "comerciante"], { message: "Elige cómo usarás CercaPuno" }),
});

export async function registrarse(_prev: EstadoFormulario, form: FormData): Promise<EstadoFormulario> {
  const crudo = {
    nombre: form.get("nombre"),
    email: form.get("email"),
    password: form.get("password"),
    rol: form.get("rol"),
  };
  const campos = { nombre: String(crudo.nombre ?? ""), email: String(crudo.email ?? ""), rol: String(crudo.rol ?? "") };
  const datos = esquemaRegistro.safeParse(crudo);
  if (!datos.success) {
    return { campos, errores: Object.fromEntries(datos.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }

  const hash = await bcrypt.hash(datos.data.password, 10);
  let id: string;
  try {
    const [fila] = await comoServicio(
      (tx) => tx<{ id: string }[]>`
        select registrar_usuario(${datos.data.email}, ${hash}, ${tx.json({ nombre: datos.data.nombre, rol: datos.data.rol })}) as id`,
    );
    id = fila.id;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") {
      return { campos, errores: { email: "Ya existe una cuenta con este correo. ¿Quieres ingresar?" } };
    }
    throw e;
  }

  await iniciarSesion({ id, nombre: datos.data.nombre, rol: datos.data.rol });
  redirect(destinoSeguro(form.get("siguiente"), datos.data.rol));
}

export async function salir() {
  await cerrarSesion();
  redirect("/");
}

/**
 * Cambio explícito de entorno para comerciantes y administradores:
 * "comprador" abre el sitio público; "panel" vuelve a Negocios o Admin.
 */
/**
 * Cambia entre los dos perfiles de la cuenta (comprador ⇄ Negocios/Admin).
 * `destino` es opcional y solo se acepta si pertenece al entorno de llegada.
 * La llegada lleva ?cambio=… para que la interfaz confirme en qué perfil se está.
 */
export async function cambiarModoAccion(modo: "comprador" | "panel", destino?: string) {
  const sesion = await obtenerSesionVigente();
  const panel = sesion ? panelDe(sesion.rol) : null;
  if (!sesion || !panel) redirect("/");
  const c = await cookies();
  if (modo === "comprador") {
    c.set(COOKIE_MODO, MODO_COMPRADOR, { sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });
    const ruta = typeof destino === "string" && destino.startsWith("/") && !destino.startsWith("//") && esRutaDeComprador(destino.split(/[?#]/)[0]) ? destino : "/";
    redirect(conAvisoCambio(ruta, "comprador"));
  }
  c.delete(COOKIE_MODO);
  redirect(conAvisoCambio(destinoDePanel(sesion.rol, destino) ?? panel, "panel"));
}
