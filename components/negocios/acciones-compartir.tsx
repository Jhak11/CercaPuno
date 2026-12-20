"use client";

import { Copy, Printer } from "lucide-react";
import { toast } from "sonner";
import { Boton } from "@/components/ui/boton";

/** Copiar el enlace corto, con confirmación (y el enlace visible si el navegador no deja copiar). */
export function CopiarEnlace({ url }: { url: string }) {
  return (
    <Boton
      variante="secundario"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          toast.success("Enlace copiado", { description: "Pégalo en tus estados, redes o en tu tarjeta." });
        } catch {
          toast.error("No pudimos copiar el enlace", { description: url });
        }
      }}
    >
      <Copy /> Copiar enlace
    </Boton>
  );
}

/** Imprime solo el cartel (ver .imprimir-solo-cartel en globals.css). */
export function ImprimirCartel() {
  return (
    <Boton onClick={() => window.print()}>
      <Printer /> Imprimir cartel
    </Boton>
  );
}
