"use client";

import { Check, Scale } from "lucide-react";
import { toast } from "sonner";
import { comparador, MAX_COMPARAR, useComparador, type ItemComparar } from "@/lib/comparador";
import { clasesBoton } from "@/components/ui/boton";
import { cn } from "@/lib/utils";

/** Agrega o quita un producto del comparador. */
export function BotonComparar({
  item,
  variante = "tarjeta",
  className,
}: {
  item: ItemComparar;
  variante?: "tarjeta" | "ficha" | "icono";
  className?: string;
}) {
  const items = useComparador();
  const activo = items.some((i) => i.id === item.id);

  function alternar() {
    if (!comparador.alternar(item)) {
      toast.error(`Puedes comparar hasta ${MAX_COMPARAR} productos. Quita uno para agregar otro.`);
      return;
    }
    if (!activo) toast.success("Agregado al comparador", { description: item.nombre });
  }

  if (variante === "ficha") {
    return (
      <button
        type="button"
        aria-pressed={activo}
        onClick={alternar}
        className={clasesBoton(activo ? "primario" : "secundario", "lg", className)}
      >
        {activo ? <Check /> : <Scale />}
        {activo ? "En comparación" : "Comparar"}
      </button>
    );
  }

  if (variante === "icono") {
    // Discreto, junto al precio: no tapa la foto ni compite con el clic de la tarjeta
    return (
      <button
        type="button"
        aria-pressed={activo}
        aria-label={activo ? `Quitar ${item.nombre} del comparador` : `Comparar ${item.nombre}`}
        title={activo ? "En comparación" : "Comparar"}
        onClick={alternar}
        className={cn(
          "relative z-10 grid size-9 shrink-0 place-items-center rounded-full border interactivo pulsable",
          activo
            ? "border-lago-700 bg-lago-700 text-white"
            : "border-borde bg-white text-piedra-600 hover:border-lago-400 hover:text-lago-800",
          className,
        )}
      >
        {activo ? <Check aria-hidden className="animar-pop size-4" /> : <Scale aria-hidden className="size-4" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={activo}
      aria-label={activo ? `Quitar ${item.nombre} del comparador` : `Comparar ${item.nombre}`}
      onClick={alternar}
      className={cn(
        "relative z-10 inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold shadow-tarjeta interactivo pulsable",
        activo
          ? "border-lago-700 bg-lago-700 text-white"
          : "border-borde bg-white/95 text-piedra-800 hover:border-lago-400 hover:text-lago-800",
        className,
      )}
    >
      {activo ? <Check aria-hidden className="size-3.5" /> : <Scale aria-hidden className="size-3.5" />}
      <span aria-hidden>{activo ? "Comparando" : "Comparar"}</span>
    </button>
  );
}
