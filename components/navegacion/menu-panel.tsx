"use client";

import Link from "next/link";
import { useTransition } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Bell, ChevronDown, LogOut, ShoppingBag, UserRound } from "lucide-react";
import { cambiarModoAccion, salir } from "@/app/acciones/auth";

const item =
  "flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-[0.9375rem] text-piedra-800 outline-none data-[highlighted]:bg-piedra-100 [&_svg]:size-4 [&_svg]:text-piedra-500";

/** Menú de la cuenta dentro de un panel: perfil, avisos y el cambio explícito al sitio de compradores. */
export function MenuPanel({ nombre, base }: { nombre: string; base: "/negocios" | "/admin" }) {
  const [pendiente, iniciar] = useTransition();
  const inicial = nombre.trim().charAt(0).toUpperCase() || "?";
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        className="flex h-11 items-center gap-2 rounded-xl pl-1.5 pr-2.5 text-piedra-800 hover:bg-piedra-100 data-[state=open]:bg-piedra-100"
        aria-label={`Menú de ${nombre}`}
      >
        <span className="grid size-8 place-items-center rounded-full bg-piedra-200 font-semibold text-piedra-800">
          {inicial}
        </span>
        <span className="hidden max-w-32 truncate text-sm font-medium lg:block">{nombre.split(" ")[0]}</span>
        <ChevronDown aria-hidden className="hidden size-4 text-piedra-500 min-[400px]:block" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-64 rounded-xl border border-borde bg-white p-1.5 shadow-elevada"
        >
          <p className="truncate px-3 pb-2 pt-1.5 font-semibold">{nombre}</p>
          <Menu.Separator className="my-1 h-px bg-piedra-200" />
          <Menu.Item asChild>
            <Link href={`${base}/perfil`} className={item}>
              <UserRound /> Mi perfil
            </Link>
          </Menu.Item>
          <Menu.Item asChild>
            <Link href={`${base}/avisos`} className={item}>
              <Bell /> Avisos
            </Link>
          </Menu.Item>
          <Menu.Separator className="my-1 h-px bg-piedra-200" />
          <Menu.Item
            className={item}
            disabled={pendiente}
            onSelect={() => iniciar(() => cambiarModoAccion("comprador"))}
          >
            <ShoppingBag />
            <span>
              Explorar como comprador
              <span className="block text-xs text-piedra-500">Buscar, comercios y pedidos</span>
            </span>
          </Menu.Item>
          <Menu.Separator className="my-1 h-px bg-piedra-200" />
          <Menu.Item className={item} disabled={pendiente} onSelect={() => iniciar(() => salir())}>
            <LogOut /> Cerrar sesión
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
