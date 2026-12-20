import {
  CircleCheck,
  Flag,
  Megaphone,
  MessageSquareReply,
  RefreshCw,
  ShieldAlert,
  Star,
  UserCheck,
} from "lucide-react";
import type { TipoNotificacion } from "@/lib/datos-notificaciones";
import { cn } from "@/lib/utils";

const ICONOS: Record<TipoNotificacion, { Icono: typeof Megaphone; tono: string; etiqueta: string }> = {
  respuesta_nueva: {
    Icono: MessageSquareReply,
    tono: "bg-exito-50 text-exito-700",
    etiqueta: "Nueva respuesta",
  },
  respuesta_actualizada: {
    Icono: RefreshCw,
    tono: "bg-lago-50 text-lago-700",
    etiqueta: "Respuesta actualizada",
  },
  solicitud_nueva: {
    Icono: Megaphone,
    tono: "bg-cielo-50 text-cielo-700",
    etiqueta: "Pedido de tu rubro",
  },
  solicitud_cerrada: {
    Icono: CircleCheck,
    tono: "bg-piedra-100 text-piedra-700",
    etiqueta: "Pedido cerrado",
  },
  valoracion_nueva: {
    Icono: Star,
    tono: "bg-aviso-50 text-aviso-700",
    etiqueta: "Nueva valoración",
  },
  tienda_novedad: {
    Icono: UserCheck,
    tono: "bg-cielo-50 text-cielo-700",
    etiqueta: "Novedad de un comercio que sigues",
  },
  valoracion_respondida: {
    Icono: MessageSquareReply,
    tono: "bg-cielo-50 text-cielo-700",
    etiqueta: "Respuesta a tu reseña",
  },
  moderacion: {
    Icono: ShieldAlert,
    tono: "bg-aviso-50 text-aviso-700",
    etiqueta: "Aviso de moderación",
  },
  reporte_resuelto: {
    Icono: Flag,
    tono: "bg-lago-50 text-lago-700",
    etiqueta: "Tu reporte",
  },
};

export const etiquetaTipo = (t: TipoNotificacion) => ICONOS[t]?.etiqueta ?? "Aviso";

export function IconoNotificacion({ tipo, className }: { tipo: TipoNotificacion; className?: string }) {
  const { Icono, tono } = ICONOS[tipo] ?? ICONOS.respuesta_actualizada;
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", tono, className)} aria-hidden>
      <Icono className="size-4" />
    </span>
  );
}

/** Insignia numérica para la navegación (no depende solo del color: muestra el número). */
export function InsigniaConteo({ n, etiqueta, className }: { n: number; etiqueta: string; className?: string }) {
  if (n <= 0) return null;
  return (
    <span
      className={cn(
        "animar-pop inline-grid h-5 min-w-5 place-items-center rounded-full bg-cielo-600 px-1.5 text-xs font-bold text-white",
        className,
      )}
    >
      {n > 99 ? "99+" : n}
      <span className="sr-only"> {etiqueta}</span>
    </span>
  );
}
