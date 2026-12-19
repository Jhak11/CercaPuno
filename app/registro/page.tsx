import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioRegistro } from "@/components/auth/formularios";
import { MarcoAuth, leerSiguiente } from "@/components/auth/marco-auth";
import { Esqueleto } from "@/components/ui/varios";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function PaginaRegistro({ searchParams }: PageProps<"/registro">) {
  return (
    <MarcoAuth titulo="Crea tu cuenta" subtitulo="Es gratis. Elige si vienes a comprar o a ofrecer los productos de tu comercio.">
      <Suspense fallback={<Esqueleto className="h-[28rem]" />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </MarcoAuth>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/registro">["searchParams"] }) {
  const sp = await searchParams;
  return <FormularioRegistro siguiente={leerSiguiente(sp.siguiente)} rolInicial={sp.rol === "comerciante" ? "comerciante" : "consumidor"} />;
}
