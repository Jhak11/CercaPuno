"use client";

import { useOptimistic, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { alternarTiendaFavoritaAccion } from "@/app/acciones/tiendas-favoritas";
import { clasesBoton, type TamanoBoton } from "@/components/ui/boton";
import { cn } from "@/lib/utils";

/** Agregar / quitar de "Mis comercios", con respuesta inmediata y opción de deshacer. */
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
      toast("Ingresa para guardar tus comercios", {
        description: "Tendrás a mano los comercios de confianza y te avisaremos de sus novedades.",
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
            ? "No puedes agregar tu propio comercio."
            : "No pudimos actualizar Mis comercios. Inténtalo otra vez.",
        );
        return;
      }
      if (!deshaciendo) {
        toast.success(r.favorita ? `${nombre} está en Mis comercios` : `Quitaste ${nombre} de Mis comercios`, {
          description: r.favorita ? "Te avisaremos cuando publique productos nuevos." : undefined,
          action: { label: "Deshacer", onClick: () => alternar(true) },
        });
      }
    });
  }

  const etiqueta = favorita ? `Quitar ${nombre} de Mis comercios` : `Agregar ${nombre} a Mis comercios`;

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
        cn(favorita && "border-adobe-300 bg-adobe-50 text-adobe-700 hover:bg-adobe-100", className),
      )}
    >
      <Heart
        key={String(favorita)}
        className={cn(favorita && "fill-adobe-600 text-adobe-600", tocado && favorita && "animar-latido")}
      />
      {!soloIcono && (
        // Ambos textos ocupan la misma celda: el botón reserva el ancho del más largo y no salta de fila
        <span className="grid">
          <span className={cn("col-start-1 row-start-1", favorita && "invisible")} aria-hidden={favorita}>
            Agregar a Mis comercios
          </span>
          <span className={cn("col-start-1 row-start-1 text-center", !favorita && "invisible")} aria-hidden={!favorita}>
            En Mis comercios
          </span>
        </span>
      )}
    </button>
  );
}
