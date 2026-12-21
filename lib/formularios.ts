import { z } from "zod";

/** Utilidades compartidas por las Server Actions de formularios. */

export type EstadoForm = {
  error?: string;
  errores?: Partial<Record<string, string>>;
  campos?: Record<string, string>;
  ok?: boolean;
};

export function camposDe(form: FormData, nombres: string[]) {
  return Object.fromEntries(nombres.map((n) => [n, String(form.get(n) ?? "")]));
}

export function erroresDe(e: z.ZodError) {
  return Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));
}

export const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => v || null);

export const idOpcional = z
  .string()
  .trim()
  .transform((v) => (/^\d+$/.test(v) ? Number(v) : null));

export const precioOpcional = z
  .string()
  .trim()
  .transform((v) => v.replace(",", "."))
  .refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) < 1_000_000), "Escribe un precio válido, por ejemplo 25 o 25.50")
  .transform((v) => (v === "" ? null : Number(v)));

export const disponibilidad = z.enum(["disponible", "por_confirmar", "agotado"], { message: "Elige la disponibilidad" });

/** Para productos: el comerciante solo declara «disponible» o «agotado» (ver DISPONIBILIDAD_ELEGIBLE). */
export const disponibilidadProducto = z.enum(["disponible", "agotado"], { message: "Elige la disponibilidad" });
