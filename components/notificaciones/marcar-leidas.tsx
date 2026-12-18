"use client";

import { useEffect } from "react";
import { marcarLeidasPorEnlaceAccion } from "@/app/acciones/notificaciones";

/** Al abrir una página, da por vistas las notificaciones que apuntan a ella. */
export function MarcarLeidas({ enlace }: { enlace: string }) {
  useEffect(() => {
    marcarLeidasPorEnlaceAccion(enlace);
  }, [enlace]);
  return null;
}
