import { cn } from "@/lib/utils";

export type VarianteBoton = "primario" | "acento" | "secundario" | "fantasma" | "whatsapp" | "peligro";
export type TamanoBoton = "sm" | "md" | "lg" | "icono";

const variantes: Record<VarianteBoton, string> = {
  primario: "bg-lago-700 text-white hover:bg-lago-800 active:bg-lago-900 shadow-sm",
  acento: "bg-adobe-600 text-white hover:bg-adobe-700 active:bg-adobe-800 shadow-sm",
  secundario: "bg-white text-piedra-900 border border-piedra-300 hover:bg-piedra-100 hover:border-piedra-400",
  fantasma: "text-piedra-800 hover:bg-piedra-100",
  whatsapp: "bg-whatsapp text-white hover:bg-whatsapp-oscuro shadow-sm",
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
    "inline-flex items-center justify-center whitespace-nowrap rounded-xl font-medium transition-colors select-none",
    "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.125rem] [&_svg]:shrink-0",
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
  ...props
}: React.ComponentProps<"button"> & { variante?: VarianteBoton; tamano?: TamanoBoton }) {
  return <button type={type} className={clasesBoton(variante, tamano, className)} {...props} />;
}
