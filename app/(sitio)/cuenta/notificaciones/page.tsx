import type { Metadata } from "next";
import { Suspense } from "react";
import { ListaNotificaciones } from "@/components/cuenta/lista-notificaciones";
import { Esqueleto } from "@/components/ui/varios";

export const metadata: Metadata = { title: "Notificaciones" };

export default function PaginaNotificaciones() {
  return (
    <Suspense fallback={<div className="space-y-2">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-20" />)}</div>}>
      <ListaNotificaciones volverA="/cuenta/notificaciones" />
    </Suspense>
  );
}
