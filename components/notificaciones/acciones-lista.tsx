"use client";

import { useTransition } from "react";
import { CheckCheck, Trash2 } from "lucide-react";
import { borrarLeidasAccion, marcarTodasLeidasAccion } from "@/app/acciones/notificaciones";
import { Boton } from "@/components/ui/boton";

export function AccionesLista({ noLeidas, leidas }: { noLeidas: number; leidas: number }) {
  const [pendiente, iniciar] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      <Boton variante="secundario" tamano="sm" disabled={pendiente || noLeidas === 0} onClick={() => iniciar(() => marcarTodasLeidasAccion())}>
        <CheckCheck /> Marcar todas como leídas
      </Boton>
      <Boton variante="fantasma" tamano="sm" disabled={pendiente || leidas === 0} onClick={() => iniciar(() => borrarLeidasAccion())}>
        <Trash2 /> Borrar leídas
      </Boton>
    </div>
  );
}
