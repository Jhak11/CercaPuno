"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { History, LayoutGrid, Package, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Sugerencia = {
  texto: string;
  tipo: "producto" | "categoria" | "reciente";
  ref: string;
};

const CLAVE_RECIENTES = "cp_busquedas_recientes";

function leerRecientes(): string[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_RECIENTES) ?? "[]").slice(0, 5);
  } catch {
    return [];
  }
}
function guardarReciente(q: string) {
  const lista = [q, ...leerRecientes().filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 5);
  localStorage.setItem(CLAVE_RECIENTES, JSON.stringify(lista));
}

/**
 * Buscador global con autocompletado (patrón combobox ARIA 1.2).
 * Muestra búsquedas recientes (reconocer antes que recordar) y sugerencias.
 * Atajo de teclado: "/" enfoca el buscador.
 */
export function Buscador({
  variante = "encabezado",
  autoFocus = false,
}: {
  variante?: "encabezado" | "portada";
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();
  const qActual = ruta === "/buscar" ? (params.get("q") ?? "") : "";

  const [texto, setTexto] = useState(qActual);
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);
  const [sugerencias, setSugerencias] = useState<Sugerencia[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const idLista = useId();

  // Sincroniza el texto cuando cambia la URL (p. ej. al quitar un filtro o volver atrás)
  const [qPrevio, setQPrevio] = useState(qActual);
  if (qPrevio !== qActual) {
    setQPrevio(qActual);
    setTexto(qActual);
  }

  // Sugerencias con retardo para no consultar en cada tecla
  useEffect(() => {
    const t = texto.trim();
    if (t.length < 2) return;
    const control = new AbortController();
    const temporizador = setTimeout(async () => {
      try {
        const r = await fetch(`/api/sugerencias?q=${encodeURIComponent(t)}`, {
          signal: control.signal,
        });
        if (r.ok) setSugerencias(await r.json());
      } catch {
        /* sin conexión o cancelada: se ignora */
      }
    }, 180);
    return () => {
      clearTimeout(temporizador);
      control.abort();
    };
  }, [texto]);

  // Atajo "/"
  useEffect(() => {
    if (variante !== "encabezado") return;
    const alPresionar = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) && !el.isContentEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [variante]);

  const opciones: Sugerencia[] =
    texto.trim().length < 2
      ? (abierto ? leerRecientesSeguro() : []).map((r) => ({
          texto: r,
          tipo: "reciente",
          ref: r,
        }))
      : sugerencias;
  const mostrarLista = abierto && opciones.length > 0;

  function buscar(q: string) {
    const limpio = q.trim();
    setAbierto(false);
    inputRef.current?.blur();
    if (limpio) guardarReciente(limpio);
    const p = new URLSearchParams(ruta === "/buscar" ? params.toString() : "");
    if (limpio) p.set("q", limpio);
    else p.delete("q");
    p.delete("pag");
    router.push(`/buscar${p.size ? `?${p}` : ""}`);
  }

  function elegir(o: Sugerencia) {
    setAbierto(false);
    if (o.tipo === "producto") {
      guardarReciente(o.texto);
      router.push(`/producto/${o.ref}`);
    } else if (o.tipo === "categoria") {
      router.push(`/buscar?cat=${o.ref}`);
    } else {
      setTexto(o.texto);
      buscar(o.texto);
    }
  }

  function alTeclear(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAbierto(true);
      setActivo((a) => Math.min(a + 1, opciones.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActivo((a) => Math.max(a - 1, -1));
    } else if (e.key === "Escape") {
      if (abierto) setAbierto(false);
      else if (texto) setTexto("");
      else if (qActual) buscar(""); // segundo Escape: deshace la búsqueda y vuelve a todos los productos
    } else if (e.key === "Enter" && mostrarLista && activo >= 0) {
      e.preventDefault();
      elegir(opciones[activo]);
    }
  }

  const portada = variante === "portada";

  return (
    <form
      role="search"
      aria-label="Buscar productos"
      action="/buscar"
      onSubmit={(e) => {
        e.preventDefault();
        buscar(texto);
      }}
      className="relative w-full"
    >
      <label htmlFor={`${idLista}-input`} className="sr-only">
        ¿Qué producto buscas?
      </label>
      <div
        className={cn(
          "flex items-center rounded-2xl border bg-white interactivo focus-within:border-lago-600 focus-within:ring-3 focus-within:ring-lago-100",
          portada ? "h-14 border-borde-fuerte pl-4 shadow-elevada sm:h-16" : "h-11 border-borde-fuerte pl-3",
        )}
      >
        <Search aria-hidden className={cn("shrink-0 text-piedra-500", portada ? "size-5" : "size-4.5")} />
        <input
          ref={inputRef}
          id={`${idLista}-input`}
          name="q"
          type="search"
          role="combobox"
          aria-expanded={mostrarLista}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={mostrarLista && activo >= 0 ? `${idLista}-${activo}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          autoFocus={autoFocus}
          placeholder={portada ? "Ej.: cargador tipo C, chompa de alpaca, terma…" : "Buscar productos en Puno…"}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setAbierto(true);
            setActivo(-1);
          }}
          onFocus={() => setAbierto(true)}
          onBlur={() => setTimeout(() => setAbierto(false), 120)}
          onKeyDown={alTeclear}
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent px-2.5 text-piedra-900 placeholder:text-piedra-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden",
            portada && "text-lg",
          )}
        />
        {texto && (
          <button
            type="button"
            onClick={() => {
              setTexto("");
              // En resultados, borrar también deshace la búsqueda: se vuelve a ver todo
              if (qActual) buscar("");
              else inputRef.current?.focus();
            }}
            className="grid size-9 place-items-center rounded-lg text-piedra-500 hover:bg-piedra-100 hover:text-piedra-800"
            aria-label={qActual ? "Borrar búsqueda y ver todos los productos" : "Borrar texto"}
          >
            <X className="size-4" />
          </button>
        )}
        {portada ? (
          <button
            type="submit"
            className="mr-1.5 h-11 rounded-xl bg-lago-700 px-5 font-medium text-white hover:bg-lago-800 sm:h-12 sm:px-7"
          >
            Buscar
          </button>
        ) : (
          <kbd className="mr-2 hidden rounded-md border border-borde px-1.5 py-0.5 font-sans text-xs text-piedra-600 lg:block">
            /
          </kbd>
        )}
      </div>

      {mostrarLista && (
        <ul
          id={idLista}
          role="listbox"
          aria-label={texto.trim().length < 2 ? "Búsquedas recientes" : "Sugerencias"}
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-borde bg-white py-1.5 shadow-elevada"
        >
          {texto.trim().length < 2 && (
            <li
              role="presentation"
              className="px-4 pb-1 pt-1.5 text-xs font-semibold uppercase tracking-wide text-piedra-600"
            >
              Búsquedas recientes
            </li>
          )}
          {opciones.map((o, i) => {
            const Icono = o.tipo === "reciente" ? History : o.tipo === "categoria" ? LayoutGrid : Package;
            return (
              <li
                key={`${o.tipo}-${o.ref}`}
                id={`${idLista}-${i}`}
                role="option"
                aria-selected={i === activo}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => elegir(o)}
                onMouseEnter={() => setActivo(i)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 px-4 py-2.5 text-piedra-800",
                  i === activo && "bg-lago-50 text-lago-900",
                )}
              >
                <Icono aria-hidden className="size-4 shrink-0 text-piedra-500" />
                <span className="flex-1 truncate">{o.texto}</span>
                {o.tipo === "categoria" && <span className="text-xs text-piedra-600">Categoría</span>}
              </li>
            );
          })}
        </ul>
      )}
    </form>
  );
}

function leerRecientesSeguro(): string[] {
  return typeof window === "undefined" ? [] : leerRecientes();
}

/** Versión estática mientras carga la interactiva (misma forma, sin salto visual). */
export function BuscadorEsqueleto({ variante = "encabezado" }: { variante?: "encabezado" | "portada" }) {
  const portada = variante === "portada";
  return (
    <form role="search" action="/buscar" className="w-full">
      <div
        className={cn(
          "flex items-center rounded-2xl border border-borde-fuerte bg-white",
          portada ? "h-14 pl-4 shadow-elevada sm:h-16" : "h-11 pl-3",
        )}
      >
        <Search aria-hidden className="size-4.5 shrink-0 text-piedra-500" />
        <input
          name="q"
          type="search"
          aria-label="¿Qué producto buscas?"
          placeholder={portada ? "Ej.: cargador tipo C, chompa de alpaca, terma…" : "Buscar productos en Puno…"}
          className={cn(
            "h-full flex-1 bg-transparent px-2.5 placeholder:text-piedra-500 focus:outline-none",
            portada && "text-lg",
          )}
        />
      </div>
    </form>
  );
}
