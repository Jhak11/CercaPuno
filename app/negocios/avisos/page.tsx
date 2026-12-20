import type { Metadata } from "next";
import { Suspense } from "react";
import { ListaNotificaciones } from "@/components/cuenta/lista-notificaciones";
import { Esqueleto } from "@/components/ui/varios";
import { TituloPanel } from "@/components/panel/panel";

export const metadata: Metadata = { title: "Notificaciones" };

export default function PaginaAvisosPanel() {
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios"
        titulo="Notificaciones"
        descripcion="Pedidos nuevos de tu rubro, novedades de tus respuestas y avisos de moderación."
      />
      <Suspense
        fallback={
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <Esqueleto key={i} className="h-20" />
            ))}
          </div>
        }
      >
        <ListaNotificaciones volverA="/negocios/avisos" enPanel />
      </Suspense>
    </>
  );
}
