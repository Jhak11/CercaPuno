"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { ETIQUETA_CATALOGO } from "@/lib/datos";
import { esUuid } from "@/lib/db";
import { miProducto, miTienda } from "@/lib/datos-negocios";
import {
  eliminarOferta,
  guardarCampana,
  guardarOfertaProducto,
  mensajeErrorOferta,
  terminarOferta,
} from "@/lib/datos-ofertas";
import { camposDe, erroresDe, idOpcional, type EstadoForm } from "@/lib/formularios";
import { obtenerSesionVigente } from "@/lib/sesion";
import { hoyEnPuno } from "@/lib/utils";

const MAX_DIAS = 60;

async function comerciante() {
  const s = await obtenerSesionVigente();
  return s && s.rol === "comerciante" ? s : null;
}

const fecha = (mensaje: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, mensaje);
const dias = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** Fechas comunes: desde (hoy si se deja vacío o en el pasado) y hasta, con 60 días como máximo. */
const periodo = z
  .object({
    desde: z.string().trim(),
    hasta: fecha("Elige hasta qué día vale la oferta"),
  })
  .transform((v, ctx) => {
    const hoy = hoyEnPuno();
    const desde = /^\d{4}-\d{2}-\d{2}$/.test(v.desde) && v.desde > hoy ? v.desde : hoy;
    if (v.hasta < desde) {
      ctx.addIssue({
        code: "custom",
        path: ["hasta"],
        message: "La fecha de fin debe ser igual o posterior al inicio.",
      });
      return z.NEVER;
    }
    if (dias(desde, v.hasta) > MAX_DIAS) {
      ctx.addIssue({ code: "custom", path: ["hasta"], message: `La oferta puede durar como máximo ${MAX_DIAS} días.` });
      return z.NEVER;
    }
    return { desde, hasta: v.hasta };
  });

const numero = z
  .string()
  .trim()
  .transform((v) => v.replace(",", "."))
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), "Escribe un número, por ejemplo 20 o 19.90")
  .transform(Number);

function refrescar() {
  updateTag(ETIQUETA_CATALOGO); // el precio vigente se ve en búsqueda, fichas e inicio
  revalidatePath("/negocios/ofertas");
  revalidatePath("/negocios/productos", "layout");
}

// ---------------------------------------------------------------- Oferta de un producto

const esquemaProducto = z.object({
  tipo: z.enum(["porcentaje", "precio"], { message: "Elige el tipo de descuento" }),
  valor: numero,
});

export async function guardarOfertaProductoAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await comerciante();
  if (!s) return { error: "Necesitas una cuenta de comerciante." };
  const campos = camposDe(form, ["producto_id", "tipo", "valor", "desde", "hasta"]);
  const producto = esUuid(campos.producto_id) ? await miProducto(s.id, campos.producto_id) : null;
  const tienda = await miTienda(s.id);
  if (!producto || !tienda) return { campos, error: "No encontramos este producto en tu comercio." };

  const datos = esquemaProducto.safeParse(campos);
  const fechas = periodo.safeParse(campos);
  if (!datos.success || !fechas.success) {
    return {
      campos,
      errores: { ...(datos.success ? {} : erroresDe(datos.error)), ...(fechas.success ? {} : erroresDe(fechas.error)) },
    };
  }
  const { tipo, valor } = datos.data;
  if (producto.precio === null)
    return { campos, errores: { valor: "Agrégale un precio al producto para ponerlo en oferta." } };
  if (tipo === "porcentaje" && (valor < 1 || valor > 90))
    return { campos, errores: { valor: "El descuento debe estar entre 1 % y 90 %." } };
  if (tipo === "precio" && valor >= producto.precio)
    return { campos, errores: { valor: "El precio de oferta debe ser menor que el precio actual." } };

  try {
    await guardarOfertaProducto(s.id, tienda.id, producto.id, { tipo, valor, ...fechas.data });
  } catch (e) {
    const m = mensajeErrorOferta(e);
    if (m) return { campos, errores: { [m.campo]: m.mensaje } };
    throw e;
  }
  refrescar();
  revalidatePath(`/negocios/productos/${producto.id}`);
  return { ok: true, campos };
}

// ---------------------------------------------------------------- Campañas (categoría o comercio)

const esquemaCampana = z
  .object({
    titulo: z
      .string()
      .trim()
      .min(3, "Ponle un nombre corto, por ejemplo «Campaña de frío»")
      .max(60, "Máximo 60 caracteres"),
    alcance: z.enum(["categoria", "comercio"], { message: "Elige a qué productos aplica" }),
    categoria_id: idOpcional,
    valor: numero.refine((v) => v >= 1 && v <= 90, "El descuento debe estar entre 1 % y 90 %."),
  })
  .refine((v) => v.alcance === "comercio" || v.categoria_id !== null, {
    path: ["categoria_id"],
    message: "Elige la categoría",
  });

export async function guardarCampanaAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await comerciante();
  if (!s) return { error: "Necesitas una cuenta de comerciante." };
  const tienda = await miTienda(s.id);
  if (!tienda) return { error: "Primero registra tu comercio." };
  const campos = camposDe(form, ["id", "titulo", "alcance", "categoria_id", "valor", "desde", "hasta"]);
  const datos = esquemaCampana.safeParse(campos);
  const fechas = periodo.safeParse(campos);
  if (!datos.success || !fechas.success) {
    return {
      campos,
      errores: { ...(datos.success ? {} : erroresDe(datos.error)), ...(fechas.success ? {} : erroresDe(fechas.error)) },
    };
  }
  const d = datos.data;
  try {
    await guardarCampana(s.id, tienda.id, esUuid(campos.id) ? campos.id : null, {
      alcance: d.alcance,
      categoria_id: d.alcance === "categoria" ? d.categoria_id : null,
      valor: d.valor,
      titulo: d.titulo,
      ...fechas.data,
    });
  } catch (e) {
    const m = mensajeErrorOferta(e);
    if (m) return { campos, errores: { [m.campo]: m.mensaje } };
    throw e;
  }
  refrescar();
  return { ok: true };
}

// ---------------------------------------------------------------- Terminar / borrar

export async function terminarOfertaAccion(id: string): Promise<{ ok: boolean }> {
  const s = await comerciante();
  if (!s || !esUuid(id)) return { ok: false };
  await terminarOferta(s.id, id);
  refrescar();
  return { ok: true };
}

export async function eliminarOfertaAccion(id: string): Promise<{ ok: boolean }> {
  const s = await comerciante();
  if (!s || !esUuid(id)) return { ok: false };
  await eliminarOferta(s.id, id);
  refrescar();
  return { ok: true };
}
