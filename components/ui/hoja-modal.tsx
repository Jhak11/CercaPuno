"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/**
 * Modal de ruta interceptada: hoja inferior en móvil, ventana centrada en escritorio.
 * <dialog> nativo: atrapa el foco, cierra con Esc y devuelve el foco al cerrar. Cerrar = volver atrás.
 */
export function HojaModal({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      // Next conserva la ruta anterior oculta (Activity): cerrarlo para no dejar la página inerte.
      d?.close();
      document.documentElement.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="hoja-titulo"
      onCancel={(e) => {
        e.preventDefault();
        router.back();
      }}
      onClick={(e) => e.target === ref.current && router.back()}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-white p-0 shadow-elevada backdrop:bg-piedra-900/50 sm:inset-0 sm:m-auto sm:max-h-[88dvh] sm:max-w-2xl sm:rounded-3xl"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-borde bg-white px-5 py-4 sm:px-7">
        <div>
          <h2 id="hoja-titulo" className="text-seccion font-semibold">
            {titulo}
          </h2>
          {descripcion && <p className="mt-0.5 text-sm text-piedra-700">{descripcion}</p>}
        </div>
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Cerrar"
          className="grid size-11 shrink-0 place-items-center rounded-full text-piedra-700 hover:bg-piedra-100 focus-visible:outline-2 focus-visible:outline-lago-600"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <div className="px-5 py-5 sm:px-7">{children}</div>
    </dialog>
  );
}
