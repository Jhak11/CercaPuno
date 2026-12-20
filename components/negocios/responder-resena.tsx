"use client";

import { useId, useState, useTransition } from "react";
import { MessageSquareReply, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { responderResenaAccion } from "@/app/acciones/valoraciones";
import { Boton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { cn } from "@/lib/utils";

const MAX = 500;

/** Responder (o editar / quitar la respuesta a) una reseña desde el panel. La respuesta es pública. */
export function ResponderResena({ id, autor, respuesta }: { id: string; autor: string; respuesta: string | null }) {
  const idCampo = useId();
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState(respuesta ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const enviar = (valor: string) =>
    iniciar(async () => {
      const r = await responderResenaAccion(id, valor);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setError(null);
      setAbierto(false);
      if (!valor.trim()) setTexto("");
      toast.success(
        valor.trim() ? (respuesta ? "Actualizaste tu respuesta" : `Respondiste a ${autor}`) : "Quitaste tu respuesta",
        { description: valor.trim() && !respuesta ? "Le avisamos y la respuesta ya se ve en tu perfil." : undefined },
      );
    });

  if (!abierto) {
    return (
      <div className="mt-3 flex flex-wrap gap-2">
        {respuesta ? (
          <>
            <Boton variante="secundario" tamano="sm" onClick={() => setAbierto(true)}>
              <Pencil /> Editar respuesta
            </Boton>
            <Boton variante="fantasma" tamano="sm" onClick={() => enviar("")} disabled={pendiente}>
              <Trash2 /> Quitar respuesta
            </Boton>
          </>
        ) : (
          <Boton variante="primario" tamano="sm" onClick={() => setAbierto(true)}>
            <MessageSquareReply /> Responder
          </Boton>
        )}
      </div>
    );
  }

  return (
    <form
      className="mt-3 max-w-prose"
      onSubmit={(e) => {
        e.preventDefault();
        if (texto.trim().length < 2) return setError("Escribe tu respuesta.");
        enviar(texto);
      }}
    >
      <label htmlFor={idCampo} className="block text-sm font-semibold text-piedra-800">
        Tu respuesta a {autor}
      </label>
      <textarea
        id={idCampo}
        autoFocus
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          if (error) setError(null);
        }}
        maxLength={MAX}
        rows={3}
        placeholder="Gracias por tu visita. …"
        aria-invalid={error ? true : undefined}
        aria-describedby={`${idCampo}-ayuda${error ? ` ${idCampo}-error` : ""}`}
        className={clasesInput(!!error, "mt-2 h-auto min-h-24 py-2.5")}
      />
      <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-sm">
        <p id={`${idCampo}-ayuda`} className="text-piedra-600">
          Es pública: la ven todos los compradores en tu perfil.
        </p>
        <p
          aria-live="polite"
          className={cn("tabular-nums text-piedra-600", texto.length > MAX - 50 && "text-aviso-700")}
        >
          {texto.length}/{MAX}
        </p>
      </div>
      {error && (
        <p id={`${idCampo}-error`} role="alert" className="mt-1.5 text-sm font-medium text-error-700">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Boton type="submit" tamano="md" cargando={pendiente} textoCargando="Publicando…">
          {respuesta ? "Guardar cambios" : "Publicar respuesta"}
        </Boton>
        <Boton
          variante="fantasma"
          tamano="md"
          disabled={pendiente}
          onClick={() => {
            setTexto(respuesta ?? "");
            setError(null);
            setAbierto(false);
          }}
        >
          Cancelar
        </Boton>
      </div>
    </form>
  );
}
