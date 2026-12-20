"use client";

import { useEffect } from "react";
import { registrarEvento } from "@/lib/eventos";

/** Cuenta una visita al comercio o al producto (anónima, una por pestaña). No pinta nada. */
export function RegistrarVisita({ tienda, producto }: { tienda: string; producto?: string }) {
  useEffect(() => {
    registrarEvento({ tienda, producto, tipo: producto ? "visita_producto" : "visita_comercio" });
  }, [tienda, producto]);
  return null;
}
