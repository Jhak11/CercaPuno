"use client";

import { useActionState, useState, useTransition } from "react";
import { BadgePercent, Info, Pencil, Plus, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { guardarOfertaProductoAccion, terminarOfertaAccion } from "@/app/acciones/ofertas";
import { Alerta } from "@/components/formularios/controles";
import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import { InsigniaOferta } from "@/components/producto/precio-producto";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { Confirmar } from "@/components/ui/confirmar";
import type { Oferta } from "@/lib/datos-ofertas";
import type { EstadoForm } from "@/lib/formularios";
import { cn, diaIso, formatearDia, formatearPrecio, hoyEnPuno } from "@/lib/utils";
import { InsigniaEstadoOferta, periodoOferta } from "./estado-oferta";

const sumarDias = (iso: string, n: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/**
 * Oferta de un producto, dentro de su página de edición. Muestra antes de guardar lo que verá
 * el comprador (precio nuevo, anterior tachado y porcentaje) para evitar errores de cálculo.
 */
export function OfertaProducto({
  productoId,
  precio,
  propia,
  campana,
  bloqueadaHasta,
}: {
  productoId: string;
  precio: number | null;
  propia: Oferta | null;
  /** Oferta vigente que viene de una campaña del comercio (si no hay propia o es mejor) */
  campana: { descuento: number; titulo: string | null; hasta: Date } | null;
  /** Si el precio subió hace menos de 7 días: desde cuándo se puede poner en oferta */
  bloqueadaHasta: Date | null;
}) {
  const [editando, setEditando] = useState(false);
  const [terminando, iniciar] = useTransition();
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(async (prev, datos) => {
    const r = await guardarOfertaProductoAccion(prev, datos);
    if (r.ok) {
      toast.success(propia ? "Oferta actualizada" : "Producto en oferta", {
        description: "Los compradores ya ven el descuento en el producto, en Buscar y en el inicio.",
      });
      setEditando(false);
    }
    return r;
  }, {});
  const c = estado.campos;
  const hoy = hoyEnPuno();
  const [tipo, setTipo] = useState<"porcentaje" | "precio">(
    (c?.tipo as "porcentaje" | "precio") ?? propia?.tipo ?? "porcentaje",
  );
  const [valor, setValor] = useState(c?.valor ?? (propia ? String(propia.valor) : ""));

  // Regla de precio justo: el descuento vale sobre un precio que no subió en 7 días
  const bloqueada = bloqueadaHasta !== null;

  const n = Number(valor.replace(",", "."));
  const vistaPrevia =
    precio !== null && Number.isFinite(n) && n > 0
      ? tipo === "porcentaje"
        ? n <= 90
          ? { nuevo: Math.round(precio * (100 - n)) / 100, pct: Math.round(n) }
          : null
        : n < precio
          ? { nuevo: n, pct: Math.round(((precio - n) / precio) * 100) }
          : null
      : null;

  const terminar = () =>
    iniciar(async () => {
      const r = await terminarOfertaAccion(propia!.id);
      if (r.ok) toast.success("Terminaste la oferta. El producto vuelve a su precio normal.");
    });

  return (
    <section id="oferta" aria-labelledby="t-oferta" className="scroll-mt-24">
      <h2 id="t-oferta" className="flex items-center gap-2 font-sans text-lg font-semibold">
        <BadgePercent aria-hidden className="size-5 text-cielo-600" /> Oferta
      </h2>
      <p className="mt-1 text-sm text-piedra-600">
        Un descuento con fecha de fin: se retira solo al vencer y el producto vuelve a su precio.
      </p>

      {precio === null ? (
        <p className="mt-4 flex items-start gap-2 text-sm text-piedra-700">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-piedra-500" />
          Este producto no tiene precio. Agrégale uno arriba para poder ponerlo en oferta.
        </p>
      ) : (
        <>
          {campana && (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-cielo-50 p-3 text-sm text-cielo-800">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                Ya se le aplica {campana.titulo ? `«${campana.titulo}»` : "una campaña del comercio"} (−
                {campana.descuento} %) hasta el {formatearDia(campana.hasta)}. Si le pones una oferta propia, se muestra
                el mayor descuento.
              </span>
            </p>
          )}

          {propia && !editando && (
            <div className="mt-4 border-y border-borde py-4">
              <div className="flex flex-wrap items-center gap-2">
                <InsigniaEstadoOferta estado={propia.estado} />
                <span className="text-sm text-piedra-700">{periodoOferta(propia.desde, propia.hasta)}</span>
              </div>
              <p className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-2xl font-bold tabular-nums">
                  {formatearPrecio(
                    propia.tipo === "precio" ? propia.valor : Math.round(precio * (100 - propia.valor)) / 100,
                  )}
                </span>
                <s className="text-piedra-600 tabular-nums">{formatearPrecio(precio)}</s>
                <InsigniaOferta
                  descuento={
                    propia.tipo === "porcentaje"
                      ? Math.round(propia.valor)
                      : Math.round(((precio - propia.valor) / precio) * 100)
                  }
                />
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Boton variante="secundario" tamano="sm" onClick={() => setEditando(true)}>
                  <Pencil /> {propia.estado === "vencida" ? "Repetir oferta" : "Editar oferta"}
                </Boton>
                {propia.estado !== "vencida" && (
                  <Confirmar
                    disparador={
                      <Boton variante="fantasma" tamano="sm" cargando={terminando}>
                        Terminar oferta
                      </Boton>
                    }
                    titulo="¿Terminar la oferta ahora?"
                    descripcion="El producto vuelve a su precio normal de inmediato. Puedes crear otra oferta cuando quieras."
                    textoConfirmar="Terminar oferta"
                    alConfirmar={terminar}
                  />
                )}
              </div>
            </div>
          )}

          {!propia && !editando && (
            <Boton variante="secundario" className="mt-4" onClick={() => setEditando(true)} disabled={bloqueada}>
              <Plus /> Poner en oferta
            </Boton>
          )}
          {bloqueada && !propia && (
            <p className="mt-2 flex items-start gap-2 text-sm text-aviso-700">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              Subiste el precio hace poco. Para que el descuento sea real, podrás ponerlo en oferta desde el{" "}
              {formatearDia(new Date(bloqueadaHasta!).toISOString())}.
            </p>
          )}

          {editando && (
            <form action={accion} className="mt-4 grid gap-4 border-y border-borde py-5" noValidate>
              <input type="hidden" name="producto_id" value={productoId} />
              {estado.error && <Alerta>{estado.error}</Alerta>}

              <fieldset>
                <legend className="mb-1.5 text-sm font-medium text-piedra-800">Tipo de descuento</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      ["porcentaje", "Porcentaje", "Por ejemplo, 20 % menos"],
                      ["precio", "Precio de oferta", "Por ejemplo, de S/ 65 a S/ 52"],
                    ] as const
                  ).map(([v, t, d]) => (
                    <label
                      key={v}
                      className="cursor-pointer rounded-xl border-2 border-borde p-3 has-[:checked]:border-lago-700 has-[:checked]:bg-lago-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lago-600"
                    >
                      <input
                        type="radio"
                        name="tipo"
                        value={v}
                        checked={tipo === v}
                        onChange={() => setTipo(v)}
                        className="sr-only"
                      />
                      <span className="block font-semibold">{t}</span>
                      <span className="block text-xs text-piedra-600">{d}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-3">
                <Campo
                  etiqueta={tipo === "porcentaje" ? "Descuento (%)" : "Precio de oferta (S/)"}
                  name="valor"
                  inputMode="decimal"
                  required
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  placeholder={tipo === "porcentaje" ? "20" : String(Math.round(precio * 0.8))}
                  error={estado.errores?.valor}
                />
                <Campo
                  etiqueta="Desde"
                  name="desde"
                  type="date"
                  min={hoy}
                  defaultValue={c?.desde ?? (propia && propia.estado !== "vencida" ? diaIso(propia.desde) : hoy)}
                  error={estado.errores?.desde}
                />
                <Campo
                  etiqueta="Hasta"
                  name="hasta"
                  type="date"
                  required
                  min={hoy}
                  max={sumarDias(hoy, 60)}
                  defaultValue={
                    c?.hasta ?? (propia && propia.estado !== "vencida" ? diaIso(propia.hasta) : sumarDias(hoy, 7))
                  }
                  error={estado.errores?.hasta}
                  ayuda="Máximo 60 días."
                />
              </div>

              <p aria-live="polite" className={cn("text-sm", vistaPrevia ? "text-piedra-800" : "text-piedra-600")}>
                {vistaPrevia ? (
                  <>
                    Los compradores verán <strong className="tabular-nums">{formatearPrecio(vistaPrevia.nuevo)}</strong>
                    , antes <s className="tabular-nums">{formatearPrecio(precio)}</s> (−{vistaPrevia.pct} %).
                  </>
                ) : (
                  <>Precio actual: {formatearPrecio(precio)}. Escribe el descuento para ver cómo quedará.</>
                )}
              </p>

              <ErroresFormulario estado={estado} />
              <div className="flex flex-wrap gap-2">
                <Boton type="submit" cargando={pendiente} textoCargando="Guardando…">
                  {propia && propia.estado !== "vencida" ? "Guardar cambios" : "Poner en oferta"}
                </Boton>
                <Boton variante="fantasma" onClick={() => setEditando(false)} disabled={pendiente}>
                  Cancelar
                </Boton>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
