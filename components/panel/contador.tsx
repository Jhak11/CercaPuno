"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Número que sube hasta su valor al entrar en pantalla (retroalimentación de "datos frescos").
 * Se renderiza con el valor final en el servidor; con movimiento reducido no anima.
 */
export function Contador({ valor, sufijo = "" }: { valor: number; sufijo?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [mostrado, setMostrado] = useState(valor);

  useEffect(() => {
    const el = ref.current;
    if (!el || valor <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const animar = () => {
      const inicio = performance.now();
      const dur = Math.min(900, 400 + valor * 12);
      const paso = (t: number) => {
        const p = Math.min(1, (t - inicio) / dur);
        setMostrado(Math.round(valor * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(paso);
      };
      raf = requestAnimationFrame(paso);
    };
    const obs = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        obs.disconnect();
        animar();
      }
    });
    obs.observe(el);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [valor]);

  return (
    <span ref={ref} className="tabular-nums">
      {mostrado.toLocaleString("es-PE")}
      {sufijo}
    </span>
  );
}
