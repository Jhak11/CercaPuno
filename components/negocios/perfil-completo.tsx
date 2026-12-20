import Link from "next/link";
import { ArrowRight, CircleCheck, Circle, ExternalLink } from "lucide-react";
import { AnilloProgreso } from "@/components/panel/panel";
import type { MiTienda } from "@/lib/datos-negocios";
import { cn } from "@/lib/utils";
import { urlPrevia } from "@/lib/modo";

const MIN_FOTOS = 5;

/** Pasos que hacen que un perfil se vea bien y genere confianza. */
export function pasosPerfil(t: MiTienda) {
  return [
    {
      hecho: !!t.portada_url,
      etiqueta: "Sube una foto del local",
      href: "/negocios/tienda#imagen",
    },
    {
      hecho: !!t.logo_url,
      etiqueta: "Agrega tu logo",
      href: "/negocios/tienda#imagen",
    },
    {
      hecho: t.turnos > 0,
      etiqueta: "Registra tu horario por días",
      href: "/negocios/tienda#horario",
    },
    {
      hecho: !!t.direccion,
      etiqueta: "Escribe tu dirección y una referencia",
      href: "/negocios/tienda#direccion",
    },
    {
      hecho: !!t.descripcion,
      etiqueta: "Cuenta qué vendes en la descripción",
      href: "/negocios/tienda#descripcion",
    },
    {
      hecho: t.productos_con_foto >= MIN_FOTOS,
      etiqueta: `Publica al menos ${MIN_FOTOS} productos con foto (${Math.min(t.productos_con_foto, MIN_FOTOS)}/${MIN_FOTOS})`,
      href: "/negocios/productos",
    },
  ];
}

/** Progreso del perfil: anillo que se llena y la lista de pasos; cada pendiente lleva a su campo. */
export function PerfilCompleto({ tienda, className }: { tienda: MiTienda; className?: string }) {
  const pasos = pasosPerfil(tienda);
  const hechos = pasos.filter((p) => p.hecho).length;
  const pct = Math.round((hechos / pasos.length) * 100);
  const completo = hechos === pasos.length;
  return (
    <section
      aria-labelledby="perfil-completo"
      className={cn("animar-entrada rounded-tarjeta border border-borde bg-white p-5 shadow-tarjeta sm:p-6", className)}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <AnilloProgreso pct={pct} tono={completo ? "exito" : "lago"} etiqueta={`Perfil completo al ${pct} %`} />
        <div className="min-w-0 flex-1">
          <h2 id="perfil-completo" className="font-sans text-lg font-semibold">
            {completo ? "¡Tu perfil está completo!" : "Completa tu perfil"}
          </h2>
          <p className="mt-0.5 text-sm text-piedra-600">
            {completo
              ? "Los compradores ven toda la información que necesitan para elegirte."
              : `Llevas ${hechos} de ${pasos.length} pasos. Los perfiles completos se reconocen mejor y reciben más consultas.`}
          </p>
          <Link
            href={urlPrevia(`/comercios/${tienda.slug}`)}
            target="_blank"
            className="enlace mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-lago-700"
          >
            Ver mi perfil público <ExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only">(se abre en otra pestaña)</span>
          </Link>
        </div>
      </div>
      {!completo && (
        <ul className="mt-5 grid gap-2 border-t border-borde pt-5 sm:grid-cols-2">
          {pasos.map((p) =>
            p.hecho ? (
              <li key={p.etiqueta} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-piedra-500">
                <CircleCheck aria-hidden className="size-4.5 shrink-0 text-exito-600" />
                <span className="line-through decoration-piedra-300">
                  <span className="sr-only">Hecho: </span>
                  {p.etiqueta}
                </span>
              </li>
            ) : (
              <li key={p.etiqueta}>
                <Link
                  href={p.href}
                  className="group flex min-h-10 items-center gap-2.5 rounded-xl border border-borde bg-piedra-50/60 px-3 py-2 text-sm font-medium text-piedra-800 interactivo hover:border-lago-300 hover:bg-lago-50 hover:text-lago-800"
                >
                  <Circle
                    aria-hidden
                    className="size-4.5 shrink-0 text-piedra-400 interactivo group-hover:text-lago-600"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="sr-only">Pendiente: </span>
                    {p.etiqueta}
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="size-4 shrink-0 text-piedra-400 interactivo group-hover:translate-x-0.5 group-hover:text-lago-700"
                  />
                </Link>
              </li>
            ),
          )}
        </ul>
      )}
    </section>
  );
}
