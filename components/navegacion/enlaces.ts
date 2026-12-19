/**
 * Navegación global: refleja los 4 grupos de la Arquitectura de la Información
 * orientados a tareas (Buscar · Comercios · Pedidos · Cuenta).
 */
export const NAV_GLOBAL = [
  { href: "/buscar", etiqueta: "Buscar", icono: "search", coincide: ["/buscar", "/producto"] },
  { href: "/comercios", etiqueta: "Comercios", icono: "store", coincide: ["/comercios"] },
  { href: "/pedidos", etiqueta: "Pedidos", corta: "Pedidos", icono: "megaphone", coincide: ["/pedidos"] },
] as const;

export const NAV_CUENTA = { href: "/cuenta/guardados", etiqueta: "Mi cuenta", corta: "Cuenta", icono: "user", coincide: ["/cuenta", "/ingresar", "/registro", "/negocios"] };

export function estaActivo(ruta: string, prefijos: readonly string[]) {
  return prefijos.some((p) => ruta === p || ruta.startsWith(`${p}/`));
}
