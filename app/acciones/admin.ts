"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { comoUsuario, esUuid } from "@/lib/db";
import { ETIQUETA_CATALOGO } from "@/lib/datos";
import { ErrorImagen, guardarImagen } from "@/lib/imagenes";
import { camposDe, erroresDe, type EstadoForm } from "@/lib/formularios";
import { obtenerSesionVigente } from "@/lib/sesion";
import type { TipoObjetivo } from "@/lib/taxonomia";

/**
 * Server Actions de CercaPuno Admin. Cada una vuelve a comprobar el rol contra la BD
 * y llama a una función admin_* que también lo verifica y escribe en la bitácora.
 */

export type ResultadoAdmin = { ok: true; mensaje: string } | { ok: false; error: string };

const MENSAJES: Record<string, string> = {
  NO_AUTORIZADO: "Tu cuenta ya no tiene permisos de administrador.",
  MOTIVO_INVALIDO: "Escribe un motivo de 5 a 300 caracteres. Lo verá la persona afectada.",
  ACCION_SOBRE_SI_MISMO: "No puedes aplicarte esta acción a tu propia cuenta.",
  ULTIMO_ADMIN: "La plataforma necesita al menos un administrador activo.",
  NO_EXISTE: "Ese elemento ya no existe. Actualiza la página.",
  EN_USO: "Tiene contenido asociado: elige en cuál fusionarlo.",
  TIENE_SUBCATEGORIAS: "Primero mueve o elimina sus subcategorías.",
  PADRE_INVALIDO: "La categoría padre debe ser de primer nivel.",
  DESTINO_INVALIDO: "Elige un destino distinto.",
  SLUG_INVALIDO: "El identificador solo admite minúsculas, números y guiones.",
  NOMBRE_INVALIDO: "El nombre debe tener entre 2 y 60 caracteres.",
  COORDENADAS_INVALIDAS: "Revisa la latitud y la longitud (ambas o ninguna).",
};

function traducir(e: unknown): string {
  const err = e as { message?: string; code?: string; constraint_name?: string };
  if (err.code === "23505") return "Ya existe otro elemento con ese identificador (slug).";
  const clave = err.message?.split(":")[0]?.trim() ?? "";
  if (MENSAJES[clave]) return MENSAJES[clave];
  console.error(e);
  return "No se pudo completar la acción. Inténtalo de nuevo.";
}

async function admin() {
  const s = await obtenerSesionVigente();
  return s && s.rol === "administrador" ? s : null;
}

/** Ejecuta una función admin_* como el administrador actual. */
async function ejecutar(fn: (adminId: string) => Promise<unknown>, mensaje: string): Promise<ResultadoAdmin> {
  const s = await admin();
  if (!s) return { ok: false, error: MENSAJES.NO_AUTORIZADO };
  try {
    await fn(s.id);
  } catch (e) {
    return { ok: false, error: traducir(e) };
  }
  // La moderación cambia lo que ven todos: búsqueda, tiendas, solicitudes, paneles.
  updateTag(ETIQUETA_CATALOGO);
  revalidatePath("/", "layout");
  return { ok: true, mensaje };
}

const TIPOS = ["producto", "tienda", "solicitud", "respuesta", "valoracion"] as const;
const esTipo = (t: string): t is TipoObjetivo => (TIPOS as readonly string[]).includes(t);

// ---------------------------------------------------------------- Moderación

export async function moderarAccion(
  tipo: string,
  id: string,
  ocultar: boolean,
  motivo: string,
): Promise<ResultadoAdmin> {
  if (!esTipo(tipo) || !esUuid(id)) return { ok: false, error: MENSAJES.NO_EXISTE };
  const mensaje =
    tipo === "tienda"
      ? ocultar
        ? "Comercio suspendido. Avisamos a su dueño."
        : "Comercio reactivado."
      : ocultar
        ? "Contenido oculto. Avisamos a su autor."
        : "Contenido restaurado.";
  return ejecutar(
    (a) => comoUsuario(a, (tx) => tx`select admin_moderar(${tipo}::tipo_objetivo, ${id}::uuid, ${ocultar}, ${motivo})`),
    mensaje,
  );
}

export async function descartarReportesAccion(tipo: string, id: string, motivo: string): Promise<ResultadoAdmin> {
  if (!esTipo(tipo) || !esUuid(id)) return { ok: false, error: MENSAJES.NO_EXISTE };
  return ejecutar(
    (a) => comoUsuario(a, (tx) => tx`select admin_descartar_reportes(${tipo}::tipo_objetivo, ${id}::uuid, ${motivo})`),
    "Reportes descartados. Avisamos a quienes reportaron.",
  );
}

// ---------------------------------------------------------------- Usuarios

const ROLES = ["consumidor", "comerciante", "administrador"] as const;

export async function cambiarRolAccion(usuario: string, rol: string, motivo: string): Promise<ResultadoAdmin> {
  if (!esUuid(usuario) || !(ROLES as readonly string[]).includes(rol)) return { ok: false, error: MENSAJES.NO_EXISTE };
  return ejecutar(
    (a) => comoUsuario(a, (tx) => tx`select admin_cambiar_rol(${usuario}::uuid, ${rol}::rol_usuario, ${motivo})`),
    "Rol actualizado. La persona lo verá en su próxima visita.",
  );
}

