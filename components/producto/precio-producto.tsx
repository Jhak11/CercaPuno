import { BadgePercent } from "lucide-react";
import { cn, formatearDia, formatearPrecio } from "@/lib/utils";

type Oferta = { precio_oferta: number | null; descuento: number | null; oferta_hasta: Date | null };

/** "−20 %": insignia de oferta con ícono + texto (nunca solo color). Tono cielo: realce, no acción. */
export function InsigniaOferta({ descuento, className }: { descuento: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-cielo-50 px-2 py-0.5 text-xs font-semibold text-cielo-800 ring-1 ring-inset ring-cielo-200",
        className,
      )}
    >
      <BadgePercent aria-hidden className="size-3.5" />
      <span>
        <span className="sr-only">Descuento de </span>−{descuento} %
      </span>
    </span>
  );
}

/**
 * Precio de un producto. Con oferta vigente: el precio nuevo manda, el anterior va tachado
 * (con "Antes" para lectores de pantalla) y la insignia dice cuánto se ahorra.
 */
export function PrecioProducto({
  precio,
  oferta,
  variante = "tarjeta",
  titulo,
  className,
}: {
  precio: number | null;
  oferta?: Oferta;
  variante?: "tarjeta" | "ficha" | "linea";
  /** Campaña del comercio de la que viene la oferta ("Campaña de frío") */
  titulo?: string | null;
  className?: string;
}) {
  const hay = oferta?.precio_oferta !== null && oferta?.precio_oferta !== undefined && precio !== null;
  const vigente = hay ? oferta!.precio_oferta! : precio;

  if (variante === "linea") {
    return (
      <span className={cn("tabular-nums", className)}>
        <span className="font-semibold">{formatearPrecio(vigente)}</span>
        {hay && (
          <>
            {" "}
            <s className="text-piedra-600">
              <span className="sr-only">antes </span>
              {formatearPrecio(precio)}
            </s>
          </>
        )}
      </span>
    );
  }

  if (variante === "ficha") {
    return (
      <div className={className}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-4xl font-bold tabular-nums tracking-tight text-piedra-900">
            {hay && <span className="sr-only">Precio de oferta: </span>}
            {formatearPrecio(vigente)}
          </span>
          {hay && <InsigniaOferta descuento={oferta!.descuento ?? 0} className="text-sm" />}
        </p>
        {hay && (
          <p className="mt-1.5 text-sm text-piedra-700">
            Antes <s className="tabular-nums">{formatearPrecio(precio)}</s>
            {oferta!.oferta_hasta && <> · Oferta hasta el {formatearDia(oferta!.oferta_hasta)}</>}
            {titulo && <> · {titulo}</>}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={cn("min-w-0", className)}>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className={cn(
            "font-bold tabular-nums",
            vigente === null ? "text-base text-piedra-700" : "text-xl tracking-tight text-piedra-900",
          )}
        >
          {hay && <span className="sr-only">Precio de oferta: </span>}
          {formatearPrecio(vigente)}
        </span>
        {hay && <InsigniaOferta descuento={oferta!.descuento ?? 0} />}
      </p>
      {hay && (
        <p className="text-sm tabular-nums text-piedra-600">
          <span className="sr-only">Antes: </span>
          <s>{formatearPrecio(precio)}</s>
        </p>
      )}
    </div>
  );
}
