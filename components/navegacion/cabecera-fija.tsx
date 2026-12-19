"use client";

import { useEffect, useState } from "react";

/**
 * Encabezado fijo que se compacta al bajar la página: más espacio para el contenido
 * sin perder el buscador ni la navegación. El contenido sigue siendo del servidor.
 */
export function CabeceraFija({ children }: { children: React.ReactNode }) {
  const [compacta, setCompacta] = useState(false);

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
      data-compacta={compacta || undefined}
      className="group/cabecera sticky top-0 z-40 border-b border-piedra-200 bg-piedra-50/95 backdrop-blur transition-shadow data-[compacta]:shadow-tarjeta"
    >
      {children}
    </header>
  );
}
