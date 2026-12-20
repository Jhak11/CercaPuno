"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { clasesBoton, type TamanoBoton } from "@/components/ui/boton";

/** Compartir el perfil: hoja nativa del sistema si existe; si no, copia el enlace y lo confirma. */
export function CompartirComercio({
  nombre,
  ruta,
  tamano = "lg",
  soloIcono = false,
}: {
  nombre: string;
  ruta: string;
  tamano?: TamanoBoton;
  soloIcono?: boolean;
}) {
  async function compartir() {
    const url = new URL(ruta, location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${nombre} · CercaPuno`,
          text: `Mira ${nombre} en CercaPuno`,
          url,
        });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Enlace copiado", {
        description: "Pégalo en WhatsApp o donde quieras compartirlo.",
      });
    } catch {
      toast.error("No pudimos copiar el enlace", { description: url });
    }
  }
  return (
    <button
      type="button"
      onClick={compartir}
      aria-label={soloIcono ? `Compartir ${nombre}` : undefined}
      title={soloIcono ? "Compartir" : undefined}
      className={clasesBoton("secundario", soloIcono ? "icono" : tamano)}
    >
      <Share2 />
      {!soloIcono && "Compartir"}
    </button>
  );
}
