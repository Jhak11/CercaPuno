"use client";

import { useState } from "react";
import { Copy, Plus, X } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { DIAS } from "@/lib/horario";
import { cn } from "@/lib/utils";

type Rango = { abre: string; cierra: string };
type Semana = Rango[][]; // índice 0 = lunes; [] = cerrado

const PREDETERMINADO: Rango = { abre: "09:00", cierra: "19:00" };

function desdeTurnos(turnos: { dia: number; abre: string; cierra: string }[]): Semana {
  const s: Semana = Array.from({ length: 7 }, () => []);
  for (const t of turnos) s[t.dia - 1].push({ abre: t.abre, cierra: t.cierra });
  return s;
}

/** Editor de horario semanal: hasta dos turnos por día (refrigerio). */
export function EditorHorario({
  inicial,
  error,
}: {
  inicial: { dia: number; abre: string; cierra: string }[];
  error?: string;
}) {
  const [semana, setSemana] = useState<Semana>(() => desdeTurnos(inicial));
  const serializado = JSON.stringify(semana.flatMap((rangos, i) => rangos.map((r) => ({ dia: i + 1, ...r }))));

  const cambiar = (dia: number, fn: (r: Rango[]) => Rango[]) =>
    setSemana((s) => s.map((r, i) => (i === dia ? fn(r) : r)));

  return (
    <fieldset
      className="rounded-xl border border-borde p-4"
      aria-describedby={error ? "horario-error" : "horario-ayuda"}
    >
      <legend className="px-1 text-sm font-medium text-piedra-800">Horario de atención</legend>
      <input type="hidden" name="horarios" value={serializado} />
      <p id="horario-ayuda" className="mb-3 text-sm text-piedra-600">
        Con esto mostramos «Abierto ahora» a los compradores. Agrega un segundo turno si cierras al mediodía.
      </p>

      <ul className="divide-y divide-piedra-100">
        {DIAS.map((nombre, i) => {
          const rangos = semana[i];
          const abierto = rangos.length > 0;
          return (
            <li key={nombre} className="grid gap-2 py-2.5 sm:grid-cols-[8.5rem_1fr] sm:items-center">
              <label className="flex items-center gap-2.5 font-medium">
                <input
                  type="checkbox"
                  checked={abierto}
                  onChange={(e) => cambiar(i, () => (e.target.checked ? [{ ...PREDETERMINADO }] : []))}
                  className="size-4.5 accent-lago-700"
                />
                {nombre}
              </label>
              {abierto ? (
                <div className="flex flex-wrap items-center gap-2">
                  {rangos.map((r, j) => (
                    <div key={j} className="flex items-center gap-1.5">
                      <input
                        type="time"
                        value={r.abre}
                        aria-label={`${nombre}, turno ${j + 1}: abre`}
                        onChange={(e) =>
                          cambiar(i, (rs) => rs.map((x, k) => (k === j ? { ...x, abre: e.target.value } : x)))
                        }
                        className={cn(clasesInput(r.abre >= r.cierra), "h-10 w-[7.5rem]")}
                      />
                      <span aria-hidden className="text-piedra-500">
                        –
                      </span>
                      <input
                        type="time"
                        value={r.cierra}
                        aria-label={`${nombre}, turno ${j + 1}: cierra`}
                        onChange={(e) =>
                          cambiar(i, (rs) => rs.map((x, k) => (k === j ? { ...x, cierra: e.target.value } : x)))
                        }
                        className={cn(clasesInput(r.abre >= r.cierra), "h-10 w-[7.5rem]")}
                      />
                      {j === 1 && (
                        <button
                          type="button"
                          onClick={() => cambiar(i, (rs) => rs.slice(0, 1))}
                          className="grid size-9 place-items-center rounded-lg text-piedra-600 hover:bg-piedra-100"
                          aria-label={`Quitar segundo turno del ${nombre.toLowerCase()}`}
                        >
                          <X className="size-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  {rangos.length === 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        cambiar(i, (rs) => [
                          { ...rs[0], cierra: "13:00" },
                          {
                            abre: "15:00",
                            cierra: rs[0].cierra > "15:00" ? rs[0].cierra : "19:00",
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-lago-700 hover:bg-lago-50"
                    >
                      <Plus aria-hidden className="size-4" /> Turno
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-sm text-piedra-600">Cerrado</span>
              )}
            </li>
          );
        })}
      </ul>

      <Boton
        variante="secundario"
        tamano="sm"
        className="mt-3"
        disabled={semana[0].length === 0}
        onClick={() => setSemana((s) => s.map((r, i) => (i >= 1 && i <= 4 ? s[0].map((x) => ({ ...x })) : r)))}
      >
        <Copy /> Copiar el lunes de martes a viernes
      </Boton>
      {error && (
        <p id="horario-error" role="alert" className="mt-2 text-sm font-medium text-error-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
