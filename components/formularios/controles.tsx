"use client";

import { useId, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { clasesInput } from "@/components/ui/campo";
import type { CategoriaConHijas, Zona } from "@/lib/datos";
import { cn } from "@/lib/utils";

function Envoltura({
  id,
  etiqueta,
  ayuda,
  error,
  className,
  children,
}: {
  id: string;
  etiqueta: string;
  ayuda?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-piedra-800">
        {etiqueta}
      </label>
      {children}
      {ayuda && !error && (
        <p id={`${id}-ayuda`} className="mt-1.5 text-sm text-piedra-600">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-error-700">
          {error}
        </p>
      )}
    </div>
  );
}

const aria = (id: string, ayuda?: string, error?: string) => ({
  "aria-invalid": error ? true : undefined,
  "aria-describedby": cn(ayuda && `${id}-ayuda`, error && `${id}-error`) || undefined,
});

export function AreaTexto({
  etiqueta,
  ayuda,
  error,
  className,
  maxLength,
  defaultValue,
  ...props
}: React.ComponentProps<"textarea"> & {
  etiqueta: string;
  ayuda?: string;
  error?: string;
}) {
  const id = useId();
  const [n, setN] = useState(String(defaultValue ?? "").length);
  return (
    <Envoltura id={id} etiqueta={etiqueta} ayuda={ayuda} error={error} className={className}>
      <textarea
        id={id}
        rows={4}
        maxLength={maxLength}
        defaultValue={defaultValue}
        className={cn(clasesInput(!!error), "h-auto py-2.5 leading-relaxed")}
        {...aria(id, ayuda, error)}
        {...props}
        onChange={(e) => {
          setN(e.target.value.length);
          props.onChange?.(e);
        }}
      />
      {maxLength && (
        <p className="mt-1 text-right text-xs text-piedra-600" aria-hidden>
          {props.value !== undefined ? String(props.value).length : n}/{maxLength}
        </p>
      )}
    </Envoltura>
  );
}

export function SelectCategoria({
  categorias,
  name = "categoria_id",
  etiqueta = "Categoría",
  defaultValue,
  error,
  ayuda,
  opcional = false,
  soloPadres = false,
}: {
  categorias: CategoriaConHijas[];
  name?: string;
  etiqueta?: string;
  defaultValue?: string | number | null;
  error?: string;
  ayuda?: string;
  opcional?: boolean;
  soloPadres?: boolean;
}) {
  const id = useId();
  return (
    <Envoltura id={id} etiqueta={etiqueta} ayuda={ayuda} error={error}>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue ?? ""}
        className={clasesInput(!!error, "pr-8")}
        {...aria(id, ayuda, error)}
      >
        <option value="">{opcional ? "No estoy seguro" : "Elige una categoría"}</option>
        {soloPadres
          ? categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))
          : categorias.map((c) => (
              <optgroup key={c.id} label={c.nombre}>
                <option value={c.id}>{c.nombre} (general)</option>
                {c.hijas.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.nombre}
                  </option>
                ))}
              </optgroup>
            ))}
      </select>
    </Envoltura>
  );
}

export function SelectZona({
  zonas,
  name = "zona_id",
  etiqueta = "Zona",
  defaultValue,
  error,
  ayuda,
  textoVacio = "Cualquier zona de Puno",
}: {
  zonas: Zona[];
  name?: string;
  etiqueta?: string;
  defaultValue?: string | number | null;
  error?: string;
  ayuda?: string;
  textoVacio?: string;
}) {
  const id = useId();
  return (
    <Envoltura id={id} etiqueta={etiqueta} ayuda={ayuda} error={error}>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue ?? ""}
        className={clasesInput(!!error, "pr-8")}
        {...aria(id, ayuda, error)}
      >
        <option value="">{textoVacio}</option>
        {zonas.map((z) => (
          <option key={z.id} value={z.id}>
            {z.nombre}
          </option>
        ))}
      </select>
    </Envoltura>
  );
}

