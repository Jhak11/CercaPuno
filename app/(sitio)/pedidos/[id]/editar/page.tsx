import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormularioSolicitud } from "@/components/solicitud/formulario-solicitud";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";
import { obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { obtenerSolicitud } from "@/lib/datos-solicitudes";
import { exigirSesion } from "@/lib/sesion";

export const metadata: Metadata = { title: "Editar pedido" };

export default function PaginaEditarSolicitud({ params }: PageProps<"/pedidos/[id]/editar">) {
  return (
    <div className="contenedor max-w-2xl py-6">
      <Suspense fallback={<Esqueleto className="h-[32rem]" />}>
        <Contenido params={params} />
      </Suspense>
    </div>
  );
}

async function Contenido({ params }: { params: PageProps<"/pedidos/[id]/editar">["params"] }) {
  const { id } = await params;
  const sesion = await exigirSesion(`/pedidos/${id}/editar`);
  const [s, categorias, zonas] = await Promise.all([
    obtenerSolicitud(id, sesion.id),
    obtenerCategorias(),
    obtenerZonas(),
  ]);
  if (!s || !s.mia) notFound();
  return (
    <>
      <MigasDePan
        className="mb-4"
        migas={[
          { etiqueta: "Mis pedidos", href: "/cuenta/pedidos" },
          { etiqueta: s.nombre, href: `/pedidos/${s.id}` },
          { etiqueta: "Editar" },
        ]}
      />
      <h1 className="mb-6 text-titulo font-semibold">Editar pedido</h1>
      <div className="rounded-3xl border border-borde bg-white p-5 sm:p-7">
        <FormularioSolicitud categorias={categorias} zonas={zonas} inicial={{ ...s, contacto_whatsapp: s.contacto }} />
      </div>
    </>
  );
}
