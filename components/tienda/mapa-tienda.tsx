"use client";

import dynamic from "next/dynamic";
import { ArrowUpRight, MapPin, Navigation } from "lucide-react";
import { clasesBoton } from "@/components/ui/boton";
import { EnlaceComoLlegar } from "@/components/analitica/enlace-como-llegar";
import { cn } from "@/lib/utils";

const MapaLeaflet = dynamic(() => import("./mapa-leaflet"), {
  ssr: false,
  loading: () => <div className="h-full w-full esqueleto" />,
});

/** Mapa con alternativa textual siempre visible (dirección + referencia). */
export function MapaTienda({
  lat,
  lng,
  nombre,
  direccion,
  referencia,
  zona,
  tiendaId,
  productoId,
  className,
}: {
  /** Para contar los clics en «Cómo llegar» en las estadísticas del comercio */
  tiendaId?: string;
  productoId?: string;
  lat: number | null;
  lng: number | null;
  nombre: string;
  direccion: string | null;
  referencia: string | null;
  zona: string | null;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-tarjeta border border-borde bg-white", className)}>
      {lat !== null && lng !== null && (
        <div className="relative isolate h-60" aria-label={`Mapa con la ubicación de ${nombre}`} role="region">
          <div className="absolute inset-0 z-0">
            <MapaLeaflet lat={lat} lng={lng} nombre={nombre} />
          </div>
          {/* Única acción «Cómo llegar» de la ficha (en escritorio): flota sobre el mapa, donde se busca */}
          <EnlaceComoLlegar
            lat={lat}
            lng={lng}
            tienda={tiendaId}
            producto={productoId}
            className={clasesBoton("primario", "md", "absolute bottom-3 right-3 z-[500] shadow-flotante")}
          >
            <Navigation />
            Cómo llegar
            <ArrowUpRight aria-hidden className="-ml-0.5 opacity-80" />
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </EnlaceComoLlegar>
        </div>
      )}
      <div className="flex gap-3 p-4">
        <div className="flex gap-2.5">
          <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-cielo-600" />
          <div>
            <p className="font-medium">{direccion ?? "Dirección no registrada"}</p>
            {(referencia || zona) && (
              <p className="text-sm text-piedra-600">{[referencia, zona].filter(Boolean).join(" · ")}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
