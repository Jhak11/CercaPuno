"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MessageSquareReply, Megaphone, Package, Store } from "lucide-react";
import { InsigniaConteo } from "@/components/notificaciones/icono-notificacion";
import type { ConteoNotificaciones } from "@/lib/datos-notificaciones";
import { cn } from "@/lib/utils";

const ITEMS: { href: string; etiqueta: string; Icono: typeof Store; exacto?: boolean; conteo?: keyof ConteoNotificaciones; aviso?: string }[] = [
  { href: "/negocios", etiqueta: "Resumen", Icono: LayoutDashboard, exacto: true },
  { href: "/negocios/productos", etiqueta: "Mis productos", Icono: Package },
  { href: "/negocios/solicitudes", etiqueta: "Solicitudes", Icono: Megaphone, conteo: "negocio_solicitudes", aviso: "solicitudes nuevas" },
  { href: "/negocios/respuestas", etiqueta: "Mis respuestas", Icono: MessageSquareReply, conteo: "negocio_respuestas", aviso: "novedades" },
  { href: "/negocios/tienda", etiqueta: "Mi comercio", Icono: Store },
];

function Base({ ruta, conteo }: { ruta: string; conteo?: ConteoNotificaciones }) {
  return (
    <nav aria-label="CercaPuno Negocios" className="-mx-4 overflow-x-auto border-b border-piedra-200 px-4 lg:mx-0 lg:overflow-visible lg:border-0 lg:px-0">
      <ul className="flex gap-1 lg:flex-col">
        {ITEMS.map(({ href, etiqueta, Icono, exacto, conteo: clave, aviso }) => {
          const activo = exacto ? ruta === href : ruta.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={activo ? "page" : undefined}
                className={cn(
                  "-mb-px flex items-center gap-2.5 whitespace-nowrap border-b-2 border-transparent px-3 py-3 font-medium text-piedra-700 hover:text-piedra-900",
                  "lg:mb-0 lg:rounded-xl lg:border-0 lg:py-2.5 lg:hover:bg-piedra-100",
                  activo && "border-lago-700 text-lago-800 lg:bg-lago-50 lg:text-lago-900 lg:hover:bg-lago-50",
                )}
              >
                <Icono aria-hidden className="size-4.5" />
                {etiqueta}
                {clave && conteo && <InsigniaConteo n={conteo[clave]} etiqueta={aviso ?? ""} className="lg:ml-auto" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ConRuta({ conteo }: { conteo?: ConteoNotificaciones }) {
  return <Base ruta={usePathname()} conteo={conteo} />;
}

/** Navegación local del panel: riel izquierdo en escritorio, pestañas en móvil. */
export function NavNegocios({ conteo }: { conteo?: ConteoNotificaciones }) {
  return (
    <Suspense fallback={<Base ruta="" conteo={conteo} />}>
      <ConRuta conteo={conteo} />
    </Suspense>
  );
}
