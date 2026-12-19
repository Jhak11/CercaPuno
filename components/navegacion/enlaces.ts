/**
 * Navegación global: refleja los 4 grupos de la Arquitectura de la Información
 * orientados a tareas (Buscar · Tiendas · Pedir · Cuenta).
 */
export const NAV_GLOBAL = [
  { href: "/buscar", etiqueta: "Buscar", icono: "search", coincide: ["/buscar", "/producto"] },
  { href: "/comercios", etiqueta: "Comercios", icono: "store", coincide: ["/comercios"] },
  { href: "/solicitudes", etiqueta: "Pedir un producto", corta: "Pedir", icono: "megaphone", coincide: ["/solicitudes"] },
] as const;

export const NAV_CUENTA = { href: "/cuenta/guardados", etiqueta: "Mi cuenta", corta: "Cuenta", icono: "user", coincide: ["/cuenta", "/ingresar", "/registro", "/negocios"] };

export function estaActivo(ruta: string, prefijos: readonly string[]) {
  return prefijos.some((p) => ruta === p || ruta.startsWith(`${p}/`));
}
