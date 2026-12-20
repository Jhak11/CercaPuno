"use client";

import { useRef, useState } from "react";
import Form from "next/form";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { BadgePercent, LocateFixed, LoaderCircle, SlidersHorizontal, X } from "lucide-react";
import { urlBusqueda, type FiltrosBusqueda } from "@/lib/busqueda";
import type { CategoriaConHijas, Zona } from "@/lib/datos";
import { DISPONIBILIDAD, RADIOS_KM, type Disponibilidad } from "@/lib/taxonomia";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { cn } from "@/lib/utils";

type Props = {
  filtros: FiltrosBusqueda;
  categorias: CategoriaConHijas[];
  zonas: Zona[];
  total: number;
};

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-borde py-5 first:pt-0 last:border-0">
      <legend className="mb-3 font-sans text-sm font-semibold uppercase tracking-wide text-piedra-800">{titulo}</legend>
      {children}
    </fieldset>
  );
}

const radio =
  "size-4.5 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-piedra-400 bg-white checked:border-[5px] checked:border-lago-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lago-600";

function Opcion({
  name,
  value,
  defaultChecked,
  children,
}: {
  name: string;
  value: string;
  defaultChecked: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-[0.9375rem] text-piedra-800 hover:bg-piedra-100">
      <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className={radio} />
      <span className="flex-1">{children}</span>
    </label>
  );
}

/**
 * Filtros facetados. Es un formulario GET normal (funciona sin JavaScript);
 * con JavaScript se aplica en cuanto cambia una opción.
 */
