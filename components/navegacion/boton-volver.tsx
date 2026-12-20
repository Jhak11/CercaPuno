"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Cuántas páginas de CercaPuno se visitaron en esta pestaña (navegación del cliente).
 * Si hay una anterior propia, "Volver" regresa a ella tal como estaba (scroll y filtros);
 * si se entró directo (enlace compartido, nueva pestaña), va al destino de respaldo.
 */
let visitas = 0;

/** Se monta una vez en cada entorno (sitio, Negocios, Admin). */
export function RastreadorHistorial() {
  const ruta = usePathname();
  useEffect(() => {
    visitas += 1;
  }, [ruta]);
  return null;
}

export function BotonVolver({
  respaldo,
  etiqueta = "Volver",
  className,
}: {
  /** Adónde ir si no hay página anterior propia. */
  respaldo: string;
  etiqueta?: string;
  className?: string;
}) {
  const router = useRouter();
  return (
    <Link
      href={respaldo}
      onClick={(e) => {
        if (visitas > 1 && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
          e.preventDefault();
          router.back();
        }
      }}
      className={cn(
        "group/volver interactivo pulsable inline-flex h-9 items-center gap-1.5 rounded-full border border-borde-fuerte bg-white pl-2.5 pr-3.5 text-sm font-medium text-piedra-800 hover:border-piedra-400 hover:bg-piedra-50",
        className,
      )}
    >
      <ArrowLeft aria-hidden className="size-4 interactivo group-hover/volver:-translate-x-0.5" />
      {etiqueta}
    </Link>
  );
}
