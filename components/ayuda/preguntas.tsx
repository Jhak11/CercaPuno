/**
 * Preguntas frecuentes por entorno. Cada entorno muestra las suyas dentro de su propio marco
 * (sitio, Negocios o Admin), para que pedir ayuda no saque al usuario de donde está.
 */
export type Pregunta = readonly [pregunta: string, respuesta: string];

export const PREGUNTAS_COMPRADOR: Pregunta[] = [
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

export const PREGUNTAS_NEGOCIOS: Pregunta[] = [
  [
    "¿Cómo marco un producto como agotado?",
    "En «Mis productos», usa el control de disponibilidad de la tarjeta (Disponible o Agotado). El cambio se ve al instante en la búsqueda y queda registrada la fecha de actualización.",
  ],
  [
    "¿Por qué mi producto dice «sin actualizar»?",
    "Los compradores confían más en la información reciente. Si un producto disponible pasa 15 días sin cambios, los compradores lo ven «Por confirmar» y te lo recordamos en el Resumen. Pulsa «Sigue igual» o cambia su disponibilidad para que vuelva a mostrarse «Disponible».",
  ],
  [
    "¿Cómo respondo un pedido de un comprador?",
    "Entra a «Pedidos», abre el pedido y elige «Lo tengo» o «Puedo conseguirlo», con tu precio y un mensaje. El comprador recibe un aviso y puede escribirte por WhatsApp.",
  ],
  [
    "¿Cuántos productos puedo publicar?",
    "Depende de tu plan: en el plan Básico, hasta 20 productos publicados por comercio. Los ocultos no cuentan: puedes ocultar los de temporada y volver a mostrarlos después.",
  ],
  [
    "¿Puedo comprar con la misma cuenta?",
    "Sí. Tu cuenta tiene dos perfiles: Negocios y comprador. Cambia con «Cambiar a perfil de comprador» en el menú. Lo que guardes, sigas o pidas como comprador queda en ese perfil y no se mezcla con tu comercio.",
  ],
  [
    "¿Cómo veo mi comercio como lo ven los compradores?",
    "Usa «Ver la página de mi comercio» en el Resumen, o «Ver como comprador» al editar un producto. Se abre en otra pestaña, sin salir del panel ni cambiar de perfil.",
  ],
];

export const PREGUNTAS_ADMIN: Pregunta[] = [
  [
    "¿En qué orden atiendo los reportes?",
    "Primero los de posible estafa o contenido peligroso, luego los repetidos sobre un mismo contenido. El Resumen muestra los pendientes y la insignia del menú los cuenta.",
  ],
  [
    "¿Ocultar borra el contenido?",
    "No. Ocultar lo retira de la vista pública y avisa al dueño con el motivo. Puedes volver a mostrarlo cuando lo corrija. Todo queda en la Bitácora.",
  ],
  [
    "¿Cuándo suspendo una cuenta?",
    "Solo ante incumplimientos graves o repetidos. Escribe siempre el motivo: el usuario lo verá al intentar ingresar y lo usará para apelar.",
  ],
  [
    "¿Puedo usar CercaPuno como comprador?",
    "Sí, con «Cambiar a perfil de comprador». En ese perfil no moderas: para revisar algo que viste, vuelve a CercaPuno Admin.",
  ],
];

/** Moderación: a dónde llevan los avisos de "contenido oculto" y "reporte resuelto". */
export const PREGUNTAS_MODERACION: Pregunta[] = [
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

export function Preguntas({ lista }: { lista: Pregunta[] }) {
  return (
    <div className="border-t border-borde">
      {lista.map(([p, r]) => (
        <details key={p} className="group border-b border-borde py-4">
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

/** Contacto al final de la ayuda de los paneles. */
export function ContactoSoporte() {
  return (
    <p className="mt-10 rounded-xl border border-borde bg-white p-5 text-piedra-700">
      ¿No encontraste tu respuesta? Escríbenos a{" "}
      <a href="mailto:soporte@cercapuno.pe" className="font-medium text-lago-700 underline">
        soporte@cercapuno.pe
      </a>{" "}
      y te respondemos en horario de oficina.
    </p>
  );
}
