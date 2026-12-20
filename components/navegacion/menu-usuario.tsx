"use client";

import Link from "next/link";
import { useTransition } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Bookmark, ChevronDown, LogOut, Megaphone, ShieldCheck, Store, UserCheck, UserRound } from "lucide-react";
import { cambiarModoAccion, salir } from "@/app/acciones/auth";
import { clasesBoton } from "@/components/ui/boton";
import type { Sesion } from "@/lib/jwt";
import { ROLES } from "@/lib/taxonomia";

const item =
  "flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-[0.9375rem] text-piedra-800 outline-none data-[highlighted]:bg-piedra-100 [&_svg]:size-4 [&_svg]:text-piedra-500";

/** Navegación de utilidad: ingresar o menú de la cuenta. */
export function MenuUsuario({ sesion }: { sesion: Sesion | null }) {
  // Sin <form>: Radix desmonta el menú al elegir y el navegador cancelaría el envío.
  const [saliendo, iniciar] = useTransition();
  if (!sesion) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/ingresar" className={clasesBoton("fantasma", "sm", "hidden sm:inline-flex")}>
          Ingresar
        </Link>
        <Link href="/registro" className={clasesBoton("primario", "sm")}>
          Crear cuenta
        </Link>
      </div>
    );
  }

  const inicial = sesion.nombre.trim().charAt(0).toUpperCase() || "?";
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        className="flex h-11 items-center gap-2 rounded-xl pl-1.5 pr-2.5 text-piedra-800 hover:bg-piedra-100 data-[state=open]:bg-piedra-100"
        aria-label={`Menú de ${sesion.nombre}`}
      >
        <span className="grid size-8 place-items-center rounded-full bg-cielo-100 font-semibold text-cielo-800">
          {inicial}
        </span>
        <span className="hidden max-w-32 truncate text-sm font-medium lg:block">{sesion.nombre.split(" ")[0]}</span>
        <ChevronDown aria-hidden className="size-4 text-piedra-500" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-64 rounded-xl border border-borde bg-white p-1.5 shadow-elevada"
        >
          <div className="px-3 pb-2 pt-1.5">
            <p className="truncate font-semibold">{sesion.nombre}</p>
            <p className="text-sm text-piedra-600">{ROLES[sesion.rol]}</p>
          </div>
          <Menu.Separator className="my-1 h-px bg-piedra-200" />
          {/* Un rol con panel está aquí en modo comprador: la vuelta a su entorno va primero */}
          {(sesion.rol === "administrador" || sesion.rol === "comerciante") && (
            <>
              <Menu.Item
                className={`${item} font-semibold text-lago-800`}
                disabled={saliendo}
                onSelect={() => iniciar(() => cambiarModoAccion("panel"))}
              >
                {sesion.rol === "administrador" ? <ShieldCheck /> : <Store />}
                Volver a CercaPuno {sesion.rol === "administrador" ? "Admin" : "Negocios"}
              </Menu.Item>
              <Menu.Separator className="my-1 h-px bg-piedra-200" />
            </>
          )}
          <Menu.Item asChild>
            <Link href="/cuenta/guardados" className={item}>
              <Bookmark /> Productos guardados
            </Link>
          </Menu.Item>
          <Menu.Item asChild>
            <Link href="/cuenta/comercios" className={item}>
              <UserCheck /> Comercios que sigo
            </Link>
          </Menu.Item>
          <Menu.Item asChild>
            <Link href="/cuenta/pedidos" className={item}>
              <Megaphone /> Mis pedidos
            </Link>
          </Menu.Item>
          <Menu.Item asChild>
            <Link href="/cuenta/perfil" className={item}>
              <UserRound /> Mi perfil
            </Link>
          </Menu.Item>
          <Menu.Separator className="my-1 h-px bg-piedra-200" />
          <Menu.Item className={item} disabled={saliendo} onSelect={() => iniciar(() => salir())}>
            <LogOut /> Cerrar sesión
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
