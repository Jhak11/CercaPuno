import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Clock } from "lucide-react";
import { recuperacionVigente } from "@/app/acciones/seguridad";
import { MarcoAuth } from "@/components/auth/marco-auth";
import { FormularioRestablecer } from "@/components/auth/recuperacion";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto } from "@/components/ui/varios";

export const metadata: Metadata = { title: "Crear contraseña nueva", robots: { index: false } };

export default function PaginaRestablecer({ params }: PageProps<"/recuperar/[token]">) {
  return (
    <MarcoAuth titulo="Crea tu contraseña nueva" subtitulo="Después ingresarás con ella en todos tus dispositivos.">
      <Suspense fallback={<Esqueleto className="h-60" />}>
        <Contenido params={params} />
      </Suspense>
    </MarcoAuth>
  );
}

async function Contenido({ params }: { params: PageProps<"/recuperar/[token]">["params"] }) {
  const { token } = await params;
  if (!(await recuperacionVigente(token))) {
    return (
      <div role="status" className="space-y-4 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-aviso-50 text-aviso-700">
          <Clock aria-hidden className="size-7" />
        </span>
        <p className="font-semibold">Este enlace venció o ya se usó</p>
        <p className="text-piedra-700">Los enlaces duran 30 minutos y sirven una sola vez. Pide uno nuevo.</p>
        <Link href="/recuperar" className={clasesBoton("primario", "lg", "w-full")}>
          Pedir otro enlace
        </Link>
      </div>
    );
  }
  return <FormularioRestablecer token={token} />;
}
