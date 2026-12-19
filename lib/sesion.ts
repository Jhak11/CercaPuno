import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { comoUsuario } from "./db";
import { COOKIE_SESION, DURACION_SESION_S, firmarSesion, verificarSesion, type Rol, type Sesion } from "./jwt";
import { COOKIE_MODO } from "./modo";

/** Lee la sesión actual (una vez por petición). */
export const obtenerSesion = cache(async (): Promise<Sesion | null> => {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  if (!token) return null;
  await io(); // jwtVerify lee la hora actual: se evalúa en cada petición
  return verificarSesion(token);
});

/**
 * Estado real de la cuenta. El token puede seguir siendo válido aunque la cuenta
 * ya no exista (p. ej. tras reiniciar la BD), esté suspendida o haya cambiado de rol.
 */
const estadoCuenta = cache(async (id: string) => {
  const [fila] = await comoUsuario(
    id,
    (tx) => tx<{ rol: Rol; suspendida: boolean }[]>`
      select rol, suspendido_en is not null as suspendida from perfiles where id = ${id}::uuid`,
  );
  return fila ?? null;
});

/**
 * Sesión confirmada contra la BD: si la cuenta no existe o fue suspendida, limpia la
 * cookie vía /salir. El rol se toma de la BD, así un cambio de rol surte efecto al instante.
 */
export async function obtenerSesionVigente(): Promise<Sesion | null> {
  const s = await obtenerSesion();
  if (!s) return null;
  const cuenta = await estadoCuenta(s.id);
  if (!cuenta) redirect("/salir?motivo=sesion-expirada");
  if (cuenta.suspendida) redirect("/salir?motivo=cuenta-suspendida");
  return { ...s, rol: cuenta.rol };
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

/** Exige cuenta de administrador (CercaPuno Admin), comprobada contra la BD. */
export async function exigirAdmin(volverA: string): Promise<Sesion> {
  const s = await exigirSesion(volverA);
  if (s.rol !== "administrador") redirect("/cuenta/perfil?aviso=solo-administradores");
  return s;
}

export async function iniciarSesion(s: Sesion) {
  const c = await cookies();
  c.delete(COOKIE_MODO); // cada ingreso empieza en el entorno propio del rol
  c.set(COOKIE_SESION, await firmarSesion(s), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACION_SESION_S,
  });
}

export async function cerrarSesion() {
  const c = await cookies();
  c.delete(COOKIE_SESION);
  c.delete(COOKIE_MODO);
}
