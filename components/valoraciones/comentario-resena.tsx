"use client";

import { useId, useState, useTransition } from "react";
import { EyeOff, MessageSquareText, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { comentarTiendaAccion } from "@/app/acciones/valoraciones";
import { Boton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { cn } from "@/lib/utils";

const MAX = 500;

/**
 * Comentario de la reseña propia. Aparece cuando ya hay estrellas: así la nota rápida
 * sigue siendo un solo toque y el comentario es un paso opcional, nunca un requisito.
 */
export function ComentarioResena({
  tiendaId,
  tiendaNombre,
  slug,
  comentario,
  oculto,
  respuesta,
}: {
  tiendaId: string;
  tiendaNombre: string;
  slug: string;
  comentario: string | null;
  oculto: boolean;
  respuesta: string | null;
}) {
  const id = useId();
  const [editando, setEditando] = useState(!comentario);
  const [texto, setTexto] = useState(comentario ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const guardar = (valor: string) =>
    iniciar(async () => {
      const r = await comentarTiendaAccion(tiendaId, valor, slug);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setError(null);
      if (valor.trim()) {
        setEditando(false);
        toast.success(comentario ? "Actualizaste tu comentario" : "Publicaste tu comentario", {
          description: `${tiendaNombre} recibirá un aviso y podrá responderte.`,
        });
      } else {
        setTexto("");
        setEditando(true);
        toast.success("Borraste tu comentario. Tus estrellas se mantienen.");
      }
    });

  if (!editando && comentario) {
    return (
      <div className="rounded-tarjeta border border-borde bg-white p-4 sm:p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-piedra-800">
          <MessageSquareText aria-hidden className="size-4 text-piedra-500" /> Tu comentario
        </p>
        <p className="mt-2 whitespace-pre-line text-piedra-800">{comentario}</p>
        {oculto && (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-aviso-50 p-3 text-sm text-aviso-700">
            <EyeOff aria-hidden className="mt-0.5 size-4 shrink-0" />
            Lo ocultamos porque no cumple las normas de la comunidad. Tus estrellas siguen contando en el promedio.
          </p>
        )}
        {respuesta && (
          <div className="mt-3 border-l-2 border-cielo-300 pl-3 text-sm">
            <p className="font-semibold text-piedra-800">Respuesta de {tiendaNombre}</p>
            <p className="mt-0.5 whitespace-pre-line text-piedra-700">{respuesta}</p>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Boton variante="secundario" tamano="sm" onClick={() => setEditando(true)} disabled={pendiente}>
            <Pencil /> Editar
          </Boton>
          <Boton variante="fantasma" tamano="sm" onClick={() => guardar("")} disabled={pendiente}>
            <Trash2 /> Borrar comentario
          </Boton>
        </div>
      </div>
    );
  }

  return (
    <form
      className="rounded-tarjeta border border-borde bg-white p-4 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (texto.trim().length < 3) {
          setError("Escribe al menos 3 caracteres.");
          return;
        }
        guardar(texto);
      }}
    >
      <label htmlFor={id} className="block text-sm font-semibold text-piedra-800">
        {comentario ? "Edita tu comentario" : "Cuéntales a otros compradores cómo te fue"}{" "}
        <span className="font-normal text-piedra-600">(opcional)</span>
      </label>
      <textarea
        id={id}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          if (error) setError(null);
        }}
        maxLength={MAX}
        rows={3}
        placeholder="Por ejemplo: me atendieron rápido y el producto era tal como en la foto."
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-ayuda${error ? ` ${id}-error` : ""}`}
        className={clasesInput(!!error, "mt-2 h-auto min-h-24 py-2.5")}
      />
      <div className="mt-1.5 flex flex-wrap items-start justify-between gap-2 text-sm">
        <p id={`${id}-ayuda`} className="text-piedra-600">
          Se publica con tu nombre y la inicial de tu apellido.
        </p>
        <p
          aria-live="polite"
          className={cn("tabular-nums text-piedra-600", texto.length > MAX - 50 && "text-aviso-700")}
        >
          {texto.length}/{MAX}
        </p>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-error-700">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Boton type="submit" tamano="md" cargando={pendiente} textoCargando="Guardando…">
          {comentario ? "Guardar cambios" : "Publicar comentario"}
        </Boton>
        {comentario && (
          <Boton
            variante="fantasma"
            tamano="md"
            disabled={pendiente}
            onClick={() => {
              setTexto(comentario);
              setError(null);
              setEditando(false);
            }}
          >
            Cancelar
          </Boton>
        )}
      </div>
    </form>
  );
}
