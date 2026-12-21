"use client";

import { useEffect, useOptimistic, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { alternarGuardadoAccion } from "@/app/acciones/cuenta";
import { guardadosCliente } from "@/lib/guardados-cliente";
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
  useEffect(() => guardadosCliente.marcar(productoId, inicial), [productoId, inicial]);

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
        guardadosCliente.marcar(productoId, guardado);
        toast.error("No pudimos guardar el producto. Inténtalo otra vez.");
        return;
      }
      guardadosCliente.marcar(productoId, r.guardado); // los corazones de las tarjetas de la misma página
      if (!deshaciendo) {
        toast.success(r.guardado ? "Producto guardado" : "Quitado de Productos guardados", {
          description: r.guardado ? "Lo encuentras en Mi cuenta › Productos guardados." : undefined,
          action: { label: "Deshacer", onClick: () => alternar(true) },
        });
      }
    });
  }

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
        cn("hover:text-rose-600", guardado && "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100", className),
      )}
    >
      <Heart className={cn(guardado && "fill-current text-rose-600")} />
      {!soloIcono && texto}
    </button>
  );
}
