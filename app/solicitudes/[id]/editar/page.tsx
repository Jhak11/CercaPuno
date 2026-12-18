import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormularioSolicitud } from "@/components/solicitud/formulario-solicitud";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";
import { obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { obtenerSolicitud } from "@/lib/datos-solicitudes";
import { exigirSesion } from "@/lib/sesion";

export const metadata: Metadata = { title: "Editar solicitud" };

export default function PaginaEditarSolicitud({ params }: PageProps<"/solicitudes/[id]/editar">) {
  return (
    <div className="contenedor max-w-2xl py-6">
      <Suspense fallback={<Esqueleto className="h-[32rem]" />}>
        <Contenido params={params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: PageProps<"/solicitudes/[id]/editar">["params"] }) {
  const { id } = await params;
  const sesion = await exigirSesion(`/solicitudes/${id}/editar`);
  const [s, categorias, zonas] = await Promise.all([obtenerSolicitud(id, sesion.id), obtenerCategorias(), obtenerZonas()]);
  if (!s || s.autor !== sesion.id) notFound();
  return (
    <>
      <MigasDePan
        className="mb-4"
        migas={[{ etiqueta: "Mis solicitudes", href: "/cuenta/solicitudes" }, { etiqueta: s.nombre, href: `/solicitudes/${s.id}` }, { etiqueta: "Editar" }]}
      />
      <h1 className="mb-6 text-3xl font-semibold">Editar solicitud</h1>
      <div className="rounded-3xl border border-piedra-200 bg-white p-5 sm:p-7">
        <FormularioSolicitud categorias={categorias} zonas={zonas} inicial={s} />
      </div>
    </>
  );
}
