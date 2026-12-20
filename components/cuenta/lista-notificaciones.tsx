import Link from "next/link";
import { Bell } from "lucide-react";
import { AccionesLista } from "@/components/notificaciones/acciones-lista";
import { IconoNotificacion, etiquetaTipo } from "@/components/notificaciones/icono-notificacion";
import { Tiempo } from "@/components/ui/tiempo";
import { EstadoVacio } from "@/components/ui/varios";
import { listarNotificaciones } from "@/lib/datos-notificaciones";
import { enlaceEnPanel, perfilDeAvisos } from "@/lib/modo";
import { exigirSesion } from "@/lib/sesion";
import { cn } from "@/lib/utils";

/** Lista completa de avisos, compartida por el sitio y los paneles. */
export async function ListaNotificaciones({ volverA, enPanel = false }: { volverA: string; enPanel?: boolean }) {
  const sesion = await exigirSesion(volverA);
  const notificaciones = await listarNotificaciones(sesion.id, {
    limite: 100,
    perfil: perfilDeAvisos(sesion.rol, enPanel),
  });
  // En el sitio, un comerciante está en su perfil de comprador: el texto es el del comprador
  const comoComercio = enPanel && sesion.rol === "comerciante";
  const noLeidas = notificaciones.filter((n) => !n.leida).length;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-piedra-700" aria-live="polite">
          {noLeidas > 0 ? `Tienes ${noLeidas} sin leer.` : "Estás al día."}{" "}
          {comoComercio
            ? "Te avisamos cuando un comprador pide algo de tu rubro o cierra un pedido que respondiste."
            : "Te avisamos cuando un comercio responde a tus pedidos."}
        </p>
        {notificaciones.length > 0 && <AccionesLista noLeidas={noLeidas} leidas={notificaciones.length - noLeidas} enPanel={enPanel} />}
      </div>
      {notificaciones.length === 0 ? (
        <EstadoVacio icono={<Bell />} titulo="No tienes notificaciones">
          {comoComercio
            ? "Aquí verás los pedidos nuevos de tu rubro."
            : "Publica un pedido y aquí verás cuando un comercio te responda."}
        </EstadoVacio>
      ) : (
        <ul className="divide-y divide-borde border-y border-borde">
          {notificaciones.map((n) => (
            <li key={n.id}>
              <Link
                href={enPanel ? enlaceEnPanel(n.enlace, sesion.rol) : n.enlace}
                target={enPanel && enlaceEnPanel(n.enlace, sesion.rol).includes("vista=previa") ? "_blank" : undefined}
                className={cn("flex gap-3 p-4 hover:bg-piedra-50", !n.leida && "bg-lago-50/50")}
              >
                <IconoNotificacion tipo={n.tipo} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-piedra-600">{etiquetaTipo(n.tipo)}</p>
                  <p className={cn("leading-snug", !n.leida && "font-semibold")}>{n.titulo}</p>
                  {n.cuerpo && <p className="mt-0.5 line-clamp-2 text-sm text-piedra-700">{n.cuerpo}</p>}
                  <Tiempo fecha={n.creado_en} className="mt-1 block text-xs text-piedra-500" />
                </div>
                {!n.leida && (
                  <span className="mt-2 size-2.5 shrink-0 rounded-full bg-cielo-600">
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
