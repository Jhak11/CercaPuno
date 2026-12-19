import type { Metadata } from "next";
import { PaginaInfo } from "@/components/ui/pagina-info";

export const metadata: Metadata = { title: "Privacidad" };

export default function Privacidad() {
  return (
    <PaginaInfo titulo="Privacidad" intro="Qué datos guardamos y para qué.">
      <ul>
        <li><strong>Cuenta:</strong> nombre, correo y contraseña cifrada, para identificarte.</li>
        <li><strong>Celular del perfil (opcional):</strong> solo lo ves tú.</li>
        <li><strong>Ubicación:</strong> solo se usa en tu navegador para calcular distancias cuando tocas “Buscar cerca de mí”. No la guardamos.</li>
        <li><strong>Búsquedas recientes:</strong> se guardan solo en tu dispositivo.</li>
        <li><strong>Comercios:</strong> su nombre, dirección y WhatsApp son públicos porque sirven para que los compradores los contacten.</li>
      </ul>
    </PaginaInfo>
  );
}
