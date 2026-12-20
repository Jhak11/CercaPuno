"use client";

import Link from "next/link";
import { useTransition } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Bell, CheckCheck } from "lucide-react";
import { marcarLeidaAccion, marcarTodasLeidasAccion } from "@/app/acciones/notificaciones";
import { Tiempo } from "@/components/ui/tiempo";
import type { Notificacion } from "@/lib/datos-notificaciones";
import { cn } from "@/lib/utils";
import { IconoNotificacion } from "./icono-notificacion";

/** Campana del encabezado: no leídas + últimas notificaciones. */
export function Campana({
  noLeidas,
  recientes,
  verTodas = "/cuenta/notificaciones",
}: {
  noLeidas: number;
  recientes: Notificacion[];
  /** Página de avisos del entorno actual (sitio o panel). */
  verTodas?: string;
}) {
  const [pendiente, iniciar] = useTransition();
  const etiqueta = noLeidas > 0 ? `Notificaciones, ${noLeidas} sin leer` : "Notificaciones";

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label={etiqueta}
        className="relative grid size-11 place-items-center rounded-xl text-piedra-700 hover:bg-piedra-100 data-[state=open]:bg-piedra-100"
      >
        <Bell aria-hidden className="size-5" />
        {noLeidas > 0 && (
          <span
            aria-hidden
            className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-cielo-600 px-1 text-[0.6875rem] font-bold text-white ring-2 ring-piedra-50"
          >
            {noLeidas > 9 ? "9+" : noLeidas}
          </span>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-[min(24rem,calc(100vw-1.5rem))] rounded-xl border border-borde bg-white shadow-elevada"
        >
          <div className="flex items-center justify-between gap-2 border-b border-borde px-4 py-3">
            <p className="font-semibold">Notificaciones</p>
            {noLeidas > 0 && (
              <button
                type="button"
                disabled={pendiente}
                onClick={() => iniciar(() => marcarTodasLeidasAccion())}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-lago-700 hover:bg-lago-50"
              >
                <CheckCheck aria-hidden className="size-4" /> Marcar todas como leídas
              </button>
            )}
          </div>

          {recientes.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-piedra-600">No tienes notificaciones por ahora.</p>
          ) : (
            <div className="max-h-[min(26rem,70vh)] overflow-y-auto p-1.5">
              {recientes.map((n) => (
                <Menu.Item key={n.id} asChild onSelect={() => !n.leida && iniciar(() => marcarLeidaAccion(n.id))}>
                  <Link
                    href={n.enlace}
                    className={cn(
                      "flex gap-3 rounded-lg px-2.5 py-2.5 outline-none data-[highlighted]:bg-piedra-100",
                      !n.leida && "bg-lago-50/60",
                    )}
                  >
                    <IconoNotificacion tipo={n.tipo} />
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block text-sm leading-snug",
                          n.leida ? "text-piedra-700" : "font-semibold text-piedra-900",
                        )}
                      >
                        {n.titulo}
                      </span>
                      {n.cuerpo && <span className="mt-0.5 block truncate text-xs text-piedra-600">{n.cuerpo}</span>}
                      <Tiempo fecha={n.creado_en} className="mt-0.5 block text-xs text-piedra-500" />
                    </span>
                    {!n.leida && (
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-cielo-600">
                        <span className="sr-only">Sin leer</span>
                      </span>
                    )}
                  </Link>
                </Menu.Item>
              ))}
            </div>
          )}

          <div className="border-t border-borde p-1.5">
            <Menu.Item asChild>
              <Link
                href={verTodas}
                className="block rounded-lg px-3 py-2.5 text-center text-sm font-medium text-lago-700 outline-none data-[highlighted]:bg-lago-50"
              >
                Ver todas las notificaciones
              </Link>
            </Menu.Item>
          </div>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
