"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale, Trash2, X } from "lucide-react";
import { comparador, MAX_COMPARAR, urlComparar, useComparador } from "@/lib/comparador";
import { clasesBoton } from "@/components/ui/boton";
import { cn } from "@/lib/utils";

/** Bandeja flotante del comparador: la selección sigue al usuario entre páginas. */
export function BandejaComparador() {
  const items = useComparador();
  const ruta = usePathname();
  if (items.length === 0 || ruta.startsWith("/comparar") || ruta.startsWith("/negocios")) return null;

  const listo = items.length >= 2;
  const href = urlComparar(items.map((i) => i.id));
  const enFicha = ruta.startsWith("/producto/");

  return (
    <>
      {/* Móvil: píldora compacta sobre la barra inferior (y sobre la barra de acción en la ficha) */}
      <div className={cn("fixed right-3 z-30 sm:hidden", enFicha ? "bottom-36" : "bottom-20")}>
        <Link
          href={listo ? href : "#"}
          aria-disabled={!listo || undefined}
          onClick={(e) => !listo && e.preventDefault()}
          className={cn(clasesBoton("primario", "md", "shadow-elevada"), !listo && "opacity-90")}
        >
          <Scale />
          {listo ? `Comparar (${items.length})` : "Elige 1 más"}
        </Link>
      </div>

      {/* Escritorio: barra con miniaturas */}
      <aside
        aria-label="Productos para comparar"
        className="fixed inset-x-0 bottom-4 z-30 mx-auto hidden w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-2xl border border-borde bg-white/95 p-2.5 pl-4 shadow-elevada backdrop-blur sm:flex"
      >
        <p className="whitespace-nowrap text-sm font-semibold text-piedra-800">
          Comparar{" "}
          <span className="font-normal text-piedra-600">
            ({items.length}/{MAX_COMPARAR})
          </span>
        </p>
        <ul className="flex gap-2">
          {items.map((i) => (
            <li key={i.id} className="group relative">
              <div
                className="grid size-12 place-items-center overflow-hidden rounded-lg border border-borde bg-piedra-50"
                title={i.nombre}
              >
                {i.foto_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={i.foto_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="px-1 text-center text-[0.625rem] leading-tight text-piedra-600 line-clamp-3">
                    {i.nombre}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => comparador.quitar(i.id)}
                aria-label={`Quitar ${i.nombre} del comparador`}
                className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-piedra-800 text-white hover:bg-error-700"
              >
                <X aria-hidden className="size-3" />
              </button>
            </li>
          ))}
          {Array.from({ length: MAX_COMPARAR - items.length }, (_, k) => (
            <li key={`v${k}`} aria-hidden className="size-12 rounded-lg border-2 border-dashed border-borde" />
          ))}
        </ul>
        <button
          type="button"
          onClick={() => comparador.vaciar()}
          className={clasesBoton("fantasma", "sm")}
          aria-label="Vaciar comparador"
        >
          <Trash2 />
        </button>
        {listo ? (
          <Link href={href} className={clasesBoton("primario", "md")}>
            <Scale /> Comparar ahora
          </Link>
        ) : (
          <span className="whitespace-nowrap px-2 text-sm text-piedra-600">Elige al menos 2</span>
        )}
      </aside>
    </>
  );
}
