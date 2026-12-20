import type { Metadata } from "next";
import { Suspense } from "react";
import { ListaNotificaciones } from "@/components/cuenta/lista-notificaciones";
import { Esqueleto } from "@/components/ui/varios";

export const metadata: Metadata = { title: "Notificaciones" };

export default function PaginaAvisosPanel() {
  return (
    <>
      <h1 className="mb-5 text-titulo font-semibold">Notificaciones</h1>
      <Suspense
        fallback={
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <Esqueleto key={i} className="h-20" />
            ))}
          </div>
        }
      >
        <ListaNotificaciones volverA="/admin/avisos" enPanel />
      </Suspense>
    </>
  );
}
