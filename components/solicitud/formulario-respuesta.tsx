"use client";

import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import { useActionState, useTransition } from "react";
import { Eye, Lock, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { eliminarRespuestaAccion, responderSolicitudAccion } from "@/app/acciones/solicitudes";
import { AreaTexto, Alerta } from "@/components/formularios/controles";
import { Boton } from "@/components/ui/boton";
import { Campo, clasesInput } from "@/components/ui/campo";
import type { Respuesta } from "@/lib/datos-solicitudes";
import type { EstadoForm } from "@/lib/formularios";
import type { Disponibilidad } from "@/lib/taxonomia";
import { cn } from "@/lib/utils";

/** HU-08: el comercio responde (o actualiza su respuesta) a un pedido. */
export function FormularioRespuesta({
  solicitudId,
  existente,
  productos,
}: {
  solicitudId: string;
  existente: Respuesta | null;
  productos: { id: string; nombre: string }[];
}) {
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
            <label htmlFor="r-producto" className="mb-1.5 block text-sm font-medium text-piedra-800">
              Vincular un producto de tu catálogo
            </label>
            <select
              id="r-producto"
              name="producto_id"
              defaultValue={c?.producto_id ?? existente?.producto_id ?? ""}
              className={clasesInput(false, "pr-8")}
            >
              <option value="">Ninguno</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <label className="-mt-1 flex cursor-pointer gap-3 text-sm">
        <input
          type="checkbox"
          name="precio_publico"
          value="1"
          defaultChecked={c ? c.precio_publico === "1" : (existente?.precio_publico ?? false)}
          className="mt-0.5 size-5 shrink-0 accent-lago-700"
        />
        <span>
          <span className="font-medium text-piedra-900">Mostrar mi precio a otras personas que buscan esto</span>
          <span className="block text-piedra-600">
            Así te pueden escribir directamente quienes buscan lo mismo, sin otro pedido.
          </span>
        </span>
      </label>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-piedra-800">Disponibilidad</legend>
        <div className="flex flex-wrap gap-2">
          {(["disponible", "por_confirmar"] as Disponibilidad[]).map((d) => (
            <label
              key={d}
              className="cursor-pointer rounded-xl border-2 border-borde px-3.5 py-2 text-sm font-medium has-[:checked]:border-lago-700 has-[:checked]:bg-lago-50 has-[:checked]:text-lago-900 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lago-600"
            >
              <input
                type="radio"
                name="disponibilidad"
                value={d}
                defaultChecked={dispInicial === d}
                className="sr-only"
              />
              {d === "disponible" ? "Lo tengo disponible" : "Puedo conseguirlo (por confirmar)"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-2 rounded-xl bg-white p-3.5 text-sm text-piedra-700 ring-1 ring-piedra-200 sm:grid-cols-2">
        <p className="flex gap-2">
          <Eye aria-hidden className="mt-0.5 size-4 shrink-0 text-piedra-600" />
          <span>
            <strong className="font-semibold text-piedra-900">Lo ve cualquiera:</strong> tu comercio, la disponibilidad
            y el producto vinculado.
          </span>
        </p>
        <p className="flex gap-2">
          <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-piedra-600" />
          <span>
            <strong className="font-semibold text-piedra-900">Solo el comprador:</strong> tu mensaje y el precio (salvo
            que lo muestres).
          </span>
        </p>
      </div>
      <ErroresFormulario estado={estado} />
      <div className={cn("flex flex-wrap items-center gap-3")}>
        <Boton type="submit" cargando={pendiente} textoCargando="Enviando…">
          <Send />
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
