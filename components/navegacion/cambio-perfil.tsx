"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { usePathname, useSearchParams } from "next/navigation";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, LoaderCircle, ShieldCheck, ShoppingBag, Store, X } from "lucide-react";
import { cambiarModoAccion } from "@/app/acciones/auth";
import { PARAM_CAMBIO, type Perfil } from "@/lib/modo";
import { cn } from "@/lib/utils";

/**
 * Cambio de perfil, al estilo de las cuentas de TikTok o Instagram: una sola cuenta,
 * dos perfiles separados (comprador y Negocios/Admin). El cambio nunca es silencioso:
 * 1) una pantalla de transición dice a dónde se va y qué cambia;
 * 2) al llegar, un aviso confirma en qué perfil se está.
 */
export type Entorno = "negocios" | "admin";

const TEXTOS = {
  comprador: {
    Icono: ShoppingBag,
    yendo: "Cambiando a tu perfil de comprador",
    llegada: "Estás en tu perfil de comprador",
    detalle:
      "Buscas, guardas y pides como cualquier comprador de Puno. Tus guardados, pedidos y avisos de comprador son solo de este perfil.",
    fondo: "bg-tinta",
  },
  negocios: {
    Icono: Store,
    yendo: "Volviendo a CercaPuno Negocios",
    llegada: "Estás en CercaPuno Negocios",
    detalle: "Aquí gestionas tu comercio: productos, pedidos de tu rubro, reseñas y avisos del comercio.",
    fondo: "bg-cielo-800",
  },
  admin: {
    Icono: ShieldCheck,
    yendo: "Volviendo a CercaPuno Admin",
    llegada: "Estás en CercaPuno Admin",
    detalle: "Aquí moderas la plataforma: reportes, comercios, usuarios y avisos del equipo.",
    fondo: "bg-lago-800",
  },
} as const;

const clave = (perfil: Perfil, entorno: Entorno) => (perfil === "comprador" ? "comprador" : entorno);

/** Tiempo mínimo de la transición: lo justo para leer a dónde se va (no bloquea con movimiento reducido). */
const PAUSA_MS = 650;

export function useCambiarPerfil(entorno: Entorno) {
  const [pendiente, iniciar] = useTransition();
  const [destino, setDestino] = useState<Perfil | null>(null);

  function cambiar(perfil: Perfil, ruta?: string) {
    setDestino(perfil);
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    iniciar(async () => {
      await new Promise((r) => setTimeout(r, reducido ? 0 : PAUSA_MS));
      await cambiarModoAccion(perfil, ruta);
    });
  }

  const visible = destino !== null && pendiente;
  return { cambiar, pendiente, pantalla: visible ? <PantallaCambio texto={TEXTOS[clave(destino, entorno)]} /> : null };
}

function PantallaCambio({ texto }: { texto: (typeof TEXTOS)[keyof typeof TEXTOS] }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      role="status"
      aria-live="assertive"
      className={cn(
        "tema-original fixed inset-0 z-[100] grid place-items-center p-6 text-white",
        texto.fondo,
      )}
    >
      <div className="animar-entrada max-w-sm text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
          <texto.Icono aria-hidden className="size-8" />
        </span>
        <p className="mt-5 font-display text-2xl font-semibold">{texto.yendo}</p>
        <p className="mt-2 text-white/85">{texto.detalle}</p>
        <LoaderCircle aria-hidden className="mx-auto mt-6 size-6 animate-spin opacity-80 motion-reduce:animate-none" />
      </div>
    </div>,
    document.body,
  );
}

