"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Encabezado fijo que se compacta al bajar la página: más espacio para el contenido
 * sin perder el buscador ni la navegación. El contenido sigue siendo del servidor.
 */
export function CabeceraFija({ children }: { children: React.ReactNode }) {
  const [compacta, setCompacta] = useState(false);
  const ref = useRef<HTMLElement>(null);

  // Publica la altura real (cambia al compactarse y en móvil) para lo que se fija debajo, como los filtros de /buscar
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const raiz = document.documentElement;
    const ro = new ResizeObserver(() => raiz.style.setProperty("--alto-cabecera", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      raiz.style.removeProperty("--alto-cabecera");
    };
  }, []);

  useEffect(() => {
    let pendiente = false;
    const revisar = () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => {
        // Histéresis: evita parpadeos cuando el scroll queda justo en el umbral
        setCompacta((antes) => (antes ? window.scrollY > 40 : window.scrollY > 96));
        pendiente = false;
      });
    };
    revisar();
    window.addEventListener("scroll", revisar, { passive: true });
    return () => window.removeEventListener("scroll", revisar);
  }, []);

  return (
    <header
      ref={ref}
      data-compacta={compacta || undefined}
      className="group/cabecera sticky top-0 z-40 zona-tinta border-b border-borde bg-tinta/95 backdrop-blur interactivo data-[compacta]:shadow-elevada"
    >
      {children}
    </header>
  );
}
