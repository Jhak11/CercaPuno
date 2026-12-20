"use server";

import { z } from "zod";
import { comoUsuario, esUuid } from "@/lib/db";
import { obtenerSesionVigente } from "@/lib/sesion";
import { MOTIVOS_REPORTE, type MotivoReporte, type TipoObjetivo } from "@/lib/taxonomia";

export type ResultadoReporte = { ok: true } | { ok: false; error: string; sinSesion?: boolean };

const esquema = z.object({
  tipo: z.enum(["producto", "tienda", "solicitud", "respuesta", "valoracion"]),
  id: z.string().refine(esUuid),
  motivo: z.enum(Object.keys(MOTIVOS_REPORTE) as [MotivoReporte, ...MotivoReporte[]], { message: "Elige un motivo" }),
  detalle: z.string().trim().max(500, "Máximo 500 caracteres"),
});

/** Un usuario señala contenido para que el equipo de CercaPuno lo revise. */
export async function reportarAccion(datos: {
  tipo: TipoObjetivo;
  id: string;
  motivo: string;
  detalle: string;
}): Promise<ResultadoReporte> {
  const s = await obtenerSesionVigente();
  if (!s) return { ok: false, error: "Ingresa para enviar un reporte.", sinSesion: true };
  const d = esquema.safeParse(datos);
  if (!d.success) return { ok: false, error: d.error.issues[0]?.message ?? "Revisa los datos del reporte." };
  try {
    await comoUsuario(
      s.id,
      (tx) => tx`insert into reportes (autor, tipo, objetivo_id, motivo, detalle)
                 values (${s.id}::uuid, ${d.data.tipo}::tipo_objetivo, ${d.data.id}::uuid, ${d.data.motivo}::motivo_reporte, ${d.data.detalle || null})`,
    );
  } catch (e) {
    const err = e as { code?: string; message?: string };
    if (err.code === "23505")
      return { ok: false, error: "Ya reportaste esto y lo estamos revisando. Te avisaremos al resolverlo." };
    if (err.message?.startsWith("REPORTE_PROPIO"))
      return { ok: false, error: "No puedes reportar tu propio contenido." };
    if (err.message?.startsWith("LIMITE_REPORTES"))
      return { ok: false, error: "Llegaste al máximo de 10 reportes por día. Inténtalo mañana." };
    if (err.message?.startsWith("OBJETIVO_NO_EXISTE"))
      return { ok: false, error: "Este contenido ya no está disponible." };
    throw e;
  }
  return { ok: true };
}
