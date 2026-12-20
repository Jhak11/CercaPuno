import type { Metadata } from "next";
import { Suspense } from "react";
import { PerfilCuenta } from "@/components/cuenta/perfil-cuenta";
import { Esqueleto } from "@/components/ui/varios";

export const metadata: Metadata = { title: "Cuenta y ajustes" };

export default function PaginaPerfil({ searchParams }: PageProps<"/cuenta/perfil">) {
  return (
    <Suspense fallback={<Esqueleto className="h-80 max-w-xl" />}>
      <PerfilCuenta searchParams={searchParams} volverA="/cuenta/perfil" />
    </Suspense>
  );
}
