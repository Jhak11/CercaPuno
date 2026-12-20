"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Boton } from "./boton";

/** Diálogo de confirmación para acciones destructivas (prevención de errores). */
export function Confirmar({
  disparador,
  titulo,
  descripcion,
  textoConfirmar,
  alConfirmar,
}: {
  disparador: React.ReactNode;
  titulo: string;
  descripcion: string;
  textoConfirmar: string;
  alConfirmar: () => void;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{disparador}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-elevada focus:outline-none">
          <Dialog.Title className="font-display text-xl font-semibold">{titulo}</Dialog.Title>
          <Dialog.Description className="mt-2 text-piedra-700">{descripcion}</Dialog.Description>
          <div className="mt-6 flex justify-end gap-3">
            <Dialog.Close asChild>
              <Boton variante="secundario">Cancelar</Boton>
            </Dialog.Close>
            <Dialog.Close asChild>
              <Boton variante="peligro" onClick={alConfirmar}>
                {textoConfirmar}
              </Boton>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
