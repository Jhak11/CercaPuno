"use client";

import { registrarEvento } from "@/lib/eventos";
import { enlaceMapa } from "@/lib/utils";

/** «Cómo llegar» que además cuenta el clic (anónimo) en las estadísticas del comercio. */
export function EnlaceComoLlegar({
  lat,
  lng,
  tienda,
  producto,
  className,
  children,
}: {
  lat: number;
  lng: number;
  tienda?: string;
  producto?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={enlaceMapa(lat, lng)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => tienda && registrarEvento({ tienda, producto, tipo: "como_llegar" })}
      className={className}
    >
      {children}
    </a>
  );
}
