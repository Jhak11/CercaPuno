"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { reportarAccion } from "@/app/acciones/reportes";
import { Alerta, AreaTexto } from "@/components/formularios/controles";
import { Boton } from "@/components/ui/boton";
import { MOTIVOS_REPORTE, TIPOS_OBJETIVO, type MotivoReporte, type TipoObjetivo } from "@/lib/taxonomia";
import { cn } from "@/lib/utils";

/**
 * "Reportar": acción secundaria y discreta (no compite con la acción principal de la
 * pantalla). Pide un motivo de una lista cerrada y un detalle opcional.
 */
export function BotonReportar({
  tipo,
  id,
  conSesion,
  className,
}: {
  tipo: TipoObjetivo;
  id: string;
  conSesion: boolean;
  className?: string;
}) {
  const router = useRouter();
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState<MotivoReporte | "">("");
  const [detalle, setDetalle] = useState("");
  const [error, setError] = useState<string>();
  const [pendiente, iniciar] = useTransition();
  const etiqueta = TIPOS_OBJETIVO[tipo].etiqueta.toLowerCase();

  const disparador = (
    <button
      type="button"
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm text-piedra-600 hover:bg-piedra-100 hover:text-piedra-900",
        className,
      )}
      onClick={
        conSesion
          ? undefined
          : (e) => {
              e.preventDefault();
              toast("Ingresa para reportar", {
                description: "Así evitamos reportes falsos y te avisamos cuando lo revisemos.",
                action: {
                  label: "Ingresar",
                  onClick: () => router.push(`/ingresar?siguiente=${encodeURIComponent(ruta)}`),
                },
              });
            }
      }
    >
      <Flag aria-hidden className="size-4" /> Reportar {etiqueta}
    </button>
  );

  if (!conSesion) return disparador;

  function enviar() {
    if (!motivo) return setError("Elige un motivo.");
    iniciar(async () => {
      const r = await reportarAccion({ tipo, id, motivo, detalle });
      if (!r.ok) return setError(r.error);
      toast.success("Gracias, revisaremos tu reporte", {
        description: "Te avisaremos en Notificaciones cuando lo resolvamos.",
      });
      setAbierto(false);
      setMotivo("");
      setDetalle("");
    });
  }

  return (
    <Dialog.Root
      open={abierto}
      onOpenChange={(v) => {
        setAbierto(v);
        setError(undefined);
      }}
    >
      <Dialog.Trigger asChild>{disparador}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-piedra-950/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-elevada focus:outline-none">
          <Dialog.Title className="font-display text-xl font-semibold">Reportar {etiqueta}</Dialog.Title>
          <Dialog.Description className="mt-2 text-piedra-700">
            El equipo de CercaPuno lo revisará. Tu nombre no se muestra a quien publicó.
          </Dialog.Description>
          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-medium text-piedra-800">¿Qué pasa?</legend>
            <div className="grid gap-2">
              {(Object.entries(MOTIVOS_REPORTE) as [MotivoReporte, { etiqueta: string; descripcion: string }][]).map(
                ([v, m]) => (
                  <label
                    key={v}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-xl border p-3 hover:bg-piedra-50",
                      motivo === v ? "border-lago-600 bg-lago-50" : "border-borde",
                    )}
                  >
                    <input
                      type="radio"
                      name="motivo"
                      value={v}
                      checked={motivo === v}
                      onChange={() => {
                        setMotivo(v);
                        setError(undefined);
                      }}
                      className="mt-1 size-4 accent-lago-700"
                    />
                    <span>
                      <span className="block font-medium">{m.etiqueta}</span>
                      <span className="block text-sm text-piedra-600">{m.descripcion}</span>
                    </span>
                  </label>
                ),
              )}
            </div>
          </fieldset>
          <AreaTexto
            className="mt-4"
            etiqueta="Detalle (opcional)"
            ayuda="Ej.: «En el comercio me cobraron S/ 45»."
            rows={3}
            maxLength={500}
            onInput={(e) => setDetalle((e.target as HTMLTextAreaElement).value)}
          />
          {error && (
            <div className="mt-4">
              <Alerta>{error}</Alerta>
            </div>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <Dialog.Close asChild>
              <Boton variante="secundario">Cancelar</Boton>
            </Dialog.Close>
            <Boton onClick={enviar} disabled={pendiente}>
              {pendiente ? "Enviando…" : "Enviar reporte"}
            </Boton>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
