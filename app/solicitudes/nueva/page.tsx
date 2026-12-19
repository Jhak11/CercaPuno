import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioSolicitud } from "@/components/solicitud/formulario-solicitud";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";
import { obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { exigirSesion } from "@/lib/sesion";

export const metadata: Metadata = { title: "Nueva solicitud" };

export default function PaginaNuevaSolicitud({ searchParams }: PageProps<"/solicitudes/nueva">) {
  return (
    <div className="contenedor max-w-2xl py-6">
      <MigasDePan
        migas={[{ etiqueta: "Inicio", href: "/" }, { etiqueta: "Pedir un producto", href: "/solicitudes" }, { etiqueta: "Nueva solicitud" }]}
        className="mb-4"
      />
      <h1 className="text-3xl font-semibold">Pide lo que no encuentras</h1>
      <p className="mb-6 mt-1 text-piedra-700">Los comercios registrados verán tu solicitud y te responderán con precio y disponibilidad.</p>
      <div className="rounded-3xl border border-piedra-200 bg-white p-5 sm:p-7">
        <Suspense fallback={<Esqueleto className="h-96" />}>
          <Contenido searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/solicitudes/nueva">["searchParams"] }) {
  const sp = await searchParams;
  await exigirSesion(`/solicitudes/nueva${typeof sp.nombre === "string" ? `?nombre=${encodeURIComponent(sp.nombre)}` : ""}`);
  const [categorias, zonas] = await Promise.all([obtenerCategorias(), obtenerZonas()]);
  const nombre = typeof sp.nombre === "string" ? sp.nombre.slice(0, 120) : "";
  return <FormularioSolicitud categorias={categorias} zonas={zonas} inicial={{ nombre }} />;
}
