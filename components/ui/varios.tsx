import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { BotonVolver } from "@/components/navegacion/boton-volver";
import { cn } from "@/lib/utils";

export function Tarjeta({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-tarjeta border border-borde bg-white shadow-tarjeta", className)} {...props} />;
}

export function Esqueleto({ className }: { className?: string }) {
  return <div aria-hidden className={cn("esqueleto rounded-lg", className)} />;
}

export type Miga = { etiqueta: string; href?: string };

/**
 * Migas de pan (dónde estoy en la jerarquía) + "Volver" (de dónde vengo).
 * "Volver" regresa a la página anterior tal como estaba; si se entró directo, va al nivel superior.
 */
export function MigasDePan({
  migas,
  className,
  volver = true,
}: {
  migas: Miga[];
  className?: string;
  volver?: boolean;
}) {
  const superior = [...migas].reverse().find((m, i) => i > 0 && m.href)?.href;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", className)}>
      {volver && superior && <BotonVolver respaldo={superior} />}
      <nav aria-label="Migas de pan" className="min-w-0 text-sm text-piedra-600">
        <ol className="flex flex-wrap items-center gap-1">
          {migas.map((m, i) => {
            const ultima = i === migas.length - 1;
            return (
              <li key={i} className="flex min-w-0 items-center gap-1">
                {m.href && !ultima ? (
                  <Link href={m.href} className="enlace rounded hover:text-lago-700">
                    {m.etiqueta}
                  </Link>
                ) : (
                  <span aria-current={ultima ? "page" : undefined} className="truncate font-medium text-piedra-800">
                    {m.etiqueta}
                  </span>
                )}
                {!ultima && <ChevronRight aria-hidden className="size-3.5 shrink-0 text-piedra-400" />}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}

/** Estado vacío: siempre ofrece el siguiente paso. */
export function EstadoVacio({
  icono,
  titulo,
  children,
  acciones,
  className,
}: {
  icono: React.ReactNode;
  titulo: string;
  children?: React.ReactNode;
  acciones?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-tarjeta border border-dashed border-borde-fuerte bg-white/70 px-6 py-14 text-center sm:py-16",
        className,
      )}
    >
      <div className="mb-5 grid size-16 place-items-center rounded-full bg-lago-50 text-lago-700 ring-8 ring-lago-50/50 [&_svg]:size-7">
        {icono}
      </div>
      <h2 className="text-xl font-semibold">{titulo}</h2>
      {children && <div className="mt-2 max-w-md text-pretty text-piedra-700">{children}</div>}
      {acciones && <div className="mt-7 flex flex-wrap justify-center gap-3">{acciones}</div>}
    </div>
  );
}

export function TituloSeccion({
  titulo,
  enlace,
  descripcion,
  id,
}: {
  titulo: string;
  enlace?: { href: string; etiqueta: string };
  descripcion?: string;
  id?: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 id={id} className="text-seccion font-semibold">
          {titulo}
        </h2>
        {descripcion && <p className="mt-1.5 max-w-prose text-piedra-600">{descripcion}</p>}
      </div>
      {enlace && (
        <Link
          href={enlace.href}
          className="group/enlace interactivo flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-lago-700 hover:bg-lago-50"
        >
          {enlace.etiqueta}
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform duration-200 group-hover/enlace:translate-x-0.5"
          />
        </Link>
      )}
    </div>
  );
}
