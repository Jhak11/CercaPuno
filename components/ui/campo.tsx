import { useId } from "react";
import { cn } from "@/lib/utils";

const base =
  "w-full rounded-xl border bg-white px-3.5 text-piedra-900 placeholder:text-piedra-500 interactivo " +
  "focus:border-lago-600 focus:outline-none focus:ring-3 focus:ring-lago-600/20";

export const clasesInput = (error?: boolean, extra?: string) =>
  cn(base, "h-11", error ? "border-error-600" : "border-borde-fuerte hover:border-piedra-400", extra);

/** Campo con etiqueta visible, ayuda y error asociados por ARIA. */
export function Campo({
  etiqueta,
  ayuda,
  error,
  className,
  children,
  ...props
}: React.ComponentProps<"input"> & {
  etiqueta: string;
  ayuda?: string;
  error?: string;
}) {
  const id = useId();
  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-piedra-800">
        {etiqueta}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(ayuda && idAyuda, error && idError) || undefined}
        className={clasesInput(!!error)}
        {...props}
      />
      {children}
      {ayuda && !error && (
        <p id={idAyuda} className="mt-1.5 text-sm text-piedra-600">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={idError} className="mt-1.5 text-sm font-medium text-error-700">
          {error}
        </p>
      )}
    </div>
  );
}
