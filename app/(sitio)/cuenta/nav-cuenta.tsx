"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Bell, Heart, Megaphone, Settings, UserCheck } from "lucide-react";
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
  { href: "/cuenta/guardados", etiqueta: "Productos guardados", Icono: Heart },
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
    // Móvil: cuadrícula de 2 columnas con las 5 secciones a la vista (las pestañas con scroll ocultaban
    // la sección activa). Desde sm: pestañas subrayadas en una fila.
    <nav aria-label="Secciones de mi cuenta" className="mt-4 sm:-mx-4 sm:overflow-x-auto sm:border-b sm:border-borde sm:px-4">
      <ul className="grid grid-cols-2 gap-2 sm:flex sm:gap-1">
        {PESTANAS.map(({ href, etiqueta, Icono, conteo: clave, aviso }, i) => {
          const activo = ruta.startsWith(href);
          return (
            <li key={href} className={cn("min-w-0 sm:shrink-0", i === PESTANAS.length - 1 && PESTANAS.length % 2 === 1 && "col-span-2")}>
              <Link
                href={href}
                aria-current={activo ? "page" : undefined}
                className={cn(
                  "relative flex min-h-11 items-center gap-2 rounded-lg border border-borde bg-white px-3 py-2 text-sm font-medium leading-tight text-piedra-700 hover:text-piedra-900",
                  "sm:-mb-px sm:min-h-0 sm:whitespace-nowrap sm:rounded-none sm:border-0 sm:border-b-2 sm:border-transparent sm:bg-transparent sm:py-3 sm:text-base sm:leading-normal",
                  activo && "border-lago-300 bg-lago-50 text-lago-800 sm:border-lago-700 sm:bg-transparent",
                )}
              >
                <Icono aria-hidden className="size-4 shrink-0" />
                <span className="min-w-0">{etiqueta}</span>
                {clave && conteo && <InsigniaConteo n={conteo[clave]} etiqueta={aviso ?? ""} className="absolute -right-1.5 -top-1.5 sm:static" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
