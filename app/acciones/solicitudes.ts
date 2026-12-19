"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { esUuid } from "@/lib/db";
import {
  cambiarEstadoSolicitud,
  crearSolicitud,
  editarSolicitud,
  eliminarRespuesta,
  eliminarSolicitud,
  guardarRespuesta,
} from "@/lib/datos-solicitudes";
import { miTienda } from "@/lib/datos-negocios";
import { ErrorImagen, guardarImagen } from "@/lib/imagenes";
import { camposDe, disponibilidad, erroresDe, idOpcional, precioOpcional, textoOpcional, type EstadoForm } from "@/lib/formularios";
import { obtenerSesionVigente } from "@/lib/sesion";

const esquemaSolicitud = z.object({
  nombre: z.string().trim().min(2, "Escribe qué producto buscas").max(120, "Máximo 120 caracteres"),
  caracteristicas: textoOpcional(600),
  categoria_id: idOpcional,
  zona_id: idOpcional,
});

/** Crear (sin id) o editar (con id) una solicitud. */
export async function guardarSolicitudAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const sesion = await obtenerSesionVigente();
  if (!sesion) return { error: "Tu sesión expiró. Vuelve a ingresar." };

  const campos = camposDe(form, ["nombre", "caracteristicas", "categoria_id", "zona_id"]);
  const datos = esquemaSolicitud.safeParse(campos);
  if (!datos.success) return { campos, errores: erroresDe(datos.error) };

  let foto_url: string | null | undefined;
  try {
    foto_url = (await guardarImagen(form.get("foto"), "solicitudes")) ?? (form.get("quitar_foto") === "1" ? null : undefined);
  } catch (e) {
    if (e instanceof ErrorImagen) return { campos, errores: { foto: e.message } };
    throw e;
  }

  const id = String(form.get("id") ?? "");
  let destino: string;
  if (esUuid(id)) {
    if (!(await editarSolicitud(sesion.id, id, { ...datos.data, foto_url }))) return { campos, error: "No puedes editar esta solicitud." };
    destino = `/solicitudes/${id}?aviso=editada`;
  } else {
    const nuevo = await crearSolicitud(sesion.id, { ...datos.data, foto_url: foto_url ?? null });
    destino = `/solicitudes/${nuevo}?aviso=publicada`;
  }
  revalidatePath("/solicitudes");
  revalidatePath("/cuenta/solicitudes");
  redirect(destino);
}

export async function cambiarEstadoSolicitudAccion(id: string, estado: "abierta" | "cerrada") {
  const sesion = await obtenerSesionVigente();
  if (!sesion || !esUuid(id)) return { ok: false };
  const ok = await cambiarEstadoSolicitud(sesion.id, id, estado);
  revalidatePath(`/solicitudes/${id}`);
  refresh();
  return { ok };
}

export async function eliminarSolicitudAccion(id: string) {
  const sesion = await obtenerSesionVigente();
  if (!sesion || !esUuid(id)) return;
  await eliminarSolicitud(sesion.id, id);
  revalidatePath("/cuenta/solicitudes");
  redirect("/cuenta/solicitudes?aviso=eliminada");
}

// ---------------------------------------------------------------- Respuestas de comerciantes

const esquemaRespuesta = z.object({
  mensaje: z.string().trim().min(2, "Escribe un mensaje para el comprador").max(600, "Máximo 600 caracteres"),
  precio: precioOpcional,
  disponibilidad,
  producto_id: z
    .string()
    .trim()
    .transform((v) => (esUuid(v) ? v : null)),
});

export async function responderSolicitudAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const sesion = await obtenerSesionVigente();
  if (!sesion || sesion.rol !== "comerciante") return { error: "Solo los comercios pueden responder solicitudes." };
  const tienda = await miTienda(sesion.id);
  if (!tienda) return { error: "Primero registra tu comercio en CercaPuno Negocios." };

  const solicitudId = String(form.get("solicitud_id") ?? "");
  const campos = camposDe(form, ["mensaje", "precio", "disponibilidad", "producto_id"]);
  const datos = esquemaRespuesta.safeParse(campos);
  if (!datos.success || !esUuid(solicitudId)) return { campos, errores: datos.success ? {} : erroresDe(datos.error) };

  try {
    await guardarRespuesta(sesion.id, tienda.id, solicitudId, datos.data);
  } catch (e) {
    if (/row-level security/.test(String((e as Error).message))) {
      return { campos, error: "Esta solicitud ya no recibe respuestas (está cerrada o venció)." };
    }
    throw e;
  }
  revalidatePath(`/solicitudes/${solicitudId}`);
  revalidatePath("/negocios/respuestas");
  return { ok: true, campos };
}

export async function eliminarRespuestaAccion(respuestaId: string, solicitudId: string) {
  const sesion = await obtenerSesionVigente();
  if (!sesion || !esUuid(respuestaId)) return;
  await eliminarRespuesta(sesion.id, respuestaId);
  revalidatePath(`/solicitudes/${solicitudId}`);
  revalidatePath("/negocios/respuestas");
  refresh();
}
