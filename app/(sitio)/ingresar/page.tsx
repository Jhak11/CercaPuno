import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioIngreso } from "@/components/auth/formularios";
import { MarcoAuth, leerSiguiente } from "@/components/auth/marco-auth";
import { AvisoUrl } from "@/components/ui/aviso-url";
import { Esqueleto } from "@/components/ui/varios";

export const metadata: Metadata = { title: "Ingresar" };

export default function PaginaIngresar({ searchParams }: PageProps<"/ingresar">) {
  return (
    <MarcoAuth titulo="Ingresa a CercaPuno" subtitulo="Para guardar productos, pedir lo que no encuentras o administrar tu comercio.">
      <Suspense fallback={<Esqueleto className="h-72" />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </MarcoAuth>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/ingresar">["searchParams"] }) {
  const sp = await searchParams;
  return (
    <>
      <AvisoUrl aviso={sp.aviso} mensajes={{
          "contrasena-restablecida": "Listo: tu contraseña cambió. Ingresa con la nueva.",
          "sesion-expirada": "Tu sesión ya no es válida. Ingresa otra vez o crea una cuenta nueva.",
          "cuenta-suspendida": "Tu cuenta está suspendida por incumplir las normas de CercaPuno. Si crees que es un error, escríbenos desde la página de Ayuda.",
        }} />
      <FormularioIngreso siguiente={leerSiguiente(sp.siguiente)} />
    </>
  );
}
