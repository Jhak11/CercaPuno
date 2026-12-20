import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type VarianteBoton = "primario" | "acento" | "secundario" | "fantasma" | "whatsapp" | "peligro";
export type TamanoBoton = "sm" | "md" | "lg" | "icono";

const variantes: Record<VarianteBoton, string> = {
  primario: "bg-lago-700 text-white shadow-tarjeta hover:bg-lago-800 hover:shadow-elevada active:bg-lago-900",
  acento: "bg-piedra-950 text-white shadow-tarjeta hover:bg-piedra-800 hover:shadow-elevada active:bg-piedra-900",
  secundario: "bg-white text-piedra-900 border border-borde-fuerte hover:bg-piedra-50 hover:border-piedra-400",
  fantasma: "text-piedra-800 hover:bg-piedra-900/5 active:bg-piedra-900/10",
  whatsapp: "bg-whatsapp text-white shadow-tarjeta hover:bg-whatsapp-oscuro hover:shadow-elevada",
  peligro: "bg-error-700 text-white hover:bg-error-600",
};

const tamanos: Record<TamanoBoton, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-11 px-4 text-[0.9375rem] gap-2", // 44 px: área táctil mínima
  lg: "h-12 px-6 text-base gap-2",
  icono: "h-11 w-11 justify-center",
};

/** Clases de botón: sirven para <button> y para <Link>. */
export function clasesBoton(variante: VarianteBoton = "primario", tamano: TamanoBoton = "md", extra?: string) {
  return cn(
    "interactivo pulsable inline-flex items-center justify-center whitespace-nowrap rounded-xl font-medium select-none",
    "disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress [&_svg]:size-[1.125rem] [&_svg]:shrink-0",
    variantes[variante],
    tamanos[tamano],
    extra,
  );
}

export function Boton({
  variante,
  tamano,
  className,
  type = "button",
  cargando = false,
  textoCargando,
  children,
  disabled,
  ...props
}: React.ComponentProps<"button"> & {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  /** Estado visible del sistema: spinner, aria-busy y no se puede pulsar dos veces. */
  cargando?: boolean;
  /** Texto mientras carga ("Guardando…"). Si falta, se mantiene el texto normal. */
  textoCargando?: React.ReactNode;
}) {
  return (
    <button
      type={type}
      className={clasesBoton(variante, tamano, className)}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...props}
    >
      {cargando ? (
        <>
          <LoaderCircle aria-hidden className="animate-spin" />
          {textoCargando ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
