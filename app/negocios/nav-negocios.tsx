"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MessageSquareReply, Megaphone, Package, Store } from "lucide-react";
import { RielPanel, type ItemRiel } from "@/components/panel/riel-panel";
import type { ConteoNotificaciones } from "@/lib/datos-notificaciones";

const ITEMS: {
  href: string;
  etiqueta: string;
  descripcion?: string;
  Icono: typeof Store;
  exacto?: boolean;
  conteo?: keyof ConteoNotificaciones;
  aviso?: string;
  grupo?: string;
}[] = [
  {
    href: "/negocios",
    etiqueta: "Resumen",
    descripcion: "Cómo va tu comercio hoy",
    Icono: LayoutDashboard,
    exacto: true,
  },
  {
    href: "/negocios/productos",
    etiqueta: "Mis productos",
    descripcion: "Publica y actualiza el stock",
    Icono: Package,
    grupo: "Catálogo",
  },
  {
    href: "/negocios/pedidos",
    etiqueta: "Pedidos",
    descripcion: "Lo que buscan los compradores",
    grupo: "Compradores",
    Icono: Megaphone,
    conteo: "negocio_solicitudes",
    aviso: "pedidos nuevos",
  },
  {
    href: "/negocios/respuestas",
    etiqueta: "Mis respuestas",
    descripcion: "Cotizaciones que enviaste",
    Icono: MessageSquareReply,
    conteo: "negocio_respuestas",
    aviso: "novedades",
  },
  {
    href: "/negocios/tienda",
    etiqueta: "Mi comercio",
    descripcion: "Perfil, horario y ubicación",
    Icono: Store,
    grupo: "Comercio",
  },
];

function Base({ ruta, conteo }: { ruta: string; conteo?: ConteoNotificaciones }) {
  const items: ItemRiel[] = ITEMS.map(({ conteo: clave, ...it }) => ({
    ...it,
    conteo: clave && conteo ? conteo[clave] : undefined,
  }));
  return (
    <RielPanel
      items={items}
      ruta={ruta}
      etiqueta="CercaPuno Negocios"
      tono="cielo"
      titulo="CercaPuno Negocios"
      subtitulo="Gestiona tu comercio y responde a los compradores."
    />
  );
}

function ConRuta({ conteo }: { conteo?: ConteoNotificaciones }) {
  return <Base ruta={usePathname()} conteo={conteo} />;
}

/** Navegación local del panel: riel izquierdo en escritorio, pestañas en móvil. */
export function NavNegocios({ conteo }: { conteo?: ConteoNotificaciones }) {
  return (
    <Suspense fallback={<Base ruta="" conteo={conteo} />}>
      <ConRuta conteo={conteo} />
    </Suspense>
  );
}
