"use client";

import { useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, ShoppingBag, X } from "lucide-react";
import { BotonCambiarPerfil, type Entorno } from "./cambio-perfil";

export function BandaModoCliente({
  nombrePanel,
  entorno,
  comprador,
}: {
  nombrePanel: string;
  entorno: Entorno;
  comprador: boolean;
}) {
  const previa = useSearchParams().get("vista") === "previa";
  if (!previa && !comprador) return null;

  const boton =
    "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/25 disabled:opacity-60";

  return (
    <div role="region" aria-label="Perfil actual" className="tema-original bg-piedra-900 text-white">
      <div className="contenedor-ancho flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2 text-sm">
        {previa ? (
          <>
            <p className="flex items-center gap-2">
              <Eye aria-hidden className="size-4 shrink-0" />
              <span>
                <strong className="font-semibold">Vista previa:</strong> así ven esta página los compradores.
              </span>
            </p>
            <button type="button" onClick={() => window.close()} className={boton}>
              <X aria-hidden className="size-4" /> Cerrar vista previa
            </button>
          </>
        ) : (
          <>
            <p className="flex items-center gap-2">
              <ShoppingBag aria-hidden className="size-4 shrink-0" />
              <span>
                <strong className="font-semibold">Perfil de comprador.</strong>{" "}
                <span className="text-white/80">Lo que guardes, sigas o pidas aquí es de este perfil, no de {nombrePanel}.</span>
              </span>
            </p>
            <BotonCambiarPerfil perfil="panel" entorno={entorno} className={boton}>
              <ArrowLeft aria-hidden className="size-4" /> Volver a {nombrePanel}
            </BotonCambiarPerfil>
          </>
        )}
      </div>
    </div>
  );
}
