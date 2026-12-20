"use client";

import Link from "next/link";
import { InsigniaConteo } from "@/components/notificaciones/icono-notificacion";
import { cn } from "@/lib/utils";

export type ItemRiel = {
  href: string;
  etiqueta: string;
  Icono: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  exacto?: boolean;
  /** Conteo de pendientes (insignia) y su texto para lectores de pantalla. */
  conteo?: number;
  aviso?: string;
  /** Inicia un grupo nuevo con este título. */
  grupo?: string;
};

/**
 * Riel de navegación de los paneles.
 * Escritorio: tarjeta fija a la izquierda, con barra de acento en la sección activa.
 * Móvil: pastillas desplazables (la activa, rellena) bajo la cabecera.
 */
export function RielPanel({
  items,
  ruta,
  etiqueta,
  tono,
}: {
  items: ItemRiel[];
  ruta: string;
  etiqueta: string;
  tono: "adobe" | "lago";
}) {
  const acento = tono === "adobe" ? "bg-adobe-600" : "bg-lago-700";
  return (
    <nav aria-label={etiqueta} className="-mx-4 lg:mx-0">
      <ul className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:flex-col lg:gap-0.5 lg:overflow-visible lg:rounded-[1.25rem] lg:border lg:border-borde lg:bg-white lg:p-2 lg:shadow-tarjeta">
        {items.map(({ href, etiqueta, Icono, exacto, conteo, aviso, grupo }) => {
          const activo = exacto ? ruta === href : ruta === href || ruta.startsWith(`${href}/`);
          return (
            <li key={href} className="shrink-0">
              {grupo && (
                <p className="hidden px-3 pb-1 pt-3 text-meta font-semibold uppercase text-piedra-500 first:pt-1 lg:block">
                  {grupo}
                </p>
              )}
              <Link
                href={href}
                aria-current={activo ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-2.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium interactivo pulsable",
                  "lg:rounded-xl lg:border-0 lg:px-3 lg:py-2.5 lg:text-[0.9375rem]",
                  activo
                    ? cn("border-transparent text-white lg:bg-piedra-900/[0.05] lg:text-piedra-900", acento)
                    : "border-borde-fuerte bg-white text-piedra-700 hover:text-piedra-900 lg:bg-transparent lg:hover:bg-piedra-100",
                )}
              >
                {/* Barra de acento: indica la sección actual en el riel */}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-y-2 left-0 hidden w-1 rounded-full interactivo lg:block",
                    acento,
                    activo ? "opacity-100" : "opacity-0",
                  )}
                />
                <Icono
                  aria-hidden
                  className={cn(
                    "size-4.5 shrink-0 interactivo",
                    activo ? "lg:text-piedra-900" : "text-piedra-500 group-hover:text-piedra-800",
                  )}
                />
                {etiqueta}
                {conteo !== undefined && <InsigniaConteo n={conteo} etiqueta={aviso ?? ""} className="lg:ml-auto" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
