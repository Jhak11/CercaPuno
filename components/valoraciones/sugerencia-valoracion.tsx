"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { estadoSugerenciaAccion, valorarTiendaAccion } from "@/app/acciones/valoraciones";
import { cerrarContacto, contactoPendiente, type Contacto } from "@/lib/contactos";
import { cn } from "@/lib/utils";
import { SelectorEstrellas } from "./calificar-tienda";

/**
 * Tras contactar a un comercio por WhatsApp y volver a CercaPuno, sugiere calificarla.
 * No bloquea: se puede ignorar ("Ahora no") y no se repite en 30 días.
 */
export function SugerenciaValoracion() {
  const [contacto, setContacto] = useState<(Contacto & { conSesion: boolean }) | null>(null);
  const [pendiente, iniciar] = useTransition();

  const revisar = useCallback(async () => {
    if (document.visibilityState !== "visible") return;
    const c = contactoPendiente();
    if (!c) return;
    const estado = await estadoSugerenciaAccion(c.tiendaId);
    if (!estado.mostrar) {
      cerrarContacto(c.tiendaId, "valorado");
      return;
    }
    setContacto({ ...c, conSesion: estado.conSesion });
  }, []);

  useEffect(() => {
    const t = setTimeout(revisar, 1500); // también al recargar la página
    document.addEventListener("visibilitychange", revisar);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", revisar);
    };
  }, [revisar]);

  if (!contacto) return null;

  const descartar = () => {
    cerrarContacto(contacto.tiendaId, "descartado");
    setContacto(null);
  };

  const calificar = (n: number) =>
    iniciar(async () => {
      const r = await valorarTiendaAccion(contacto.tiendaId, n);
      if (!r.ok) return void toast.error(r.error);
      cerrarContacto(contacto.tiendaId, "valorado");
      setContacto(null);
      toast.success(`¡Gracias! Calificaste a ${contacto.nombre} con ${n} ${n === 1 ? "estrella" : "estrellas"}.`);
    });

  return (
    <section
      aria-labelledby="sug-titulo"
      className={cn(
        "fixed inset-x-3 bottom-20 z-40 mx-auto max-w-md rounded-2xl border border-borde bg-white p-4 shadow-elevada sm:bottom-24 sm:right-5 sm:left-auto",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="sug-titulo" className="font-sans text-base font-semibold">
            ¿Cómo te fue con {contacto.nombre}?
          </h2>
          <p className="text-sm text-piedra-600">Tu calificación ayuda a otros compradores de Puno.</p>
        </div>
        <button
          type="button"
          onClick={descartar}
          aria-label="Cerrar sugerencia"
          className="grid size-9 shrink-0 place-items-center rounded-lg text-piedra-600 hover:bg-piedra-100"
        >
          <X className="size-4" />
        </button>
      </div>
      {contacto.conSesion ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <SelectorEstrellas
            valor={null}
            alCambiar={calificar}
            etiqueta={`Calificar ${contacto.nombre}`}
            tamano="lg"
            deshabilitado={pendiente}
          />
          <button type="button" onClick={descartar} className="text-sm font-medium text-piedra-600 hover:underline">
            Ahora no
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Link
            href={`/ingresar?siguiente=${encodeURIComponent(`/comercios/${contacto.slug}#valoraciones`)}`}
            onClick={() => setContacto(null)}
            className="text-sm font-semibold text-lago-700 hover:underline"
          >
            Ingresa para calificar
          </Link>
          <button type="button" onClick={descartar} className="text-sm font-medium text-piedra-600 hover:underline">
            Ahora no
          </button>
        </div>
      )}
    </section>
  );
}
