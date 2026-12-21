"use client";

import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import { useActionState, useTransition } from "react";
import { Save, Trash2 } from "lucide-react";
import { eliminarProductoAccion, guardarProductoAccion } from "@/app/acciones/negocios";
import { AreaTexto, Alerta, SelectCategoria, SubirImagen } from "@/components/formularios/controles";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { Confirmar } from "@/components/ui/confirmar";
import type { CategoriaConHijas } from "@/lib/datos";
import type { MiProducto } from "@/lib/datos-negocios";
import type { EstadoForm } from "@/lib/formularios";
import { DIAS_FRESCURA, DISPONIBILIDAD, DISPONIBILIDAD_ELEGIBLE, type Disponibilidad } from "@/lib/taxonomia";

/** Ayuda para el comerciante (las descripciones de DISPONIBILIDAD están escritas para el comprador). */
const AYUDA_DISP: Record<(typeof DISPONIBILIDAD_ELEGIBLE)[number], string> = {
  disponible: `Lo tienes para vender. Si pasan ${DIAS_FRESCURA} días sin revisarlo, el comprador lo verá «Por confirmar».`,
  agotado: "Por ahora no lo tienes. Sigue visible, al final de los resultados.",
};

export function FormularioProducto({
  producto,
  categorias,
  rubroId,
}: {
  producto: MiProducto | null;
  categorias: CategoriaConHijas[];
  rubroId: number | null;
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarProductoAccion, {});
  const [borrando, iniciar] = useTransition();
  const c = estado.campos;
  const disp = (c?.disponibilidad ?? producto?.disponibilidad ?? "disponible") as Disponibilidad;

  return (
    <form action={accion} className="grid gap-5" noValidate>
      {producto && <input type="hidden" name="id" value={producto.id} />}
      {estado.error && <Alerta>{estado.error}</Alerta>}

      <Campo
        etiqueta="Nombre del producto"
        name="nombre"
        required
        maxLength={120}
        placeholder="Ej.: Cargador rápido USB tipo C 25 W"
        defaultValue={c?.nombre ?? producto?.nombre}
        error={estado.errores?.nombre}
        ayuda="Usa el nombre con el que lo buscaría un cliente, con marca y medida si aplica."
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectCategoria
          categorias={categorias}
          defaultValue={c?.categoria_id ?? producto?.categoria_id ?? rubroId}
          error={estado.errores?.categoria_id}
        />
        <Campo
          etiqueta="Precio (S/)"
          name="precio"
          inputMode="decimal"
          placeholder="Vacío = precio a consultar"
          defaultValue={c?.precio ?? (producto?.precio != null ? String(producto.precio) : "")}
          error={estado.errores?.precio}
        />
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-piedra-800">Disponibilidad</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {DISPONIBILIDAD_ELEGIBLE.map((d) => (
            <label
              key={d}
              className="cursor-pointer rounded-xl border-2 border-borde p-3 has-[:checked]:border-lago-700 has-[:checked]:bg-lago-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lago-600"
            >
              <input type="radio" name="disponibilidad" value={d} defaultChecked={disp === d} className="sr-only" />
              <span className="block font-semibold">{DISPONIBILIDAD[d].corta}</span>
              <span className="block text-xs text-piedra-600">{AYUDA_DISP[d]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <AreaTexto
        etiqueta="Descripción (opcional)"
        name="descripcion"
        maxLength={1000}
        placeholder="Características, compatibilidad, garantía, tallas…"
        defaultValue={c?.descripcion ?? producto?.descripcion ?? ""}
        error={estado.errores?.descripcion}
      />
      <Campo
        etiqueta="Palabras clave (opcional)"
        name="etiquetas"
        placeholder="cargador, usb-c, samsung"
        defaultValue={c?.etiquetas ?? producto?.etiquetas.join(", ") ?? ""}
        ayuda="Separadas por comas. Otros nombres con los que la gente busca este producto."
        error={estado.errores?.etiquetas}
      />
      <SubirImagen
        etiqueta="Foto del producto"
        ayuda="Recomendada: los productos con foto reciben más consultas."
        actual={producto?.foto_url}
        error={estado.errores?.foto}
      />
      <fieldset>
        <legend className="text-sm font-medium text-piedra-800">Más fotos (opcional)</legend>
        <p className="mb-3 text-sm text-piedra-600">
          Hasta 3 vistas más: otro ángulo, la etiqueta o el empaque. Se muestran en la galería de la ficha.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <SubirImagen
              key={i}
              nombre={`foto_extra_${i}`}
              etiqueta={`Foto ${i + 2}`}
              ayuda="Opcional."
              actual={producto?.fotos_extra[i] ?? null}
              compacta
            />
          ))}
        </div>
      </fieldset>

      <ErroresFormulario estado={estado} />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borde pt-5">
        <Boton type="submit" tamano="lg" cargando={pendiente} textoCargando={producto ? "Guardando…" : "Publicando…"}>
          <Save />
          {producto ? "Guardar cambios" : "Publicar producto"}
        </Boton>
        {producto && (
          <Confirmar
            disparador={
              <Boton variante="fantasma" className="text-error-700 hover:bg-error-50" disabled={borrando}>
                <Trash2 /> Eliminar producto
              </Boton>
            }
            titulo="¿Eliminar este producto?"
            descripcion="Desaparecerá de las búsquedas y de los guardados de los compradores. Si solo no lo tienes por ahora, mejor márcalo como Agotado."
            textoConfirmar="Eliminar"
            alConfirmar={() => iniciar(() => eliminarProductoAccion(producto.id))}
          />
        )}
      </div>
    </form>
  );
}