/** Botón suelto de cambio de perfil (perfil de la cuenta, banda del sitio, pedido…). */
export function BotonCambiarPerfil({
  perfil,
  entorno,
  ruta,
  className,
  children,
}: {
  perfil: Perfil;
  entorno: Entorno;
  ruta?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { cambiar, pendiente, pantalla } = useCambiarPerfil(entorno);
  return (
    <>
      <button
        type="button"
        disabled={pendiente}
        aria-busy={pendiente || undefined}
        onClick={() => cambiar(perfil, ruta)}
        className={className}
      >
        {children}
      </button>
      {pantalla}
    </>
  );
}

/**
 * "Tus perfiles" dentro de un menú Radix: los dos perfiles de la cuenta, el activo marcado.
 * Radix desmonta el contenido al elegir: el estado del cambio (useCambiarPerfil) vive en el menú padre.
 */
export function PerfilesEnMenu({
  activo,
  entorno,
  nombre,
  nombrePanel,
  claseItem,
  pendiente,
  onCambiar,
}: {
  activo: Perfil;
  entorno: Entorno;
  nombre: string;
  /** Nombre del comercio o "CercaPuno Admin". */
  nombrePanel: string;
  claseItem: string;
  pendiente: boolean;
  onCambiar: (perfil: Perfil) => void;
}) {
  const IconoPanel = entorno === "admin" ? ShieldCheck : Store;
  const filas: { perfil: Perfil; titulo: string; sub: string; icono: React.ReactNode }[] = [
    {
      perfil: "comprador",
      titulo: nombre,
      sub: "Perfil de comprador",
      icono: <span className="grid size-7 place-items-center rounded-full bg-cielo-100 text-xs font-semibold text-cielo-800">{nombre.trim().charAt(0).toUpperCase() || "?"}</span>,
    },
    {
      perfil: "panel",
      titulo: nombrePanel,
      sub: entorno === "admin" ? "Equipo de CercaPuno" : "CercaPuno Negocios",
      icono: (
        <span
          className={cn(
            "grid size-7 place-items-center rounded-full text-white",
            entorno === "admin" ? "bg-lago-700" : "bg-cielo-600",
          )}
        >
          <IconoPanel aria-hidden className="!size-3.5 !text-white" />
        </span>
      ),
    },
  ];

  return (
    <>
      <Menu.Label className="px-3 pb-1 pt-1.5 text-meta font-semibold uppercase text-piedra-500">Tus perfiles</Menu.Label>
      {filas.map((f) => {
        const es = f.perfil === activo;
        return (
          <Menu.Item
            key={f.perfil}
            className={cn(claseItem, es && "cursor-default")}
            disabled={pendiente}
            aria-current={es ? "true" : undefined}
            onSelect={(e) => {
              if (es) {
                e.preventDefault();
                return;
              }
              onCambiar(f.perfil);
            }}
          >
            {f.icono}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-piedra-900">{f.titulo}</span>
              <span className="block text-xs text-piedra-600">{es ? `${f.sub} · actual` : `Cambiar a ${f.sub.toLowerCase()}`}</span>
            </span>
            {es && <Check aria-hidden className="!text-lago-700" />}
          </Menu.Item>
        );
      })}
    </>
  );
}

/** Aviso de llegada tras cambiar de perfil (?cambio=comprador|panel). Se cierra solo y limpia la URL. */
export function AvisoCambioPerfil({ entorno }: { entorno?: Entorno }) {
  const sp = useSearchParams();
  const ruta = usePathname();
  const valor = sp.get(PARAM_CAMBIO);
  const [visible, setVisible] = useState<Perfil | null>(null);
  const [previo, setPrevio] = useState<string | null>(null);
  // Se deriva del parámetro durante el render (no en un efecto): el aviso aparece en el mismo pintado
  if (valor !== previo) {
    setPrevio(valor);
    if (valor === "comprador" || valor === "panel") setVisible(valor);
  }

  useEffect(() => {
    if (valor !== "comprador" && valor !== "panel") return;
    // Quita el parámetro sin recargar: si se comparte o recarga la página, el aviso no se repite
    const resto = new URLSearchParams(window.location.search);
    resto.delete(PARAM_CAMBIO);
    const q = resto.toString();
    window.history.replaceState(null, "", `${ruta}${q ? `?${q}` : ""}${window.location.hash}`);
  }, [valor, ruta]);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setVisible(null), 8000);
    return () => clearTimeout(t);
  }, [visible]);

  if (!visible) return null;
  const texto = TEXTOS[clave(visible, entorno ?? "negocios")];
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 top-20 z-50 mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-borde bg-white p-4 shadow-elevada animar-entrada"
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl text-white",
          visible === "comprador" ? "bg-tinta" : entorno === "admin" ? "bg-lago-700" : "bg-cielo-600",
        )}
      >
        <texto.Icono aria-hidden className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-piedra-900">{texto.llegada}</p>
        <p className="mt-0.5 text-sm text-piedra-700">{texto.detalle}</p>
      </div>
      <button
        type="button"
        onClick={() => setVisible(null)}
        className="grid size-9 shrink-0 place-items-center rounded-full text-piedra-600 hover:bg-piedra-100"
        aria-label="Cerrar aviso"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
