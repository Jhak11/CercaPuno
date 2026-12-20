import type { Metadata } from "next";
import { TituloPanel } from "@/components/panel/panel";
import { ContactoSoporte, PREGUNTAS_ADMIN, PREGUNTAS_MODERACION, Preguntas } from "@/components/ayuda/preguntas";

export const metadata: Metadata = { title: "Centro de ayuda" };

/** Ayuda dentro del panel: el usuario no cambia de entorno para resolver una duda. */
export default function AyudaPanel() {
  return (
    <div className="max-w-3xl">
      <TituloPanel antetitulo="CercaPuno Admin" titulo="Centro de ayuda" descripcion="Guía rápida para moderar y mantener la plataforma." />
      <h2 className="mb-3 text-seccion font-semibold">Moderación de la plataforma</h2>
      <Preguntas lista={PREGUNTAS_ADMIN} />
      <h2 id="moderacion" className="mb-3 mt-10 scroll-mt-24 text-seccion font-semibold">
        Reportes y moderación
      </h2>
      <Preguntas lista={PREGUNTAS_MODERACION} />
      <ContactoSoporte />
    </div>
  );
}
