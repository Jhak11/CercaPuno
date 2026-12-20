"use client";

import { useId, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Copy, ExternalLink, X } from "lucide-react";
import { toast } from "sonner";
import { Boton, clasesBoton, type TamanoBoton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { registrarContacto } from "@/lib/contactos";
import { cn, enlaceWhatsApp, formatearTelefono } from "@/lib/utils";

export function IconoWhatsApp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.47 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.23 9.43-9.44 9.43m8.03-17.47A11.28 11.28 0 0 0 12.05.7C5.8.7.7 5.8.7 12.05c0 2 .52 3.95 1.52 5.67L.6 23.6l6.02-1.58a11.33 11.33 0 0 0 5.42 1.38h.01c6.25 0 11.35-5.1 11.35-11.35 0-3.03-1.18-5.88-3.32-8.02" />
    </svg>
  );
}

/**
 * Contacto por WhatsApp con vista previa: antes de salir de CercaPuno el usuario
 * ve a quién escribe y qué mensaje se enviará, y puede editarlo (visibilidad + control).
 */
export function BotonWhatsApp({
  numero,
  mensaje,
  destinatario,
  tienda,
  etiqueta = "Consultar por WhatsApp",
  tamano = "lg",
  className,
}: {
  numero: string;
  mensaje: string;
  destinatario?: string;
  /** Si se indica, tras contactar se sugiere calificar el comercio. */
  tienda?: { id: string; slug: string };
  etiqueta?: string;
  tamano?: TamanoBoton;
  className?: string;
}) {
  const id = useId();
  const [texto, setTexto] = useState(mensaje);
  const [copiado, setCopiado] = useState(false);
  const vacio = texto.trim().length === 0;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast.error("No se pudo copiar. Selecciona el texto y cópialo manualmente.");
    }
  }

  return (
    <Dialog.Root onOpenChange={(abierto) => abierto && setTexto(mensaje)}>
      <Dialog.Trigger className={clasesBoton("whatsapp", tamano, className)}>
        <IconoWhatsApp />
        {etiqueta}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
        <Dialog.Content
          className={cn(
            "fixed z-50 bg-white p-5 shadow-elevada focus:outline-none sm:p-6",
            "inset-x-0 bottom-0 rounded-t-3xl sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-whatsapp/10 text-whatsapp">
                <IconoWhatsApp className="size-5" />
              </span>
              <div>
                <Dialog.Title className="font-display text-xl font-semibold">Revisa tu mensaje</Dialog.Title>
                <Dialog.Description className="text-sm text-piedra-600">
                  Para{" "}
                  {destinatario ? (
                    <strong className="font-semibold text-piedra-800">{destinatario}</strong>
                  ) : (
                    "el comercio"
                  )}{" "}
                  · {formatearTelefono(numero)}
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="grid size-10 place-items-center rounded-xl text-piedra-600 hover:bg-piedra-100"
                aria-label="Cerrar"
              >
                <X className="size-5" />
              </button>
            </Dialog.Close>
          </div>

          <label htmlFor={id} className="mb-1.5 mt-5 block text-sm font-medium text-piedra-800">
            Mensaje que se enviará
          </label>
          <textarea
            id={id}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={4}
            maxLength={1000}
            className={cn(clasesInput(vacio), "h-auto py-2.5 leading-relaxed")}
            aria-describedby={`${id}-ayuda`}
          />
          <p id={`${id}-ayuda`} className="mt-1.5 text-sm text-piedra-600">
            Puedes editarlo aquí. Se abrirá WhatsApp con este texto y tú decides cuándo enviarlo.
          </p>

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Boton variante="secundario" onClick={copiar} disabled={vacio}>
              {copiado ? <Check /> : <Copy />}
              {copiado ? "Copiado" : "Copiar mensaje"}
            </Boton>
            <Dialog.Close asChild>
              <a
                href={vacio ? undefined : enlaceWhatsApp(numero, texto)}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={vacio || undefined}
                onClick={(e) => {
                  if (vacio) return void e.preventDefault();
                  if (tienda) {
                    registrarContacto({
                      tiendaId: tienda.id,
                      slug: tienda.slug,
                      nombre: destinatario ?? "el comercio",
                    });
                  }
                }}
                className={clasesBoton("whatsapp", "md", vacio ? "pointer-events-none opacity-50" : undefined)}
              >
                <ExternalLink />
                Abrir WhatsApp
                <span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
