import type { Metadata } from "next";
import { Suspense } from "react";
import { PerfilCuenta } from "@/components/cuenta/perfil-cuenta";
import { Esqueleto } from "@/components/ui/varios";
import { TituloPanel } from "@/components/panel/panel";

export const metadata: Metadata = { title: "Mi perfil" };

export default function PaginaPerfilPanel({ searchParams }: PageProps<"/negocios/perfil">) {
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios"
        titulo="Mi perfil"
        descripcion="Tus datos de cuenta y cómo te contactamos."
      />
      <Suspense fallback={<Esqueleto className="h-80 max-w-xl" />}>
        <PerfilCuenta searchParams={searchParams} volverA="/negocios/perfil" enPanel />
      </Suspense>
    </>
  );
}
