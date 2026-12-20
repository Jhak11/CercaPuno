"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Megaphone, Search, Store, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_CUENTA, NAV_GLOBAL, estaActivo } from "./enlaces";

const ICONOS = {
  search: Search,
  store: Store,
  megaphone: Megaphone,
  user: UserRound,
};

/** Navegación global de escritorio (en el encabezado). */
function NavEscritorioConRuta() {
  return <NavEscritorioBase ruta={usePathname()} />;
}

/** La ruta activa se conoce en tiempo de petición: mientras tanto se muestra la misma barra sin resaltar. */
export function NavGlobalEscritorio() {
  return (
    <Suspense fallback={<NavEscritorioBase ruta="" />}>
      <NavEscritorioConRuta />
    </Suspense>
  );
}

function NavEscritorioBase({ ruta }: { ruta: string }) {
  return (
    <nav aria-label="Principal" className="hidden md:block">
      <ul className="flex items-center gap-1">
        {NAV_GLOBAL.map((e) => {
          const activo = estaActivo(ruta, e.coincide);
          return (
            <li key={e.href}>
              <Link
                href={e.href}
                aria-current={activo ? "page" : undefined}
                className={cn(
                  "relative whitespace-nowrap rounded-lg px-3 py-2 text-[0.9375rem] font-medium text-piedra-700 interactivo hover:bg-piedra-100 hover:text-piedra-900",
                  activo &&
                    "text-lago-800 after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:bg-lago-700",
                )}
              >
                {"corta" in e ? (
                  <>
                    <span className="xl:hidden">{e.corta}</span>
                    <span className="hidden xl:inline">{e.etiqueta}</span>
                  </>
                ) : (
                  e.etiqueta
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Barra de pestañas inferior en móvil (≤ 768 px): las 4 tareas al alcance del pulgar. */
export function BarraInferior() {
  return (
    <Suspense fallback={<BarraInferiorBase ruta="" />}>
      <BarraInferiorConRuta />
    </Suspense>
  );
}

function BarraInferiorConRuta() {
  return <BarraInferiorBase ruta={usePathname()} />;
}

function BarraInferiorBase({ ruta }: { ruta: string }) {
  const items = [...NAV_GLOBAL, NAV_CUENTA];
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 zona-tinta border-t border-borde bg-tinta/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-4">
        {items.map((e) => {
          const activo = estaActivo(ruta, e.coincide);
          const Icono = ICONOS[e.icono as keyof typeof ICONOS];
          return (
            <li key={e.href}>
              <Link
                href={e.href}
                aria-current={activo ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-piedra-600",
                  activo && "text-lago-800",
                )}
              >
                <span
                  className={cn("grid h-7 w-12 place-items-center rounded-full interactivo", activo && "bg-lago-100")}
                >
                  <Icono aria-hidden className="size-5" />
                </span>
                {"corta" in e ? e.corta : e.etiqueta}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
