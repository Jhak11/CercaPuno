import { SignJWT, jwtVerify } from "jose";

/** Token de sesión. Módulo sin dependencias de Next para usarlo también en proxy.ts. */

export const COOKIE_SESION = "cp_sesion";
export const DURACION_SESION_S = 60 * 60 * 24 * 7; // 7 días

export type Rol = "consumidor" | "comerciante" | "administrador";

export type Sesion = {
  id: string;
  nombre: string;
  rol: Rol;
};

const clave = () => new TextEncoder().encode(process.env.SESSION_SECRET);

export async function firmarSesion(s: Sesion): Promise<string> {
  return new SignJWT({ nombre: s.nombre, rol: s.rol })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(s.id)
    .setIssuedAt()
    .setExpirationTime(`${DURACION_SESION_S}s`)
    .sign(clave());
}

export async function verificarSesion(token: string | undefined): Promise<Sesion | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, clave(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return {
      id: payload.sub,
      nombre: String(payload.nombre ?? ""),
      rol: payload.rol === "comerciante" || payload.rol === "administrador" ? payload.rol : "consumidor",
    };
  } catch {
    return null;
  }
}
