"use client";

import { useOptimistic, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import { alternarGuardadoAccion } from "@/app/acciones/cuenta";
import { clasesBoton, type TamanoBoton } from "@/components/ui/boton";
import { cn } from "@/lib/utils";

/** Guardar / quitar de guardados, con respuesta inmediata y opción de deshacer. */
export function BotonGuardar({
  productoId,
  inicial,
  conSesion,
  tamano = "lg",
  soloIcono = false,
  className,
}: {
  productoId: string;
  inicial: boolean;
  conSesion: boolean;
  tamano?: TamanoBoton;
  soloIcono?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const ruta = usePathname();
  const [pendiente, iniciar] = useTransition();
  const [guardado, setGuardadoOptimista] = useOptimistic(inicial);

  function alternar(deshaciendo = false) {
    if (!conSesion) {
      toast("Ingresa para guardar productos", {
        description: "Así podrás retomarlos más adelante desde cualquier dispositivo.",
        action: {
          label: "Ingresar",
          onClick: () => router.push(`/ingresar?siguiente=${encodeURIComponent(ruta)}`),
        },
      });
      return;
    }
    iniciar(async () => {
      setGuardadoOptimista(!guardado);
      const r = await alternarGuardadoAccion(productoId);
      if (!r.ok) {
        toast.error("No pudimos guardar el producto. Inténtalo otra vez.");
        return;
      }
      if (!deshaciendo) {
        toast.success(r.guardado ? "Producto guardado" : "Quitado de Productos guardados", {
          description: r.guardado ? "Lo encuentras en Mi cuenta › Productos guardados." : undefined,
          action: { label: "Deshacer", onClick: () => alternar(true) },
        });
      }
    });
  }

  const Icono = guardado ? BookmarkCheck : Bookmark;
  const texto = guardado ? "Guardado" : "Guardar";

  return (
    <button
      type="button"
      onClick={() => alternar()}
      aria-busy={pendiente}
      aria-pressed={guardado}
      aria-label={soloIcono ? (guardado ? "Quitar de guardados" : "Guardar producto") : undefined}
      className={clasesBoton(
        "secundario",
        soloIcono ? "icono" : tamano,
        cn(guardado && "border-lago-600 bg-lago-50 text-lago-800 hover:bg-lago-100", className),
      )}
    >
      <Icono className={cn(guardado && "fill-lago-200")} />
      {!soloIcono && texto}
    </button>
  );
}
