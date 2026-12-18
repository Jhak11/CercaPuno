"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cambiarEstadoSolicitudAccion, eliminarSolicitudAccion } from "@/app/acciones/solicitudes";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { Confirmar } from "@/components/ui/confirmar";
import type { EstadoSolicitud } from "@/lib/datos-solicitudes";

/** HU-06: editar, cerrar/reabrir o eliminar la solicitud propia. */
export function AccionesAutor({ id, estado }: { id: string; estado: EstadoSolicitud }) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();

  const cambiar = (nuevo: "abierta" | "cerrada") =>
    iniciar(async () => {
      const r = await cambiarEstadoSolicitudAccion(id, nuevo);
      if (!r.ok) return void toast.error("No se pudo actualizar la solicitud.");
      toast.success(nuevo === "cerrada" ? "Solicitud cerrada. ¡Qué bueno que lo encontraste!" : "Solicitud abierta otra vez por 30 días");
      router.refresh();
    });

  return (
    <div className="flex flex-wrap gap-2">
      {estado === "abierta" ? (
        <Boton variante="primario" onClick={() => cambiar("cerrada")} disabled={pendiente}>
          <CircleCheck /> Ya lo encontré, cerrar
        </Boton>
      ) : (
        <Boton variante="secundario" onClick={() => cambiar("abierta")} disabled={pendiente}>
          <RotateCcw /> Volver a abrir
        </Boton>
      )}
      <Link href={`/solicitudes/${id}/editar`} className={clasesBoton("secundario")}>
        <Pencil /> Editar
      </Link>
      <Confirmar
        disparador={
          <Boton variante="fantasma" className="text-error-700 hover:bg-error-50" disabled={pendiente}>
            <Trash2 /> Eliminar
          </Boton>
        }
        titulo="¿Eliminar esta solicitud?"
        descripcion="También se borrarán las respuestas que recibiste. Esta acción no se puede deshacer."
        textoConfirmar="Eliminar"
        alConfirmar={() => iniciar(() => eliminarSolicitudAccion(id))}
      />
    </div>
  );
}
