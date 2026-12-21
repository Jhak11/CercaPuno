"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { alternarGuardadoAccion } from "@/app/acciones/cuenta";
import { guardadosCliente, useGuardados } from "@/lib/guardados-cliente";
import { cn } from "@/lib/utils";

/**
 * Corazón discreto sobre la foto de la tarjeta: guarda o quita el producto de «Productos guardados».
 * Respuesta inmediata (optimista) con opción de deshacer; sin sesión, invita a ingresar.
 */
export function CorazonGuardar({ productoId, nombre, className }: { productoId: string; nombre: string; className?: string }) {
  const router = useRouter();
  const ruta = usePathname();
  const { cargado, conSesion, ids } = useGuardados();
  const [pendiente, iniciar] = useTransition();
  const guardado = ids.has(productoId);

  function alternar(deshaciendo = false) {
    if (cargado && !conSesion) {
      toast("Ingresa para guardar productos", {
        description: "Así podrás retomarlos más adelante desde cualquier dispositivo.",
        action: { label: "Ingresar", onClick: () => router.push(`/ingresar?siguiente=${encodeURIComponent(ruta)}`) },
      });
      return;
    }
    const nuevo = !guardadosCliente.tiene(productoId);
    guardadosCliente.marcar(productoId, nuevo);
    iniciar(async () => {
      const r = await alternarGuardadoAccion(productoId);
      if (!r.ok) {
        guardadosCliente.marcar(productoId, !nuevo);
        if (r.motivo === "sin_sesion") guardadosCliente.invalidar();
        toast.error(r.motivo === "sin_sesion" ? "Ingresa para guardar productos" : "No pudimos guardar el producto. Inténtalo otra vez.");
        return;
      }
      guardadosCliente.marcar(productoId, r.guardado);
      if (!deshaciendo) {
        toast.success(r.guardado ? "Producto guardado" : "Quitado de Productos guardados", {
          description: r.guardado ? "Lo encuentras en Mi cuenta › Productos guardados." : undefined,
          action: { label: "Deshacer", onClick: () => alternar(true) },
        });
      }
    });
  }

  return (
    <button
      type="button"
      onClick={() => alternar()}
      aria-pressed={guardado}
      aria-busy={pendiente}
      aria-label={guardado ? `Quitar ${nombre} de guardados` : `Guardar ${nombre}`}
      title={guardado ? "Guardado" : "Guardar"}
      className={cn(
        "relative z-10 grid size-8 place-items-center rounded-full bg-white/85 text-piedra-600 shadow-tarjeta backdrop-blur-sm interactivo pulsable",
        "hover:bg-white hover:text-rose-600 focus-visible:bg-white",
        guardado && "bg-white text-rose-600",
        className,
      )}
    >
      <Heart aria-hidden className={cn("size-4 transition-transform", guardado && "fill-current motion-safe:scale-110")} />
    </button>
  );
}
