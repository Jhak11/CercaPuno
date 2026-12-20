import Link from "next/link";
import { Suspense } from "react";
import { ShieldCheck, Store } from "lucide-react";
import { Campana } from "@/components/notificaciones/campana";
import { Esqueleto } from "@/components/ui/varios";
import { contarNoLeidas, listarNotificaciones } from "@/lib/datos-notificaciones";
import { miPlan, miTienda, misTiendas } from "@/lib/datos-negocios";
import { SelectorComercio } from "@/components/negocios/selector-comercio";
import { enlaceEnPanel } from "@/lib/modo";
import { obtenerSesionVigente } from "@/lib/sesion";
import { cn } from "@/lib/utils";
import { MenuPanel } from "./menu-panel";
import { BotonTema } from "@/components/ui/tema";

type Entorno = "negocios" | "admin";

const ENTORNOS = {
  negocios: {
    base: "/negocios",
    nombre: "Negocios",
    Icono: Store,
    tono: "bg-cielo-50 text-cielo-800 ring-cielo-100",
    barra: "bg-cielo-600",
  },
  admin: {
    base: "/admin",
    nombre: "Admin",
    Icono: ShieldCheck,
    tono: "bg-lago-50 text-lago-800 ring-lago-100",
    barra: "bg-lago-700",
  },
} as const;

function Marca({ entorno }: { entorno: Entorno }) {
  const e = ENTORNOS[entorno];
  return (
    <Link
      href={e.base}
      className="flex shrink-0 items-center gap-2 rounded-lg sm:gap-2.5"
      aria-label={`CercaPuno ${e.nombre}, ir al inicio del panel`}
    >
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#1c71ad" />
        <path d="M16 6.5c-4.4 0-8 3.4-8 7.7 0 5.6 8 11.3 8 11.3s8-5.7 8-11.3c0-4.3-3.6-7.7-8-7.7Z" fill="#f5f7f9" />
        <path
          d="M10.5 15.5c1.6-1.2 3.2-1.2 4.8 0s3.2 1.2 4.8 0"
          stroke="#5fc3e4"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      {/* En pantallas muy angostas basta el logo: el chip del entorno es lo que orienta */}
      <span className="hidden font-display text-xl font-semibold tracking-tight text-piedra-900 min-[420px]:inline">
        Cerca<span className="text-cielo-600">Puno</span>
      </span>
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
          e.tono,
        )}
      >
        {/* En móvil, solo el ícono: deja sitio al selector de comercio y al menú */}
        <e.Icono aria-hidden className="size-3.5" /> <span className="hidden sm:inline">{e.nombre}</span>
      </span>
    </Link>
  );
}

async function Cuenta({ entorno }: { entorno: Entorno }) {
  const sesion = await obtenerSesionVigente();
  if (!sesion) return null;
  const negocios = entorno === "negocios";
  const [conteo, recientes, tienda, comercios, plan] = await Promise.all([
    contarNoLeidas(sesion.id, "panel"),
    listarNotificaciones(sesion.id, { limite: 8, perfil: "panel" }),
    negocios ? miTienda(sesion.id) : null,
    negocios ? misTiendas(sesion.id) : [],
    negocios ? miPlan(sesion.id) : null,
  ]);
  return (
    <div className="flex items-center gap-1">
      {tienda && plan && (
        <SelectorComercio
          activo={{ id: tienda.id, nombre: tienda.nombre }}
          comercios={comercios}
          maximo={plan.max_comercios}
          plan={plan.nombre}
        />
      )}
      <BotonTema />
      <Campana
        noLeidas={conteo.total}
        recientes={recientes.map((n) => ({
          ...n,
          enlace: enlaceEnPanel(n.enlace, sesion.rol),
        }))}
        verTodas={`${ENTORNOS[entorno].base}/avisos`}
      />
      <MenuPanel nombre={sesion.nombre} base={ENTORNOS[entorno].base} nombreComercio={tienda?.nombre} />
    </div>
  );
}

/**
 * Cabecera de un panel de trabajo: sin buscador ni navegación de compradores.
 * El color del chip y la franja superior indican en qué entorno se está.
 */
export function EncabezadoPanel({ entorno }: { entorno: Entorno }) {
  return (
    <header className="sticky top-0 z-40 zona-tinta border-b border-borde bg-tinta/95 backdrop-blur">
      <div aria-hidden className={cn("h-1", ENTORNOS[entorno].barra)} />
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-lago-700 focus:px-4 focus:py-2 focus:text-white"
      >
        Saltar al contenido
      </a>
      <div className="flex h-15 items-center justify-between gap-3 px-4 sm:px-6">
        <Marca entorno={entorno} />
        <Suspense fallback={<Esqueleto className="h-9 w-28" />}>
          <Cuenta entorno={entorno} />
        </Suspense>
      </div>
    </header>
  );
}
