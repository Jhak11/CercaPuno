import { Pestanas } from "@/components/admin/varios";

export function PestanasTaxonomia({ activa }: { activa: "categorias" | "zonas" }) {
  return (
    <Pestanas
      activa={`/admin/taxonomia/${activa}`}
      items={[
        { href: "/admin/taxonomia/categorias", etiqueta: "Categorías" },
        { href: "/admin/taxonomia/zonas", etiqueta: "Zonas de Puno" },
      ]}
    />
  );
}
