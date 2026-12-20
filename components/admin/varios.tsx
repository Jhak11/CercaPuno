import Form from "next/form";
import Link from "next/link";
import { Ban, CircleCheck, EyeOff, Flag, Search, X } from "lucide-react";
import { clasesBoton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { cn } from "@/lib/utils";
import { TituloPanel } from "@/components/panel/panel";

/** Estado de moderación: siempre ícono + texto + color. */
export function InsigniaEstado({
  estado,
  className,
}: {
  estado: "activa" | "suspendida" | "visible" | "oculto";
  className?: string;
}) {
  const conf = {
    activa: {
      Icono: CircleCheck,
      texto: "Activa",
      clase: "bg-exito-50 text-exito-700",
    },
    visible: {
      Icono: CircleCheck,
      texto: "Visible",
      clase: "bg-exito-50 text-exito-700",
    },
    suspendida: {
      Icono: Ban,
      texto: "Suspendida",
      clase: "bg-error-50 text-error-700",
    },
    oculto: {
      Icono: EyeOff,
      texto: "Oculto",
      clase: "bg-error-50 text-error-700",
    },
  }[estado];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        conf.clase,
        className,
      )}
    >
      <conf.Icono aria-hidden className="size-3.5" />
      {conf.texto}
    </span>
  );
}

export function InsigniaReportes({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-aviso-50 px-2.5 py-0.5 text-xs font-semibold text-aviso-700">
      <Flag aria-hidden className="size-3.5" />
      {n} {n === 1 ? "reporte" : "reportes"}
    </span>
  );
}

/** Encabezado de cada sección del panel de administración (misma pieza que Negocios). */
export function TituloAdmin({
  titulo,
  descripcion,
  antetitulo = "CercaPuno Admin",
  volver,
  children,
}: {
  titulo: string;
  descripcion?: string;
  antetitulo?: string;
  volver?: string;
  children?: React.ReactNode;
}) {
  return (
    <TituloPanel titulo={titulo} descripcion={descripcion} antetitulo={antetitulo} volver={volver}>
      {children}
    </TituloPanel>
  );
}

/**
 * Filtros como formulario GET: el estado vive en la URL (compartible, funciona sin JS,
 * el botón Atrás deshace un filtro).
 */
export function BarraFiltros({
  accion,
  q,
  placeholder = "Buscar…",
  children,
  hayFiltros,
}: {
  accion: string;
  q?: string;
  placeholder?: string;
  children?: React.ReactNode;
  hayFiltros: boolean;
}) {
  return (
    <Form
      action={accion}
      role="search"
      className="animar-entrada mb-5 flex flex-wrap items-end gap-3 rounded-tarjeta border border-borde bg-white p-3 shadow-tarjeta sm:p-4"
    >
      <label className="min-w-0 flex-1 basis-56">
        <span className="sr-only">Buscar</span>
        <span className="relative block">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-piedra-500"
          />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder={placeholder}
            className={clasesInput(false, "pl-9")}
          />
        </span>
      </label>
      {children}
      <button type="submit" className={clasesBoton("primario")}>
        Filtrar
      </button>
      {hayFiltros && (
        <Link href={accion} className={clasesBoton("fantasma")}>
          <X /> Limpiar
        </Link>
      )}
    </Form>
  );
}

export function SelectFiltro({
  name,
  etiqueta,
  valor,
  opciones,
  todos = "Todos",
}: {
  name: string;
  etiqueta: string;
  valor?: string | null;
  opciones: [string, string][];
  todos?: string;
}) {
  return (
    <label className="basis-40">
      <span className="mb-1 block text-xs font-medium text-piedra-700">{etiqueta}</span>
      <select name={name} defaultValue={valor ?? ""} className={clasesInput(false, "pr-8")}>
        <option value="">{todos}</option>
        {opciones.map(([v, e]) => (
          <option key={v} value={v}>
            {e}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Pestañas de navegación local dentro de una sección (Contenido, Taxonomía, Reportes). */
export function Pestanas({
  items,
  activa,
}: {
  items: { href: string; etiqueta: string; n?: number }[];
  activa: string;
}) {
  return (
    <nav aria-label="Apartados" className="animar-entrada -mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      {/* Control segmentado: la pestaña activa se rellena (estado visible) */}
      <ul className="inline-flex gap-1 rounded-2xl border border-borde bg-white p-1 shadow-tarjeta">
        {items.map((i) => {
          const activo = i.href === activa;
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={activo ? "page" : undefined}
                className={cn(
                  "interactivo pulsable flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-sm font-medium",
                  activo
                    ? "bg-lago-700 text-white shadow-tarjeta"
                    : "text-piedra-700 hover:bg-piedra-100 hover:text-piedra-900",
                )}
              >
                {i.etiqueta}
                {i.n !== undefined && (
                  <span
                    className={cn(
                      "rounded-full px-2 text-xs tabular-nums",
                      activo ? "bg-white/20 text-white" : "bg-piedra-100 text-piedra-700",
                    )}
                  >
                    {i.n}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Lee la página actual de los searchParams. */
export const leerPagina = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n > 0 ? n : 1;
};

export const leerTexto = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

/** Construye un href conservando los filtros actuales. */
export function hrefCon(base: string, params: Record<string, string | number | undefined | null>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `${base}?${s}` : base;
}
