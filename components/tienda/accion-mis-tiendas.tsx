import { esTiendaFavorita } from "@/lib/datos-tiendas-favoritas";
import { esMiComercio } from "@/lib/datos-negocios";
import { obtenerSesion } from "@/lib/sesion";
import type { TamanoBoton } from "@/components/ui/boton";
import { BotonMisTiendas } from "./boton-mis-tiendas";

/** Lee la sesión y el estado inicial (va dentro de <Suspense>). No se muestra en el comercio propio. */
export async function AccionMisTiendas({
  tienda,
  tamano,
  soloIcono,
  className,
}: {
  tienda: { id: string; nombre: string };
  tamano?: TamanoBoton;
  soloIcono?: boolean;
  className?: string;
}) {
  const sesion = await obtenerSesion();
  const [favorita, propia] = await Promise.all([
    sesion ? esTiendaFavorita(sesion.id, tienda.id) : false,
    sesion?.rol === "comerciante" ? esMiComercio(sesion.id, tienda.id) : false,
  ]);
  if (propia) return null;
  return (
    <BotonMisTiendas
      tiendaId={tienda.id}
      nombre={tienda.nombre}
      inicial={favorita}
      conSesion={!!sesion}
      tamano={tamano}
      soloIcono={soloIcono}
      className={className}
    />
  );
}
