import {
  BookOpen,
  Car,
  HeartPulse,
  House,
  Package,
  PawPrint,
  Shirt,
  Smartphone,
  Store,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/** Íconos de la taxonomía de categorías (columna categorias.icono). */
const ICONOS: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  wrench: Wrench,
  house: House,
  shirt: Shirt,
  "heart-pulse": HeartPulse,
  "book-open": BookOpen,
  car: Car,
  "paw-print": PawPrint,
  package: Package,
  store: Store,
};

/** Íconos disponibles para elegir en CercaPuno Admin › Taxonomía. */
export const NOMBRES_ICONOS = Object.keys(ICONOS);

export function IconoCategoria({ nombre, className }: { nombre: string | null | undefined; className?: string }) {
  const Icono = ICONOS[nombre ?? ""] ?? Package;
  return <Icono aria-hidden className={className} />;
}
