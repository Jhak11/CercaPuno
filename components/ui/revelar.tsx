"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Aparición sutil (opacidad + 8 px) la primera vez que el bloque entra en pantalla.
 * - Se renderiza visible en el servidor: si JS falla, el contenido nunca queda oculto.
 * - Lo que ya está a la vista al cargar no se anima.
 * - Con movimiento reducido no hace nada.
 */
export function Revelar({
  children,
  className,
  retraso = 0,
  como: Etiqueta = "div",
}: {
  children: React.ReactNode;
  className?: string;
  retraso?: number;
  como?: "div" | "section" | "li";
}) {
  const ref = useRef<HTMLElement>(null);
  const [fase, setFase] = useState<"inicial" | "pendiente" | "visible">("inicial");

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // ya visible al cargar
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setFase("visible");
          obs.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    // Se oculta justo antes de observar (en el mismo frame: sin parpadeo)
    requestAnimationFrame(() => setFase((f) => (f === "inicial" ? "pendiente" : f)));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <Etiqueta
      ref={ref as React.Ref<never>}
      className={cn(fase === "pendiente" && "revelar-pendiente", fase === "visible" && "revelar-visible", className)}
      style={retraso ? ({ "--retraso": `${retraso}ms` } as React.CSSProperties) : undefined}
    >
      {children}
    </Etiqueta>
  );
}
