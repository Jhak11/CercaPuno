import Link from "next/link";
import { CircleCheck, Circle, ExternalLink } from "lucide-react";
import type { MiTienda } from "@/lib/datos-negocios";
import { cn } from "@/lib/utils";
import { urlPrevia } from "@/lib/modo";

const MIN_FOTOS = 5;

/** Pasos que hacen que un perfil se vea bien y genere confianza. */
export function pasosPerfil(t: MiTienda) {
  return [
    { hecho: !!t.portada_url, etiqueta: "Sube una foto del local", href: "/negocios/tienda#imagen" },
    { hecho: !!t.logo_url, etiqueta: "Agrega tu logo", href: "/negocios/tienda#imagen" },
    { hecho: t.turnos > 0, etiqueta: "Registra tu horario por días", href: "/negocios/tienda#horario" },
    { hecho: !!t.direccion, etiqueta: "Escribe tu dirección y una referencia", href: "/negocios/tienda#direccion" },
    { hecho: !!t.descripcion, etiqueta: "Cuenta qué vendes en la descripción", href: "/negocios/tienda#descripcion" },
    { hecho: t.productos_con_foto >= MIN_FOTOS, etiqueta: `Publica al menos ${MIN_FOTOS} productos con foto (${Math.min(t.productos_con_foto, MIN_FOTOS)}/${MIN_FOTOS})`, href: "/negocios/productos" },
  ];
}

/** Progreso del perfil con la lista de lo que falta: cada pendiente lleva a su campo. */
export function PerfilCompleto({ tienda, className }: { tienda: MiTienda; className?: string }) {
  const pasos = pasosPerfil(tienda);
  const hechos = pasos.filter((p) => p.hecho).length;
  const pct = Math.round((hechos / pasos.length) * 100);
  const completo = hechos === pasos.length;
  return (
    <section aria-labelledby="perfil-completo" className={cn("rounded-tarjeta border border-piedra-200 bg-white p-4 sm:p-5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="perfil-completo" className="font-sans text-base font-semibold">
          {completo ? "¡Tu perfil está completo!" : `Tu perfil está al ${pct} %`}
        </h2>
        <Link href={urlPrevia(`/comercios/${tienda.slug}`)} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-medium text-lago-700 hover:underline">
          Ver mi perfil público <ExternalLink aria-hidden className="size-3.5" />
          <span className="sr-only">(se abre en otra pestaña)</span>
        </Link>
      </div>
      <div role="progressbar" aria-labelledby="perfil-completo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="mt-3 h-2.5 overflow-hidden rounded-full bg-piedra-100">
        <div className={cn("h-full rounded-full transition-[width] motion-reduce:transition-none", completo ? "bg-exito-600" : "bg-lago-600")} style={{ width: `${pct}%` }} />
      </div>
      {!completo && (
        <>
          <p className="mt-3 text-sm text-piedra-700">Los perfiles completos se reconocen mejor y reciben más consultas. Te falta:</p>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {pasos.map((p) =>
              p.hecho ? (
                <li key={p.etiqueta} className="flex items-center gap-2 text-sm text-piedra-500 line-through decoration-piedra-300">
                  <CircleCheck aria-hidden className="size-4 shrink-0 text-exito-700" />
                  <span><span className="sr-only">Hecho: </span>{p.etiqueta}</span>
                </li>
              ) : (
                <li key={p.etiqueta}>
                  <Link href={p.href} className="flex min-h-9 items-center gap-2 text-sm font-medium text-lago-700 hover:underline">
                    <Circle aria-hidden className="size-4 shrink-0 text-piedra-400" />
                    <span><span className="sr-only">Pendiente: </span>{p.etiqueta}</span>
                  </Link>
                </li>
              ),
            )}
          </ul>
        </>
      )}
    </section>
  );
}
