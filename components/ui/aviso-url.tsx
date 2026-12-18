import { CircleCheck } from "lucide-react";

/** Confirmación tras una acción que redirige (?aviso=clave). */
export function AvisoUrl({ aviso, mensajes }: { aviso: unknown; mensajes: Record<string, string> }) {
  const texto = typeof aviso === "string" ? mensajes[aviso] : undefined;
  if (!texto) return null;
  return (
    <p role="status" className="mb-5 flex items-center gap-2 rounded-xl bg-exito-50 p-3.5 text-sm font-medium text-exito-700">
      <CircleCheck aria-hidden className="size-4 shrink-0" /> {texto}
    </p>
  );
}
