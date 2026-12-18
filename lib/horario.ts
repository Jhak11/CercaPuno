/** Utilidades de horario compartidas por servidor y cliente (sin dependencias de servidor). */

export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;
export const DIAS_CORTOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;

export type EstadoAperturaDatos = {
  tiene_horario: boolean;
  abierta: boolean;
  cierra_a: string | null;
  minutos_para_cerrar: number | null;
  proxima_apertura: string | null;
  proximo_dia: number | null;
  dias_hasta_apertura: number | null;
};

/** "19:30:00" → "19:30" */
export const hhmm = (t: string | null) => (t ? t.slice(0, 5) : "");

export type TonoApertura = "abierto" | "pronto" | "cerrado" | "sin";

/** Texto del estado: "Abierto ahora · cierra a las 19:30", "Cerrado · abre mañana a las 8:00"… */
export function describirApertura(e: EstadoAperturaDatos | null | undefined): { tono: TonoApertura; titulo: string; detalle: string } {
  if (!e || !e.tiene_horario) return { tono: "sin", titulo: "Horario no registrado", detalle: "" };
  if (e.abierta) {
    const pronto = (e.minutos_para_cerrar ?? 999) <= 30;
    return { tono: pronto ? "pronto" : "abierto", titulo: pronto ? "Cierra pronto" : "Abierto ahora", detalle: `cierra a las ${hhmm(e.cierra_a)}` };
  }
  if (e.proxima_apertura === null || e.proximo_dia === null) return { tono: "cerrado", titulo: "Cerrado", detalle: "" };
  const cuando =
    e.dias_hasta_apertura === 0 ? "hoy" : e.dias_hasta_apertura === 1 ? "mañana" : `el ${DIAS[e.proximo_dia - 1].toLowerCase()}`;
  return { tono: "cerrado", titulo: "Cerrado", detalle: `abre ${cuando} a las ${hhmm(e.proxima_apertura)}` };
}
