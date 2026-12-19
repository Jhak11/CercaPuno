import { Suspense } from "react";
import { NuevoPedido } from "@/components/solicitud/nuevo-pedido";
import { HojaModal } from "@/components/ui/hoja-modal";
import { Esqueleto } from "@/components/ui/varios";

/** "Hacer un pedido" como acceso directo: se abre sobre la lista sin perder el lugar. */
export default function ModalNuevoPedido({ searchParams }: PageProps<"/pedidos/nuevo">) {
  return (
    <HojaModal titulo="Pide lo que no encuentras" descripcion="Los comercios que lo tengan te responderán con precio y disponibilidad.">
      <Suspense fallback={<Esqueleto className="h-96" />}>
        <NuevoPedido searchParams={searchParams} />
      </Suspense>
    </HojaModal>
  );
}
