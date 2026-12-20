import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MessageSquareReply, ShieldAlert } from "lucide-react";
import { InsigniaDisponibilidad } from "@/components/producto/insignia-disponibilidad";
import { InsigniaEstadoSolicitud } from "@/components/solicitud/tarjeta-solicitud";
import { clasesBoton } from "@/components/ui/boton";
import { Tiempo } from "@/components/ui/tiempo";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { misRespuestas } from "@/lib/datos-solicitudes";
import { miTienda } from "@/lib/datos-negocios";
import { SinTienda } from "@/components/negocios/sin-tienda";
import { exigirComerciante } from "@/lib/sesion";
import { formatearPrecio, plural } from "@/lib/utils";
import { TituloPanel } from "@/components/panel/panel";

export const metadata: Metadata = { title: "Mis respuestas" };

export default function PaginaMisRespuestas() {
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios · Compradores"
        titulo="Mis respuestas"
        descripcion="Seguimiento de las cotizaciones que enviaste a compradores."
      />
      <Suspense
        fallback={
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Esqueleto key={i} className="h-24" />
            ))}
          </div>
        }
      >
        <Lista />
      </Suspense>
    </>
  );
}

async function Lista() {
  const sesion = await exigirComerciante("/negocios/respuestas");
  const tienda = await miTienda(sesion.id);
  if (!tienda) return <SinTienda />;
  const respuestas = await misRespuestas(sesion.id, tienda.id);
  if (respuestas.length === 0) {
    return (
      <EstadoVacio
        icono={<MessageSquareReply />}
        titulo="Aún no respondiste pedidos"
        acciones={
          <Link href="/negocios/pedidos" className={clasesBoton("primario")}>
            Ver pedidos
          </Link>
        }
      >
        Cuando respondas a un comprador, tu respuesta aparecerá aquí.
      </EstadoVacio>
    );
  }
  return (
    <>
      <p className="mb-2 text-sm text-piedra-600">
        {plural(respuestas.length, "respuesta enviada", "respuestas enviadas")}
      </p>
      <ul className="divide-y divide-borde border-y border-borde animar-entrada">
        {respuestas.map((r) => (
          <li
            key={r.id}
            className="grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-center interactivo hover:bg-piedra-50/70"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <InsigniaEstadoSolicitud estado={r.solicitud_estado} />
                <Link
                  href={`/negocios/pedidos/${r.solicitud_id}`}
                  className="font-semibold enlace interactivo hover:text-lago-700"
                >
                  {r.solicitud}
                </Link>
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-piedra-700">“{r.mensaje}”</p>
              {r.oculto_en && (
                <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-error-50 px-2 py-0.5 text-xs font-semibold text-error-700">
                  <ShieldAlert aria-hidden className="size-3.5" /> Oculto por moderación
                  {r.oculto_motivo ? `: ${r.oculto_motivo}` : ""}
                </p>
              )}
              <p className="mt-1 text-xs text-piedra-600">
                {r.solicitud_zona ?? "Cualquier zona"} · respondiste <Tiempo fecha={r.creado_en} />
              </p>
            </div>
            <div className="flex items-center gap-3 sm:flex-col sm:items-end">
              <span className="text-lg font-bold">{formatearPrecio(r.precio)}</span>
              <InsigniaDisponibilidad estado={r.disponibilidad} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