function FormularioFiltros({
  filtros: f,
  categorias,
  zonas,
  total,
  enHoja = false,
  alEnviar,
}: Props & { enHoja?: boolean; alEnviar?: () => void }) {
  const form = useRef<HTMLFormElement>(null);
  const [ubicacion, setUbicacion] = useState<{
    lat: number;
    lng: number;
  } | null>(f.lat !== null && f.lng !== null ? { lat: f.lat, lng: f.lng } : null);
  const [estadoGeo, setEstadoGeo] = useState<"inactivo" | "buscando" | "error">("inactivo");
  const radioRef = useRef<HTMLInputElement>(null);

  const aplicar = () => {
    if (!enHoja) form.current?.requestSubmit();
  };

  function usarUbicacion() {
    if (!navigator.geolocation) {
      setEstadoGeo("error");
      return;
    }
    setEstadoGeo("buscando");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUbicacion({
          lat: +pos.coords.latitude.toFixed(5),
          lng: +pos.coords.longitude.toFixed(5),
        });
        setEstadoGeo("inactivo");
        // Espera a que se rendericen los campos ocultos
        requestAnimationFrame(() => {
          if (radioRef.current) radioRef.current.checked = true;
          aplicar();
        });
      },
      () => setEstadoGeo("error"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }

  const padreSeleccionado = categorias.find((c) => c.id === f.cat || c.hijas.some((h) => h.id === f.cat));

  return (
    <Form
      ref={form}
      action="/buscar"
      onChange={(e) => {
        // Los campos de precio se aplican con su botón, no en cada tecla
        if ((e.target as unknown as HTMLElement).dataset.diferido === undefined) aplicar();
      }}
      onSubmit={alEnviar}
    >
      {f.q && <input type="hidden" name="q" value={f.q} />}
      {f.orden !== "relevancia" && <input type="hidden" name="orden" value={f.orden} />}
      {f.vista === "mapa" && <input type="hidden" name="vista" value="mapa" />}

      <Grupo titulo="Disponibilidad">
        <Opcion name="disp" value="" defaultChecked={f.disp === null}>
          Todas
        </Opcion>
        {(Object.keys(DISPONIBILIDAD) as Disponibilidad[]).map((d) => (
          <Opcion key={d} name="disp" value={d} defaultChecked={f.disp === d}>
            {DISPONIBILIDAD[d].corta}
          </Opcion>
        ))}
      </Grupo>

      <Grupo titulo="Horario">
        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-piedra-100">
          <input
            type="checkbox"
            name="abierto"
            value="1"
            defaultChecked={f.abierto}
            className="size-4.5 accent-lago-700"
          />
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-full bg-exito-700" /> Abierto ahora
          </span>
        </label>
      </Grupo>

      <Grupo titulo="Ofertas">
        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-piedra-100">
          <input
            type="checkbox"
            name="oferta"
            value="1"
            defaultChecked={f.oferta}
            className="size-4.5 accent-lago-700"
          />
          <span className="flex items-center gap-1.5">
            <BadgePercent aria-hidden className="size-4 text-cielo-700" /> Solo productos en oferta
          </span>
        </label>
      </Grupo>

      <Grupo titulo="Categoría">
        <Opcion name="cat" value="" defaultChecked={f.cat === null}>
          Todas las categorías
        </Opcion>
        {categorias.map((c) => (
          <div key={c.id}>
            <Opcion name="cat" value={String(c.id)} defaultChecked={f.cat === c.id}>
              {c.nombre}
            </Opcion>
            {padreSeleccionado?.id === c.id && c.hijas.length > 0 && (
              <div className="ml-6 border-l border-borde pl-2">
                {c.hijas.map((h) => (
                  <Opcion key={h.id} name="cat" value={String(h.id)} defaultChecked={f.cat === h.id}>
                    {h.nombre}
                  </Opcion>
                ))}
              </div>
            )}
          </div>
        ))}
      </Grupo>

      <Grupo titulo="Ubicación">
        <label htmlFor={`zona-${enHoja}`} className="mb-1.5 block text-sm text-piedra-700">
          Zona de Puno
        </label>
        <select id={`zona-${enHoja}`} name="zona" defaultValue={f.zona ?? ""} className={clasesInput(false, "pr-8")}>
          <option value="">Todas las zonas</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nombre}
            </option>
          ))}
        </select>

        <div className="mt-4">
          {ubicacion ? (
            <>
              <input type="hidden" name="lat" value={ubicacion.lat} />
              <input type="hidden" name="lng" value={ubicacion.lng} />
              <p className="mb-1 text-sm text-piedra-700">Distancia desde tu ubicación</p>
              <Opcion name="radio" value="" defaultChecked={f.radio === null}>
                Cualquier distancia
              </Opcion>
              {RADIOS_KM.map((r, i) => (
                <label
                  key={r}
                  className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-[0.9375rem] hover:bg-piedra-100"
                >
                  <input
                    ref={i === RADIOS_KM.length - 1 ? radioRef : undefined}
                    type="radio"
                    name="radio"
                    value={r}
                    defaultChecked={f.radio === r}
                    className={radio}
                  />
                  Hasta {r} km
                </label>
              ))}
              <button
                type="button"
                className="mt-1 px-2 text-sm font-medium text-lago-700 hover:underline"
                onClick={() => {
                  setUbicacion(null);
                  requestAnimationFrame(aplicar);
                }}
              >
                Dejar de usar mi ubicación
              </button>
            </>
          ) : (
            <Boton
              variante="secundario"
              tamano="sm"
              className="w-full"
              onClick={usarUbicacion}
              disabled={estadoGeo === "buscando"}
            >
              {estadoGeo === "buscando" ? <LoaderCircle className="animate-spin" /> : <LocateFixed />}
              {estadoGeo === "buscando" ? "Obteniendo ubicación…" : "Buscar cerca de mí"}
            </Boton>
          )}
          <p aria-live="polite" className="mt-2 text-sm text-error-700">
            {estadoGeo === "error" &&
              "No pudimos obtener tu ubicación. Revisa el permiso del navegador o filtra por zona."}
          </p>
        </div>
      </Grupo>

      <Grupo titulo="Precio (S/)">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor={`min-${enHoja}`} className="mb-1 block text-sm text-piedra-700">
              Mínimo
            </label>
            <input
              id={`min-${enHoja}`}
              data-diferido
              name="min"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.5"
              defaultValue={f.min ?? ""}
              placeholder="0"
              className={clasesInput(false)}
            />
          </div>
          <span aria-hidden className="pb-3 text-piedra-500">
            –
          </span>
          <div className="flex-1">
            <label htmlFor={`max-${enHoja}`} className="mb-1 block text-sm text-piedra-700">
              Máximo
            </label>
            <input
              id={`max-${enHoja}`}
              data-diferido
              name="max"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.5"
              defaultValue={f.max ?? ""}
              placeholder="Sin tope"
              className={clasesInput(false)}
            />
          </div>
        </div>
        {!enHoja && (
          <Boton type="submit" variante="secundario" tamano="sm" className="mt-3 w-full">
            Aplicar precio
          </Boton>
        )}
      </Grupo>

      {enHoja ? (
        <div className="sticky bottom-0 -mx-5 border-t border-borde bg-white px-5 py-3">
          <Boton type="submit" variante="primario" tamano="lg" className="w-full">
            Ver resultados
          </Boton>
        </div>
      ) : (
        <noscript>
          <Boton type="submit" className="w-full">
            Aplicar filtros ({total})
          </Boton>
        </noscript>
      )}
    </Form>
  );
}

