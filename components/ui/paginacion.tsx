import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const base =
  "inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-xl border border-borde-fuerte bg-white px-3 font-medium hover:bg-piedra-100";

/** Páginas visibles: todas si son pocas; si no, extremos + vecinas de la actual. */
function paginasVisibles(actual: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, actual - 1, actual, actual + 1].filter((p) => p >= 1 && p <= total));
  const orden = [...set].sort((a, b) => a - b);
  return orden.flatMap((p, i) => (i > 0 && p - orden[i - 1] > 1 ? (["…", p] as const) : [p]));
}

/** Paginación por enlaces (funciona sin JS, compartible y con el botón Atrás). */
export function Paginacion({
  pagina,
  paginas,
  href,
  scroll = true,
  className,
}: {
  pagina: number;
  paginas: number;
  href: (p: number) => string;
  scroll?: boolean;
  className?: string;
}) {
  if (paginas <= 1) return null;
  return (
    <nav aria-label="Paginación" className={cn("mt-8 flex flex-wrap items-center justify-center gap-2", className)}>
      {pagina > 1 && (
        <Link href={href(pagina - 1)} scroll={scroll} prefetch rel="prev" className={base}>
          <ChevronLeft aria-hidden className="size-4" />
          <span className="max-sm:sr-only">Anterior</span>
        </Link>
      )}
      <ul className="flex items-center gap-1.5">
        {paginasVisibles(pagina, paginas).map((p, i) =>
          p === "…" ? (
            <li key={`e${i}`} aria-hidden className="px-1 text-piedra-500">
              …
            </li>
          ) : (
            <li key={p}>
              <Link
                href={href(p)}
                scroll={scroll}
                aria-label={`Página ${p}`}
                aria-current={p === pagina ? "page" : undefined}
                className={cn(base, p === pagina && "border-lago-700 bg-lago-700 text-white hover:bg-lago-700")}
              >
                {p}
              </Link>
            </li>
          ),
        )}
      </ul>
      {pagina < paginas && (
        <Link href={href(pagina + 1)} scroll={scroll} prefetch rel="next" className={base}>
          <span className="max-sm:sr-only">Siguiente</span>
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      )}
    </nav>
  );
}
