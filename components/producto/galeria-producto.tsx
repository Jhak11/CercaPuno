"use client";

import Image from "next/image";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { ImagenProducto } from "./imagen-producto";
import { cn } from "@/lib/utils";

const local = (src: string) => src.startsWith("/api/imagenes/");

/**
 * Galería de la ficha: foto principal con miniaturas y vista ampliada.
 * Sin fotos, muestra el marcador de la categoría (igual que antes).
 */
export function GaleriaProducto({ fotos, alt, icono }: { fotos: string[]; alt: string; icono: string }) {
  const [actual, setActual] = useState(0);
  const [abierta, setAbierta] = useState(false);
  const marco = "aspect-square w-full rounded-3xl border border-borde sm:aspect-[4/3]";

  if (fotos.length === 0) return <ImagenProducto src={null} alt={alt} icono={icono} grande className={marco} />;

  const mover = (paso: number) => setActual((i) => (i + paso + fotos.length) % fotos.length);
  const varias = fotos.length > 1;

  return (
    <div>
      <Dialog.Root open={abierta} onOpenChange={setAbierta}>
        <Dialog.Trigger asChild>
          <button
            type="button"
            aria-label={`Ampliar foto ${actual + 1} de ${fotos.length}`}
            className={cn("group relative block cursor-zoom-in overflow-hidden bg-piedra-100", marco)}
          >
            <Image
              src={fotos[actual]}
              alt={alt}
              fill
              priority={actual === 0}
              unoptimized={local(fotos[actual])}
              sizes="(min-width: 1024px) 560px, 100vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-sm font-medium text-piedra-800 shadow-tarjeta">
              <Expand aria-hidden className="size-4" /> Ampliar
            </span>
          </button>
        </Dialog.Trigger>

        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-piedra-950/85" />
          <Dialog.Content
            className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 focus:outline-none"
            onKeyDown={(e) => {
              if (!varias) return;
              if (e.key === "ArrowRight") mover(1);
              if (e.key === "ArrowLeft") mover(-1);
            }}
          >
            <Dialog.Title className="sr-only">{alt}</Dialog.Title>
            <Dialog.Description className="sr-only">
              Foto {actual + 1} de {fotos.length}.{varias && " Usa las flechas para cambiar de foto."}
            </Dialog.Description>
            <div className="relative h-[80vh] w-full max-w-5xl">
              <Image
                src={fotos[actual]}
                alt={alt}
                fill
                unoptimized={local(fotos[actual])}
                sizes="100vw"
                className="object-contain"
              />
            </div>
            {varias && (
              <div className="mt-4 flex items-center gap-4 text-white">
                <button
                  type="button"
                  onClick={() => mover(-1)}
                  aria-label="Foto anterior"
                  className="grid size-11 place-items-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <ChevronLeft aria-hidden />
                </button>
                <span className="text-sm tabular-nums" aria-hidden>
                  {actual + 1} / {fotos.length}
                </span>
                <button
                  type="button"
                  onClick={() => mover(1)}
                  aria-label="Foto siguiente"
                  className="grid size-11 place-items-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <ChevronRight aria-hidden />
                </button>
              </div>
            )}
            <Dialog.Close
              aria-label="Cerrar"
              className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X aria-hidden />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {varias && (
        <ul className="mt-3 grid grid-cols-4 gap-2" aria-label="Fotos del producto">
          {fotos.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setActual(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-pressed={i === actual}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden rounded-xl border-2 bg-piedra-100 interactivo",
                  i === actual ? "border-lago-700" : "border-transparent opacity-80 hover:opacity-100",
                )}
              >
                <Image src={src} alt="" fill unoptimized={local(src)} sizes="120px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
