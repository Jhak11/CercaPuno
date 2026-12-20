"use client";

import { useState, useTransition } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import type { ResultadoAdmin } from "@/app/acciones/admin";
import { Boton, type VarianteBoton } from "@/components/ui/boton";
import { AreaTexto } from "@/components/formularios/controles";

/**
 * Confirmación con motivo obligatorio (prevención de errores + trazabilidad).
 * El motivo llega a la persona afectada y queda en la bitácora.
 */
export function DialogoMotivo({
  disparador,
  titulo,
  descripcion,
  textoConfirmar,
  variante = "peligro",
  sugerencias = [],
  ayuda = "Lo verá la persona afectada y quedará en la bitácora.",
  alConfirmar,
  children,
}: {
  disparador: React.ReactNode;
  titulo: string;
  descripcion: string;
  textoConfirmar: string;
  variante?: VarianteBoton;
  sugerencias?: string[];
  ayuda?: string;
  alConfirmar: (motivo: string) => Promise<ResultadoAdmin>;
  children?: React.ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string>();
  const [pendiente, iniciar] = useTransition();
  const [clave, setClave] = useState(0);

  function confirmar() {
    if (motivo.trim().length < 5) {
      setError("Escribe un motivo de al menos 5 caracteres.");
      return;
    }
    iniciar(async () => {
      const r = await alConfirmar(motivo.trim());
      if (!r.ok) {
        setError(r.error);
        return;
      }
      toast.success(r.mensaje);
      setAbierto(false);
      setMotivo("");
      setClave((k) => k + 1);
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
          <Dialog.Title className="font-display text-xl font-semibold">{titulo}</Dialog.Title>
          <Dialog.Description className="mt-2 text-piedra-700">{descripcion}</Dialog.Description>
          {children}
          {sugerencias.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-medium text-piedra-800">Motivos frecuentes</p>
              <div className="flex flex-wrap gap-2">
                {sugerencias.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setMotivo(s);
                      setClave((k) => k + 1);
                      setError(undefined);
                    }}
                    className="min-h-9 rounded-full border border-borde-fuerte bg-white px-3 text-sm text-piedra-800 hover:bg-piedra-100"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          <AreaTexto
            key={clave}
            className="mt-4"
            etiqueta="Motivo"
            ayuda={ayuda}
            error={error}
            name="motivo"
            rows={3}
            maxLength={300}
            defaultValue={motivo}
            onInput={(e) => setMotivo((e.target as HTMLTextAreaElement).value)}
            required
          />
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <Dialog.Close asChild>
              <Boton variante="secundario">Cancelar</Boton>
            </Dialog.Close>
            <Boton variante={variante} onClick={confirmar} disabled={pendiente}>
              {pendiente ? "Guardando…" : textoConfirmar}
            </Boton>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
