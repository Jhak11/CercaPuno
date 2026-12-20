import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bookmark } from "lucide-react";
import { BotonGuardar } from "@/components/producto/boton-guardar";
import { RejillaProductos, TarjetaProducto } from "@/components/producto/tarjeta-producto";
import { clasesBoton } from "@/components/ui/boton";
import { RejillaEsqueleto } from "@/components/ui/esqueletos";
import { EstadoVacio } from "@/components/ui/varios";
import { listarGuardados } from "@/lib/datos";
import { exigirSesion } from "@/lib/sesion";
import { plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Productos guardados" };

export default function PaginaGuardados() {
  return (
    <Suspense fallback={<RejillaEsqueleto n={4} />}>
      <Lista />
    </Suspense>
  );
}

async function Lista() {
  const sesion = await exigirSesion("/cuenta/guardados");
  const productos = await listarGuardados(sesion.id);

  if (productos.length === 0) {
    return (
      <EstadoVacio
        icono={<Bookmark />}
        titulo="Aún no guardaste productos"
        acciones={
          <Link href="/buscar" className={clasesBoton("primario", "lg")}>
            Buscar productos
          </Link>
        }
      >
        Toca <strong>Guardar</strong> en la ficha de un producto para retomarlo más adelante. Para recibir novedades de
        un comercio, síguelo.
      </EstadoVacio>
    );
  }

  return (
    <>
      <p className="mb-4 text-piedra-700">
        {plural(productos.length, "producto guardado", "productos guardados")}. Revisa si cambió su disponibilidad antes
        de ir. Los comercios que sigues están en «Comercios que sigo».
      </p>
      <RejillaProductos>
        {productos.map((p) => (
          <div key={p.id} className="relative">
            <TarjetaProducto producto={p} />
            <div className="absolute right-2 top-2 z-10">
              <BotonGuardar productoId={p.id} inicial conSesion soloIcono />
            </div>
          </div>
        ))}
      </RejillaProductos>
    </>
  );
}
