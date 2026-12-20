import Link from "next/link";
import { Suspense } from "react";
import { obtenerSesionVigente } from "@/lib/sesion";
import { Buscador, BuscadorEsqueleto } from "@/components/busqueda/buscador";
import { Esqueleto } from "@/components/ui/varios";
import { Campana } from "@/components/notificaciones/campana";
import { contarNoLeidas, listarNotificaciones } from "@/lib/datos-notificaciones";
import { miTienda } from "@/lib/datos-negocios";
import { perfilDeAvisos } from "@/lib/modo";
import { CabeceraFija } from "./cabecera-fija";
import { MenuUsuario } from "./menu-usuario";
import { NavGlobalEscritorio } from "./nav-global";
import { BotonTema } from "@/components/ui/tema";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`flex shrink-0 items-center gap-2 rounded-lg ${className ?? ""}`}
      aria-label="CercaPuno, ir al inicio"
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
      <span className="font-display text-xl font-semibold tracking-tight text-piedra-900">
        Cerca<span className="text-cielo-600">Puno</span>
      </span>
    </Link>
  );
}

async function MenuConSesion() {
  // Vigente: refleja al instante un cambio de rol o una suspensión hechos por un administrador.
  const sesion = await obtenerSesionVigente();
  if (!sesion) return <MenuUsuario sesion={null} />;
  // En el sitio, un comerciante o administrador usa su perfil de comprador: solo ve esos avisos
  const perfil = perfilDeAvisos(sesion.rol, false);
  const [conteo, recientes, tienda] = await Promise.all([
    contarNoLeidas(sesion.id, perfil),
    listarNotificaciones(sesion.id, { limite: 8, perfil }),
    sesion.rol === "comerciante" ? miTienda(sesion.id) : null,
  ]);
  return (
    <div className="flex items-center gap-1">
      <Campana noLeidas={conteo.total} recientes={recientes} />
      <MenuUsuario sesion={sesion} nombreComercio={tienda?.nombre} />
    </div>
  );
}

export function Encabezado() {
  return (
    <CabeceraFija>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-lago-700 focus:px-4 focus:py-2 focus:text-white"
      >
        Saltar al contenido
      </a>
      <div className="contenedor-ancho flex h-16 items-center gap-3 transition-[height] duration-300 ease-out group-data-[compacta]/cabecera:h-14 motion-reduce:transition-none md:gap-5">
        <Logo />
        <div className="hidden min-w-0 flex-1 sm:block md:max-w-sm xl:max-w-md">
          <Suspense fallback={<BuscadorEsqueleto />}>
            <Buscador />
          </Suspense>
        </div>
        <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none md:flex-1">
          <NavGlobalEscritorio />
          <BotonTema />
          <Suspense fallback={<Esqueleto className="h-9 w-28" />}>
            <MenuConSesion />
          </Suspense>
        </div>
      </div>
      {/* En móvil el buscador ocupa su propia fila: es la tarea principal */}
      <div className="contenedor-ancho pb-3 transition-[padding] duration-300 group-data-[compacta]/cabecera:pb-2 sm:hidden">
        <Suspense fallback={<BuscadorEsqueleto />}>
          <Buscador />
        </Suspense>
      </div>
    </CabeceraFija>
  );
}
