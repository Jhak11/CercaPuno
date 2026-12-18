import { Esqueleto } from "./varios";

export function RejillaEsqueleto({ n = 8 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="Cargando productos">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-tarjeta border border-piedra-200 bg-white">
          <Esqueleto className="aspect-[4/3] rounded-none" />
          <div className="space-y-2 p-3.5">
            <Esqueleto className="h-3 w-1/3" />
            <Esqueleto className="h-4 w-4/5" />
            <Esqueleto className="h-5 w-1/3" />
            <Esqueleto className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