export async function suspenderUsuarioAccion(
  usuario: string,
  suspender: boolean,
  motivo: string,
): Promise<ResultadoAdmin> {
  if (!esUuid(usuario)) return { ok: false, error: MENSAJES.NO_EXISTE };
  return ejecutar(
    (a) => comoUsuario(a, (tx) => tx`select admin_suspender_usuario(${usuario}::uuid, ${suspender}, ${motivo}, true)`),
    suspender ? "Cuenta suspendida. Si tenía comercio, también quedó suspendido." : "Cuenta reactivada.",
  );
}

// ---------------------------------------------------------------- Taxonomía

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Solo minúsculas, números y guiones (ej. material-electrico)");
const idOpc = z
  .string()
  .trim()
  .transform((v) => (/^\d+$/.test(v) ? Number(v) : null));

const esquemaCategoria = z.object({
  id: idOpc,
  nombre: z.string().trim().min(2, "Escribe el nombre (mínimo 2 letras)").max(60, "Máximo 60 caracteres"),
  slug,
  icono: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{0,40}$/, "Nombre de ícono de lucide (ej. wrench)"),
  padre_id: idOpc,
  orden: z
    .string()
    .trim()
    .transform((v) => (/^\d{1,3}$/.test(v) ? Number(v) : 0)),
});

function invalidarTaxonomia() {
  updateTag("categorias");
  updateTag("zonas");
  updateTag(ETIQUETA_CATALOGO);
  revalidatePath("/", "layout");
}

export async function guardarCategoriaAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const campos = camposDe(form, ["id", "nombre", "slug", "icono", "padre_id", "orden"]);
  const d = esquemaCategoria.safeParse(campos);
  if (!d.success) return { campos, errores: erroresDe(d.error) };
  const s = await admin();
  if (!s) return { campos, error: MENSAJES.NO_AUTORIZADO };
  // La foto se procesa primero: si no sirve, no se guarda nada a medias
  let imagen: string | null = null;
  try {
    imagen = await guardarImagen(form.get("imagen"), "categorias");
  } catch (e) {
    if (e instanceof ErrorImagen) return { campos, errores: { imagen: e.message } };
    throw e;
  }
  const quitar = form.get("quitar_imagen") === "1";
  try {
    await comoUsuario(s.id, async (tx) => {
      const [fila] = await tx<
        { id: number }[]
      >`select admin_guardar_categoria(${d.data.id}::smallint, ${d.data.nombre}, ${d.data.slug},
                   ${d.data.icono}, ${d.data.padre_id}::smallint, ${d.data.orden}::smallint) as id`;
      if (imagen || quitar) await tx`select admin_imagen_categoria(${fila!.id}::smallint, ${imagen})`;
    });
  } catch (e) {
    return { campos, error: traducir(e) };
  }
  invalidarTaxonomia();
  return { ok: true, campos: d.data.id ? campos : {} };
}

export async function eliminarCategoriaAccion(id: number, destino: number | null): Promise<ResultadoAdmin> {
  const s = await admin();
  if (!s) return { ok: false, error: MENSAJES.NO_AUTORIZADO };
  try {
    await comoUsuario(s.id, (tx) => tx`select admin_eliminar_categoria(${id}::smallint, ${destino}::smallint)`);
  } catch (e) {
    return { ok: false, error: traducir(e) };
  }
  invalidarTaxonomia();
  return { ok: true, mensaje: destino ? "Categoría fusionada: su contenido pasó al destino." : "Categoría eliminada." };
}

const coord = z
  .string()
  .trim()
  .transform((v) => v.replace(",", "."))
  .refine((v) => v === "" || Number.isFinite(Number(v)), "Escribe un número, ej. -15.8402")
  .transform((v) => (v === "" ? null : Number(v)));

const esquemaZona = z.object({
  id: idOpc,
  nombre: z.string().trim().min(2, "Escribe el nombre (mínimo 2 letras)").max(60, "Máximo 60 caracteres"),
  slug,
  lat: coord,
  lng: coord,
});

export async function guardarZonaAccion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const campos = camposDe(form, ["id", "nombre", "slug", "lat", "lng"]);
  const d = esquemaZona.safeParse(campos);
  if (!d.success) return { campos, errores: erroresDe(d.error) };
  const s = await admin();
  if (!s) return { campos, error: MENSAJES.NO_AUTORIZADO };
  try {
    await comoUsuario(
      s.id,
      (tx) =>
        tx`select admin_guardar_zona(${d.data.id}::smallint, ${d.data.nombre}, ${d.data.slug}, ${d.data.lat}::numeric, ${d.data.lng}::numeric)`,
    );
  } catch (e) {
    return { campos, error: traducir(e) };
  }
  invalidarTaxonomia();
  return { ok: true, campos: d.data.id ? campos : {} };
}

export async function eliminarZonaAccion(id: number, destino: number | null): Promise<ResultadoAdmin> {
  const s = await admin();
  if (!s) return { ok: false, error: MENSAJES.NO_AUTORIZADO };
  try {
    await comoUsuario(s.id, (tx) => tx`select admin_eliminar_zona(${id}::smallint, ${destino}::smallint)`);
  } catch (e) {
    return { ok: false, error: traducir(e) };
  }
  invalidarTaxonomia();
  return {
    ok: true,
    mensaje: destino ? "Zona fusionada: sus comercios y pedidos pasaron al destino." : "Zona eliminada.",
  };
}
