"use client";

import dynamic from "next/dynamic";
import { ArrowUpRight, MapPin, Navigation } from "lucide-react";
import { clasesBoton } from "@/components/ui/boton";
import { cn, enlaceMapa } from "@/lib/utils";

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
  className,
}: {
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
        <div className="relative z-0 h-52" aria-label={`Mapa con la ubicación de ${nombre}`} role="region">
          <MapaLeaflet lat={lat} lng={lng} nombre={nombre} />
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3 p-4">
        <div className="flex gap-2.5">
          <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-adobe-600" />
          <div>
            <p className="font-medium">{direccion ?? "Dirección no registrada"}</p>
            {(referencia || zona) && (
              <p className="text-sm text-piedra-600">{[referencia, zona].filter(Boolean).join(" · ")}</p>
            )}
          </div>
        </div>
        {lat !== null && lng !== null && (
          <a
            href={enlaceMapa(lat, lng)}
            target="_blank"
            rel="noopener noreferrer"
            className={clasesBoton("secundario", "sm")}
          >
            <Navigation />
            Cómo llegar
            <ArrowUpRight aria-hidden className="-ml-0.5 opacity-70" />
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        )}
      </div>
    </div>
  );
}
