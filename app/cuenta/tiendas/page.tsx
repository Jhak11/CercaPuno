import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Heart } from "lucide-react";
import { TarjetaMiTienda } from "@/components/tienda/tarjeta-mi-tienda";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { listarTiendasFavoritas } from "@/lib/datos-tiendas-favoritas";
import { exigirSesion } from "@/lib/sesion";
import { plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Mis tiendas" };

export default function PaginaMisTiendas() {
  return (
    <Suspense fallback={<div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <Esqueleto key={i} className="h-48" />)}</div>}>
      <Lista />
    </Suspense>
  );
}

async function Lista() {
  const sesion = await exigirSesion("/cuenta/tiendas");
  const tiendas = await listarTiendasFavoritas(sesion.id);

  if (tiendas.length === 0) {
    return (
      <EstadoVacio
        icono={<Heart />}
        titulo="Aún no tienes tiendas guardadas"
        acciones={<Link href="/tiendas" className={clasesBoton("primario", "lg")}>Explorar tiendas</Link>}
      >
        Toca <strong>♡ Agregar a Mis tiendas</strong> en una tienda de confianza para tenerla siempre a mano y enterarte de sus novedades.
      </EstadoVacio>
    );
  }

  const abiertas = tiendas.filter((t) => t.apertura?.abierta).length;
  return (
    <>
      <p className="mb-4 text-piedra-700">
        {plural(tiendas.length, "tienda guardada", "tiendas guardadas")}
        {abiertas > 0 && ` · ${plural(abiertas, "abierta ahora", "abiertas ahora")}`}. Las abiertas aparecen primero.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {tiendas.map((t) => (
          <TarjetaMiTienda key={t.id} tienda={t} />
        ))}
      </div>
    </>
  );
}
