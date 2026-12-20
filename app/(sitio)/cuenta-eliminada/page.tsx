import type { Metadata } from "next";
import Link from "next/link";
import { clasesBoton } from "@/components/ui/boton";
import { PaginaInfo } from "@/components/ui/pagina-info";

export const metadata: Metadata = { title: "Cuenta eliminada", robots: { index: false } };

export default function CuentaEliminada() {
  return (
    <PaginaInfo titulo="Eliminamos tu cuenta" intro="Borramos tus datos de CercaPuno y cerramos tu sesión.">
      <p>
        Ya no aparecen tus pedidos, productos guardados, comercios que seguías ni tus valoraciones. Si tenías un comercio,
        dejó de mostrarse junto con sus productos.
      </p>
      <p>Puedes seguir buscando productos sin cuenta, o crear una nueva cuando quieras.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/buscar" className={clasesBoton("primario", "lg")}>
          Buscar productos
        </Link>
        <Link href="/registro" className={clasesBoton("secundario", "lg")}>
          Crear una cuenta
        </Link>
      </div>
    </PaginaInfo>
  );
}
