/**
 * Estadísticas del comercio (lado del navegador). Solo se envía qué se vio o se tocó;
 * el servidor agrega por día y hora y nunca guarda quién fue (ver 0017).
 */
export type TipoEvento = "visita_comercio" | "visita_producto" | "como_llegar";

const ESPERA_CLIC = 30 * 60 * 1000; // un mismo clic repetido en 30 min cuenta una vez

export function registrarEvento(e: { tienda: string; producto?: string | null; tipo: TipoEvento }) {
  if (typeof window === "undefined") return;
  // Visitas: una por pestaña y página (recargar no infla la cifra)
  const clave = `cp_ev:${e.tipo}:${e.tienda}:${e.producto ?? ""}`;
  try {
    const previo = Number(sessionStorage.getItem(clave) ?? 0);
    const visita = e.tipo === "visita_comercio" || e.tipo === "visita_producto";
    if (previo && (visita || Date.now() - previo < ESPERA_CLIC)) return;
    sessionStorage.setItem(clave, String(Date.now()));
  } catch {
    // Sin sessionStorage (modo privado estricto): se registra igual
  }
  const cuerpo = JSON.stringify({ tienda: e.tienda, producto: e.producto ?? null, tipo: e.tipo });
  // sendBeacon sobrevive a la salida de la página (p. ej. al abrir WhatsApp)
  const enviado = navigator.sendBeacon?.("/api/eventos", new Blob([cuerpo], { type: "application/json" }));
  if (!enviado) {
    fetch("/api/eventos", {
      method: "POST",
      body: cuerpo,
      keepalive: true,
      headers: { "content-type": "application/json" },
    }).catch(() => {});
  }
}
