import Link from "next/link";
import { ArrowRight, ChevronRight, CircleCheck } from "lucide-react";
import { BotonVolver } from "@/components/navegacion/boton-volver";
import { cn } from "@/lib/utils";
import { Contador } from "./contador";

/**
 * Piezas comunes de los paneles (Negocios y Admin), sobre las mismas bases del sitio:
 * borde translúcido, sombra solo al elevarse, transiciones de 200 ms y escala tipográfica.
 * Los paneles son entornos de trabajo: el movimiento es breve y siempre responde a algo.
 */

export type Tono = "lago" | "cielo" | "exito" | "aviso" | "error" | "neutro";

export const TONOS: Record<Tono, { icono: string; barra: string; texto: string }> = {
  lago: { icono: "bg-lago-50 text-lago-700 ring-lago-100", barra: "bg-lago-600", texto: "text-lago-700" },
  cielo: { icono: "bg-cielo-50 text-cielo-700 ring-cielo-100", barra: "bg-cielo-500", texto: "text-cielo-700" },
  exito: { icono: "bg-exito-50 text-exito-700 ring-exito-100", barra: "bg-exito-600", texto: "text-exito-700" },
  aviso: { icono: "bg-aviso-50 text-aviso-700 ring-aviso-100", barra: "bg-aviso-600", texto: "text-aviso-700" },
  error: { icono: "bg-error-50 text-error-700 ring-error-100", barra: "bg-error-600", texto: "text-error-700" },
  neutro: { icono: "bg-piedra-100 text-piedra-700 ring-piedra-200", barra: "bg-piedra-400", texto: "text-piedra-700" },
};

/** Cabecera de cada vista del panel: antetítulo (dónde estoy), título, descripción y acciones. */
export function TituloPanel({
  titulo,
  antetitulo,
  descripcion,
  volver,
  children,
  className,
}: {
  titulo: React.ReactNode;
  antetitulo?: string;
  descripcion?: React.ReactNode;
  /** Muestra "Volver" con este destino de respaldo. */
  volver?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("animar-entrada mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}>
      <div className="min-w-0">
        {volver && <BotonVolver respaldo={volver} className="mb-4" />}
        {antetitulo && <p className="mb-1.5 text-meta font-semibold uppercase text-piedra-500">{antetitulo}</p>}
        <h1 className="text-titulo font-semibold">{titulo}</h1>
        {descripcion && <p className="mt-2 max-w-2xl text-piedra-700">{descripcion}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </header>
  );
}

/** Indicador del panel: número grande que sube al aparecer, tono semántico y enlace al detalle. */
export function Metrica({
  etiqueta,
  valor,
  sufijo,
  sub,
  Icono,
  href,
  tono = "lago",
  indice = 0,
  destacada = false,
}: {
  etiqueta: string;
  valor: number;
  sufijo?: string;
  sub?: string;
  Icono: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  href: string;
  tono?: Tono;
  /** Posición, para la entrada escalonada. */
  indice?: number;
  /** Pide atención: borde y fondo del tono. */
  destacada?: boolean;
}) {
  const t = TONOS[tono];
  return (
    <Link
      href={href}
      style={{ "--retraso": `${indice * 50}ms` } as React.CSSProperties}
      className={cn(
        "animar-entrada group relative flex h-full flex-col border-b border-r border-borde p-4 interactivo sm:p-5",
        destacada ? "bg-aviso-50 hover:bg-aviso-100/70" : "bg-piedra-50 hover:bg-white",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 interactivo group-hover:scale-x-100",
          t.barra,
        )}
      />
      <span className="flex items-start justify-between gap-2">
        <span className={cn("grid size-9 place-items-center rounded-lg ring-1 ring-inset", t.icono)}>
          <Icono aria-hidden className="size-5" />
        </span>
        <ArrowRight
          aria-hidden
          className="size-4 -translate-x-1 text-piedra-400 opacity-0 interactivo group-hover:translate-x-0 group-hover:opacity-100"
        />
      </span>
      <span className="mt-4 text-3xl font-bold tracking-tight text-piedra-900 sm:text-4xl">
        <Contador valor={valor} sufijo={sufijo} />
      </span>
      <span className="mt-1 text-sm font-medium text-piedra-800">{etiqueta}</span>
      {sub && <span className="mt-0.5 text-xs text-piedra-600">{sub}</span>}
    </Link>
  );
}

export function RejillaMetricas({ children, className }: { children: React.ReactNode; className?: string }) {
  // Filetes: cada celda dibuja su borde derecho e inferior; el contenedor recorta los del
  // extremo. Si la última fila queda incompleta, el hueco es fondo de página (sin celdas grises).
  return (
    <div className="overflow-hidden border-y border-borde">
      <div className={cn("-mb-px -mr-px grid grid-cols-2 md:grid-cols-3", className)}>{children}</div>
    </div>
  );
}

/** Bloque del panel con encabezado propio (título, descripción, enlace "Ver todo"). */
export function SeccionPanel({
  id,
  titulo,
  descripcion,
  enlace,
  acciones,
  children,
  className,
  sinMarco = false,
}: {
  id: string;
  titulo: string;
  descripcion?: string;
  enlace?: { href: string; etiqueta: string };
  acciones?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** El contenido ya trae sus propias tarjetas. */
  sinMarco?: boolean;
}) {
  return (
    <section aria-labelledby={id} className={cn("animar-entrada", className)}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="font-sans text-lg font-semibold">
            {titulo}
          </h2>
          {descripcion && <p className="mt-0.5 text-sm text-piedra-600">{descripcion}</p>}
        </div>
        {acciones}
        {enlace && (
          <Link
            href={enlace.href}
            className="group/enlace interactivo inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-lago-700 hover:bg-lago-50"
          >
            {enlace.etiqueta}
            <ArrowRight aria-hidden className="size-4 interactivo group-hover/enlace:translate-x-0.5" />
          </Link>
        )}
      </div>
      {sinMarco ? children : <div className="border-y border-borde">{children}</div>}
    </section>
  );
}

/** Lista con divisores para usar dentro de SeccionPanel o sola. */
export function ListaPanel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("divide-y divide-borde", className)}>{children}</ul>;
}

