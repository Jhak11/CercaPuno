import Link from "next/link";
import { MapPinOff } from "lucide-react";
import { clasesBoton } from "@/components/ui/boton";
import { EstadoVacio } from "@/components/ui/varios";

export default function NoEncontrado() {
  return (
    <div className="contenedor py-16">
      <EstadoVacio
        icono={<MapPinOff />}
        titulo="No encontramos esta página"
        acciones={
          <>
            <Link href="/buscar" className={clasesBoton("primario", "lg")}>Buscar productos</Link>
            <Link href="/" className={clasesBoton("secundario", "lg")}>Ir al inicio</Link>
          </>
        }
      >
        Puede que el producto o el comercio ya no esté publicado, o que el enlace tenga un error.
      </EstadoVacio>
    </div>
  );
}
