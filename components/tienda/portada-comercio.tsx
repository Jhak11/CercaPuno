import Image from "next/image";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { cn } from "@/lib/utils";

const local = (src: string) => src.startsWith("/api/imagenes/");

/**
 * Foto del local. Sin foto: patrón suave con el ícono del rubro, para que el
 * directorio conserve su aspecto aunque el comercio aún no suba imagen.
 */
export function PortadaComercio({
  src,
  nombre,
  icono,
  sizes,
  prioridad = false,
  zoom = false,
  className,
}: {
  src: string | null;
  nombre: string;
  icono: string | null;
  sizes: string;
  prioridad?: boolean;
  zoom?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-adobe-50", className)}>
      {src ? (
        <Image
          src={src}
          alt={`Foto de ${nombre}`}
          fill
          sizes={sizes}
          priority={prioridad}
          unoptimized={local(src)}
          className={cn(
            "object-cover",
            zoom &&
              "transition-transform duration-500 ease-(--ease-salida) group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100",
          )}
        />
      ) : (
        <div aria-hidden className="fondo-comercio absolute inset-0 grid place-items-center text-adobe-600/70">
          <IconoCategoria nombre={icono} className="size-12" />
        </div>
      )}
    </div>
  );
}

/** Logo circular; sin logo, la inicial sobre el color del rubro. Decorativo junto al nombre (alt vacío). */
export function LogoComercio({
  src,
  icono,
  className,
}: {
  src: string | null;
  icono: string | null;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full border-4 border-white bg-white text-adobe-700 shadow-tarjeta",
        className,
      )}
    >
      {src ? (
        <Image src={src} alt="" fill sizes="96px" unoptimized={local(src)} className="object-cover" />
      ) : (
        <IconoCategoria nombre={icono} className="size-1/2" />
      )}
    </span>
  );
}
