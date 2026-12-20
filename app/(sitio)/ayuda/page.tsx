import type { Metadata } from "next";
import { PREGUNTAS_COMPRADOR, PREGUNTAS_MODERACION, Preguntas } from "@/components/ayuda/preguntas";
import { PaginaInfo } from "@/components/ui/pagina-info";

export const metadata: Metadata = { title: "Preguntas frecuentes" };

export default function Ayuda() {
  return (
    <PaginaInfo titulo="Preguntas frecuentes">
      <Preguntas lista={PREGUNTAS_COMPRADOR} />
      <h2 id="moderacion" className="mb-3 mt-10 scroll-mt-24 text-seccion font-semibold">
        Reportes y moderación
      </h2>
      <Preguntas lista={PREGUNTAS_MODERACION} />
    </PaginaInfo>
  );
}
