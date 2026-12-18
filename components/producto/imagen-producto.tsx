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
}: {
  src: string | null;
  alt: string;
  icono: string;
  className?: string;
  grande?: boolean;
  prioridad?: boolean;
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
          className="object-cover"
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
