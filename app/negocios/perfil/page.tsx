import type { Metadata } from "next";
import { Suspense } from "react";
import { PerfilCuenta } from "@/components/cuenta/perfil-cuenta";
import { Esqueleto } from "@/components/ui/varios";
import { TituloPanel } from "@/components/panel/panel";

export const metadata: Metadata = { title: "Cuenta y ajustes" };

export default function PaginaPerfilPanel({ searchParams }: PageProps<"/negocios/perfil">) {
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios"
        titulo="Cuenta y ajustes"
        descripcion="Tus datos, la seguridad de tu cuenta y los avisos de tu perfil de Negocios."
      />
      <Suspense fallback={<Esqueleto className="h-80 max-w-xl" />}>
        <PerfilCuenta searchParams={searchParams} volverA="/negocios/perfil" entorno="negocios" />
      </Suspense>
    </>
  );
}
