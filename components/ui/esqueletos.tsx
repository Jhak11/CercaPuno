import { Esqueleto } from "./varios";

export function RejillaEsqueleto({ n = 8 }: { n?: number }) {
  return (
    <div
      className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4"
      aria-busy="true"
      aria-label="Cargando productos"
    >
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-tarjeta border border-borde bg-white">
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

/** Misma forma que la tarjeta de comercio (foto 16:9 + logo + texto): la carga no "salta". */
export function RejillaComerciosEsqueleto({ n = 6 }: { n?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Cargando comercios">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-tarjeta border border-borde bg-white">
          <Esqueleto className="aspect-[16/9] rounded-none" />
          <div className="px-4 pb-4">
            <Esqueleto className="-mt-8 size-16 rounded-full border-4 border-white" />
            <Esqueleto className="mt-2 h-3 w-1/3" />
            <Esqueleto className="mt-2 h-5 w-3/4" />
            <Esqueleto className="mt-2 h-3 w-full" />
            <Esqueleto className="mt-4 h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
