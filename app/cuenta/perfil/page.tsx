import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Info, ShieldCheck, Store } from "lucide-react";
import { ROLES } from "@/lib/taxonomia";
import { salir } from "@/app/acciones/auth";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { Esqueleto } from "@/components/ui/varios";
import { obtenerPerfil } from "@/lib/datos";
import { exigirSesion } from "@/lib/sesion";
import { fechaLarga } from "@/lib/utils";
import { FormularioPerfil } from "./formulario-perfil";

export const metadata: Metadata = { title: "Mi perfil" };

export default function PaginaPerfil({ searchParams }: PageProps<"/cuenta/perfil">) {
  return (
    <Suspense fallback={<Esqueleto className="h-80 max-w-xl" />}>
      <Perfil searchParams={searchParams} />
    </Suspense>
  );
}

async function Perfil({ searchParams }: { searchParams: PageProps<"/cuenta/perfil">["searchParams"] }) {
  const [sesion, sp] = await Promise.all([exigirSesion("/cuenta/perfil"), searchParams]);
  const perfil = await obtenerPerfil(sesion.id);
  if (!perfil) return null;

  return (
    <div className="grid max-w-3xl gap-6">
      {sp.aviso === "solo-comerciantes" && (
        <p role="status" className="flex gap-2 rounded-xl bg-aviso-50 p-4 text-aviso-700">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          CercaPuno Negocios es solo para cuentas de comerciante. Si tienes un comercio, crea una cuenta de comerciante.
        </p>
      )}
      {sp.aviso === "solo-administradores" && (
        <p role="status" className="flex gap-2 rounded-xl bg-aviso-50 p-4 text-aviso-700">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          CercaPuno Admin es solo para el equipo que administra la plataforma.
        </p>
      )}
      <section className="rounded-tarjeta border border-piedra-200 bg-white p-6">
        <h2 className="text-xl font-semibold">Datos personales</h2>
        <p className="mt-1 text-sm text-piedra-600">
          Cuenta de {ROLES[perfil.rol].toLowerCase()} · creada el {fechaLarga(perfil.creado_en)}
        </p>
        <FormularioPerfil nombre={perfil.nombre} telefono={perfil.telefono ?? ""} />
      </section>

      {perfil.rol === "comerciante" && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-tarjeta border border-piedra-200 bg-white p-6">
          <div>
            <h2 className="text-xl font-semibold">Tu comercio</h2>
            <p className="text-piedra-700">Administra productos y responde solicitudes.</p>
          </div>
          <Link href="/negocios" className={clasesBoton("primario")}>
            <Store /> Ir a CercaPuno Negocios
          </Link>
        </section>
      )}

      {perfil.rol === "administrador" && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-tarjeta border border-piedra-200 bg-white p-6">
          <div>
            <h2 className="text-xl font-semibold">Administración</h2>
            <p className="text-piedra-700">Revisa reportes, modera contenido y mantén las categorías y zonas.</p>
          </div>
          <Link href="/admin" className={clasesBoton("primario")}>
            <ShieldCheck /> Ir a CercaPuno Admin
          </Link>
        </section>
      )}

      <form action={salir}>
        <Boton type="submit" variante="secundario">Cerrar sesión</Boton>
      </form>
    </div>
  );
}
