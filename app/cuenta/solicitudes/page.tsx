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

export const metadata: Metadata = { title: "Mis solicitudes" };

export default function PaginaMisSolicitudes({ searchParams }: PageProps<"/cuenta/solicitudes">) {
  return (
    <Suspense fallback={<div className="space-y-3">{[0, 1, 2].map((i) => <Esqueleto key={i} className="h-28" />)}</div>}>
      <Lista searchParams={searchParams} />
    </Suspense>
  );
}

async function Lista({ searchParams }: { searchParams: PageProps<"/cuenta/solicitudes">["searchParams"] }) {
  const [sesion, sp] = await Promise.all([exigirSesion("/cuenta/solicitudes"), searchParams]);
  const solicitudes = await misSolicitudes(sesion.id);
  const abiertas = solicitudes.filter((s) => s.estado === "abierta");
  const otras = solicitudes.filter((s) => s.estado !== "abierta");

  return (
    <>
      <AvisoUrl aviso={sp.aviso} mensajes={{ eliminada: "Solicitud eliminada." }} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-piedra-700">Revisa las respuestas de los comercios y cierra la solicitud cuando encuentres el producto.</p>
        <Link href="/solicitudes/nueva" className={clasesBoton("acento")}>
          <Megaphone /> Nueva solicitud
        </Link>
      </div>
      {solicitudes.length === 0 ? (
        <EstadoVacio icono={<Megaphone />} titulo="Aún no publicaste solicitudes">
          Cuando no encuentres un producto en la búsqueda, pídelo y los comercios te responderán aquí.
        </EstadoVacio>
      ) : (
        <div className="space-y-8">
          {abiertas.length > 0 && (
            <section aria-labelledby="t-abiertas">
              <h2 id="t-abiertas" className="mb-3 text-xl font-semibold">Abiertas ({abiertas.length})</h2>
              <div className="grid gap-3 lg:grid-cols-2">{abiertas.map((s) => <TarjetaSolicitud key={s.id} solicitud={s} mostrarEstado />)}</div>
            </section>
          )}
          {otras.length > 0 && (
            <section aria-labelledby="t-cerradas">
              <h2 id="t-cerradas" className="mb-3 text-xl font-semibold">Cerradas o vencidas ({otras.length})</h2>
              <div className="grid gap-3 lg:grid-cols-2">{otras.map((s) => <TarjetaSolicitud key={s.id} solicitud={s} mostrarEstado />)}</div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
