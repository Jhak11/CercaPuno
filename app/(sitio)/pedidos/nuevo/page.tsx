import type { Metadata } from "next";
import { Suspense } from "react";
import { NuevoPedido } from "@/components/solicitud/nuevo-pedido";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";

export const metadata: Metadata = { title: "Hacer un pedido" };

/** Entrada directa (enlace compartido, recarga o sin JS). Desde /pedidos se abre como modal. */
export default function PaginaNuevoPedido({ searchParams }: PageProps<"/pedidos/nuevo">) {
  return (
    <div className="contenedor max-w-2xl py-6">
      <MigasDePan
        migas={[
          { etiqueta: "Inicio", href: "/" },
          { etiqueta: "Pedidos", href: "/pedidos" },
          { etiqueta: "Hacer un pedido" },
        ]}
        className="mb-4"
      />
      <h1 className="text-titulo font-semibold">Pide lo que no encuentras</h1>
      <p className="mb-6 mt-1 text-piedra-700">
        Los comercios registrados verán tu pedido y te responderán con precio y disponibilidad.
      </p>
      <div className="rounded-3xl border border-borde bg-white p-5 sm:p-7">
        <Suspense fallback={<Esqueleto className="h-96" />}>
          <NuevoPedido searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
