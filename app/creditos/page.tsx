import type { Metadata } from "next";
import { PaginaInfo } from "@/components/ui/pagina-info";
import datos from "@/public/productos/creditos.json";

export const metadata: Metadata = { title: "Créditos de imágenes" };

type Credito = { producto: string; titulo: string | null; autor: string; licencia: string | null; licencia_version?: string | null; licencia_url: string | null; fuente: string | null };


/** Atribución exigida por las licencias Creative Commons de las fotos de ejemplo. */
export default function Creditos() {
  const creditos = datos as Credito[];
  return (
    <PaginaInfo
      titulo="Créditos de imágenes"
      intro="Las fotos de los productos de ejemplo son referenciales: provienen de Wikimedia Commons y Openverse bajo licencias libres. Cada comercio real sube sus propias fotos."
    >
      <ul>
        {creditos.map((c) => (
          <li key={c.producto}>
            <strong>{c.producto}:</strong> {c.fuente ? <a href={c.fuente} target="_blank" rel="noopener noreferrer">{c.titulo ?? "foto"}</a> : c.titulo} — {c.autor}
            {c.licencia && (
              <>
                {" · "}
                {c.licencia_url ? (
                  <a href={c.licencia_url} target="_blank" rel="noopener noreferrer">
                    {c.licencia} {c.licencia_version ?? ""}
                  </a>
                ) : (
                  c.licencia
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </PaginaInfo>
  );
}
