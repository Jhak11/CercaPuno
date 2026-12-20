"use client";

import { useActionState, useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { eliminarOfertaAccion, guardarCampanaAccion, terminarOfertaAccion } from "@/app/acciones/ofertas";
import { Alerta } from "@/components/formularios/controles";
import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import { Boton } from "@/components/ui/boton";
import { Campo, clasesInput } from "@/components/ui/campo";
import { Confirmar } from "@/components/ui/confirmar";
import type { Oferta } from "@/lib/datos-ofertas";
import type { EstadoForm } from "@/lib/formularios";
import { cn, diaIso, hoyEnPuno } from "@/lib/utils";

const sumarDias = (iso: string, n: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

type CategoriaOpcion = { id: number; nombre: string; padre: string | null };

/** Crear o editar una campaña: un porcentaje para una categoría o para todo el comercio. */
export function FormularioCampana({
  categorias,
  campana,
  alTerminar,
}: {
  categorias: CategoriaOpcion[];
  campana?: Oferta;
  alTerminar: () => void;
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(async (prev, datos) => {
    const r = await guardarCampanaAccion(prev, datos);
    if (r.ok) {
      toast.success(campana ? "Campaña actualizada" : "Campaña creada", {
        description: "El descuento se aplica a los productos que alcanza durante las fechas elegidas.",
      });
      alTerminar();
    }
    return r;
  }, {});
  const c = estado.campos;
  const hoy = hoyEnPuno();
  const [alcance, setAlcance] = useState(c?.alcance ?? campana?.alcance ?? "comercio");
  const vigenteOProgramada = campana && campana.estado !== "vencida";

  return (
    <form action={accion} className="grid gap-4 border-y border-borde py-5" noValidate>
      {campana && <input type="hidden" name="id" value={campana.id} />}
      {estado.error && <Alerta>{estado.error}</Alerta>}
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <Campo
          etiqueta="Nombre de la campaña"
          name="titulo"
          required
          maxLength={60}
          placeholder="Ej.: Campaña de frío"
          defaultValue={c?.titulo ?? campana?.titulo ?? ""}
          error={estado.errores?.titulo}
          ayuda="Los compradores lo ven junto al precio."
        />
        <Campo
          etiqueta="Descuento (%)"
          name="valor"
          inputMode="decimal"
          required
          placeholder="10"
          defaultValue={c?.valor ?? (campana ? String(campana.valor) : "")}
          error={estado.errores?.valor}
        />
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-piedra-800">Se aplica a</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ["comercio", "Todo el comercio", "Todos tus productos con precio"],
              ["categoria", "Una categoría", "Solo los productos de esa categoría"],
            ] as const
          ).map(([v, t, d]) => (
            <label
              key={v}
              className="cursor-pointer rounded-xl border-2 border-borde p-3 has-[:checked]:border-lago-700 has-[:checked]:bg-lago-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lago-600"
            >
              <input
                type="radio"
                name="alcance"
                value={v}
                checked={alcance === v}
                onChange={() => setAlcance(v)}
                className="sr-only"
              />
              <span className="block font-semibold">{t}</span>
              <span className="block text-xs text-piedra-600">{d}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {alcance === "categoria" && (
        <div>
          <label htmlFor="campana-categoria" className="mb-1.5 block text-sm font-medium text-piedra-800">
            Categoría
          </label>
          <select
            id="campana-categoria"
            name="categoria_id"
            required
            defaultValue={c?.categoria_id ?? campana?.categoria_id ?? ""}
            aria-invalid={estado.errores?.categoria_id ? true : undefined}
            className={clasesInput(!!estado.errores?.categoria_id, "pr-8")}
          >
            <option value="">Elige una categoría</option>
            {categorias.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.padre ? `${cat.padre} › ${cat.nombre}` : `${cat.nombre} (toda la categoría)`}
              </option>
            ))}
          </select>
          {estado.errores?.categoria_id && (
            <p className="mt-1.5 text-sm font-medium text-error-700">{estado.errores.categoria_id}</p>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Desde"
          name="desde"
          type="date"
          min={hoy}
          defaultValue={c?.desde ?? (vigenteOProgramada ? diaIso(campana.desde) : hoy)}
          error={estado.errores?.desde}
        />
        <Campo
          etiqueta="Hasta"
          name="hasta"
          type="date"
          required
          min={hoy}
          max={sumarDias(hoy, 60)}
          defaultValue={c?.hasta ?? (vigenteOProgramada ? diaIso(campana.hasta) : sumarDias(hoy, 7))}
          error={estado.errores?.hasta}
          ayuda="Máximo 60 días."
        />
      </div>

      <ErroresFormulario estado={estado} />
      <div className="flex flex-wrap gap-2">
        <Boton type="submit" cargando={pendiente} textoCargando="Guardando…">
          {campana ? "Guardar cambios" : "Crear campaña"}
        </Boton>
        <Boton variante="fantasma" onClick={alTerminar} disabled={pendiente}>
          Cancelar
        </Boton>
      </div>
    </form>
  );
}

/** Botón "Nueva campaña" que despliega el formulario en su lugar (sin cambiar de página). */
export function NuevaCampana({ categorias }: { categorias: CategoriaOpcion[] }) {
  const [abierto, setAbierto] = useState(false);
  if (!abierto)
    return (
      <Boton onClick={() => setAbierto(true)}>
        <Plus /> Nueva campaña
      </Boton>
    );
  return (
    <div className="w-full">
      <FormularioCampana categorias={categorias} alTerminar={() => setAbierto(false)} />
    </div>
  );
}

/** Acciones de una oferta en la lista: editar (campañas), terminar o borrar del historial. */
export function AccionesOferta({ oferta, categorias }: { oferta: Oferta; categorias: CategoriaOpcion[] }) {
  const [editando, setEditando] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const campana = oferta.alcance !== "producto";

  const terminar = () =>
    iniciar(async () => {
      const r = await terminarOfertaAccion(oferta.id);
      if (r.ok) toast.success("Terminaste la oferta. Los precios vuelven a la normalidad.");
    });
  const borrar = () =>
    iniciar(async () => {
      const r = await eliminarOfertaAccion(oferta.id);
      if (r.ok) toast.success("Borraste la oferta del historial.");
    });

  return (
    <div className={cn(editando && "w-full")}>
      {editando ? (
        <FormularioCampana categorias={categorias} campana={oferta} alTerminar={() => setEditando(false)} />
      ) : (
        <div className="flex flex-wrap gap-2">
          {campana && (
            <Boton variante="secundario" tamano="sm" onClick={() => setEditando(true)} disabled={pendiente}>
              <Pencil /> {oferta.estado === "vencida" ? "Repetir" : "Editar"}
            </Boton>
          )}
          {oferta.estado === "vencida" ? (
            <Confirmar
              disparador={
                <Boton variante="fantasma" tamano="sm" cargando={pendiente}>
                  <Trash2 /> Borrar
                </Boton>
              }
              titulo="¿Borrar esta oferta del historial?"
              descripcion="Ya venció, así que no cambia ningún precio. Solo deja de aparecer en esta lista."
              textoConfirmar="Borrar"
              alConfirmar={borrar}
            />
          ) : (
            <Confirmar
              disparador={
                <Boton variante="fantasma" tamano="sm" cargando={pendiente}>
                  Terminar
                </Boton>
              }
              titulo="¿Terminar la oferta ahora?"
              descripcion="Los productos vuelven a su precio normal de inmediato."
              textoConfirmar="Terminar oferta"
              alConfirmar={terminar}
            />
          )}
        </div>
      )}
    </div>
  );
}
