import { Clock } from "lucide-react";
import { describirApertura, DIAS, type EstadoAperturaDatos } from "@/lib/horario";
import { cn } from "@/lib/utils";

const TONOS = {
  abierto: { punto: "bg-exito-700", texto: "text-exito-700" },
  pronto: { punto: "bg-aviso-700", texto: "text-aviso-700" },
  cerrado: { punto: "bg-error-700", texto: "text-error-700" },
  sin: { punto: "bg-piedra-400", texto: "text-piedra-600" },
};

/** Estado de apertura: punto + texto + color (nunca solo color). */
export function EstadoApertura({ estado, className, compacto = false }: { estado: EstadoAperturaDatos | null | undefined; className?: string; compacto?: boolean }) {
  const d = describirApertura(estado);
  const t = TONOS[d.tono];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", className)}>
      {d.tono === "sin" ? <Clock aria-hidden className="size-3.5 text-piedra-500" /> : <span aria-hidden className={cn("size-2 shrink-0 rounded-full", t.punto)} />}
      <span className={cn("font-semibold", t.texto)}>{d.titulo}</span>
      {d.detalle && !compacto && <span className="text-piedra-700">· {d.detalle}</span>}
    </span>
  );
}

/** Semana en franja horizontal (7 columnas; en móvil se acomoda en filas). Hoy resaltado. */
export function HorarioSemanal({ turnos, hoy, nota }: { turnos: { dia: number; abre: string; cierra: string }[]; hoy: number; nota?: string | null }) {
  if (turnos.length === 0) return null;
  return (
    <div>
      <ul className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4 lg:grid-cols-7">
        {DIAS.map((nombre, i) => {
          const delDia = turnos.filter((t) => t.dia === i + 1);
          const esHoy = hoy === i + 1;
          return (
            <li
              key={nombre}
              aria-current={esHoy ? "date" : undefined}
              className={cn("rounded-lg px-3 py-2", esHoy ? "bg-lago-50 ring-1 ring-lago-200" : "bg-piedra-50")}
            >
              <p className={cn("text-xs font-semibold uppercase tracking-wide", esHoy ? "text-lago-800" : "text-piedra-600")}>
                {nombre}
                {esHoy && <span className="normal-case"> · hoy</span>}
              </p>
              {delDia.length ? (
                delDia.map((t) => (
                  <p key={t.abre} className={cn("tabular-nums", esHoy ? "font-semibold text-piedra-900" : "text-piedra-800")}>
                    {t.abre}–{t.cierra}
                  </p>
                ))
              ) : (
                <p className="text-piedra-500">Cerrado</p>
              )}
            </li>
          );
        })}
      </ul>
      {nota && <p className="mt-2 text-xs text-piedra-600">{nota}</p>}
    </div>
  );
}
