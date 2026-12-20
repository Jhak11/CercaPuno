"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { BellRing, Hand, ThumbsDown } from "lucide-react";
import { toast } from "sonner";
import { alternarInteresAccion, alternarNoTeniaAccion } from "@/app/acciones/solicitudes";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { cn } from "@/lib/utils";

/**
 * "+1 Yo también lo busco": en lugar de duplicar el pedido, la persona se suma a este.
 * Recibe un aviso cuando un comercio responde y puede marcar "No lo tenía".
 */
export function BotonInteres({
  solicitudId,
  sigo,
  interesados,
  conSesion,
  className,
}: {
  solicitudId: string;
  sigo: boolean;
  interesados: number;
  conSesion: boolean;
  className?: string;
}) {
  const [pendiente, iniciar] = useTransition();
  const [estado, setEstado] = useOptimistic({ sigo, interesados });

  if (!conSesion) {
    return (
      <Link
        href={`/ingresar?siguiente=${encodeURIComponent(`/pedidos/${solicitudId}`)}`}
        className={clasesBoton("acento", "md", className)}
      >
        <Hand /> Yo también lo busco
      </Link>
    );
  }

  const alternar = () =>
    iniciar(async () => {
      setEstado((e) => ({
        sigo: !e.sigo,
        interesados: e.interesados + (e.sigo ? -1 : 1),
      }));
      const r = await alternarInteresAccion(solicitudId);
      if (!r.ok) {
        toast.error(
          r.motivo === "propio"
            ? "Este pedido es tuyo: ya recibes sus respuestas."
            : "No pudimos guardar tu interés. Inténtalo otra vez.",
        );
        return;
      }
      toast.success(r.sigo ? "Te avisaremos cuando un comercio responda" : "Ya no sigues este pedido");
    });

  return (
    <Boton
      variante={estado.sigo ? "secundario" : "acento"}
      onClick={alternar}
      disabled={pendiente}
      aria-pressed={estado.sigo}
      className={className}
    >
      {estado.sigo ? <BellRing /> : <Hand />}
      {estado.sigo ? "Lo sigues · te avisaremos" : "Yo también lo busco"}
    </Boton>
  );
}

/** "No lo tenía": quien fue al comercio avisa que la respuesta no era cierta. */
export function BotonNoTenia({
  respuestaId,
  solicitudId,
  marcada,
}: {
  respuestaId: string;
  solicitudId: string;
  marcada: boolean;
}) {
  const [pendiente, iniciar] = useTransition();
  const [activa, setActiva] = useOptimistic(marcada);
  return (
    <button
      type="button"
      aria-pressed={activa}
      disabled={pendiente}
      onClick={() =>
        iniciar(async () => {
          setActiva(!activa);
          const r = await alternarNoTeniaAccion(respuestaId, solicitudId);
          if (!r.ok) toast.error("No pudimos guardar la marca.");
          else if (r.marcada) toast("Gracias: avisaremos a otras personas que este comercio no lo tenía");
        })
      }
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium interactivo",
        activa ? "bg-error-50 text-error-700" : "text-piedra-600 hover:bg-piedra-100",
      )}
    >
      <ThumbsDown aria-hidden className="size-4" />
      {activa ? "Marcaste: no lo tenía" : "No lo tenía"}
    </button>
  );
}