/** Fila enlazable: fondo al pasar el cursor, barra de acento y flecha que avanza (significante). */
export function FilaPanel({
  href,
  children,
  inicio,
  fin,
  className,
}: {
  href: string;
  children: React.ReactNode;
  /** Ícono o insignia al inicio. */
  inicio?: React.ReactNode;
  /** Contenido antes de la flecha. */
  fin?: React.ReactNode;
  className?: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className={cn(
          "group relative flex items-center gap-3.5 px-2 py-3.5 interactivo hover:bg-piedra-100/60 focus-visible:bg-piedra-100/60 sm:px-3",
          className,
        )}
      >
        <span
          aria-hidden
          className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-lago-600 opacity-0 interactivo group-hover:opacity-100"
        />
        {inicio}
        <span className="min-w-0 flex-1">{children}</span>
        {fin}
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-piedra-400 interactivo group-hover:translate-x-0.5 group-hover:text-lago-700"
        />
      </Link>
    </li>
  );
}

/** Estado vacío breve dentro de un panel (todo en orden / nada que hacer). */
export function VacioPanel({
  children,
  tono = "exito",
  Icono = CircleCheck,
}: {
  children: React.ReactNode;
  tono?: Tono;
  Icono?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <p className="flex items-center gap-3 px-1 py-6 text-piedra-700">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-full ring-1 ring-inset", TONOS[tono].icono)}>
        <Icono className="size-4.5" />
      </span>
      {children}
    </p>
  );
}

