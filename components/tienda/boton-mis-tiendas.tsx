"use client";

import { useOptimistic, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { alternarTiendaFavoritaAccion } from "@/app/acciones/tiendas-favoritas";
import { clasesBoton, type TamanoBoton } from "@/components/ui/boton";
import { cn } from "@/lib/utils";

/**
 * Seguir / dejar de seguir un comercio ("Comercios que sigo"), con respuesta inmediata y opción de
 * deshacer. Seguir = recibir avisos de sus novedades; no confundir con Guardar, que es para productos.
 */
export function BotonMisTiendas({
  tiendaId,
  nombre,
  inicial,
  conSesion,
  tamano = "lg",
  soloIcono = false,
  className,
}: {
  tiendaId: string;
  nombre: string;
  inicial: boolean;
  conSesion: boolean;
  tamano?: TamanoBoton;
  soloIcono?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const ruta = usePathname();
  const [pendiente, iniciar] = useTransition();
  const [favorita, setFavoritaOptimista] = useOptimistic(inicial);
  // Solo late tras una acción del usuario (retroalimentación), no al cargar la página
  const [tocado, setTocado] = useState(false);

  function alternar(deshaciendo = false) {
    if (!conSesion) {
      toast("Ingresa para seguir comercios", {
        description: "Te avisaremos cuando publiquen productos nuevos o repongan stock.",
        action: {
          label: "Ingresar",
          onClick: () => router.push(`/ingresar?siguiente=${encodeURIComponent(ruta)}`),
        },
      });
      return;
    }
    setTocado(true);
    iniciar(async () => {
      setFavoritaOptimista(!favorita);
      const r = await alternarTiendaFavoritaAccion(tiendaId);
      if (!r.ok) {
        toast.error(
          r.motivo === "propia"
            ? "No puedes seguir tu propio comercio."
            : "No pudimos actualizar los comercios que sigues. Inténtalo otra vez.",
        );
        return;
      }
      if (!deshaciendo) {
        toast.success(r.favorita ? `Ahora sigues a ${nombre}` : `Dejaste de seguir a ${nombre}`, {
          description: r.favorita
            ? "Te avisaremos cuando publique productos nuevos. Lo encuentras en Mi cuenta › Comercios que sigo."
            : undefined,
          action: { label: "Deshacer", onClick: () => alternar(true) },
        });
      }
    });
  }

  const etiqueta = favorita ? `Dejar de seguir a ${nombre}` : `Seguir a ${nombre}`;
  const Icono = favorita ? UserCheck : UserPlus;

  return (
    <button
      type="button"
      onClick={() => alternar()}
      disabled={pendiente}
      aria-pressed={favorita}
      aria-label={soloIcono ? etiqueta : undefined}
      title={soloIcono ? etiqueta : undefined}
      className={clasesBoton(
        "secundario",
        soloIcono ? "icono" : tamano,
        cn(favorita && "border-lago-300 bg-lago-50 text-lago-700 hover:bg-lago-100", className),
      )}
    >
      <Icono
        key={String(favorita)}
        className={cn(favorita && "text-lago-600", tocado && favorita && "animar-latido")}
      />
      {!soloIcono && (
        // Ambos textos ocupan la misma celda: el botón reserva el ancho del más largo y no salta de fila
        <span className="grid">
          <span className={cn("col-start-1 row-start-1", favorita && "invisible")} aria-hidden={favorita}>
            Seguir
          </span>
          <span className={cn("col-start-1 row-start-1 text-center", !favorita && "invisible")} aria-hidden={!favorita}>
            Siguiendo
          </span>
        </span>
      )}
    </button>
  );
}
