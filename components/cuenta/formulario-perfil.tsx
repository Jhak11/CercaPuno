"use client";

import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import { useActionState } from "react";
import { CircleCheck } from "lucide-react";
import { guardarPerfil } from "@/app/acciones/cuenta";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";

/** `otroPerfil`: si la cuenta tiene dos perfiles, al guardar se recuerda que los datos son compartidos. */
export function FormularioPerfil({
  nombre,
  telefono,
  otroPerfil,
}: {
  nombre: string;
  telefono: string;
  otroPerfil?: string;
}) {
  const [estado, accion, pendiente] = useActionState(guardarPerfil, {});
  return (
    <form action={accion} className="mt-5 grid gap-4 sm:grid-cols-2" noValidate>
      <Campo
        etiqueta="Nombre"
        name="nombre"
        autoComplete="name"
        defaultValue={estado.campos?.nombre ?? nombre}
        error={estado.errores?.nombre}
        required
      />
      <Campo
        etiqueta="Celular (opcional)"
        name="telefono"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="9XX XXX XXX"
        defaultValue={estado.campos?.telefono ?? telefono}
        error={estado.errores?.telefono}
        ayuda="Solo lo ves tú. No se muestra a los comercios."
      />
      <ErroresFormulario estado={estado} className="sm:col-span-2" />
      <div className="flex items-center gap-3 sm:col-span-2">
        <Boton type="submit" cargando={pendiente} textoCargando="Guardando…">
          Guardar cambios
        </Boton>
        <p aria-live="polite" className="flex items-center gap-1.5 text-sm font-medium text-exito-700">
          {estado.ok && !pendiente && (
            <>
              <CircleCheck aria-hidden className="size-4" /> Cambios guardados{otroPerfil && `. Se verán igual en ${otroPerfil}.`}
            </>
          )}
        </p>
        {estado.error && (
          <p role="alert" className="text-sm font-medium text-error-700">
            {estado.error}
          </p>
        )}
      </div>
    </form>
  );
}