/** Anillo de progreso (perfil completo, metas). Se llena al cargar; con movimiento reducido aparece lleno. */
export function AnilloProgreso({
  pct,
  tamano = 88,
  tono = "lago",
  etiqueta,
  claro = false,
}: {
  pct: number;
  tamano?: number;
  tono?: Tono;
  etiqueta: string;
  /** Sobre fondo oscuro. */
  claro?: boolean;
}) {
  const r = 42;
  const total = 2 * Math.PI * r;
  const trazo = {
    lago: "stroke-lago-600",
    cielo: "stroke-cielo-500",
    exito: "stroke-exito-600",
    aviso: "stroke-aviso-600",
    error: "stroke-error-600",
    neutro: "stroke-piedra-500",
  }[tono];
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="relative grid shrink-0 place-items-center"
      style={{ width: tamano, height: tamano }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          className={claro ? "stroke-white/20" : "stroke-piedra-100"}
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          className={cn("anillo-progreso", claro ? "stroke-white" : trazo)}
          strokeDasharray={total}
          strokeDashoffset={total * (1 - pct / 100)}
          style={{ "--total": total } as React.CSSProperties}
        />
      </svg>
      <span className={cn("relative text-xl font-bold tabular-nums", claro ? "text-white" : "text-piedra-900")}>
        {pct}%
      </span>
    </div>
  );
}

/** Banda de bienvenida del resumen: color del entorno con el patrón andino, estado y acciones rápidas. */
export function BandaPanel({
  tono,
  antetitulo,
  titulo,
  descripcion,
  acciones,
  lateral,
}: {
  tono: "cielo" | "lago";
  antetitulo: string;
  titulo: React.ReactNode;
  descripcion?: React.ReactNode;
  acciones?: React.ReactNode;
  /** Contenido a la derecha (anillo, estado del día). */
  lateral?: React.ReactNode;
}) {
  return (
    <header
      className={cn(
        "tema-original fondo-directorio animar-entrada relative isolate mb-6 overflow-hidden rounded-[1.5rem] p-6 text-white sm:p-8",
        tono === "cielo"
          ? "bg-gradient-to-br from-cielo-600 via-lago-700 to-lago-800"
          : "bg-gradient-to-br from-lago-800 to-lago-950",
      )}
    >
      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className={cn("text-meta font-semibold uppercase", tono === "cielo" ? "text-cielo-100" : "text-lago-200")}>
            {antetitulo}
          </p>
          <h1 className="mt-2 text-titulo font-semibold text-white">{titulo}</h1>
          {descripcion && (
            <div className={cn("mt-2 max-w-xl", tono === "cielo" ? "text-cielo-50" : "text-lago-100")}>
              {descripcion}
            </div>
          )}
          {acciones && <div className="mt-5 flex flex-wrap items-center gap-2.5">{acciones}</div>}
        </div>
        {lateral}
      </div>
    </header>
  );
}

/** Botón claro para usar sobre la banda de color. */
export const clasesBotonBanda =
  "interactivo pulsable inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-[0.9375rem] font-semibold text-piedra-900 shadow-tarjeta hover:shadow-elevada [&_svg]:size-[1.125rem]";
export const clasesBotonBandaSecundario =
  "interactivo pulsable inline-flex h-11 items-center gap-2 rounded-xl px-4 text-[0.9375rem] font-medium text-white ring-1 ring-inset ring-white/35 hover:bg-white/10 [&_svg]:size-[1.125rem]";

/** Esqueleto del resumen: misma forma que la vista final (banda, indicadores, bloques). */
export function EsqueletoResumen({ metricas = 5 }: { metricas?: number }) {
  return (
    <div aria-busy="true" aria-label="Cargando el resumen">
      <div className="esqueleto mb-6 h-48 rounded-[1.5rem]" />
      <div className="grid grid-cols-2 gap-px border-y border-borde bg-borde md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: metricas }, (_, i) => (
          <div key={i} className="h-36 bg-piedra-50 p-5">
            <div className="esqueleto h-full rounded-lg" />
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-8 xl:grid-cols-2">
        <div className="esqueleto h-64 rounded-tarjeta" />
        <div className="esqueleto h-64 rounded-tarjeta" />
      </div>
    </div>
  );
}
