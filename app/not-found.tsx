import Link from "next/link";
import { MapPinOff } from "lucide-react";
import { clasesBoton } from "@/components/ui/boton";
import { EstadoVacio } from "@/components/ui/varios";
import { Logo } from "@/components/navegacion/encabezado";

export default function NoEncontrado() {
  return (
    <>
      <header className="border-b border-piedra-200 bg-white">
        <div className="contenedor flex h-16 items-center">
          <Logo />
        </div>
      </header>
      <main id="contenido" className="contenedor flex-1 py-16">
        <EstadoVacio
          icono={<MapPinOff />}
          titulo="No encontramos esta página"
          acciones={
            <>
              <Link href="/buscar" className={clasesBoton("primario", "lg")}>
                Buscar productos
              </Link>
              <Link href="/" className={clasesBoton("secundario", "lg")}>
                Ir al inicio
              </Link>
            </>
          }
        >
          Puede que el producto o el comercio ya no esté publicado, o que el
          enlace tenga un error.
        </EstadoVacio>
      </main>
    </>
  );
}
