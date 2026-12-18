import { MigasDePan } from "./varios";

/** Plantilla para páginas institucionales (contenido estático). */
export function PaginaInfo({ titulo, intro, children }: { titulo: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="contenedor max-w-3xl py-6">
      <MigasDePan migas={[{ etiqueta: "Inicio", href: "/" }, { etiqueta: titulo }]} className="mb-4" />
      <h1 className="text-3xl font-semibold sm:text-4xl">{titulo}</h1>
      {intro && <p className="mt-3 text-lg text-piedra-700">{intro}</p>}
      <div className="mt-8 space-y-6 leading-relaxed text-piedra-800 [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
        {children}
      </div>
    </div>
  );
}
