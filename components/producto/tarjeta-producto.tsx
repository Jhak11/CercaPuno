import { MapPin, Store } from "lucide-react";
import type { ProductoResumen } from "@/lib/datos";
import { cn, formatearDistancia, formatearPrecio } from "@/lib/utils";
import { ImagenProducto } from "./imagen-producto";
import { InsigniaDisponibilidad } from "./insignia-disponibilidad";
import { MarcaFrescura } from "./marca-frescura";
import { BotonComparar } from "@/components/comparador/boton-comparar";
import { EnlaceTarjeta, SignificanteTarjeta, TarjetaEnlace } from "@/components/ui/tarjeta-enlace";

export function TarjetaProducto({
  producto: p,
  ocultarTienda = false,
}: {
  producto: ProductoResumen;
  ocultarTienda?: boolean;
}) {
  const distancia = formatearDistancia(p.distancia_km);
  return (
    <TarjetaEnlace className={cn("flex-col", p.disponibilidad === "agotado" && "opacity-80")}>
      {/* Sobre la foto solo la disponibilidad: la foto se ve limpia */}
      <div className="relative overflow-hidden rounded-tarjeta">
        <ImagenProducto src={p.foto_url} alt={p.nombre} icono={p.categoria_icono} zoom className="aspect-[4/3]" />
        <div className="absolute left-2.5 top-2.5 max-w-[calc(100%-1.25rem)]">
          <InsigniaDisponibilidad estado={p.disponibilidad} className="shadow-tarjeta" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 px-0.5 pt-3.5">
        <p className="text-meta font-medium uppercase text-piedra-600">{p.categoria}</p>
        <h3 className="line-clamp-2 font-sans text-[0.9375rem] font-semibold text-piedra-900">
          {/* El enlace cubre toda la tarjeta (foto incluida): un solo destino, un solo tabulador */}
          <EnlaceTarjeta href={`/producto/${p.id}`}>{p.nombre}</EnlaceTarjeta>
        </h3>
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              "font-bold tabular-nums",
              p.precio === null ? "text-base text-piedra-700" : "text-xl tracking-tight text-piedra-900",
            )}
          >
            {formatearPrecio(p.precio)}
          </p>
          <BotonComparar variante="icono" item={{ id: p.id, nombre: p.nombre, foto_url: p.foto_url }} />
        </div>

        <div className="mt-auto space-y-1 pt-1.5 text-sm text-piedra-700">
          {!ocultarTienda && (
            <p className="flex items-center gap-1.5 truncate">
              <Store aria-hidden className="size-3.5 shrink-0 text-piedra-500" />
              <span className="truncate">{p.tienda}</span>
            </p>
          )}
          {(p.zona || distancia) && (
            <p className="flex items-center gap-1.5 truncate">
              <MapPin aria-hidden className="size-3.5 shrink-0 text-piedra-500" />
              <span className="truncate">
                {p.zona}
                {distancia && <span className="font-medium text-lago-700"> · {distancia}</span>}
              </span>
            </p>
          )}
          <MarcaFrescura fecha={p.actualizado_en} />
        </div>
        <SignificanteTarjeta className="mt-2 border-t border-borde pt-2.5">Ver producto</SignificanteTarjeta>
      </div>
    </TarjetaEnlace>
  );
}

export function RejillaProductos({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">{children}</div>;
}
