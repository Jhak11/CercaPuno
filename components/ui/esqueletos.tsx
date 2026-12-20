import { Esqueleto } from "./varios";

export function RejillaEsqueleto({ n = 8 }: { n?: number }) {
  return (
    <div
      className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8"
      aria-busy="true"
      aria-label="Cargando productos"
    >
      {Array.from({ length: n }, (_, i) => (
        <div key={i}>
          <Esqueleto className="aspect-[4/3] rounded-tarjeta" />
          <div className="space-y-2 px-0.5 pt-3.5">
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
    <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8" aria-busy="true" aria-label="Cargando comercios">
      {Array.from({ length: n }, (_, i) => (
        <div key={i}>
          <Esqueleto className="aspect-[16/9] rounded-tarjeta" />
          <div className="px-1">
            <Esqueleto className="-mt-8 ml-3 size-16 rounded-full border-4 border-piedra-50" />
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
