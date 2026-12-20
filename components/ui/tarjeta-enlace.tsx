import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Tarjeta enlazable: un solo patrón para productos, comercios, pedidos y categorías.
 *
 * - Affordance: toda la superficie (foto incluida) lleva al destino. El enlace
 *   principal la cubre con `after:inset-0`; por eso el `article` debe ser el ÚNICO
 *   ancestro posicionado del enlace (no pongas `relative` en el cuerpo).
 * - Significante: `SignificanteTarjeta` ("Ver comercio →") deja claro que se puede entrar.
 * - Estilo de líneas: sin caja; la foto lleva su propio redondeo y el texto se separa con filetes.
 * - Retroalimentación: la foto se acerca y el título toma el color de acción al pasar el cursor;
 *   se hunde al pulsar y muestra foco.
 * - Las acciones internas (favorito, comparar) van con `relative z-10` para quedar encima.
 */
export const clasesTarjetaEnlace =
  "group relative flex rounded-tarjeta interactivo active:scale-[0.995] " +
  "focus-within:ring-2 focus-within:ring-lago-600 focus-within:ring-offset-4 focus-within:ring-offset-piedra-50";

export function TarjetaEnlace({ className, ...props }: React.ComponentProps<"article">) {
  return <article className={cn(clasesTarjetaEnlace, className)} {...props} />;
}

/** Enlace principal: cubre toda la tarjeta y toma el color de acción al pasar el cursor. */
export function EnlaceTarjeta({ className, ...props }: React.ComponentProps<typeof Link>) {
  return (
    <Link
      prefetch
      className={cn(
        "outline-none interactivo after:absolute after:inset-0 after:content-[''] group-hover:text-lago-700",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Significante visible de "se puede entrar". Es decorativo para lectores de pantalla:
 * el nombre del enlace principal ya dice adónde lleva.
 */
export function SignificanteTarjeta({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex items-center gap-1 text-sm font-semibold text-lago-700", className)}>
      {children}
      <ArrowRight className="size-4 interactivo group-hover:translate-x-1" />
    </span>
  );
}
