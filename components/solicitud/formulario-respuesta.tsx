"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { eliminarRespuestaAccion, responderSolicitudAccion } from "@/app/acciones/solicitudes";
import { AreaTexto, Alerta } from "@/components/formularios/controles";
import { Boton } from "@/components/ui/boton";
import { Campo, clasesInput } from "@/components/ui/campo";
import type { Respuesta } from "@/lib/datos-solicitudes";
import type { EstadoForm } from "@/lib/formularios";
import type { Disponibilidad } from "@/lib/taxonomia";
import { cn } from "@/lib/utils";

/** HU-08: la tienda responde (o actualiza su respuesta) a una solicitud. */
export function FormularioRespuesta({
  solicitudId,
  existente,
  productos,
}: {
  solicitudId: string;
  existente: Respuesta | null;
  productos: { id: string; nombre: string }[];
}) {
  const router = useRouter();
  // El aviso se lanza al recibir el resultado: la sección se vuelve a renderizar tras guardar.
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(async (prev, datos) => {
    const r = await responderSolicitudAccion(prev, datos);
    if (r.ok) toast.success(existente ? "Respuesta actualizada" : "Respuesta enviada al comprador");
    return r;
  }, {});
  const [borrando, iniciar] = useTransition();
  const c = estado.campos;

  const dispInicial = (c?.disponibilidad ?? existente?.disponibilidad ?? "disponible") as Disponibilidad;

  return (
    <form action={accion} className="grid gap-4" noValidate>
      <input type="hidden" name="solicitud_id" value={solicitudId} />
      {estado.error && <Alerta>{estado.error}</Alerta>}

      <AreaTexto
        etiqueta="Mensaje para el comprador"
        name="mensaje"
        maxLength={600}
        rows={3}
        placeholder="Ej.: Sí lo tenemos, original, con garantía de 3 meses. Puede pasar a verlo."
        defaultValue={c?.mensaje ?? existente?.mensaje ?? ""}
        error={estado.errores?.mensaje}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Precio (S/)"
          name="precio"
          inputMode="decimal"
          placeholder="Opcional"
          defaultValue={c?.precio ?? (existente?.precio != null ? String(existente.precio) : "")}
          error={estado.errores?.precio}
        />
        {productos.length > 0 && (
          <div>
            <label htmlFor="r-producto" className="mb-1.5 block text-sm font-medium text-piedra-800">Vincular un producto de tu catálogo</label>
            <select id="r-producto" name="producto_id" defaultValue={c?.producto_id ?? existente?.producto_id ?? ""} className={clasesInput(false, "pr-8")}>
              <option value="">Ninguno</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-piedra-800">Disponibilidad</legend>
        <div className="flex flex-wrap gap-2">
          {(["disponible", "por_confirmar"] as Disponibilidad[]).map((d) => (
            <label
              key={d}
              className="cursor-pointer rounded-xl border-2 border-piedra-200 px-3.5 py-2 text-sm font-medium has-[:checked]:border-lago-700 has-[:checked]:bg-lago-50 has-[:checked]:text-lago-900 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lago-600"
            >
              <input type="radio" name="disponibilidad" value={d} defaultChecked={dispInicial === d} className="sr-only" />
              {d === "disponible" ? "Lo tengo disponible" : "Puedo conseguirlo (por confirmar)"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className={cn("flex flex-wrap items-center gap-3")}>
        <Boton type="submit" disabled={pendiente}>
          {pendiente ? <LoaderCircle className="animate-spin" /> : <Send />}
          {existente ? "Actualizar respuesta" : "Enviar respuesta"}
        </Boton>
        {existente && (
          <Boton
            variante="fantasma"
            className="text-error-700 hover:bg-error-50"
            disabled={borrando}
            onClick={() =>
              iniciar(async () => {
                await eliminarRespuestaAccion(existente.id, solicitudId);
                toast("Respuesta retirada");
                router.refresh();
              })
            }
          >
            <Trash2 /> Retirar respuesta
          </Boton>
        )}
      </div>
    </form>
  );
}
