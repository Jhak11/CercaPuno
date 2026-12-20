"use client";

import { useState } from "react";
import { cn, formatearDia } from "@/lib/utils";

type Dia = { dia: string; visitas: number; como_llegar: number };

/** Máximo "limpio" del eje y sus marcas (0 / 5 / 10 …). */
function escala(max: number) {
  if (max <= 4) return { tope: 4, marcas: [0, 2, 4] };
  const paso = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((p) => max / p <= 4) ?? Math.ceil(max / 4);
  const tope = Math.ceil(max / paso) * paso;
  return { tope, marcas: Array.from({ length: tope / paso + 1 }, (_, i) => i * paso) };
}

const DIAS_SEMANA = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/**
 * Visitas por día: columnas de una sola serie (sin leyenda; el título dice qué se mide).
 * Al pasar el cursor o enfocar una columna se ven el día, las visitas y cuántos pidieron cómo llegar.
 * La tabla equivalente está debajo, para lectores de pantalla o para leer cifras exactas.
 */
export function GraficoVisitas({ datos }: { datos: Dia[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const { tope, marcas } = escala(Math.max(...datos.map((d) => d.visitas), 0));
  const pocos = datos.length <= 7;
  const fecha = (iso: string) => new Date(`${iso}T00:00:00Z`);

  return (
    <figure>
      <div className="relative flex h-52 gap-2 sm:h-60">
        {/* Eje Y */}
        <div aria-hidden className="relative w-7 shrink-0 text-right text-xs tabular-nums text-piedra-600">
          {marcas.map((m) => (
            <span
              key={m}
              className="absolute right-0 translate-y-1/2 leading-none"
              style={{ bottom: `${(m / tope) * 100}%` }}
            >
              {m}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {/* Rejilla: líneas finas y recesivas */}
          {marcas.map((m) => (
            <div
              key={m}
              aria-hidden
              className={cn("absolute inset-x-0 border-t", m === 0 ? "border-piedra-300" : "border-piedra-100")}
              style={{ bottom: `${(m / tope) * 100}%` }}
            />
          ))}
          <ul
            className="absolute inset-0 flex items-end"
            aria-label="Visitas por día"
            onMouseLeave={() => setActivo(null)}
          >
            {datos.map((d, i) => {
              const alto = tope ? (d.visitas / tope) * 100 : 0;
              const f = fecha(d.dia);
              return (
                <li
                  key={d.dia}
                  tabIndex={0}
                  aria-label={`${formatearDia(f)}: ${d.visitas} visitas, ${d.como_llegar} pidieron cómo llegar`}
                  onMouseEnter={() => setActivo(i)}
                  onFocus={() => setActivo(i)}
                  onBlur={() => setActivo(null)}
                  className="group relative flex h-full flex-1 cursor-default items-end justify-center rounded-sm outline-none focus-visible:bg-lago-50"
                >
                  <span
                    className={cn(
                      "block w-full max-w-6 rounded-t-[4px] bg-lago-500 transition-opacity",
                      activo !== null && activo !== i && "opacity-45",
                      d.visitas === 0 && "bg-transparent",
                    )}
                    style={{ height: `${alto}%`, marginInline: 1 }}
                  />
                  {activo === i && (
                    <span
                      role="tooltip"
                      className={cn(
                        "pointer-events-none absolute z-10 w-max rounded-lg bg-tinta px-3 py-2 text-xs text-white shadow-elevada",
                        i < datos.length / 2 ? "left-0" : "right-0",
                      )}
                      style={{ bottom: `calc(${Math.max(alto, 0)}% + 0.5rem)` }}
                    >
                      <span className="block font-semibold">
                        {DIAS_SEMANA[f.getUTCDay()]} {formatearDia(f)}
                      </span>
                      <span className="block tabular-nums">
                        {d.visitas} {d.visitas === 1 ? "visita" : "visitas"} · {d.como_llegar} cómo llegar
                      </span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {/* Eje X: todos los días en 7; en 30, uno por semana */}
      <div aria-hidden className="ml-9 mt-1.5 flex text-xs text-piedra-600">
        {datos.map((d, i) => (
          <span key={d.dia} className="flex-1 text-center">
            {pocos
              ? DIAS_SEMANA[fecha(d.dia).getUTCDay()]
              : (datos.length - 1 - i) % 7 === 0
                ? formatearDia(fecha(d.dia))
                : ""}
          </span>
        ))}
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-lago-700 enlace w-fit">Ver las cifras por día</summary>
        <div className="mt-2 max-h-72 overflow-auto">
          <table className="w-full max-w-md text-left tabular-nums">
            <caption className="sr-only">Visitas y pedidos de cómo llegar por día</caption>
            <thead className="text-piedra-600">
              <tr className="border-b border-borde">
                <th scope="col" className="py-1.5 font-medium">
                  Día
                </th>
                <th scope="col" className="py-1.5 text-right font-medium">
                  Visitas
                </th>
                <th scope="col" className="py-1.5 text-right font-medium">
                  Cómo llegar
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borde">
              {datos.map((d) => (
                <tr key={d.dia}>
                  <th scope="row" className="py-1.5 font-normal">
                    {DIAS_SEMANA[fecha(d.dia).getUTCDay()]} {formatearDia(fecha(d.dia))}
                  </th>
                  <td className="py-1.5 text-right">{d.visitas}</td>
                  <td className="py-1.5 text-right">{d.como_llegar}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
