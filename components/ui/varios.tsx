import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Tarjeta({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-tarjeta border border-piedra-200 bg-white shadow-tarjeta", className)}
      {...props}
    />
  );
}

export function Esqueleto({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-lg bg-piedra-200/70", className)} />;
}

export type Miga = { etiqueta: string; href?: string };

/** Migas de pan: muestran dónde está el usuario dentro de la jerarquía. */
export function MigasDePan({ migas, className }: { migas: Miga[]; className?: string }) {
  return (
    <nav aria-label="Migas de pan" className={cn("text-sm text-piedra-600", className)}>
      <ol className="flex flex-wrap items-center gap-1">
        {migas.map((m, i) => {
          const ultima = i === migas.length - 1;
          return (
            <li key={i} className="flex min-w-0 items-center gap-1">
              {m.href && !ultima ? (
                <Link href={m.href} className="rounded hover:text-lago-700 hover:underline">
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
        "flex flex-col items-center rounded-tarjeta border border-dashed border-piedra-300 bg-white/60 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-4 grid size-14 place-items-center rounded-full bg-piedra-100 text-piedra-600 [&_svg]:size-7">
        {icono}
      </div>
      <h2 className="text-xl font-semibold">{titulo}</h2>
      {children && <div className="mt-2 max-w-md text-piedra-700">{children}</div>}
      {acciones && <div className="mt-6 flex flex-wrap justify-center gap-3">{acciones}</div>}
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
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 id={id} className="text-2xl font-semibold">
          {titulo}
        </h2>
        {descripcion && <p className="mt-1 text-piedra-600">{descripcion}</p>}
      </div>
      {enlace && (
        <Link
          href={enlace.href}
          className="flex shrink-0 items-center gap-0.5 text-sm font-medium text-lago-700 hover:underline"
        >
          {enlace.etiqueta}
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      )}
    </div>
  );
}
