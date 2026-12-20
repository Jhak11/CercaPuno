"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { Trash2, X } from "lucide-react";
import { eliminarComercioAccion } from "@/app/acciones/negocios";
import { Alerta, CampoContrasena } from "@/components/auth/formularios";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import type { EstadoForm } from "@/lib/formularios";
import { plural } from "@/lib/utils";

type Comercio = { id: string; nombre: string; productos: number; suspendida: boolean };

/**
 * Zona de eliminación de "Mi comercio". Va al final de la página (lo irreversible, al final)
 * y antes ofrece la alternativa reversible: ocultar los productos.
 */
export function EliminarComercio({ comercio, otros }: { comercio: Comercio; otros: number }) {
  const [abierto, setAbierto] = useState(false);
  const [vez, setVez] = useState(0);
  return (
    <section aria-labelledby="t-eliminar-comercio" className="mt-10 max-w-3xl border-t border-borde pt-6">
      <h2 id="t-eliminar-comercio" className="font-display text-lg font-semibold">
        Eliminar este comercio
      </h2>
      <p className="mt-1 max-w-prose text-sm text-piedra-700">
        Se borran su página, sus productos y sus respuestas a pedidos. Tu cuenta y tu perfil de comprador siguen
        igual. Si solo cierras por un tiempo, mejor{" "}
        <Link href="/negocios/productos" className="enlace font-medium">
          oculta tus productos
        </Link>{" "}
        o publica un aviso en tu comercio.
      </p>
      {comercio.suspendida ? (
        <p className="mt-3 text-sm text-piedra-700">
          Este comercio está suspendido y no se puede eliminar.{" "}
          <Link href="/negocios/ayuda" className="enlace font-medium">
            Escríbenos desde el Centro de ayuda
          </Link>
          .
        </p>
      ) : (
        <Boton
          variante="peligro"
          className="mt-4"
          onClick={() => {
            setVez((v) => v + 1);
            setAbierto(true);
          }}
        >
          <Trash2 /> Eliminar {comercio.nombre}
        </Boton>
      )}

      <Dialog.Root open={abierto} onOpenChange={setAbierto}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-elevada focus:outline-none">
            <div className="flex items-start justify-between gap-4">
              <Dialog.Title className="font-display text-xl font-semibold">¿Eliminar {comercio.nombre}?</Dialog.Title>
              <Dialog.Close
                className="-mr-2 -mt-2 grid size-10 shrink-0 place-items-center rounded-full hover:bg-piedra-100"
                aria-label="Cerrar"
              >
                <X aria-hidden className="size-5" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="mt-1.5 text-piedra-700">No se puede deshacer.</Dialog.Description>
            <div className="mt-5">
              <Formulario key={vez} comercio={comercio} otros={otros} />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}

function Formulario({ comercio, otros }: { comercio: Comercio; otros: number }) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(eliminarComercioAccion, {});
  return (
    <form action={accion} className="space-y-4" noValidate>
      <input type="hidden" name="id" value={comercio.id} />
      <div className="rounded-xl bg-error-50 p-4 text-sm text-error-700">
        <p className="font-semibold">Se borra todo lo de este comercio:</p>
        <ul className="mt-1.5 space-y-1 [&_li]:ml-5 [&_li]:list-disc">
          <li>
            Su página y {plural(comercio.productos, "producto", "productos")}, con sus fotos y ofertas.
          </li>
          <li>Sus respuestas a pedidos: los compradores dejarán de verlas.</li>
          <li>Sus valoraciones, seguidores y estadísticas.</li>
        </ul>
        <p className="mt-2">
          {otros === 1
            ? "Tu otro comercio no se toca."
            : otros > 1
              ? `Tus ${otros} otros comercios no se tocan.`
              : "Tu cuenta sigue activa: podrás registrar otro comercio cuando quieras."}
        </p>
      </div>
      {estado.error && <Alerta>{estado.error}</Alerta>}
      <Campo
        etiqueta={`Escribe «${comercio.nombre}» para confirmar`}
        name="confirmacion"
        autoComplete="off"
        error={estado.errores?.confirmacion}
      />
      <CampoContrasena etiqueta="Tu contraseña" autoComplete="current-password" error={estado.errores?.password} />
      <div className="flex justify-end gap-3">
        <Dialog.Close asChild>
          <Boton variante="secundario">Cancelar</Boton>
        </Dialog.Close>
        <Boton type="submit" variante="peligro" cargando={pendiente} textoCargando="Eliminando…">
          Eliminar definitivamente
        </Boton>
      </div>
    </form>
  );
}
