"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { LoaderCircle, Search, X } from "lucide-react";
import { clasesInput } from "@/components/ui/campo";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { hayFiltrosPedidos, urlPedidos, type ConRespuestas, type FiltrosPedidos } from "@/lib/pedidos";
import { cn } from "@/lib/utils";

type Opcion = { id: number; nombre: string; icono?: string | null };

/** Filtros instantáneos de /pedidos: el mismo patrón que el directorio de comercios. */
export function FiltrosPedidos({
  filtros: f,
  rubros,
  zonas,
}: {
  filtros: FiltrosPedidos;
  rubros: Opcion[];
  zonas: Opcion[];
}) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [texto, setTexto] = useState(f.q);
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);

  const ir = (cambios: Partial<FiltrosPedidos>) =>
    iniciar(() => router.replace(urlPedidos(f, cambios), { scroll: false }));

  function escribir(v: string) {
    setTexto(v);
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => ir({ q: v.trim().slice(0, 60) }), 350);
  }

  const chip =
    "inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-medium interactivo motion-reduce:transition-none";
  const ESTADOS: { valor: ConRespuestas; etiqueta: string }[] = [
    { valor: null, etiqueta: "Todos" },
    { valor: "con", etiqueta: "Con respuestas" },
    { valor: "sin", etiqueta: "Sin respuesta" },
  ];

  return (
    <div className="mt-6 space-y-4">
      <nav aria-label="Rubros" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex gap-2 pb-1">
          {[{ id: 0, nombre: "Todos", icono: "package" }, ...rubros].map((r) => {
            const activo = (f.cat ?? 0) === r.id;
            return (
              <li key={r.id}>
                <Link
                  href={urlPedidos(f, { cat: r.id || null })}
                  scroll={false}
                  replace
                  aria-current={activo ? "true" : undefined}
                  className={cn(
                    chip,
                    activo
                      ? "border-cielo-700 bg-cielo-700 text-white"
                      : "border-borde-fuerte bg-white text-piedra-800 hover:border-cielo-400",
                  )}
                >
                  <IconoCategoria nombre={r.icono ?? null} className="size-4" />
                  {r.nombre}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <label htmlFor="p-q" className="mb-1 block text-sm font-medium text-piedra-800">
            Buscar en pedidos
          </label>
          <div className="relative">
            <Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-piedra-500" />
            <input
              id="p-q"
              type="search"
              value={texto}
              onChange={(e) => escribir(e.target.value)}
              placeholder="¿Alguien ya pidió lo que buscas?"
              className={clasesInput(false, "pl-9 pr-11 [&::-webkit-search-cancel-button]:hidden")}
            />
            {texto && (
              <button
                type="button"
                onClick={() => {
                  clearTimeout(temporizador.current);
                  setTexto("");
                  ir({ q: "" });
                }}
                aria-label="Borrar búsqueda"
                className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-piedra-500 hover:bg-piedra-100 hover:text-piedra-800"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>
        </div>
        <div className="w-full sm:w-48">
          <label htmlFor="p-zona" className="mb-1 block text-sm font-medium text-piedra-800">
            Zona
          </label>
          <select
            id="p-zona"
            value={f.zona ?? ""}
            onChange={(e) => ir({ zona: e.target.value ? Number(e.target.value) : null })}
            className={clasesInput(false)}
          >
            <option value="">Todas las zonas</option>
            {zonas.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nombre}
              </option>
            ))}
          </select>
        </div>
        <div
          role="group"
          aria-label="Respuestas"
          className="inline-flex rounded-xl border border-borde-fuerte bg-white p-1"
        >
          {ESTADOS.map((e) => (
            <button
              key={e.etiqueta}
              type="button"
              aria-pressed={f.respuestas === e.valor}
              onClick={() => ir({ respuestas: e.valor })}
              className={cn(
                "inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium interactivo",
                f.respuestas === e.valor ? "bg-cielo-700 text-white" : "text-piedra-700 hover:bg-piedra-100",
              )}
            >
              {e.etiqueta}
            </button>
          ))}
        </div>
      </div>

      {(hayFiltrosPedidos(f) || pendiente) && (
        <div className="flex items-center gap-3 text-sm">
          {hayFiltrosPedidos(f) && (
            <Link
              href="/pedidos"
              onClick={() => setTexto("")}
              scroll={false}
              replace
              className="font-medium text-lago-700 hover:underline"
            >
              Limpiar filtros
            </Link>
          )}
          {pendiente && (
            <span
              role="status"
              data-actualizando
              className="animar-pop inline-flex items-center gap-1.5 text-piedra-600"
            >
              <LoaderCircle aria-hidden className="size-4 animate-spin" /> Actualizando…
            </span>
          )}
        </div>
      )}
    </div>
  );
}
