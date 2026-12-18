"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Link2, X } from "lucide-react";
import { toast } from "sonner";
import { comparador, urlComparar, useComparador, type ItemComparar } from "@/lib/comparador";
import { clasesBoton } from "@/components/ui/boton";

/** Sin ?ids en la URL: usa la selección guardada en el navegador. */
export function RedirigirASeleccion() {
  const items = useComparador();
  const router = useRouter();
  useEffect(() => {
    if (items.length > 0) router.replace(urlComparar(items.map((i) => i.id)));
  }, [items, router]);
  return null;
}

/** Al abrir un enlace compartido, la bandeja adopta esos productos. */
export function SincronizarSeleccion({ items }: { items: ItemComparar[] }) {
  useEffect(() => {
    comparador.reemplazar(items);
  }, [items]);
  return null;
}

export function QuitarDeComparacion({ id, ids, nombre }: { id: string; ids: string[]; nombre: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        comparador.quitar(id);
        const resto = ids.filter((x) => x !== id);
        router.replace(resto.length ? urlComparar(resto) : "/comparar?vacio=1");
      }}
      className={clasesBoton("fantasma", "sm", "text-piedra-600")}
      aria-label={`Quitar ${nombre} de la comparación`}
    >
      <X /> Quitar
    </button>
  );
}

export function CopiarEnlace() {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      className={clasesBoton("secundario", "sm")}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2000);
        } catch {
          toast.error("No se pudo copiar el enlace.");
        }
      }}
    >
      {copiado ? <Check /> : <Link2 />}
      {copiado ? "Enlace copiado" : "Copiar enlace"}
    </button>
  );
}
