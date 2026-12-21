"use client";

import { useEffect, useSyncExternalStore } from "react";
import { misGuardadosAccion } from "@/app/acciones/cuenta";

/** Estado compartido de «Productos guardados» para todas las tarjetas de la página (una sola consulta). */
type Estado = { cargado: boolean; conSesion: boolean; ids: Set<string> };

let estado: Estado = { cargado: false, conSesion: false, ids: new Set() };
let pedido: Promise<void> | null = null;
const oyentes = new Set<() => void>();
const INICIAL: Estado = estado;

function emitir(nuevo: Estado) {
  estado = nuevo;
  oyentes.forEach((o) => o());
}

function cargar() {
  pedido ??= misGuardadosAccion()
    .then((r) => emitir({ cargado: true, conSesion: r.conSesion, ids: new Set(r.ids) }))
    .catch(() => {
      pedido = null;
    });
}

export const guardadosCliente = {
  tiene: (id: string) => estado.ids.has(id),
  marcar(id: string, guardado: boolean) {
    const ids = new Set(estado.ids);
    if (guardado) ids.add(id);
    else ids.delete(id);
    emitir({ ...estado, ids });
  },
  /** Tras ingresar o salir, o al volver a la pestaña, se vuelve a consultar. */
  invalidar() {
    pedido = null;
    cargar();
  },
};

export function useGuardados(): Estado {
  useEffect(() => {
    cargar();
    const alVolver = () => document.visibilityState === "visible" && guardadosCliente.invalidar();
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, []);
  return useSyncExternalStore(
    (o) => {
      oyentes.add(o);
      return () => oyentes.delete(o);
    },
    () => estado,
    () => INICIAL,
  );
}
