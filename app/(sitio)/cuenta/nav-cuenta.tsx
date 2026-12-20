"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Bell, Bookmark, Megaphone, Settings, UserCheck } from "lucide-react";
import { InsigniaConteo } from "@/components/notificaciones/icono-notificacion";
import type { ConteoNotificaciones } from "@/lib/datos-notificaciones";
import { MigasDePan } from "@/components/ui/varios";
import { cn } from "@/lib/utils";

const PESTANAS: {
  href: string;
  etiqueta: string;
  Icono: typeof Bell;
  conteo?: keyof ConteoNotificaciones;
  aviso?: string;
}[] = [
  // "Guardados" y "Mis comercios" se confundían: se nombra el objeto y la acción (guardar ≠ seguir)
  { href: "/cuenta/guardados", etiqueta: "Productos guardados", Icono: Bookmark },
  { href: "/cuenta/comercios", etiqueta: "Comercios que sigo", Icono: UserCheck },
  {
    href: "/cuenta/pedidos",
    etiqueta: "Mis pedidos",
    Icono: Megaphone,
    conteo: "solicitudes",
    aviso: "respuestas nuevas",
  },
  {
    href: "/cuenta/notificaciones",
    etiqueta: "Notificaciones",
    Icono: Bell,
    conteo: "total",
    aviso: "sin leer",
  },
  // Ajustes al final y con nombre propio: «perfil» queda solo para comprador / Negocios
  { href: "/cuenta/perfil", etiqueta: "Cuenta y ajustes", Icono: Settings },
];

/** Migas de "Mi cuenta": Inicio › Mi cuenta › sección actual. */
export function MigasCuenta() {
  return (
    <Suspense fallback={<MigasCuentaBase ruta="" />}>
      <MigasCuentaConRuta />
    </Suspense>
  );
}

function MigasCuentaConRuta() {
  return <MigasCuentaBase ruta={usePathname()} />;
}

function MigasCuentaBase({ ruta }: { ruta: string }) {
  const seccion = PESTANAS.find((p) => ruta.startsWith(p.href));
  return (
    <MigasDePan
      className="mb-4"
      volver={false}
      migas={[
        { etiqueta: "Inicio", href: "/" },
        seccion ? { etiqueta: "Mi cuenta", href: "/cuenta" } : { etiqueta: "Mi cuenta" },
        ...(seccion ? [{ etiqueta: seccion.etiqueta }] : []),
      ]}
    />
  );
}

/** Navegación local de la sección "Mi cuenta". */
export function NavCuenta({ conteo }: { conteo?: ConteoNotificaciones }) {
  return (
    <Suspense fallback={<NavCuentaBase ruta="" conteo={conteo} />}>
      <NavCuentaConRuta conteo={conteo} />
    </Suspense>
  );
}

function NavCuentaConRuta({ conteo }: { conteo?: ConteoNotificaciones }) {
  return <NavCuentaBase ruta={usePathname()} conteo={conteo} />;
}

function NavCuentaBase({ ruta, conteo }: { ruta: string; conteo?: ConteoNotificaciones }) {
  return (
    <nav aria-label="Secciones de mi cuenta" className="-mx-4 mt-4 overflow-x-auto border-b border-borde px-4">
      <ul className="flex gap-1">
        {PESTANAS.map(({ href, etiqueta, Icono, conteo: clave, aviso }) => {
          const activo = ruta.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={activo ? "page" : undefined}
                className={cn(
                  "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 border-transparent px-3 py-3 font-medium text-piedra-700 hover:text-piedra-900",
                  activo && "border-lago-700 text-lago-800",
                )}
              >
                <Icono aria-hidden className="size-4" />
                {etiqueta}
                {clave && conteo && <InsigniaConteo n={conteo[clave]} etiqueta={aviso ?? ""} />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
