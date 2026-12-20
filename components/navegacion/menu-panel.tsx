"use client";

import Link from "next/link";
import { useTransition } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Bell, ChevronDown, CircleHelp, LogOut, Settings } from "lucide-react";
import { salir } from "@/app/acciones/auth";
import { PerfilesEnMenu, useCambiarPerfil } from "./cambio-perfil";

const item =
  "flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-[0.9375rem] text-piedra-800 outline-none data-[highlighted]:bg-piedra-100 [&_svg]:size-4 [&_svg]:text-piedra-500";

/** Menú de la cuenta dentro de un panel: perfil, avisos, ayuda y el cambio explícito al perfil de comprador. */
export function MenuPanel({
  nombre,
  base,
  nombreComercio,
}: {
  nombre: string;
  base: "/negocios" | "/admin";
  nombreComercio?: string;
}) {
  const [saliendo, iniciar] = useTransition();
  const entorno = base === "/admin" ? "admin" : "negocios";
  const cambio = useCambiarPerfil(entorno);
  const inicial = nombre.trim().charAt(0).toUpperCase() || "?";
  return (
    <>
      {cambio.pantalla}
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
            className="z-50 w-72 rounded-xl border border-borde bg-white p-1.5 shadow-elevada"
          >
            <PerfilesEnMenu
              activo="panel"
              entorno={entorno}
              nombre={nombre}
              nombrePanel={entorno === "admin" ? "CercaPuno Admin" : (nombreComercio ?? "Mi comercio")}
              claseItem={item}
              pendiente={cambio.pendiente || saliendo}
              onCambiar={(p) => cambio.cambiar(p)}
            />
            <Menu.Separator className="my-1 h-px bg-piedra-200" />
            <Menu.Item asChild>
              <Link href={`${base}/perfil`} className={item}>
                <Settings /> Cuenta y ajustes
              </Link>
            </Menu.Item>
            <Menu.Item asChild>
              <Link href={`${base}/avisos`} className={item}>
                <Bell /> Notificaciones
              </Link>
            </Menu.Item>
            <Menu.Item asChild>
              <Link href={`${base}/ayuda`} className={item}>
                <CircleHelp /> Centro de ayuda
              </Link>
            </Menu.Item>
            <Menu.Separator className="my-1 h-px bg-piedra-200" />
            <Menu.Item className={item} disabled={saliendo} onSelect={() => iniciar(() => salir())}>
              <LogOut /> Cerrar sesión
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </>
  );
}
