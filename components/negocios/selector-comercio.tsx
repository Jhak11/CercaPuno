"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronsUpDown, Plus, Store } from "lucide-react";
import { toast } from "sonner";
import { cambiarComercioAccion } from "@/app/acciones/negocios";
import { cn } from "@/lib/utils";

const item =
  "flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-[0.9375rem] text-piedra-800 outline-none data-[highlighted]:bg-piedra-100 data-[disabled]:cursor-default data-[disabled]:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-piedra-500";

/**
 * Comercio que se está gestionando. Siempre visible en la cabecera del panel para no editar
 * el comercio equivocado; desde aquí se cambia de comercio o se agrega otro (según el plan).
 */
export function SelectorComercio({
  activo,
  comercios,
  maximo,
  plan,
}: {
  activo: { id: string; nombre: string };
  comercios: { id: string; nombre: string; productos: number }[];
  maximo: number;
  plan: string;
}) {
  const ruta = usePathname();
  const [pendiente, iniciar] = useTransition();
  const lleno = comercios.length >= maximo;

  const cambiar = (c: { id: string; nombre: string }) =>
    iniciar(async () => {
      const f = new FormData();
      f.set("id", c.id);
      f.set("volver", ruta);
      toast.success(`Ahora gestionas «${c.nombre}»`);
      await cambiarComercioAccion(f);
    });

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        className={cn(
          "mr-1 flex h-10 min-w-0 max-w-32 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-piedra-800 hover:bg-piedra-100 data-[state=open]:bg-piedra-100 sm:max-w-60",
          pendiente && "opacity-60",
        )}
        aria-label={`Comercio que gestionas: ${activo.nombre}. Cambiar de comercio`}
      >
        <Store aria-hidden className="hidden size-4 shrink-0 text-piedra-500 sm:block" />
        <span className="truncate">{activo.nombre}</span>
        <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-piedra-500" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-72 rounded-xl border border-borde bg-white p-1.5 shadow-elevada"
        >
          <p className="px-3 pb-1.5 pt-1.5 text-xs font-semibold uppercase tracking-wide text-piedra-600">
            Tus comercios
          </p>
          {comercios.map((c) => {
            const es = c.id === activo.id;
            return (
              <Menu.Item key={c.id} className={item} disabled={pendiente} onSelect={() => !es && cambiar(c)}>
                <Check aria-hidden className={cn(!es && "invisible")} />
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate", es && "font-semibold")}>{c.nombre}</span>
                  <span className="block text-xs text-piedra-500">
                    {c.productos} {c.productos === 1 ? "producto" : "productos"}
                    {es && " · el que gestionas ahora"}
                  </span>
                </span>
              </Menu.Item>
            );
          })}
          <Menu.Separator className="my-1 h-px bg-piedra-200" />
          {lleno ? (
            <Menu.Item className={item} disabled>
              <Plus />
              <span>
                Agregar comercio
                <span className="block text-xs text-piedra-500">
                  Tu plan {plan} permite {maximo}. Pronto, planes con más.
                </span>
              </span>
            </Menu.Item>
          ) : (
            <Menu.Item asChild>
              <Link href="/negocios/tienda/nuevo" className={item}>
                <Plus />
                <span>
                  Agregar comercio
                  <span className="block text-xs text-piedra-500">
                    {comercios.length} de {maximo} en tu plan {plan}
                  </span>
                </span>
              </Link>
            </Menu.Item>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
