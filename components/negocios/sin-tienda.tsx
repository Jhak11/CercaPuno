import Link from "next/link";
import { Store } from "lucide-react";
import { clasesBoton } from "@/components/ui/boton";
import { EstadoVacio } from "@/components/ui/varios";

export function SinTienda() {
  return (
    <EstadoVacio
      icono={<Store />}
      titulo="Primero registra tu comercio"
      acciones={<Link href="/negocios/tienda" className={clasesBoton("primario", "lg")}>Registrar mi comercio</Link>}
    >
      Solo toma un minuto: nombre, rubro, zona y tu WhatsApp. Después podrás publicar productos y responder solicitudes.
    </EstadoVacio>
  );
}
