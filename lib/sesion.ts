import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { comoUsuario } from "./db";
import { COOKIE_SESION, DURACION_SESION_S, firmarSesion, verificarSesion, type Sesion } from "./jwt";

/** Lee la sesión actual (una vez por petición). */
export const obtenerSesion = cache(async (): Promise<Sesion | null> => {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  if (!token) return null;
  await io(); // jwtVerify lee la hora actual: se evalúa en cada petición
  return verificarSesion(token);
});

/** El token puede seguir siendo válido aunque la cuenta ya no exista (p. ej. tras reiniciar la BD). */
const usuarioExiste = cache(async (id: string) => {
  const filas = await comoUsuario(id, (tx) => tx`select 1 from perfiles where id = ${id}::uuid`);
  return filas.length > 0;
});

/** Sesión confirmada contra la BD; si la cuenta no existe, limpia la cookie vía /salir. */
export async function obtenerSesionVigente(): Promise<Sesion | null> {
  const s = await obtenerSesion();
  if (s && !(await usuarioExiste(s.id))) redirect("/salir?motivo=sesion-expirada");
  return s;
}

/** Exige sesión; si no hay, envía a /ingresar y vuelve después. */
export async function exigirSesion(volverA: string): Promise<Sesion> {
  const s = await obtenerSesionVigente();
  if (!s) redirect(`/ingresar?siguiente=${encodeURIComponent(volverA)}`);
  return s;
}

/** Exige cuenta de comerciante. La comprobación del proxy es solo optimista. */
export async function exigirComerciante(volverA: string): Promise<Sesion> {
  const s = await exigirSesion(volverA);
  if (s.rol !== "comerciante") redirect("/cuenta/perfil?aviso=solo-comerciantes");
  return s;
}

export async function iniciarSesion(s: Sesion) {
  (await cookies()).set(COOKIE_SESION, await firmarSesion(s), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACION_SESION_S,
  });
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE_SESION);
}
