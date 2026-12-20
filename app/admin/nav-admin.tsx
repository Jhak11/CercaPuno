"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Flag, FolderTree, LayoutDashboard, ScrollText, Shapes, Store, Users } from "lucide-react";
import { RielPanel, type ItemRiel } from "@/components/panel/riel-panel";

/** Agrupado por la tarea del administrador: atender → personas → contenido → vocabulario → historial. */
const ITEMS = [
  { href: "/admin", etiqueta: "Resumen", Icono: LayoutDashboard, exacto: true },
  { href: "/admin/reportes", etiqueta: "Reportes", Icono: Flag, conteo: true, grupo: "Atender" },
  { href: "/admin/usuarios", etiqueta: "Usuarios", Icono: Users, grupo: "Personas y contenido" },
  { href: "/admin/tiendas", etiqueta: "Comercios", Icono: Store },
  { href: "/admin/contenido", etiqueta: "Contenido", Icono: Shapes },
  { href: "/admin/taxonomia", etiqueta: "Taxonomía", Icono: FolderTree, grupo: "Sistema" },
  { href: "/admin/bitacora", etiqueta: "Bitácora", Icono: ScrollText },
];

function Base({ ruta, pendientes }: { ruta: string; pendientes?: number }) {
  const items: ItemRiel[] = ITEMS.map(({ conteo, ...it }) => ({
    ...it,
    conteo: conteo ? pendientes : undefined,
    aviso: conteo ? "reportes pendientes" : undefined,
  }));
  return <RielPanel items={items} ruta={ruta} etiqueta="CercaPuno Admin" tono="lago" />;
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
