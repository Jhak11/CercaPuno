"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { restablecerContrasena, solicitarRecuperacion, type EstadoRecuperacion } from "@/app/acciones/seguridad";
import type { EstadoFormulario } from "@/app/acciones/auth";
import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { Alerta, CampoContrasena } from "./formularios";

/** Paso 1: pedir el enlace. La respuesta es la misma exista o no la cuenta. */
export function FormularioRecuperar() {
  const [estado, accion, pendiente] = useActionState<EstadoRecuperacion, FormData>(solicitarRecuperacion, {});

  if (estado.enviado) {
    return (
      <div role="status" className="space-y-4 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-lago-50 text-lago-700">
          <MailCheck aria-hidden className="size-7" />
        </span>
        <p className="font-semibold">Revisa tu correo</p>
        <p className="text-piedra-700">
          Si hay una cuenta con <strong className="font-semibold">{estado.campos?.email}</strong>, te enviamos un enlace
          para crear una contraseña nueva. Vence en 30 minutos.
        </p>
        {estado.enlaceDev && (
          <p className="rounded-xl border border-dashed border-borde-fuerte bg-piedra-50 p-3 text-left text-sm text-piedra-700">
            <strong className="font-semibold">Modo desarrollo:</strong> todavía no se envían correos. Usa este enlace:{" "}
            <Link href={estado.enlaceDev} className="break-all font-medium text-lago-700 underline">
              {estado.enlaceDev}
            </Link>
          </p>
        )}
        <Link href="/ingresar" className="inline-block text-sm font-medium text-lago-700 hover:underline">
          Volver a ingresar
        </Link>
      </div>
    );
  }

  return (
    <form action={accion} className="space-y-4" noValidate>
      <Campo
        etiqueta="Correo de tu cuenta"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={estado.campos?.email}
        error={estado.errores?.email}
      />
      <Boton type="submit" tamano="lg" className="w-full" cargando={pendiente} textoCargando="Enviando…">
        Enviarme el enlace
      </Boton>
      <p className="text-center text-sm text-piedra-700">
        ¿La recordaste?{" "}
        <Link href="/ingresar" className="font-medium text-lago-700 hover:underline">
          Ingresar
        </Link>
      </p>
    </form>
  );
}

/** Paso 2: crear la contraseña nueva desde el enlace. */
export function FormularioRestablecer({ token }: { token: string }) {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(restablecerContrasena, {});
  return (
    <form action={accion} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />
      {estado.error && (
        <Alerta>
          {estado.error}{" "}
          <Link href="/recuperar" className="underline">
            Pedir otro enlace
          </Link>
        </Alerta>
      )}
      <CampoContrasena
        etiqueta="Contraseña nueva"
        name="nueva"
        autoComplete="new-password"
        ayuda="Mínimo 8 caracteres. Mejor una frase que solo tú recuerdes."
        error={estado.errores?.nueva}
      />
      <CampoContrasena
        etiqueta="Repite la contraseña nueva"
        name="confirmar"
        autoComplete="new-password"
        error={estado.errores?.confirmar}
      />
      <ErroresFormulario estado={estado} />
      <Boton type="submit" tamano="lg" className="w-full" cargando={pendiente} textoCargando="Guardando…">
        Guardar contraseña nueva
      </Boton>
    </form>
  );
}
