import Link from "next/link";
import { MapPin, Package, Sparkles } from "lucide-react";
import { BotonWhatsApp } from "@/components/producto/boton-whatsapp";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { clasesBoton } from "@/components/ui/boton";
import { Estrellas } from "@/components/valoraciones/estrellas";
import type { TiendaFavorita } from "@/lib/datos-tiendas-favoritas";
import { plural } from "@/lib/utils";
import { BotonMisTiendas } from "./boton-mis-tiendas";
import { EstadoApertura } from "./estado-apertura";
import { InterruptorAviso } from "./interruptor-aviso";

/** Tarjeta de /cuenta/comercios: todo lo necesario para volver a comprar sin buscar. */
export function TarjetaMiTienda({ tienda: t }: { tienda: TiendaFavorita }) {
  return (
    <article className="flex flex-col gap-3 rounded-tarjeta border border-piedra-200 bg-white p-4 shadow-tarjeta">
      <div className="flex gap-3">
        <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-adobe-50 text-adobe-700">
          <IconoCategoria nombre={t.rubro_icono} className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-sans text-base font-semibold leading-snug">
            <Link href={`/comercios/${t.slug}`} className="hover:text-lago-700 hover:underline">
              {t.nombre}
            </Link>
          </h3>
          <EstadoApertura estado={t.apertura} className="mt-0.5" />
        </div>
        <BotonMisTiendas tiendaId={t.id} nombre={t.nombre} inicial conSesion soloIcono />
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-piedra-700">
        {t.zona && (
          <li className="flex items-center gap-1">
            <MapPin aria-hidden className="size-3.5 text-piedra-500" /> {t.zona}
          </li>
        )}
        <li className="flex items-center gap-1">
          <Package aria-hidden className="size-3.5 text-piedra-500" /> {plural(t.productos_activos, "producto")}
        </li>
        <li>
          <Estrellas promedio={t.valoracion_promedio} total={t.valoraciones_total} />
        </li>
        {t.nuevos_semana > 0 && (
          <li className="flex items-center gap-1 font-medium text-adobe-700">
            <Sparkles aria-hidden className="size-3.5" />
            {plural(t.nuevos_semana, "producto nuevo", "productos nuevos")} esta semana
          </li>
        )}
      </ul>

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-piedra-100 pt-3">
        <BotonWhatsApp
          numero={t.whatsapp}
          destinatario={t.nombre}
          tienda={{ id: t.id, slug: t.slug }}
          mensaje={`Hola ${t.nombre}, les escribo desde CercaPuno. Quería consultar por un producto.`}
          etiqueta="Escribir"
          tamano="md"
        />
        <Link href={`/comercios/${t.slug}#catalogo`} className={clasesBoton("secundario", "md")}>
          Ver catálogo
        </Link>
        <InterruptorAviso tiendaId={t.id} nombre={t.nombre} inicial={t.notificar} />
      </div>
    </article>
  );
}
