"use client";

import Link from "next/link";
import { CircleHelp, LoaderCircle, ShoppingBag } from "lucide-react";
import { useCambiarPerfil, type Entorno } from "@/components/navegacion/cambio-perfil";
import { InsigniaConteo } from "@/components/notificaciones/icono-notificacion";
import { cn } from "@/lib/utils";

export type ItemRiel = {
  href: string;
  etiqueta: string;
  /** Qué se hace ahí: orienta sin tener que entrar. */
  descripcion?: string;
  Icono: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  exacto?: boolean;
  /** Conteo de pendientes (insignia) y su texto para lectores de pantalla. */
  conteo?: number;
  aviso?: string;
  /** Inicia un grupo nuevo con este título. */
  grupo?: string;
};

const TONOS = {
  cielo: { barra: "bg-cielo-600", activo: "bg-cielo-50", icono: "bg-cielo-600 text-white", pastilla: "bg-cielo-600" },
  lago: { barra: "bg-lago-700", activo: "bg-lago-50", icono: "bg-lago-700 text-white", pastilla: "bg-lago-700" },
};

/**
 * Navegación de los paneles.
 * Escritorio: barra lateral a toda la altura, pegada al borde, con la descripción de cada
 * sección, sus pendientes y, al pie, cambiar a comprador, ayuda y tema.
 * Móvil: pastillas desplazables (la activa, rellena) sobre el contenido.
 */
export function RielPanel({
  items,
  ruta,
  etiqueta,
  tono,
  titulo,
  subtitulo,
}: {
  items: ItemRiel[];
  ruta: string;
  etiqueta: string;
  tono: "cielo" | "lago";
  titulo: string;
  subtitulo: string;
}) {
  const t = TONOS[tono];
  const activo = (it: ItemRiel) => (it.exacto ? ruta === it.href : ruta === it.href || ruta.startsWith(`${it.href}/`));

  return (
    <nav aria-label={etiqueta} className="flex min-h-0 flex-1 flex-col">
      {/* Móvil y tableta */}
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:hidden">
        {items.map((it) => {
          const a = activo(it);
          return (
            <li key={it.href} className="shrink-0">
              <Link
                href={it.href}
                aria-current={a ? "page" : undefined}
                className={cn(
                  "interactivo pulsable flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium",
                  a
                    ? cn("border-transparent text-white", t.pastilla)
                    : "border-borde-fuerte bg-white text-piedra-700 hover:text-piedra-900",
                )}
              >
                <it.Icono aria-hidden className="size-4.5 shrink-0" />
                {it.etiqueta}
                {it.conteo !== undefined && <InsigniaConteo n={it.conteo} etiqueta={it.aviso ?? ""} />}
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Escritorio */}
      <div className="hidden min-h-0 flex-1 flex-col lg:flex">
        <div className="border-b border-borde px-5 pb-5 pt-6">
          <p className="text-meta font-semibold uppercase text-piedra-500">{titulo}</p>
          <p className="mt-1 text-sm text-piedra-700">{subtitulo}</p>
        </div>

        <ul className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          {items.map((it) => {
            const a = activo(it);
            return (
              <li key={it.href}>
                {it.grupo && (
                  <p className="px-3 pb-1.5 pt-5 text-meta font-semibold uppercase text-piedra-500">{it.grupo}</p>
                )}
                <Link
                  href={it.href}
                  aria-current={a ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 interactivo",
                    a ? t.activo : "hover:bg-piedra-100",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-y-2 -left-3 w-1 rounded-r-full interactivo",
                      t.barra,
                      a ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg interactivo",
                      a ? t.icono : "bg-piedra-100 text-piedra-600 group-hover:bg-white group-hover:text-piedra-900",
                    )}
                  >
                    <it.Icono aria-hidden className="size-[1.125rem]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block font-medium", a ? "text-piedra-900" : "text-piedra-800")}>
                      {it.etiqueta}
                    </span>
                    {it.descripcion && <span className="block truncate text-xs text-piedra-600">{it.descripcion}</span>}
                  </span>
                  {it.conteo !== undefined && <InsigniaConteo n={it.conteo} etiqueta={it.aviso ?? ""} />}
                </Link>
              </li>
            );
          })}
        </ul>

        <PieRiel entorno={tono === "cielo" ? "negocios" : "admin"} ruta={ruta} />
      </div>
    </nav>
  );
}

function PieRiel({ entorno, ruta }: { entorno: Entorno; ruta: string }) {
  const { cambiar, pendiente, pantalla } = useCambiarPerfil(entorno);
  const ayuda = entorno === "admin" ? "/admin/ayuda" : "/negocios/ayuda";
  const clase =
    "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-piedra-700 interactivo hover:bg-piedra-100 hover:text-piedra-900";
  return (
    <div className="space-y-1 border-t border-borde p-3">
      <button
        type="button"
        disabled={pendiente}
        aria-busy={pendiente || undefined}
        onClick={() => cambiar("comprador")}
        className={clase}
      >
        {pendiente ? (
          <LoaderCircle aria-hidden className="size-[1.125rem] animate-spin" />
        ) : (
          <ShoppingBag aria-hidden className="size-[1.125rem]" />
        )}
        <span>
          Cambiar a perfil de comprador
          <span className="block text-xs font-normal text-piedra-600">Buscar, guardar y pedir como comprador</span>
        </span>
      </button>
      {/* La ayuda se abre dentro del panel: no saca al usuario de su entorno */}
      <Link href={ayuda} aria-current={ruta === ayuda ? "page" : undefined} className={cn(clase, ruta === ayuda && "bg-piedra-100 text-piedra-900")}>
        <CircleHelp aria-hidden className="size-[1.125rem]" /> Centro de ayuda
      </Link>
      {pantalla}
    </div>
  );
}
