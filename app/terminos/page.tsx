import type { Metadata } from "next";
import { PaginaInfo } from "@/components/ui/pagina-info";

export const metadata: Metadata = { title: "Términos de uso" };

export default function Terminos() {
  return (
    <PaginaInfo titulo="Términos de uso" intro="Versión de prueba para el proyecto académico CercaPuno.">
      <h2>1. Qué es CercaPuno</h2>
      <p>Es una plataforma que reúne información publicada por comercios locales de Puno. No vende productos ni interviene en la compra.</p>
      <h2>2. Información de los comercios</h2>
      <p>Cada comercio es responsable del precio, la descripción y la disponibilidad que publica. Recomendamos confirmar antes de desplazarse.</p>
      <h2>3. Uso de la cuenta</h2>
      <ul>
        <li>Solo puedes modificar tus propios productos, comercios y solicitudes.</li>
        <li>No publiques contenido falso, ofensivo o que no esté relacionado con productos.</li>
      </ul>
    </PaginaInfo>
  );
}
