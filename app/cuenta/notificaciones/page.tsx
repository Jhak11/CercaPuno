import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bell } from "lucide-react";
import { AccionesLista } from "@/components/notificaciones/acciones-lista";
import { IconoNotificacion, etiquetaTipo } from "@/components/notificaciones/icono-notificacion";
import { Tiempo } from "@/components/ui/tiempo";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { listarNotificaciones } from "@/lib/datos-notificaciones";
import { exigirSesion } from "@/lib/sesion";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Notificaciones" };

export default function PaginaNotificaciones() {
  return (
    <Suspense fallback={<div className="space-y-2">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-20" />)}</div>}>
      <Lista />
    </Suspense>
  );
}

async function Lista() {
  const sesion = await exigirSesion("/cuenta/notificaciones");
  const notificaciones = await listarNotificaciones(sesion.id, { limite: 100 });
  const noLeidas = notificaciones.filter((n) => !n.leida).length;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-piedra-700" aria-live="polite">
          {noLeidas > 0 ? `Tienes ${noLeidas} sin leer.` : "Estás al día."}{" "}
          {sesion.rol === "comerciante"
            ? "Te avisamos cuando un comprador pide algo de tu rubro o cierra una solicitud que respondiste."
            : "Te avisamos cuando un comercio responde a tus solicitudes."}
        </p>
        {notificaciones.length > 0 && <AccionesLista noLeidas={noLeidas} leidas={notificaciones.length - noLeidas} />}
      </div>
      {notificaciones.length === 0 ? (
        <EstadoVacio icono={<Bell />} titulo="No tienes notificaciones">
          {sesion.rol === "comerciante" ? "Aquí verás las solicitudes nuevas de tu rubro." : "Publica una solicitud y aquí verás cuando un comercio te responda."}
        </EstadoVacio>
      ) : (
        <ul className="divide-y divide-piedra-200 overflow-hidden rounded-tarjeta border border-piedra-200 bg-white">
          {notificaciones.map((n) => (
            <li key={n.id}>
              <Link href={n.enlace} className={cn("flex gap-3 p-4 hover:bg-piedra-50", !n.leida && "bg-lago-50/50")}>
                <IconoNotificacion tipo={n.tipo} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-piedra-600">{etiquetaTipo(n.tipo)}</p>
                  <p className={cn("leading-snug", !n.leida && "font-semibold")}>{n.titulo}</p>
                  {n.cuerpo && <p className="mt-0.5 line-clamp-2 text-sm text-piedra-700">{n.cuerpo}</p>}
                  <Tiempo fecha={n.creado_en} className="mt-1 block text-xs text-piedra-500" />
                </div>
                {!n.leida && (
                  <span className="mt-2 size-2.5 shrink-0 rounded-full bg-adobe-600">
                    <span className="sr-only">Sin leer</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
