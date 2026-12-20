import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Aviso al dueño de un contenido oculto o un comercio suspendido.
 * Explica qué pasó, por qué y qué puede hacer (recuperarse del error).
 */
export function AvisoModeracion({
  titulo,
  motivo,
  className,
  ayuda = "/ayuda#moderacion",
}: {
  titulo: string;
  motivo: string | null;
  className?: string;
  /** En un panel, su propia ayuda: no se saca al usuario de su entorno. */
  ayuda?: string;
}) {
  return (
    <div role="status" className={cn("flex gap-3 rounded-xl border border-aviso-100 bg-aviso-50 p-4 text-aviso-700", className)}>
      <ShieldAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="font-semibold">{titulo}</p>
        {motivo && <p className="mt-0.5 text-sm">Motivo: {motivo}</p>}
        <p className="mt-1 text-sm">
          Solo tú lo ves. Si crees que es un error,{" "}
          <Link href={ayuda} className="font-medium underline">
            cuéntanos desde Ayuda
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
