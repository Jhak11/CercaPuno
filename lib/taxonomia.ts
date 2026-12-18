/**
 * Vocabulario controlado (Arquitectura de la Información · taxonomía).
 * Toda la interfaz toma las etiquetas de aquí para que la misma cosa
 * se llame siempre igual.
 */

export type Disponibilidad = "disponible" | "por_confirmar" | "agotado";

export const DISPONIBILIDAD: Record<Disponibilidad, { etiqueta: string; corta: string; descripcion: string }> = {
  disponible: {
    etiqueta: "Disponible según comercio",
    corta: "Disponible",
    descripcion: "La tienda declaró que tiene este producto. Confirma antes de ir.",
  },
  por_confirmar: {
    etiqueta: "Por confirmar",
    corta: "Por confirmar",
    descripcion: "La tienda no ha confirmado la existencia. Consulta por WhatsApp.",
  },
  agotado: {
    etiqueta: "Agotado",
    corta: "Agotado",
    descripcion: "La tienda indicó que por ahora no tiene este producto.",
  },
};

export const ORDENES = {
  relevancia: "Más relevantes",
  recientes: "Actualizados recientemente",
  precio_asc: "Precio: menor a mayor",
  precio_desc: "Precio: mayor a menor",
  cercania: "Más cerca de mí",
} as const;
export type Orden = keyof typeof ORDENES;

export const RADIOS_KM = [1, 2, 5] as const;

/** Días tras los cuales avisamos que la información puede estar desactualizada. */
export const DIAS_FRESCURA = 15;

/** Máximo de productos publicados (activos) por tienda. También lo impone la BD (migración 0005). */
export const LIMITE_PRODUCTOS = 20;
export const POR_PAGINA_TIENDA = 8;
export const MENSAJE_LIMITE = `Llegaste al límite de ${LIMITE_PRODUCTOS} productos publicados. Oculta o elimina uno para publicar otro.`;

export const TERMINOS = {
  solicitud: "Solicitud",
  pedirProducto: "Pedir un producto",
  respuesta: "Respuesta",
  tienda: "Tienda",
  guardado: "Guardado",
  negocios: "CercaPuno Negocios",
} as const;
