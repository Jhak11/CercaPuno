import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Megaphone } from "lucide-react";
import { TarjetaSolicitud } from "@/components/solicitud/tarjeta-solicitud";
import { AvisoUrl } from "@/components/ui/aviso-url";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { misSolicitudes } from "@/lib/datos-solicitudes";
import { exigirSesion } from "@/lib/sesion";

export const metadata: Metadata = { title: "Mis pedidos" };

export default function PaginaMisSolicitudes({ searchParams }: PageProps<"/cuenta/pedidos">) {
  return (
    <Suspense fallback={<div className="space-y-3">{[0, 1, 2].map((i) => <Esqueleto key={i} className="h-28" />)}</div>}>
      <Lista searchParams={searchParams} />
    </Suspense>
  );
}

async function Lista({ searchParams }: { searchParams: PageProps<"/cuenta/pedidos">["searchParams"] }) {
  const [sesion, sp] = await Promise.all([exigirSesion("/cuenta/pedidos"), searchParams]);
  const solicitudes = await misSolicitudes(sesion.id);
  const abiertas = solicitudes.filter((s) => s.estado === "abierta");
  const otras = solicitudes.filter((s) => s.estado !== "abierta");

  return (
    <>
      <AvisoUrl aviso={sp.aviso} mensajes={{ eliminada: "Pedido eliminado." }} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-piedra-700">Revisa las respuestas de los comercios y cierra el pedido cuando encuentres el producto.</p>
        <Link href="/pedidos/nuevo" className={clasesBoton("acento")}>
          <Megaphone /> Nuevo pedido
        </Link>
      </div>
      {solicitudes.length === 0 ? (
        <EstadoVacio icono={<Megaphone />} titulo="Aún no publicaste pedidos">
          Cuando no encuentres un producto en la búsqueda, pídelo y los comercios te responderán aquí.
        </EstadoVacio>
      ) : (
        <div className="space-y-8">
          {abiertas.length > 0 && (
            <section aria-labelledby="t-abiertas">
              <h2 id="t-abiertas" className="mb-3 text-xl font-semibold">Abiertos ({abiertas.length})</h2>
              <div className="grid border-t border-borde lg:grid-cols-2 lg:gap-x-10">{abiertas.map((s) => <TarjetaSolicitud key={s.id} solicitud={s} mostrarEstado />)}</div>
            </section>
          )}
          {otras.length > 0 && (
            <section aria-labelledby="t-cerradas">
              <h2 id="t-cerradas" className="mb-3 text-xl font-semibold">Cerrados o vencidos ({otras.length})</h2>
              <div className="grid border-t border-borde lg:grid-cols-2 lg:gap-x-10">{otras.map((s) => <TarjetaSolicitud key={s.id} solicitud={s} mostrarEstado />)}</div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
