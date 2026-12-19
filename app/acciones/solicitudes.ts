"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { esUuid } from "@/lib/db";
import {
  alternarInteres,
  alternarNoTenia,
  cambiarEstadoSolicitud,
  crearSolicitud,
  editarSolicitud,
  eliminarRespuesta,
  eliminarSolicitud,
  guardarRespuesta,
  pedidosParecidos,
} from "@/lib/datos-solicitudes";
import { miTienda } from "@/lib/datos-negocios";
import { ErrorImagen, guardarImagen } from "@/lib/imagenes";
import { camposDe, disponibilidad, erroresDe, idOpcional, precioOpcional, textoOpcional, type EstadoForm } from "@/lib/formularios";
import { obtenerSesionVigente } from "@/lib/sesion";

/** Un número de celular peruano escrito en el texto (9 dígitos que empiezan con 9, con o sin +51 y separadores). */
const TELEFONO = /(?:\+?51[\s.-]*)?9(?:[\s.-]*\d){8}/;
const sinTelefono = (v: string | null) => !v || !TELEFONO.test(v);
const AVISO_TELEFONO = "No escribas tu número aquí: este texto es público. Si quieres que te escriban, usa la opción de WhatsApp de abajo.";

const esquemaSolicitud = z.object({
  nombre: z.string().trim().min(2, "Escribe qué producto buscas").max(120, "Máximo 120 caracteres").refine(sinTelefono, AVISO_TELEFONO),
  caracteristicas: textoOpcional(600).refine(sinTelefono, AVISO_TELEFONO),
  categoria_id: idOpcional,
  zona_id: idOpcional,
  // Opt-in: solo los comercios que respondan verán este número
  compartir_whatsapp: z.string().transform((v) => v === "1"),
  contacto_whatsapp: z.string().transform((v) => v.replace(/\D/g, "").replace(/^51(?=9\d{8}$)/, "")),
}).superRefine((d, ctx) => {
  if (d.compartir_whatsapp && !/^9\d{8}$/.test(d.contacto_whatsapp)) {
    ctx.addIssue({ code: "custom", path: ["contacto_whatsapp"], message: "Escribe un celular de 9 dígitos que empiece con 9" });
  }
});

/** Crear (sin id) o editar (con id) un pedido. */
export async function guardarSolicitudAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const sesion = await obtenerSesionVigente();
  if (!sesion) return { error: "Tu sesión expiró. Vuelve a ingresar." };

  const campos = camposDe(form, ["nombre", "caracteristicas", "categoria_id", "zona_id", "compartir_whatsapp", "contacto_whatsapp"]);
  const datos = esquemaSolicitud.safeParse(campos);
  if (!datos.success) return { campos, errores: erroresDe(datos.error) };
  const { compartir_whatsapp, contacto_whatsapp, ...resto } = datos.data;
  const pedido = { ...resto, contacto_whatsapp: compartir_whatsapp ? `51${contacto_whatsapp}` : null };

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
    if (!(await editarSolicitud(sesion.id, id, { ...pedido, foto_url }))) return { campos, error: "No puedes editar este pedido." };
    destino = `/pedidos/${id}?aviso=editada`;
  } else {
    const nuevo = await crearSolicitud(sesion.id, { ...pedido, foto_url: foto_url ?? null });
    destino = `/pedidos/${nuevo}?aviso=publicada`;
  }
  revalidatePath("/pedidos");
  revalidatePath("/cuenta/pedidos");
  redirect(destino);
}

export async function cambiarEstadoSolicitudAccion(id: string, estado: "abierta" | "cerrada") {
  const sesion = await obtenerSesionVigente();
  if (!sesion || !esUuid(id)) return { ok: false };
  const ok = await cambiarEstadoSolicitud(sesion.id, id, estado);
  revalidatePath(`/pedidos/${id}`);
  refresh();
  return { ok };
}

export async function eliminarSolicitudAccion(id: string) {
  const sesion = await obtenerSesionVigente();
  if (!sesion || !esUuid(id)) return;
  await eliminarSolicitud(sesion.id, id);
  revalidatePath("/cuenta/pedidos");
  redirect("/cuenta/pedidos?aviso=eliminada");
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
  precio_publico: z.string().transform((v) => v === "1"),
});

export async function responderSolicitudAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const sesion = await obtenerSesionVigente();
  if (!sesion || sesion.rol !== "comerciante") return { error: "Solo los comercios pueden responder pedidos." };
  const tienda = await miTienda(sesion.id);
  if (!tienda) return { error: "Primero registra tu comercio en CercaPuno Negocios." };

  const solicitudId = String(form.get("solicitud_id") ?? "");
  const campos = camposDe(form, ["mensaje", "precio", "disponibilidad", "producto_id", "precio_publico"]);
  const datos = esquemaRespuesta.safeParse(campos);
  if (!datos.success || !esUuid(solicitudId)) return { campos, errores: datos.success ? {} : erroresDe(datos.error) };

  try {
    await guardarRespuesta(sesion.id, tienda.id, solicitudId, datos.data);
  } catch (e) {
    if (/row-level security/.test(String((e as Error).message))) {
      return { campos, error: "Este pedido ya no recibe respuestas (está cerrado o venció)." };
    }
    throw e;
  }
  revalidatePath(`/pedidos/${solicitudId}`);
  revalidatePath(`/negocios/pedidos/${solicitudId}`);
  revalidatePath("/negocios/respuestas");
  return { ok: true, campos };
}

export async function eliminarRespuestaAccion(respuestaId: string, solicitudId: string) {
  const sesion = await obtenerSesionVigente();
  if (!sesion || !esUuid(respuestaId)) return;
  await eliminarRespuesta(sesion.id, respuestaId);
  revalidatePath(`/pedidos/${solicitudId}`);
  revalidatePath(`/negocios/pedidos/${solicitudId}`);
  revalidatePath("/negocios/respuestas");
  refresh();
}

// ---------------------------------------------------------------- Interesados y "No lo tenía"

/** "Yo también lo busco": sumarse a un pedido ajeno (o dejar de seguirlo). */
export async function alternarInteresAccion(solicitudId: string) {
  const sesion = await obtenerSesionVigente();
  if (!sesion) return { ok: false as const, motivo: "sesion" as const };
  if (!esUuid(solicitudId)) return { ok: false as const, motivo: "error" as const };
  try {
    const sigo = await alternarInteres(sesion.id, solicitudId);
    revalidatePath(`/pedidos/${solicitudId}`);
    refresh();
    return { ok: true as const, sigo };
  } catch (e) {
    if (/row-level security/.test(String((e as Error).message))) return { ok: false as const, motivo: "propio" as const };
    throw e;
  }
}

/** Marca que un comercio respondió "lo tengo" pero no lo tenía (baja su orden y alimenta la moderación). */
export async function alternarNoTeniaAccion(respuestaId: string, solicitudId: string) {
  const sesion = await obtenerSesionVigente();
  if (!sesion || !esUuid(respuestaId)) return { ok: false as const };
  try {
    const marcada = await alternarNoTenia(sesion.id, respuestaId);
    revalidatePath(`/pedidos/${solicitudId}`);
    refresh();
    return { ok: true as const, marcada };
  } catch (e) {
    if (/row-level security/.test(String((e as Error).message))) return { ok: false as const };
    throw e;
  }
}

/** Sugerencias de pedidos parecidos mientras se escribe uno nuevo. */
export async function pedidosParecidosAccion(texto: string) {
  return pedidosParecidos(String(texto ?? ""), 3);
}
