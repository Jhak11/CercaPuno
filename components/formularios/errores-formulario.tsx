"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import type { EstadoForm } from "@/lib/formularios";
import { cn } from "@/lib/utils";

type Pendiente = { id: string; etiqueta: string };

/** Campo visible y editable del formulario. */
const campos = (form: HTMLFormElement) =>
  Array.from(
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select"),
  ).filter((el) => !el.disabled && el.type !== "hidden" && el.getClientRects().length > 0);

const etiquetaDe = (el: HTMLElement) =>
  (el.id && el.ownerDocument.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent?.trim()) ||
  el.getAttribute("aria-label") ||
  el.getAttribute("name") ||
  "Campo";

function enfocar(el: HTMLElement) {
  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "center", behavior: reducido ? "auto" : "smooth" });
  el.focus({ preventScroll: true });
}

/**
 * Retroalimentación de errores al lado del botón de envío (donde está la mirada).
 * - Antes de enviar: si falta un campo obligatorio, no se envía; se marca y se enfoca.
 * - Después de la respuesta del servidor: se enfoca el primer campo con error (o el aviso general)
 *   aunque esté fuera de la vista, por ejemplo arriba en un modal desplazable.
 * - Muestra el resumen "Falta completar: …" con enlaces que llevan a cada campo.
 * Va dentro del <form>, justo antes del botón de envío.
 */
export function ErroresFormulario({ estado, className }: { estado: EstadoForm; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [faltan, setFaltan] = useState<Pendiente[]>([]);
  const [conErrores, setConErrores] = useState<Pendiente[]>([]);

  // Validación previa de obligatorios (el formulario usa noValidate para mostrar mensajes propios)
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const alEnviar = (e: SubmitEvent) => {
      const vacios = campos(form).filter(
        (el) => el.required && (el.type === "checkbox" ? !(el as HTMLInputElement).checked : !el.value.trim()),
      );
      form.querySelectorAll("[data-falta]").forEach((el) => el.removeAttribute("data-falta"));
      if (vacios.length === 0) {
        setFaltan([]);
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      vacios.forEach((el) => el.setAttribute("data-falta", "true"));
      setFaltan(vacios.map((el) => ({ id: el.id, etiqueta: etiquetaDe(el) })));
      enfocar(vacios[0]);
    };
    // Al escribir en un campo marcado, deja de estar pendiente
    const alEscribir = (e: Event) => {
      const el = e.target as HTMLElement;
      if (!el.hasAttribute("data-falta")) return;
      el.removeAttribute("data-falta");
      setFaltan((f) => f.filter((p) => p.id !== el.id));
    };
    form.addEventListener("submit", alEnviar, true);
    form.addEventListener("input", alEscribir);
    return () => {
      form.removeEventListener("submit", alEnviar, true);
      form.removeEventListener("input", alEscribir);
    };
  }, []);

  // Respuesta del servidor: enfocar el primer error y resumirlos junto al botón
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const invalidos = campos(form).filter((el) => el.getAttribute("aria-invalid") === "true");
    // Se sincroniza con el DOM recién pintado (los campos marcan aria-invalid desde `estado`)
    setConErrores(invalidos.map((el) => ({ id: el.id, etiqueta: etiquetaDe(el) })));
    if (invalidos[0]) enfocar(invalidos[0]);
    else if (estado.error) {
      const alerta = form.querySelector<HTMLElement>('[role="alert"]');
      alerta?.scrollIntoView({ block: "center" });
    }
  }, [estado]);

  const lista = faltan.length ? faltan : conErrores;
  return (
    <div ref={ref} aria-live="assertive" className={cn("empty:hidden", className)}>
      {lista.length > 0 && (
        <div role="alert" className="flex gap-2.5 rounded-xl bg-error-50 p-3.5 text-sm text-error-700">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-semibold">{faltan.length ? "Falta completar: " : "Revisa: "}</span>
            {lista.map((p, i) => (
              <span key={p.id || i}>
                {i > 0 && ", "}
                <button
                  type="button"
                  onClick={() => {
                    const el = p.id ? document.getElementById(p.id) : null;
                    if (el) enfocar(el);
                  }}
                  className="font-medium underline underline-offset-2 hover:no-underline"
                >
                  {p.etiqueta.replace(/\s*\(opcional\)\s*$/i, "")}
                </button>
              </span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}
