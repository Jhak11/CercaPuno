import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { MarcarLeidas } from "@/components/notificaciones/marcar-leidas";
import { CabeceraPedido, NotaAntiguedad, ResumenPublico, ZonaComerciante } from "@/components/solicitud/detalle-pedido";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";
import { obtenerSolicitud } from "@/lib/datos-solicitudes";
import { exigirComerciante } from "@/lib/sesion";

/** Responder un pedido sin salir del panel: la tarea del comerciante vive en su entorno. */
export default function PaginaPedidoNegocio({ params }: PageProps<"/negocios/pedidos/[id]">) {
  return (
    <Suspense fallback={<Esqueleto className="h-[30rem]" />}>
      <Detalle params={params} />
    </Suspense>
  );
}

async function Detalle({ params }: Pick<PageProps<"/negocios/pedidos/[id]">, "params">) {
  const { id } = await params;
  const sesion = await exigirComerciante(`/negocios/pedidos/${id}`);
  const s = await obtenerSolicitud(id, sesion.id);
  if (!s) notFound();

  return (
    <>
      <title>{`${s.nombre} · Pedidos · CercaPuno Negocios`}</title>
      {/* Los avisos guardan el enlace público del pedido */}
      <MarcarLeidas enlace={`/pedidos/${s.id}`} />
      <MigasDePan
        className="mb-5"
        migas={[{ etiqueta: "Pedidos", href: "/negocios/pedidos" }, { etiqueta: s.nombre }]}
      />
      <CabeceraPedido
        s={s}
        acciones={
          <Link
            href={`/pedidos/${s.id}?vista=previa`}
            target="_blank"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-lago-700 enlace"
          >
            Ver como lo ve el comprador <ExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </Link>
        }
      />
      <NotaAntiguedad s={s} />
      <Suspense fallback={<Esqueleto className="mt-8 h-64" />}>
        <ZonaComerciante
          usuarioId={sesion.id}
          solicitudId={s.id}
          abierta={s.estado === "abierta"}
          existente={s.respuestas[0] ?? null}
          contacto={s.contacto}
        />
      </Suspense>
      <ResumenPublico resumen={s.resumen} nombre={s.nombre} solicitudId={s.id} puedeMarcar={false} paraComercio />
    </>
  );
}
