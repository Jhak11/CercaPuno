"use server";

import { revalidatePath, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { esUuid } from "@/lib/db";
import { ETIQUETA_CATALOGO } from "@/lib/datos";
import {
  cambiarActivo,
  cambiarDisponibilidad,
  confirmarVigencia,
  eliminarProducto,
  guardarProducto,
  COOKIE_COMERCIO,
  eliminarComercio,
  misTiendas,
  esMiComercio,
  guardarTienda,
  miPlan,
  miProducto,
  miTienda,
  MAX_FOTOS_EXTRA,
} from "@/lib/datos-negocios";
import { ErrorImagen, guardarImagen } from "@/lib/imagenes";
import {
  camposDe,
  disponibilidadProducto,
  erroresDe,
  idOpcional,
  precioOpcional,
  textoOpcional,
  type EstadoForm,
} from "@/lib/formularios";
import { contrasenaCorrecta } from "@/lib/datos-cuenta";
import { obtenerSesionVigente } from "@/lib/sesion";
import { DISPONIBILIDAD_ELEGIBLE, mensajeLimiteComercios, mensajeLimiteProductos, type Disponibilidad } from "@/lib/taxonomia";

const esLimite = (e: unknown) => e instanceof Error && e.message.includes("LIMITE_PRODUCTOS");

async function comerciante() {
  const s = await obtenerSesionVigente();
  return s && s.rol === "comerciante" ? s : null;
}

const coordenada = z
  .string()
  .trim()
  .transform((v) => (v === "" || !Number.isFinite(Number(v)) ? null : Number(v)));

const esquemaTienda = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre de tu comercio").max(80, "Máximo 80 caracteres"),
  rubro_id: idOpcional.refine((v) => v !== null, "Elige el rubro principal"),
  zona_id: idOpcional.refine((v) => v !== null, "Elige la zona donde está tu comercio"),
  direccion: textoOpcional(160),
  referencia: textoOpcional(160),
  whatsapp: z
    .string()
    .transform((v) => v.replace(/\D/g, "").replace(/^51(?=9\d{8}$)/, ""))
    .refine((v) => /^9\d{8}$/.test(v), "Escribe un celular de 9 dígitos que empiece con 9")
    .transform((v) => `51${v}`),
  horario: textoOpcional(80),
  descripcion: textoOpcional(400),
  lat: coordenada,
  lng: coordenada,
  aviso: z
    .string()
    .trim()
    .max(120, "Máximo 120 caracteres")
    .refine((v) => v === "" || v.length >= 3, "Escribe al menos 3 caracteres")
    .transform((v) => v || null),
  aviso_hasta: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Fecha no válida")
    .transform((v) => v || null),
});

const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora no válida");
const esquemaHorarios = z
  .array(z.object({ dia: z.number().int().min(1).max(7), abre: hora, cierra: hora }))
  .max(14)
  .superRefine((turnos, ctx) => {
    for (const t of turnos) {
      if (t.abre >= t.cierra)
        ctx.addIssue({ code: "custom", message: "La hora de cierre debe ser posterior a la de apertura." });
    }
    for (let d = 1; d <= 7; d++) {
      const delDia = turnos.filter((t) => t.dia === d).sort((a, b) => a.abre.localeCompare(b.abre));
      if (delDia.length > 2) ctx.addIssue({ code: "custom", message: "Máximo dos turnos por día." });
      if (delDia.length === 2 && delDia[1].abre < delDia[0].cierra)
        ctx.addIssue({ code: "custom", message: "Los turnos de un mismo día no pueden cruzarse." });
    }
  });

function leerHorarios(valor: FormDataEntryValue | null) {
  if (typeof valor !== "string" || valor === "") return { ok: true as const, datos: undefined };
  try {
    const r = esquemaHorarios.safeParse(JSON.parse(valor));
    return r.success
      ? { ok: true as const, datos: r.data }
      : { ok: false as const, error: r.error.issues[0]?.message ?? "Horario no válido" };
  } catch {
    return { ok: false as const, error: "Horario no válido" };
  }
}

