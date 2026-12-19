"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Flag, FolderTree, LayoutDashboard, ScrollText, Shapes, Store, Users } from "lucide-react";
import { InsigniaConteo } from "@/components/notificaciones/icono-notificacion";
import { cn } from "@/lib/utils";

/** Agrupado por la tarea del administrador: atender → personas → contenido → vocabulario → historial. */
const ITEMS = [
  { href: "/admin", etiqueta: "Resumen", Icono: LayoutDashboard, exacto: true },
  { href: "/admin/reportes", etiqueta: "Reportes", Icono: Flag, conteo: true },
  { href: "/admin/usuarios", etiqueta: "Usuarios", Icono: Users },
  { href: "/admin/tiendas", etiqueta: "Comercios", Icono: Store },
  { href: "/admin/contenido", etiqueta: "Contenido", Icono: Shapes },
  { href: "/admin/taxonomia", etiqueta: "Taxonomía", Icono: FolderTree },
  { href: "/admin/bitacora", etiqueta: "Bitácora", Icono: ScrollText },
];

function Base({ ruta, pendientes }: { ruta: string; pendientes?: number }) {
  return (
    <nav aria-label="CercaPuno Admin" className="-mx-4 overflow-x-auto border-b border-piedra-200 px-4 lg:mx-0 lg:overflow-visible lg:border-0 lg:px-0">
      <ul className="flex gap-1 lg:flex-col">
        {ITEMS.map(({ href, etiqueta, Icono, exacto, conteo }) => {
          const activo = exacto ? ruta === href : ruta === href || ruta.startsWith(`${href}/`);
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
                {conteo && pendientes !== undefined && (
                  <InsigniaConteo n={pendientes} etiqueta="reportes pendientes" className="lg:ml-auto" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ConRuta({ pendientes }: { pendientes?: number }) {
  return <Base ruta={usePathname()} pendientes={pendientes} />;
}

/** Navegación local del panel: riel izquierdo en escritorio, pestañas desplazables en móvil. */
export function NavAdmin({ pendientes }: { pendientes?: number }) {
  return (
    <Suspense fallback={<Base ruta="" pendientes={pendientes} />}>
      <ConRuta pendientes={pendientes} />
    </Suspense>
  );
}
