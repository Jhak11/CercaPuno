"use client";

import { useOptimistic, useTransition } from "react";
import { CircleCheck, CircleDashed, CircleX, Eye, EyeOff, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { cambiarActivoAccion, cambiarDisponibilidadAccion, confirmarVigenciaAccion } from "@/app/acciones/negocios";
import { Boton } from "@/components/ui/boton";
import { DISPONIBILIDAD, type Disponibilidad } from "@/lib/taxonomia";
import { cn } from "@/lib/utils";

const OPCIONES: {
  valor: Disponibilidad;
  Icono: typeof CircleCheck;
  activo: string;
}[] = [
  {
    valor: "disponible",
    Icono: CircleCheck,
    activo: "bg-exito-700 text-white",
  },
  {
    valor: "por_confirmar",
    Icono: CircleDashed,
    activo: "bg-aviso-700 text-white",
  },
  { valor: "agotado", Icono: CircleX, activo: "bg-error-700 text-white" },
];

/** Cambio rápido de stock: un toque, respuesta inmediata y opción de deshacer. */
export function ControlStock({
  id,
  nombre,
  disponibilidad,
}: {
  id: string;
  nombre: string;
  disponibilidad: Disponibilidad;
}) {
  const [, iniciar] = useTransition();
  const [actual, setOptimista] = useOptimistic(disponibilidad);

  function cambiar(nuevo: Disponibilidad, anterior = actual, deshacer = true) {
    if (nuevo === actual) return;
    iniciar(async () => {
      setOptimista(nuevo);
      const r = await cambiarDisponibilidadAccion(id, nuevo);
      if (!r.ok) return void toast.error("No se pudo cambiar la disponibilidad");
      if (deshacer) {
        toast.success(`${nombre}: ${DISPONIBILIDAD[nuevo].corta}`, {
          action: {
            label: "Deshacer",
            onClick: () => cambiar(anterior, nuevo, false),
          },
        });
      }
    });
  }

  return (
    <div
      role="radiogroup"
      aria-label={`Disponibilidad de ${nombre}`}
      className="inline-flex rounded-xl border border-borde-fuerte bg-white p-0.5"
    >
      {OPCIONES.map(({ valor, Icono, activo }) => {
        const sel = actual === valor;
        return (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={sel}
            onClick={() => cambiar(valor)}
            className={cn(
              "flex h-10 items-center gap-1.5 rounded-[0.6rem] px-2.5 text-sm font-medium interactivo pulsable",
              sel ? cn(activo, "shadow-tarjeta") : "text-piedra-700 hover:bg-piedra-100",
            )}
          >
            <Icono key={String(sel)} aria-hidden className={cn("size-4", sel && "animar-pop")} />
            <span className="hidden sm:inline">{DISPONIBILIDAD[valor].corta}</span>
            <span className="sr-only sm:hidden">{DISPONIBILIDAD[valor].corta}</span>
          </button>
        );
      })}
    </div>
  );
}

export function AccionesProducto({
  id,
  activo,
  desactualizado,
}: {
  id: string;
  activo: boolean;
  desactualizado: boolean;
}) {
  const [pendiente, iniciar] = useTransition();
  return (
    <div className="flex flex-wrap gap-1">
      {desactualizado && (
        <Boton
          tamano="sm"
          variante="secundario"
          disabled={pendiente}
          onClick={() =>
            iniciar(async () => {
              await confirmarVigenciaAccion(id);
              toast.success("Información confirmada como vigente");
            })
          }
        >
          <RefreshCw /> Sigue igual
        </Boton>
      )}
      <Boton
        tamano="sm"
        variante="fantasma"
        disabled={pendiente}
        onClick={() =>
          iniciar(async () => {
            const r = await cambiarActivoAccion(id, !activo);
            if (!r.ok) return void toast.error(r.error ?? "No se pudo cambiar la visibilidad");
            toast(activo ? "Producto oculto: ya no aparece en búsquedas" : "Producto visible otra vez");
          })
        }
      >
        {activo ? <EyeOff /> : <Eye />}
        {activo ? "Ocultar" : "Mostrar"}
      </Boton>
    </div>
  );
}