export async function guardarTiendaAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await comerciante();
  if (!s) return { error: "Necesitas una cuenta de comerciante." };
  const campos = camposDe(form, [
    "nombre",
    "rubro_id",
    "zona_id",
    "direccion",
    "referencia",
    "whatsapp",
    "horario",
    "descripcion",
    "lat",
    "lng",
    "horarios",
    "aviso",
    "aviso_hasta",
  ]);
  const datos = esquemaTienda.safeParse(campos);
  const horarios = leerHorarios(form.get("horarios"));
  if (!datos.success || !horarios.ok) {
    return {
      campos,
      errores: {
        ...(datos.success ? {} : erroresDe(datos.error)),
        ...(horarios.ok ? {} : { horarios: horarios.error }),
      },
    };
  }
  let portada_url: string | null | undefined;
  let logo_url: string | null | undefined;
  try {
    portada_url =
      (await guardarImagen(form.get("portada"), "comercios")) ??
      (form.get("quitar_portada") === "1" ? null : undefined);
    logo_url =
      (await guardarImagen(form.get("logo"), "comercios")) ?? (form.get("quitar_logo") === "1" ? null : undefined);
  } catch (e) {
    if (e instanceof ErrorImagen) return { campos, errores: { portada: e.message } };
    throw e;
  }
  // Nuevo: el primer comercio de la cuenta, u otro más desde «Agregar comercio»
  const nueva = form.get("nuevo") === "1" || !(await miTienda(s.id));
  let id: string;
  try {
    id = await guardarTienda(s.id, { ...datos.data, portada_url, logo_url }, horarios.datos, nueva);
  } catch (e) {
    if (e instanceof Error && e.message.includes("LIMITE_COMERCIOS")) {
      const plan = await miPlan(s.id);
      return { campos, error: mensajeLimiteComercios(plan.max_comercios, plan.nombre) };
    }
    throw e;
  }
  updateTag(ETIQUETA_CATALOGO);
  revalidatePath("/negocios", "layout");
  revalidatePath("/comercios");
  if (nueva) {
    await elegirComercio(id);
    redirect("/negocios/productos/nuevo?aviso=tienda-creada");
  }
  return { ok: true, campos };
}

async function elegirComercio(id: string) {
  (await cookies()).set(COOKIE_COMERCIO, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/** Cambiar el comercio que se gestiona en el panel (solo entre los propios). */
export async function cambiarComercioAccion(form: FormData) {
  const s = await comerciante();
  const id = String(form.get("id") ?? "");
  if (!s || !esUuid(id) || !(await esMiComercio(s.id, id))) return;
  await elegirComercio(id);
  revalidatePath("/negocios", "layout");
  const volver = String(form.get("volver") ?? "/negocios");
  // Las páginas de un producto u oferta concreta no existen en el otro comercio: se vuelve a la sección
  redirect(volver.startsWith("/negocios") ? volver.split("/").slice(0, 3).join("/") : "/negocios");
}

/**
 * Eliminar un comercio propio. Pide la contraseña y escribir el nombre del comercio
 * (fricción proporcional: no se puede deshacer). Un comercio suspendido no se borra.
 */
export async function eliminarComercioAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await comerciante();
  if (!s) return { error: "Tu sesión expiró. Vuelve a ingresar." };
  const id = String(form.get("id") ?? "");
  const comercios = esUuid(id) ? await misTiendas(s.id) : [];
  const comercio = comercios.find((c) => c.id === id);
  if (!comercio) return { error: "Este comercio no existe o no es tuyo." };
  if (comercio.suspendida) {
    return { error: "Un comercio suspendido no se puede eliminar. Escríbenos desde el Centro de ayuda para resolverlo." };
  }
  const nombre = String(form.get("confirmacion") ?? "").trim();
  if (nombre.toLocaleLowerCase("es") !== comercio.nombre.trim().toLocaleLowerCase("es")) {
    return { errores: { confirmacion: `Escribe el nombre del comercio: ${comercio.nombre}` } };
  }
  const password = String(form.get("password") ?? "");
  if (!password) return { errores: { password: "Escribe tu contraseña" } };
  if (!(await contrasenaCorrecta(s.id, password))) return { errores: { password: "La contraseña no es correcta" } };

  await eliminarComercio(s.id, id);
  // Si era el comercio elegido en el panel, se olvida: el panel pasa al siguiente (o a registrar uno)
  const c = await cookies();
  if (c.get(COOKIE_COMERCIO)?.value === id) c.delete(COOKIE_COMERCIO);
  updateTag(ETIQUETA_CATALOGO);
  revalidatePath("/comercios");
  revalidatePath("/negocios", "layout");
  redirect("/negocios/tienda?aviso=comercio-eliminado");
}

const esquemaProducto = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre del producto").max(120, "Máximo 120 caracteres"),
  categoria_id: idOpcional.refine((v) => v !== null, "Elige una categoría"),
  precio: precioOpcional,
  descripcion: textoOpcional(1000),
  disponibilidad: disponibilidadProducto,
  etiquetas: z.string().transform((v) =>
    [
      ...new Set(
        v
          .split(",")
          .map((e) => e.trim().toLowerCase())
          .filter((e) => e.length > 1),
      ),
    ].slice(0, 8),
  ),
});

