"use client";

import { useOptimistic, useTransition } from "react";
import { BellOff, BellRing } from "lucide-react";
import { toast } from "sonner";
import { cambiarAvisoTiendaAccion } from "@/app/acciones/tiendas-favoritas";
import { cn } from "@/lib/utils";

/** "Avisarme novedades" por tienda (role=switch: estado on/off explícito). */
export function InterruptorAviso({
  tiendaId,
  nombre,
  inicial,
}: {
  tiendaId: string;
  nombre: string;
  inicial: boolean;
}) {
  const [pendiente, iniciar] = useTransition();
  const [activo, setActivo] = useOptimistic(inicial);
  const Icono = activo ? BellRing : BellOff;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={`Avisarme novedades de ${nombre}`}
      disabled={pendiente}
      onClick={() =>
        iniciar(async () => {
          setActivo(!activo);
          const r = await cambiarAvisoTiendaAccion(tiendaId, !activo);
          if (!r.ok) toast.error("No pudimos cambiar el aviso.");
        })
      }
      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm text-piedra-800 focus-visible:outline-2 focus-visible:outline-lago-600"
    >
      <span
        aria-hidden
        className={cn("relative h-6 w-10 rounded-full interactivo", activo ? "bg-lago-700" : "bg-piedra-300")}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white shadow interactivo",
            activo ? "left-[18px]" : "left-0.5",
          )}
        />
      </span>
      <Icono aria-hidden className={cn("size-4", activo ? "text-lago-700" : "text-piedra-500")} />
      Avisarme novedades
    </button>
  );
}
