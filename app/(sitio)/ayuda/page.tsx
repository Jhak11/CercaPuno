import type { Metadata } from "next";
import { PaginaInfo } from "@/components/ui/pagina-info";

export const metadata: Metadata = { title: "Preguntas frecuentes" };

const PREGUNTAS = [
  [
    "¿CercaPuno vende los productos?",
    "No. CercaPuno muestra lo que publican los comercios de Puno. La compra la coordinas directamente con el comercio.",
  ],
  [
    "¿Puedo confiar en la disponibilidad?",
    "La disponibilidad la declara cada comercio. Por eso mostramos cuándo se actualizó y te recomendamos confirmar por WhatsApp antes de ir.",
  ],
  [
    "¿Necesito una cuenta para buscar?",
    "No. Solo la necesitas para guardar productos, publicar pedidos o administrar un comercio.",
  ],
  [
    "¿Los comercios ven mi número?",
    "No. Tú decides cuándo escribirles por WhatsApp. Tu celular del perfil no se muestra a nadie.",
  ],
  ["¿Cuánto cuesta publicar mi comercio?", "Durante esta etapa del proyecto es gratis."],
  [
    "¿Hacen delivery o pagos en línea?",
    "Todavía no. Por ahora CercaPuno se enfoca en ayudarte a encontrar el producto y contactar al comercio.",
  ],
];

/** Moderación: a dónde llevan los avisos de "contenido oculto" y "reporte resuelto". */
const MODERACION = [
  [
    "¿Cómo reporto algo?",
    "En la ficha del producto, el perfil del comercio, un pedido o una respuesta, toca «Reportar» y elige el motivo. Necesitas haber ingresado. Quien publicó no ve tu nombre.",
  ],
  [
    "¿Qué pasa después de reportar?",
    "El equipo de CercaPuno lo revisa. Si incumple las normas lo ocultamos; si no, descartamos el reporte. En ambos casos te avisamos en Notificaciones.",
  ],
  [
    "Ocultaron mi producto, pedido o comercio. ¿Qué hago?",
    "En tu panel verás el aviso con el motivo. Nada se borra: si corriges la información o crees que fue un error, escríbenos a soporte@cercapuno.pe indicando el nombre del contenido y lo revisamos de nuevo.",
  ],
  [
    "Mi cuenta está suspendida",
    "Una cuenta se suspende solo por incumplir las normas de forma grave o repetida (por ejemplo, posibles estafas). Escríbenos a soporte@cercapuno.pe desde el correo de tu cuenta para apelar.",
  ],
];

function Preguntas({ lista }: { lista: string[][] }) {
  return (
    <div className="space-y-3">
      {lista.map(([p, r]) => (
        <details key={p} className="group rounded-tarjeta border border-borde bg-white p-4 open:shadow-tarjeta">
          <summary className="cursor-pointer list-none font-semibold marker:hidden">
            <span className="mr-2 inline-block text-lago-700 interactivo group-open:rotate-90">›</span>
            {p}
          </summary>
          <p className="mt-2 pl-5 text-piedra-700">{r}</p>
        </details>
      ))}
    </div>
  );
}

export default function Ayuda() {
  return (
    <PaginaInfo titulo="Preguntas frecuentes">
      <Preguntas lista={PREGUNTAS} />
      <h2 id="moderacion" className="mb-3 mt-10 scroll-mt-24 text-seccion font-semibold">
        Reportes y moderación
      </h2>
      <Preguntas lista={MODERACION} />
    </PaginaInfo>
  );
}
