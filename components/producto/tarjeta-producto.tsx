import Link from "next/link";
import { MapPin, Store } from "lucide-react";
import type { ProductoResumen } from "@/lib/datos";
import { cn, formatearDistancia, formatearPrecio } from "@/lib/utils";
import { ImagenProducto } from "./imagen-producto";
import { InsigniaDisponibilidad } from "./insignia-disponibilidad";
import { MarcaFrescura } from "./marca-frescura";
import { BotonComparar } from "@/components/comparador/boton-comparar";

export function TarjetaProducto({ producto: p, ocultarTienda = false }: { producto: ProductoResumen; ocultarTienda?: boolean }) {
  const distancia = formatearDistancia(p.distancia_km);
  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-tarjeta border border-piedra-200 bg-white shadow-tarjeta transition",
        "hover:border-piedra-300 hover:shadow-elevada focus-within:ring-2 focus-within:ring-lago-600",
        p.disponibilidad === "agotado" && "opacity-80",
      )}
    >
      {/* Sobre la foto solo la disponibilidad: la foto se ve limpia */}
      <div className="relative">
        <ImagenProducto src={p.foto_url} alt={p.nombre} icono={p.categoria_icono} zoom className="aspect-[4/3]" />
        <div className="absolute left-2.5 top-2.5 max-w-[calc(100%-1.25rem)]">
          <InsigniaDisponibilidad estado={p.disponibilidad} className="shadow-sm" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <p className="text-xs font-medium uppercase tracking-wide text-piedra-600">{p.categoria}</p>
        <h3 className="font-sans text-[0.9375rem] font-semibold leading-snug text-piedra-900">
          {/* El enlace cubre toda la tarjeta: un solo destino, un solo tabulador */}
          <Link href={`/producto/${p.id}`} prefetch className="outline-none after:absolute after:inset-0 group-hover:text-lago-700">
            {p.nombre}
          </Link>
        </h3>
        <div className="flex items-center justify-between gap-2">
          <p className={cn("font-bold tabular-nums", p.precio === null ? "text-base text-piedra-700" : "text-xl tracking-tight text-piedra-900")}>
            {formatearPrecio(p.precio)}
          </p>
          <BotonComparar variante="icono" item={{ id: p.id, nombre: p.nombre, foto_url: p.foto_url }} />
        </div>

        <div className="mt-auto space-y-1 pt-1 text-sm text-piedra-700">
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
      </div>
    </article>
  );
}

export function RejillaProductos({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">{children}</div>;
}