export async function guardarProductoAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await comerciante();
  if (!s) return { error: "Necesitas una cuenta de comerciante." };
  const tienda = await miTienda(s.id);
  if (!tienda) return { error: "Primero registra tu comercio." };

  const campos = camposDe(form, ["nombre", "categoria_id", "precio", "descripcion", "disponibilidad", "etiquetas"]);
  const datos = esquemaProducto.safeParse(campos);
  if (!datos.success) return { campos, errores: erroresDe(datos.error) };

  const id = String(form.get("id") ?? "");
  const anteriores = esUuid(id) ? ((await miProducto(s.id, id))?.fotos_extra ?? []) : [];

  let foto_url: string | null | undefined;
  const fotos_extra: string[] = [];
  try {
    foto_url =
      (await guardarImagen(form.get("foto"), "productos")) ?? (form.get("quitar_foto") === "1" ? null : undefined);
    // Galería: cada casilla conserva su foto, la reemplaza o la quita
    for (let i = 0; i < MAX_FOTOS_EXTRA; i++) {
      const nueva = await guardarImagen(form.get(`foto_extra_${i}`), "productos");
      const url = nueva ?? (form.get(`quitar_foto_extra_${i}`) === "1" ? null : (anteriores[i] ?? null));
      if (url) fotos_extra.push(url);
    }
  } catch (e) {
    if (e instanceof ErrorImagen) return { campos, errores: { foto: e.message } };
    throw e;
  }

  let guardado;
  try {
    guardado = await guardarProducto(s.id, tienda.id, esUuid(id) ? id : null, {
      ...datos.data,
      categoria_id: datos.data.categoria_id!,
      foto_url,
      fotos_extra,
    });
  } catch (e) {
    if (esLimite(e)) {
      const plan = await miPlan(s.id);
      return { campos, error: mensajeLimiteProductos(plan.max_productos, plan.nombre) };
    }
    throw e;
  }
  if (!guardado) return { campos, error: "No se pudo guardar el producto." };
  updateTag(ETIQUETA_CATALOGO);
  revalidatePath("/negocios/productos");
  redirect(`/negocios/productos?aviso=${esUuid(id) ? "actualizado" : "creado"}`);
}

export async function cambiarDisponibilidadAccion(id: string, disp: Disponibilidad) {
  const s = await comerciante();
  if (!s || !esUuid(id) || !(DISPONIBILIDAD_ELEGIBLE as readonly string[]).includes(disp)) return { ok: false };
  await cambiarDisponibilidad(s.id, id, disp);
  updateTag(ETIQUETA_CATALOGO);
  revalidatePath("/negocios/productos");
  return { ok: true };
}

export async function confirmarVigenciaAccion(id: string) {
  const s = await comerciante();
  if (!s || !esUuid(id)) return { ok: false };
  await confirmarVigencia(s.id, id);
  updateTag(ETIQUETA_CATALOGO);
  revalidatePath("/negocios/productos");
  return { ok: true };
}

export async function cambiarActivoAccion(id: string, activo: boolean): Promise<{ ok: boolean; error?: string }> {
  const s = await comerciante();
  if (!s || !esUuid(id)) return { ok: false };
  try {
    await cambiarActivo(s.id, id, activo);
  } catch (e) {
    if (esLimite(e)) return { ok: false, error: mensajeLimiteProductos() };
    throw e;
  }
  updateTag(ETIQUETA_CATALOGO);
  revalidatePath("/negocios/productos");
  return { ok: true };
}

export async function eliminarProductoAccion(id: string) {
  const s = await comerciante();
  if (!s || !esUuid(id)) return;
  await eliminarProducto(s.id, id);
  updateTag(ETIQUETA_CATALOGO);
  revalidatePath("/negocios/productos");
  redirect("/negocios/productos?aviso=eliminado");
}