/** Filtros aplicados (sin contar el término buscado, que tiene su propio chip). */
function contarActivos(f: FiltrosBusqueda) {
  return [f.cat, f.disp, f.zona, f.min ?? f.max, f.abierto || null, f.oferta || null, f.lat].filter((v) => v !== null)
    .length;
}

/**
 * Escritorio: columna de filtros fija bajo el encabezado mientras se recorren los productos
 * (patrón de Mercari). Si los filtros no caben en la pantalla, la columna se desplaza por su cuenta,
 * sin mover la página. El encabezado publica su altura en --alto-cabecera.
 */
export function PanelFiltros(props: Props) {
  const llave = JSON.stringify(props.filtros);
  const f = props.filtros;
  const activos = contarActivos(f);
  return (
    <aside
      aria-labelledby="t-filtros"
      className="hidden lg:sticky lg:top-[calc(var(--alto-cabecera,4rem)_+_1.5rem)] lg:flex lg:max-h-[calc(100dvh_-_var(--alto-cabecera,4rem)_-_3rem)] lg:flex-col lg:self-start"
    >
      <div className="flex items-baseline justify-between gap-3 border-b border-borde pb-3">
        <h2 id="t-filtros" className="flex items-center gap-2 font-sans text-base font-semibold">
          <SlidersHorizontal aria-hidden className="size-4 text-piedra-600" /> Filtros
          {activos > 0 && (
            <span className="grid min-w-5 place-items-center rounded-full bg-lago-700 px-1.5 text-xs font-semibold text-white">
              <span className="sr-only">aplicados: </span>
              {activos}
            </span>
          )}
        </h2>
        {activos > 0 && (
          <Link href={urlBusqueda({ q: f.q, vista: f.vista })} className="text-sm font-medium text-lago-700 hover:underline">
            Limpiar
          </Link>
        )}
      </div>
      <div className="-mr-3 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-3 pt-5 [scrollbar-gutter:stable] [scrollbar-width:thin]">
        <FormularioFiltros key={llave} {...props} />
      </div>
    </aside>
  );
}

/** En móvil los filtros viven en una hoja inferior. */
export function BotonFiltrosMovil({ activos, ...props }: Props & { activos: number }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <Dialog.Root open={abierto} onOpenChange={setAbierto}>
      <Dialog.Trigger className={clasesBoton("secundario", "md", "lg:hidden")}>
        <SlidersHorizontal />
        Filtros
        {activos > 0 && (
          <span className="grid min-w-5 place-items-center rounded-full bg-lago-700 px-1.5 text-xs font-semibold text-white">
            {activos}
          </span>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 data-[state=open]:animate-in" />
        <Dialog.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-3xl bg-white shadow-elevada",
            "focus:outline-none",
          )}
        >
          <div className="flex items-center justify-between border-b border-borde px-5 py-4">
            <Dialog.Title className="font-display text-xl font-semibold">Filtros</Dialog.Title>
            <Dialog.Close
              className="grid size-10 place-items-center rounded-full hover:bg-piedra-100"
              aria-label="Cerrar filtros"
            >
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Ajusta los filtros y pulsa Ver resultados.</Dialog.Description>
          <div className="overflow-y-auto px-5 pt-5">
            <FormularioFiltros {...props} enHoja alEnviar={() => setAbierto(false)} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
