"use client";

import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import { useActionState, useState, useTransition } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Merge, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  eliminarCategoriaAccion,
  eliminarZonaAccion,
  guardarCategoriaAccion,
  guardarZonaAccion,
} from "@/app/acciones/admin";
import { Alerta, SubirImagen } from "@/components/formularios/controles";
import { Boton } from "@/components/ui/boton";
import { Campo, clasesInput } from "@/components/ui/campo";
import { NOMBRES_ICONOS } from "@/components/ui/icono-categoria";
import type { CategoriaAdmin, ZonaAdmin } from "@/lib/datos-admin";
import type { EstadoForm } from "@/lib/formularios";

/** Sugiere el identificador a partir del nombre (el admin puede corregirlo). */
function slugDe(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function Modal({
  disparador,
  titulo,
  descripcion,
  abierto,
  setAbierto,
  children,
}: {
  disparador: React.ReactNode;
  titulo: string;
  descripcion?: string;
  abierto: boolean;
  setAbierto: (v: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={abierto} onOpenChange={setAbierto}>
      <Dialog.Trigger asChild>{disparador}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-elevada focus:outline-none">
          <Dialog.Title className="font-display text-xl font-semibold">{titulo}</Dialog.Title>
          <Dialog.Description className="mt-2 text-piedra-700">
            {descripcion ?? "Los cambios se ven al instante en filtros y formularios."}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ---------------------------------------------------------------- Categorías

export function EditorCategoria({ categoria, padres }: { categoria?: CategoriaAdmin; padres: CategoriaAdmin[] }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(async (prev, fd) => {
    const r = await guardarCategoriaAccion(prev, fd);
    if (r.ok) {
      toast.success(categoria ? "Categoría actualizada" : "Categoría creada");
      setAbierto(false);
    }
    return r;
  }, {});
  const [slug, setSlug] = useState(categoria?.slug ?? "");
  const [slugTocado, setSlugTocado] = useState(!!categoria);
  const c = estado.campos;
  const e = estado.errores ?? {};

  return (
    <Modal
      abierto={abierto}
      setAbierto={setAbierto}
      titulo={categoria ? `Editar «${categoria.nombre}»` : "Nueva categoría"}
      disparador={
        categoria ? (
          <Boton variante="fantasma" tamano="icono" aria-label={`Editar ${categoria.nombre}`}>
            <Pencil />
          </Boton>
        ) : (
          <Boton>
            <Plus /> Nueva categoría
          </Boton>
        )
      }
    >
      <form action={accion} className="mt-4 grid gap-4">
        {estado.error && <Alerta>{estado.error}</Alerta>}
        <input type="hidden" name="id" value={categoria?.id ?? ""} />
        <Campo
          etiqueta="Nombre"
          name="nombre"
          required
          maxLength={60}
          defaultValue={c?.nombre ?? categoria?.nombre}
          error={e.nombre}
          onChange={(ev) => !slugTocado && setSlug(slugDe(ev.target.value))}
        />
        <Campo
          etiqueta="Identificador (slug)"
          name="slug"
          required
          value={slug}
          onChange={(ev) => {
            setSlugTocado(true);
            setSlug(ev.target.value);
          }}
          ayuda="Aparece en las URL de búsqueda. Cambiarlo rompe enlaces compartidos."
          error={e.slug}
        />
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-piedra-800">Categoría padre</span>
          <select
            name="padre_id"
            defaultValue={c?.padre_id ?? categoria?.padre_id ?? ""}
            className={clasesInput(!!e.padre_id, "pr-8")}
          >
            <option value="">Ninguna (primer nivel)</option>
            {padres
              .filter((p) => p.id !== categoria?.id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
          </select>
          <span className="mt-1.5 block text-sm text-piedra-600">
            La taxonomía tiene 2 niveles: categoría y subcategoría.
          </span>
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-piedra-800">Ícono</span>
            <select
              name="icono"
              defaultValue={c?.icono ?? categoria?.icono ?? "package"}
              className={clasesInput(!!e.icono, "pr-8")}
            >
              {NOMBRES_ICONOS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <Campo
            etiqueta="Orden"
            name="orden"
            inputMode="numeric"
            defaultValue={c?.orden ?? String(categoria?.orden ?? 0)}
            error={e.orden}
          />
        </div>
        {!categoria?.padre_id && (
          <SubirImagen
            etiqueta="Imagen en el inicio"
            nombre="imagen"
            ancha
            actual={categoria?.imagen_url}
            error={e.imagen}
            ayuda="Se muestra en «Explora por categoría». Usa una foto horizontal y clara del tipo de producto. Sin foto se usa el ícono."
          />
        )}
        <ErroresFormulario estado={estado} />
        <div className="flex justify-end gap-3">
          <Dialog.Close asChild>
            <Boton variante="secundario">Cancelar</Boton>
          </Dialog.Close>
          <Boton type="submit" cargando={pendiente} textoCargando="Guardando…">
            Guardar
          </Boton>
        </div>
      </form>
    </Modal>
  );
}

/** Eliminar; si está en uso, obliga a elegir en cuál fusionarla (nada queda huérfano). */
function EliminarOFusionar({
  nombre,
  uso,
  destinos,
  bloqueo,
  ejecutar,
  etiquetaUso,
}: {
  nombre: string;
  uso: number;
  destinos: { id: number; nombre: string }[];
  bloqueo?: string;
  etiquetaUso: string;
  ejecutar: (destino: number | null) => Promise<{ ok: true; mensaje: string } | { ok: false; error: string }>;
}) {
  const [abierto, setAbierto] = useState(false);
  const [destino, setDestino] = useState("");
  const [error, setError] = useState<string>();
  const [pendiente, iniciar] = useTransition();
  const fusionar = uso > 0;

  return (
    <Modal
      abierto={abierto}
      setAbierto={(v) => {
        setAbierto(v);
        setError(undefined);
      }}
      titulo={fusionar ? `Fusionar «${nombre}»` : `¿Eliminar «${nombre}»?`}
      descripcion={
        bloqueo ??
        (fusionar
          ? `Tiene ${etiquetaUso}. Elige a dónde pasan; luego «${nombre}» se elimina. Queda registrado en la bitácora.`
          : "No tiene contenido asociado. Queda registrado en la bitácora.")
      }
      disparador={
        <Boton
          variante="fantasma"
          tamano="icono"
          aria-label={`${fusionar ? "Fusionar" : "Eliminar"} ${nombre}`}
          className="text-error-700"
        >
          {fusionar ? <Merge /> : <Trash2 />}
        </Boton>
      }
    >
      {!bloqueo && fusionar && (
        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-medium text-piedra-800">Fusionar en</span>
          <select value={destino} onChange={(e) => setDestino(e.target.value)} className={clasesInput(!!error, "pr-8")}>
            <option value="">Elige el destino</option>
            {destinos.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </select>
        </label>
      )}
      {error && (
        <div className="mt-4">
          <Alerta>{error}</Alerta>
        </div>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <Dialog.Close asChild>
          <Boton variante="secundario">{bloqueo ? "Entendido" : "Cancelar"}</Boton>
        </Dialog.Close>
        {!bloqueo && (
          <Boton
            variante="peligro"
            disabled={pendiente || (fusionar && !destino)}
            onClick={() =>
              iniciar(async () => {
                const r = await ejecutar(fusionar ? Number(destino) : null);
                if (!r.ok) return setError(r.error);
                toast.success(r.mensaje);
                setAbierto(false);
              })
            }
          >
            {pendiente ? "Aplicando…" : fusionar ? "Fusionar" : "Eliminar"}
          </Boton>
        )}
      </div>
    </Modal>
  );
}

export function EliminarCategoria({ categoria, todas }: { categoria: CategoriaAdmin; todas: CategoriaAdmin[] }) {
  const uso = categoria.productos + categoria.solicitudes + categoria.tiendas;
  const tieneHijas = todas.some((c) => c.padre_id === categoria.id);
  const partes = [
    categoria.productos && `${categoria.productos} productos`,
    categoria.solicitudes && `${categoria.solicitudes} solicitudes`,
    categoria.tiendas && `${categoria.tiendas} comercios`,
  ].filter(Boolean);
  return (
    <EliminarOFusionar
      nombre={categoria.nombre}
      uso={uso}
      etiquetaUso={partes.join(", ")}
      bloqueo={tieneHijas ? "Tiene subcategorías. Primero muévelas a otra categoría o elimínalas." : undefined}
      destinos={todas.filter((c) => c.id !== categoria.id)}
      ejecutar={(d) => eliminarCategoriaAccion(categoria.id, d)}
    />
  );
}

// ---------------------------------------------------------------- Zonas

export function EditorZona({ zona }: { zona?: ZonaAdmin }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(async (prev, fd) => {
    const r = await guardarZonaAccion(prev, fd);
    if (r.ok) {
      toast.success(zona ? "Zona actualizada" : "Zona creada");
      setAbierto(false);
    }
    return r;
  }, {});
  const [slug, setSlug] = useState(zona?.slug ?? "");
  const [slugTocado, setSlugTocado] = useState(!!zona);
  const c = estado.campos;
  const e = estado.errores ?? {};

  return (
    <Modal
      abierto={abierto}
      setAbierto={setAbierto}
      titulo={zona ? `Editar «${zona.nombre}»` : "Nueva zona"}
      descripcion="Usa el nombre con que la gente de Puno conoce el barrio. Las coordenadas centran el mapa cuando un comercio no marca su ubicación."
      disparador={
        zona ? (
          <Boton variante="fantasma" tamano="icono" aria-label={`Editar ${zona.nombre}`}>
            <Pencil />
          </Boton>
        ) : (
          <Boton>
            <Plus /> Nueva zona
          </Boton>
        )
      }
    >
      <form action={accion} className="mt-4 grid gap-4">
        {estado.error && <Alerta>{estado.error}</Alerta>}
        <input type="hidden" name="id" value={zona?.id ?? ""} />
        <Campo
          etiqueta="Nombre"
          name="nombre"
          required
          maxLength={60}
          defaultValue={c?.nombre ?? zona?.nombre}
          error={e.nombre}
          onChange={(ev) => !slugTocado && setSlug(slugDe(ev.target.value))}
        />
        <Campo
          etiqueta="Identificador (slug)"
          name="slug"
          required
          value={slug}
          onChange={(ev) => {
            setSlugTocado(true);
            setSlug(ev.target.value);
          }}
          error={e.slug}
        />
        <div className="grid grid-cols-2 gap-4">
          <Campo
            etiqueta="Latitud"
            name="lat"
            inputMode="decimal"
            placeholder="-15.8402"
            defaultValue={c?.lat ?? zona?.lat ?? ""}
            error={e.lat}
          />
          <Campo
            etiqueta="Longitud"
            name="lng"
            inputMode="decimal"
            placeholder="-70.0280"
            defaultValue={c?.lng ?? zona?.lng ?? ""}
            error={e.lng}
          />
        </div>
        <p className="-mt-2 text-sm text-piedra-600">
          Opcional. Cópialas desde OpenStreetMap (clic derecho → «Mostrar dirección»).
        </p>
        <ErroresFormulario estado={estado} />
        <div className="flex justify-end gap-3">
          <Dialog.Close asChild>
            <Boton variante="secundario">Cancelar</Boton>
          </Dialog.Close>
          <Boton type="submit" cargando={pendiente} textoCargando="Guardando…">
            Guardar
          </Boton>
        </div>
      </form>
    </Modal>
  );
}

export function EliminarZona({ zona, todas }: { zona: ZonaAdmin; todas: ZonaAdmin[] }) {
  const partes = [
    zona.tiendas && `${zona.tiendas} comercios`,
    zona.solicitudes && `${zona.solicitudes} solicitudes`,
  ].filter(Boolean);
  return (
    <EliminarOFusionar
      nombre={zona.nombre}
      uso={zona.tiendas + zona.solicitudes}
      etiquetaUso={partes.join(" y ")}
      destinos={todas.filter((z) => z.id !== zona.id)}
      ejecutar={(d) => eliminarZonaAccion(zona.id, d)}
    />
  );
}
