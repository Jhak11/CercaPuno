"use client";

import { useActionState, useEffect, useOptimistic, useState, useTransition } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CircleCheck, KeyRound, Store, Trash2, X } from "lucide-react";
import { abrirMiComercio, cambiarContrasena, eliminarCuenta, fijarAvisoAccion } from "@/app/acciones/seguridad";
import type { EstadoFormulario } from "@/app/acciones/auth";
import { Alerta, CampoContrasena } from "@/components/auth/formularios";
import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import type { GrupoAvisos } from "@/lib/datos-cuenta";
import { cn } from "@/lib/utils";

// ------------------------------------------------------------------ Índice de la página

export type SeccionIndice = { id: string; etiqueta: string; grupo?: string };

/**
 * Índice de "Cuenta y ajustes". Escritorio: columna fija con la sección visible resaltada.
 * Móvil: fila de accesos desplazable.
 */
export function IndiceAjustes({ secciones }: { secciones: SeccionIndice[] }) {
  const [activa, setActiva] = useState(secciones[0]?.id);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entradas) => {
        const visible = entradas.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiva(visible.target.id);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    for (const s of secciones) {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    }
    return () => obs.disconnect();
  }, [secciones]);

  return (
    <nav aria-label="Secciones de cuenta y ajustes" className="min-w-0 lg:sticky lg:top-[calc(var(--alto-cabecera,4rem)_+_1.5rem)] lg:self-start">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:block lg:space-y-0.5 lg:px-0">
        {secciones.map((s) => (
          <li key={s.id} className="shrink-0">
            {s.grupo && (
              <p className="hidden px-3 pb-1 pt-4 text-meta font-semibold uppercase text-piedra-500 first:pt-0 lg:block">{s.grupo}</p>
            )}
            <a
              href={`#${s.id}`}
              aria-current={activa === s.id ? "location" : undefined}
              className={cn(
                "flex min-h-10 items-center whitespace-nowrap rounded-full border border-borde-fuerte bg-white px-3.5 text-sm font-medium text-piedra-700 hover:text-piedra-900",
                "lg:rounded-lg lg:border-transparent lg:bg-transparent lg:px-3",
                activa === s.id && "lg:bg-lago-50 lg:text-lago-800",
              )}
            >
              {s.etiqueta}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// ------------------------------------------------------------------ Diálogo reutilizable

function Ventana({
  abierto,
  alCambiar,
  titulo,
  descripcion,
  children,
}: {
  abierto: boolean;
  alCambiar: (v: boolean) => void;
  titulo: string;
  descripcion: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={abierto} onOpenChange={alCambiar}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-elevada focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="font-display text-xl font-semibold">{titulo}</Dialog.Title>
            <Dialog.Close className="-mr-2 -mt-2 grid size-10 shrink-0 place-items-center rounded-full hover:bg-piedra-100" aria-label="Cerrar">
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mt-1.5 text-piedra-700">{descripcion}</Dialog.Description>
          <div className="mt-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ------------------------------------------------------------------ Cambiar contraseña

export function CambiarContrasena() {
  const [abierto, setAbierto] = useState(false);
  const [vez, setVez] = useState(0); // reinicia el formulario cada vez que se abre
  return (
    <>
      <Boton
        variante="secundario"
        onClick={() => {
          setVez((v) => v + 1);
          setAbierto(true);
        }}
      >
        <KeyRound /> Cambiar contraseña
      </Boton>
      <Ventana
        abierto={abierto}
        alCambiar={setAbierto}
        titulo="Cambiar contraseña"
        descripcion="Sirve para tus dos perfiles. Después, usa la nueva al ingresar en cualquier dispositivo."
      >
        <FormularioContrasena key={vez} alTerminar={() => setAbierto(false)} />
      </Ventana>
    </>
  );
}

function FormularioContrasena({ alTerminar }: { alTerminar: () => void }) {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario & { ok?: boolean }, FormData>(cambiarContrasena, {});
  if (estado.ok) {
    return (
      <div role="status" className="space-y-4">
        <p className="flex items-center gap-2 font-medium text-exito-700">
          <CircleCheck aria-hidden className="size-5" /> Contraseña actualizada
        </p>
        <Boton className="w-full" onClick={alTerminar}>
          Listo
        </Boton>
      </div>
    );
  }
  return (
    <form action={accion} className="space-y-4" noValidate>
      {estado.error && <Alerta>{estado.error}</Alerta>}
      <CampoContrasena etiqueta="Contraseña actual" name="actual" autoComplete="current-password" error={estado.errores?.actual} />
      <CampoContrasena
        etiqueta="Contraseña nueva"
        name="nueva"
        autoComplete="new-password"
        ayuda="Mínimo 8 caracteres. Mejor una frase que solo tú recuerdes."
        error={estado.errores?.nueva}
      />
      <CampoContrasena etiqueta="Repite la contraseña nueva" name="confirmar" autoComplete="new-password" error={estado.errores?.confirmar} />
      <ErroresFormulario estado={estado} />
      <div className="flex justify-end gap-3">
        <Dialog.Close asChild>
          <Boton variante="secundario">Cancelar</Boton>
        </Dialog.Close>
        <Boton type="submit" cargando={pendiente} textoCargando="Guardando…">
          Guardar contraseña
        </Boton>
      </div>
    </form>
  );
}

// ------------------------------------------------------------------ Preferencias de notificaciones

export type OpcionAviso = { clave: string; titulo: string; detalle: string; activo: boolean };

/** Interruptores por tipo de aviso. El cambio se ve al instante (optimista) y se guarda en el servidor. */
export function InterruptoresAvisos({ grupo, opciones }: { grupo: GrupoAvisos; opciones: OpcionAviso[] }) {
  const [estado, fijar] = useOptimistic(
    Object.fromEntries(opciones.map((o) => [o.clave, o.activo])) as Record<string, boolean>,
    (actual, cambio: { clave: string; activo: boolean }) => ({ ...actual, [cambio.clave]: cambio.activo }),
  );
  const [, iniciar] = useTransition();

  return (
    <ul className="divide-y divide-borde border-y border-borde">
      {opciones.map((o) => {
        const activo = estado[o.clave];
        const id = `aviso-${o.clave}`;
        return (
          <li key={o.clave} className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0">
              <p id={id} className="font-medium text-piedra-900">
                {o.titulo}
              </p>
              <p className="text-sm text-piedra-600">{o.detalle}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={activo}
              aria-labelledby={id}
              onClick={() =>
                iniciar(async () => {
                  fijar({ clave: o.clave, activo: !activo });
                  await fijarAvisoAccion(grupo, o.clave, !activo);
                })
              }
              className={cn(
                "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full interactivo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lago-600",
                activo ? "bg-lago-700" : "bg-piedra-300",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "inline-block size-5 rounded-full bg-white shadow-tarjeta interactivo",
                  activo ? "translate-x-6" : "translate-x-1",
                )}
              />
              <span className="sr-only">{activo ? "Activado" : "Desactivado"}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// ------------------------------------------------------------------ Abrir mi comercio

export function AbrirMiComercio() {
  const [abierto, setAbierto] = useState(false);
  const [pendiente, iniciar] = useTransition();
  return (
    <>
      <Boton onClick={() => setAbierto(true)}>
        <Store /> Abrir mi comercio
      </Boton>
      <Ventana
        abierto={abierto}
        alCambiar={setAbierto}
        titulo="Abrir mi comercio"
        descripcion="Tu cuenta tendrá dos perfiles: el de comprador, que ya usas, y CercaPuno Negocios para tu comercio. Mismo correo y contraseña."
      >
        <ul className="space-y-1.5 text-sm text-piedra-700 [&_li]:ml-5 [&_li]:list-disc">
          <li>Conservas tus pedidos, guardados y comercios que sigues.</li>
          <li>Registrarás tu comercio y publicarás hasta 20 productos gratis (plan Básico).</li>
          <li>Cambias de perfil cuando quieras desde el menú de tu cuenta.</li>
        </ul>
        <div className="mt-6 flex justify-end gap-3">
          <Dialog.Close asChild>
            <Boton variante="secundario">Ahora no</Boton>
          </Dialog.Close>
          <Boton cargando={pendiente} textoCargando="Abriendo…" onClick={() => iniciar(() => abrirMiComercio())}>
            Sí, abrir mi comercio
          </Boton>
        </div>
      </Ventana>
    </>
  );
}

// ------------------------------------------------------------------ Eliminar la cuenta

export function EliminarCuenta({ conComercio }: { conComercio: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const [vez, setVez] = useState(0);
  return (
    <>
      <Boton
        variante="peligro"
        onClick={() => {
          setVez((v) => v + 1);
          setAbierto(true);
        }}
      >
        <Trash2 /> Eliminar mi cuenta
      </Boton>
      <Ventana
        abierto={abierto}
        alCambiar={setAbierto}
        titulo="¿Eliminar tu cuenta?"
        descripcion="No se puede deshacer. Si solo quieres un respiro, basta con cerrar sesión."
      >
        <FormularioEliminar key={vez} conComercio={conComercio} />
      </Ventana>
    </>
  );
}

function FormularioEliminar({ conComercio }: { conComercio: boolean }) {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(eliminarCuenta, {});
  return (
    <form action={accion} className="space-y-4" noValidate>
      <div className="rounded-xl bg-error-50 p-4 text-sm text-error-700">
        <p className="font-semibold">Se borra todo lo de tu cuenta:</p>
        <ul className="mt-1.5 space-y-1 [&_li]:ml-5 [&_li]:list-disc">
          <li>Tus pedidos y sus respuestas, productos guardados y comercios que sigues.</li>
          <li>Tus valoraciones y reseñas de comercios.</li>
          {conComercio && <li className="font-semibold">Tus comercios y todos sus productos dejan de mostrarse.</li>}
        </ul>
        <p className="mt-2">Antes, si quieres, descarga una copia de tus datos.</p>
      </div>
      {estado.error && <Alerta>{estado.error}</Alerta>}
      <CampoContrasena etiqueta="Tu contraseña" autoComplete="current-password" error={estado.errores?.password} />
      <Campo
        etiqueta="Escribe ELIMINAR para confirmar"
        name="confirmacion"
        autoComplete="off"
        autoCapitalize="characters"
        error={estado.errores?.confirmacion}
      />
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
