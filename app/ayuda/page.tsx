import type { Metadata } from "next";
import { PaginaInfo } from "@/components/ui/pagina-info";

export const metadata: Metadata = { title: "Preguntas frecuentes" };

const PREGUNTAS = [
  ["¿CercaPuno vende los productos?", "No. CercaPuno muestra lo que publican las tiendas de Puno. La compra la coordinas directamente con la tienda."],
  ["¿Puedo confiar en la disponibilidad?", "La disponibilidad la declara cada tienda. Por eso mostramos cuándo se actualizó y te recomendamos confirmar por WhatsApp antes de ir."],
  ["¿Necesito una cuenta para buscar?", "No. Solo la necesitas para guardar productos, publicar solicitudes o administrar una tienda."],
  ["¿Las tiendas ven mi número?", "No. Tú decides cuándo escribirles por WhatsApp. Tu celular del perfil no se muestra a nadie."],
  ["¿Cuánto cuesta publicar mi tienda?", "Durante esta etapa del proyecto es gratis."],
  ["¿Hacen delivery o pagos en línea?", "Todavía no. Por ahora CercaPuno se enfoca en ayudarte a encontrar el producto y contactar a la tienda."],
];

export default function Ayuda() {
  return (
    <PaginaInfo titulo="Preguntas frecuentes">
      <div className="space-y-3">
        {PREGUNTAS.map(([p, r]) => (
          <details key={p} className="group rounded-tarjeta border border-piedra-200 bg-white p-4 open:shadow-tarjeta">
            <summary className="cursor-pointer list-none font-semibold marker:hidden">
              <span className="mr-2 inline-block text-lago-700 transition group-open:rotate-90">›</span>
              {p}
            </summary>
            <p className="mt-2 pl-5 text-piedra-700">{r}</p>
          </details>
        ))}
      </div>
    </PaginaInfo>
  );
}
