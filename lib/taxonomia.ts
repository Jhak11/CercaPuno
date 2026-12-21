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
    descripcion: "El comercio declaró que tiene este producto. Confirma antes de ir.",
  },
  por_confirmar: {
    etiqueta: "Por confirmar",
    corta: "Por confirmar",
    descripcion: "El comercio no actualiza este producto hace más de 15 días. Consulta por WhatsApp antes de ir.",
  },
  agotado: {
    etiqueta: "Agotado",
    corta: "Agotado",
    descripcion: "El comercio indicó que por ahora no tiene este producto.",
  },
};

/** Lo que el comerciante puede declarar. «Por confirmar» lo calcula el sistema (disponible + más de DIAS_FRESCURA días). */
export const DISPONIBILIDAD_ELEGIBLE = ["disponible", "agotado"] as const satisfies readonly Disponibilidad[];

export const ORDENES = {
  relevancia: "Más relevantes",
  recientes: "Actualizados recientemente",
  precio_asc: "Precio: menor a mayor",
  precio_desc: "Precio: mayor a menor",
  cercania: "Más cerca de mí",
  descuento: "Mayor descuento",
} as const;
export type Orden = keyof typeof ORDENES;

export const RADIOS_KM = [1, 2, 5] as const;

/** Días tras los cuales avisamos que la información puede estar desactualizada. */
export const DIAS_FRESCURA = 15;

/** Máximo de productos publicados (activos) por tienda. También lo impone la BD (migración 0005). */
export const LIMITE_PRODUCTOS = 20;
export const POR_PAGINA_TIENDA = 8;
/** Límites del plan «Básico» (la fuente de verdad es la tabla «planes»; esto es el valor por defecto). */
export const LIMITE_COMERCIOS = 2;
export const mensajeLimiteProductos = (max = LIMITE_PRODUCTOS, plan = "Básico") =>
  `Llegaste al límite de ${max} productos de tu plan ${plan}. Cuentan también los ocultos: elimina uno que ya no vendas para publicar otro.`;
export const mensajeLimiteComercios = (max = LIMITE_COMERCIOS, plan = "Básico") =>
  `Tu plan ${plan} permite hasta ${max} comercios por cuenta. Pronto habrá planes con más capacidad.`;
export const MENSAJE_LIMITE = mensajeLimiteProductos();

export const TERMINOS = {
  solicitud: "Pedido",
  pedirProducto: "Pedir un producto",
  respuesta: "Respuesta",
  tienda: "Comercio",
  guardado: "Guardado",
  negocios: "CercaPuno Negocios",
  admin: "CercaPuno Admin",
} as const;

// ---------------------------------------------------------------- Administración
// Términos oficiales: Ocultar/Restaurar (contenido), Suspender/Reactivar (cuentas y tiendas),
// Reporte. Evitar: borrar, eliminar, banear, bloquear, denuncia, queja, flag, backoffice.

export type RolCuenta = "consumidor" | "comerciante" | "administrador";

export const ROLES: Record<RolCuenta, string> = {
  consumidor: "Comprador",
  comerciante: "Comerciante",
  administrador: "Administrador",
};

export type TipoObjetivo = "producto" | "tienda" | "solicitud" | "respuesta" | "valoracion";

export const TIPOS_OBJETIVO: Record<TipoObjetivo, { etiqueta: string; plural: string }> = {
  producto: { etiqueta: "Producto", plural: "Productos" },
  tienda: { etiqueta: "Comercio", plural: "Comercios" },
  solicitud: { etiqueta: "Pedido", plural: "Pedidos" },
  respuesta: { etiqueta: "Respuesta", plural: "Respuestas" },
  valoracion: { etiqueta: "Reseña", plural: "Reseñas" },
};

export type MotivoReporte =
  "informacion_falsa" | "precio_enganoso" | "contenido_inapropiado" | "spam" | "posible_estafa" | "otro";

export const MOTIVOS_REPORTE: Record<MotivoReporte, { etiqueta: string; descripcion: string }> = {
  informacion_falsa: {
    etiqueta: "Información falsa o desactualizada",
    descripcion: "No coincide con lo que hay en el comercio.",
  },
  precio_enganoso: { etiqueta: "Precio engañoso", descripcion: "El precio publicado no es el que cobran." },
  contenido_inapropiado: { etiqueta: "Contenido inapropiado", descripcion: "Ofensivo, ilegal o que no corresponde." },
  spam: { etiqueta: "Spam o repetido", descripcion: "Publicado varias veces o sin relación con Puno." },
  posible_estafa: { etiqueta: "Posible estafa", descripcion: "Piden adelantos, datos personales o algo sospechoso." },
  otro: { etiqueta: "Otro motivo", descripcion: "Cuéntanos en el detalle." },
};

export type EstadoReporte = "pendiente" | "resuelto" | "descartado";

export const ESTADOS_REPORTE: Record<EstadoReporte, string> = {
  pendiente: "Pendiente",
  resuelto: "Resuelto",
  descartado: "Descartado",
};

/** Acciones de la bitácora de administración. */
export const ACCIONES_BITACORA: Record<string, string> = {
  ocultar: "Ocultó contenido",
  restaurar: "Restauró contenido",
  suspender_tienda: "Suspendió un comercio",
  reactivar_tienda: "Reactivó un comercio",
  suspender_usuario: "Suspendió una cuenta",
  reactivar_usuario: "Reactivó una cuenta",
  cambiar_rol: "Cambió un rol",
  abrir_comercio: "Abrió su comercio (el propio usuario)",
  eliminar_cuenta: "Eliminó su cuenta (el propio usuario)",
  eliminar_comercio: "Eliminó su comercio (el propio dueño)",
  descartar_reporte: "Descartó reportes",
  crear_categoria: "Creó una categoría",
  editar_categoria: "Editó una categoría",
  imagen_categoria: "Cambió la imagen de una categoría",
  quitar_imagen_categoria: "Quitó la imagen de una categoría",
  eliminar_categoria: "Eliminó una categoría",
  fusionar_categoria: "Fusionó una categoría",
  crear_zona: "Creó una zona",
  editar_zona: "Editó una zona",
  eliminar_zona: "Eliminó una zona",
  fusionar_zona: "Fusionó una zona",
};
