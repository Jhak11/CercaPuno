import { cookies } from "next/headers";
import { COOKIE_MODO, MODO_COMPRADOR, NOMBRE_PANEL, panelDe } from "@/lib/modo";
import { obtenerSesion } from "@/lib/sesion";
import { BandaModoCliente } from "./banda-modo-cliente";

/**
 * Indicador de entorno en el sitio de compradores para comerciantes y administradores:
 * "explorando como comprador" (con vuelta al panel) o "vista previa" (abierta desde el panel).
 */
export async function BandaModo() {
  const sesion = await obtenerSesion();
  const panel = sesion ? panelDe(sesion.rol) : null;
  if (!sesion || !panel) return null;
  const comprador = (await cookies()).get(COOKIE_MODO)?.value === MODO_COMPRADOR;
  return (
    <BandaModoCliente
      nombrePanel={NOMBRE_PANEL[sesion.rol] ?? "tu panel"}
      entorno={sesion.rol === "administrador" ? "admin" : "negocios"}
      comprador={comprador}
    />
  );
}
