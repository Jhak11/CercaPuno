import Image from "next/image";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { cn } from "@/lib/utils";

/** Foto del producto o, si no hay, un marcador con el ícono de su categoría. */
export function ImagenProducto({
  src,
  alt,
  icono,
  className,
  grande = false,
  prioridad = false,
  zoom = false,
}: {
  src: string | null;
  alt: string;
  icono: string;
  className?: string;
  grande?: boolean;
  prioridad?: boolean;
  /** Acerca la foto al pasar el cursor sobre la tarjeta (`group`) */
  zoom?: boolean;
}) {
  if (src) {
    return (
      <div className={cn("relative overflow-hidden bg-piedra-100", className)}>
        <Image
          src={src}
          alt={alt}
          fill
          priority={prioridad}
          unoptimized={src.startsWith("/api/imagenes/")}
          sizes={grande ? "(min-width: 1024px) 560px, 100vw" : "(min-width: 1024px) 280px, 50vw"}
          className={cn(
            "object-cover",
            zoom &&
              "transition-transform duration-500 ease-(--ease-salida) group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100",
          )}
        />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={`${alt} (sin foto)`}
      className={cn(
        "grid place-items-center bg-gradient-to-br from-piedra-100 to-piedra-200/80 text-piedra-500",
        className,
      )}
    >
      <IconoCategoria nombre={icono} className={grande ? "size-20" : "size-10"} />
    </div>
  );
}