/** Reduce la foto en el navegador (máx. 1280 px, JPEG) para ahorrar datos móviles. */
async function comprimir(archivo: File): Promise<File> {
  if (!archivo.type.startsWith("image/") || archivo.type === "image/gif") return archivo;
  // createImageBitmap aplica la orientación EXIF, así la foto no queda girada al perder los metadatos.
  const bitmap = await createImageBitmap(archivo).catch(() => null);
  if (!bitmap) return archivo;
  const escala = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.82));
  // Siempre se usa la versión re-codificada, aunque pese algo más: el canvas descarta el EXIF (GPS, celular, fecha).
  // El servidor vuelve a limpiar por si el navegador no pudo procesarla.
  if (!blob) return archivo;
  return new File([blob], archivo.name.replace(/\.\w+$/, "") + ".jpg", {
    type: "image/jpeg",
  });
}

export function SubirImagen({
  etiqueta = "Foto",
  ayuda = "Opcional. JPG, PNG o WEBP.",
  actual,
  error,
  nombre = "foto",
  compacta = false,
  ancha = false,
}: {
  etiqueta?: string;
  ayuda?: string;
  actual?: string | null;
  error?: string;
  /** Nombre del campo de archivo; la marca para quitar la foto es `quitar_<nombre>` */
  nombre?: string;
  /** Casilla y acciones apiladas, para varias fotos en fila */
  compacta?: boolean;
  /** Vista previa horizontal (16:9), para portadas */
  ancha?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [vista, setVista] = useState<string | null>(actual ?? null);
  const [quitar, setQuitar] = useState(false);
  const [procesando, setProcesando] = useState(false);

  async function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setProcesando(true);
    const final = await comprimir(archivo);
    const dt = new DataTransfer();
    dt.items.add(final);
    e.target.files = dt.files;
    setVista(URL.createObjectURL(final));
    setQuitar(false);
    setProcesando(false);
  }

  function quitarFoto() {
    if (input.current) input.current.value = "";
    setVista(null);
    setQuitar(!!actual);
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-piedra-800">{etiqueta}</p>
      <input type="hidden" name={`quitar_${nombre}`} value={quitar ? "1" : ""} />
      <div className={cn("flex gap-4", compacta ? "flex-col items-start gap-2" : "items-center")}>
        <label
          htmlFor={id}
          className={cn(
            "relative grid shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl border-2 border-dashed bg-piedra-50 text-piedra-600 interactivo hover:border-lago-400 hover:bg-lago-50",
            "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-lago-600",
            ancha ? "aspect-video w-56 sm:w-64" : "size-28",
            error ? "border-error-600" : "border-borde-fuerte",
          )}
        >
          {vista ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={vista} alt="Vista previa de la foto" className="absolute inset-0 h-full w-full object-cover" />
          ) : procesando ? (
            <LoaderCircle className="size-6 animate-spin" />
          ) : (
            <span className="flex flex-col items-center gap-1 text-xs font-medium">
              <ImagePlus className="size-6" /> Añadir foto
            </span>
          )}
          <input
            ref={input}
            id={id}
            type="file"
            name={nombre}
            accept="image/jpeg,image/png,image/webp"
            onChange={alElegir}
            className="sr-only"
            aria-describedby={`${id}-ayuda`}
          />
        </label>
        <div className="space-y-2 text-sm">
          <p id={`${id}-ayuda`} className="text-piedra-600">
            {ayuda}
          </p>
          {vista && (
            <div className="flex gap-3">
              <label htmlFor={id} className="cursor-pointer font-medium text-lago-700 hover:underline">
                Cambiar
              </label>
              <button
                type="button"
                onClick={quitarFoto}
                className="inline-flex items-center gap-1 font-medium text-error-700 hover:underline"
              >
                <Trash2 className="size-3.5" /> Quitar
              </button>
            </div>
          )}
        </div>
      </div>
      {error && <p className="mt-1.5 text-sm font-medium text-error-700">{error}</p>}
    </div>
  );
}

export function Alerta({
  tipo = "error",
  children,
}: {
  tipo?: "error" | "exito" | "aviso";
  children: React.ReactNode;
}) {
  const clases = {
    error: "bg-error-50 text-error-700",
    exito: "bg-exito-50 text-exito-700",
    aviso: "bg-aviso-50 text-aviso-700",
  }[tipo];
  return (
    <div role={tipo === "error" ? "alert" : "status"} className={cn("rounded-xl p-3.5 text-sm font-medium", clases)}>
      {children}
    </div>
  );
}
