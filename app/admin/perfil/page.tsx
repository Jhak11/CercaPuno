import type { Metadata } from "next";
import { Suspense } from "react";
import { PerfilCuenta } from "@/components/cuenta/perfil-cuenta";
import { Esqueleto } from "@/components/ui/varios";

export const metadata: Metadata = { title: "Mi perfil" };

export default function PaginaPerfilPanel({ searchParams }: PageProps<"/admin/perfil">) {
  return (
    <>
      <h1 className="mb-5 text-titulo font-semibold">Mi perfil</h1>
      <Suspense fallback={<Esqueleto className="h-80 max-w-xl" />}>
        <PerfilCuenta searchParams={searchParams} volverA="/admin/perfil" enPanel />
      </Suspense>
    </>
  );
}
