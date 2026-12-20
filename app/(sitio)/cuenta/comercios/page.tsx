import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UserCheck } from "lucide-react";
import { TarjetaMiTienda } from "@/components/tienda/tarjeta-mi-tienda";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { listarTiendasFavoritas } from "@/lib/datos-tiendas-favoritas";
import { exigirSesion } from "@/lib/sesion";
import { plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Comercios que sigo" };

export default function PaginaMisTiendas() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <Esqueleto key={i} className="h-48" />
          ))}
        </div>
      }
    >
      <Lista />
    </Suspense>
  );
}

async function Lista() {
  const sesion = await exigirSesion("/cuenta/comercios");
  const tiendas = await listarTiendasFavoritas(sesion.id);

  if (tiendas.length === 0) {
    return (
      <EstadoVacio
        icono={<UserCheck />}
        titulo="Aún no sigues a ningún comercio"
        acciones={
          <Link href="/comercios" className={clasesBoton("primario", "lg")}>
            Explorar comercios
          </Link>
        }
      >
        Toca <strong>Seguir</strong> en un comercio de confianza para tenerlo a mano y recibir un aviso cuando publique
        productos nuevos o reponga stock.
      </EstadoVacio>
    );
  }

  const abiertas = tiendas.filter((t) => t.apertura?.abierta).length;
  return (
    <>
      <p className="mb-4 text-piedra-700">
        Sigues a {plural(tiendas.length, "comercio", "comercios")}
        {abiertas > 0 && ` · ${plural(abiertas, "abierto ahora", "abiertos ahora")}`}. Los abiertos aparecen primero. Te
        avisamos de sus novedades en Notificaciones.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {tiendas.map((t) => (
          <TarjetaMiTienda key={t.id} tienda={t} />
        ))}
      </div>
    </>
  );
}
