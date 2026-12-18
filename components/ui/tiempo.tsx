"use client";

import { fechaLarga, tiempoRelativo } from "@/lib/utils";

export function Tiempo({ fecha, className }: { fecha: Date | string; className?: string }) {
  return (
    <time dateTime={new Date(fecha).toISOString()} title={fechaLarga(fecha)} className={className} suppressHydrationWarning>
      {tiempoRelativo(fecha)}
    </time>
  );
}
