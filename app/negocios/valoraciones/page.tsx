import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Lightbulb, MessageSquareText, Star } from "lucide-react";
import { TituloPanel, VacioPanel } from "@/components/panel/panel";
import { ResponderResena } from "@/components/negocios/responder-resena";
import { SinTienda } from "@/components/negocios/sin-tienda";
import { Esqueleto } from "@/components/ui/varios";
import { FilaEstrellas } from "@/components/valoraciones/estrellas";
import { ItemResena } from "@/components/valoraciones/lista-resenas";
import { miTienda } from "@/lib/datos-negocios";
import { resenasDeTienda } from "@/lib/datos-valoraciones";
import { exigirComerciante } from "@/lib/sesion";
import { cn, plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Valoraciones" };

export default function PaginaValoraciones({ searchParams }: PageProps<"/negocios/valoraciones">) {
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios · Compradores"
        titulo="Valoraciones"
        descripcion="Lo que opinan los compradores de tu comercio. Responder con amabilidad genera más confianza que una nota perfecta."
      />
      <Suspense
        fallback={
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Esqueleto key={i} className="h-28" />
            ))}
          </div>
        }
      >
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Contenido({ searchParams }: Pick<PageProps<"/negocios/valoraciones">, "searchParams">) {
  const sesion = await exigirComerciante("/negocios/valoraciones");
  const tienda = await miTienda(sesion.id);
  if (!tienda) return <SinTienda />;
  const sp = await searchParams;
  const [pendientes, todas] = await Promise.all([
    resenasDeTienda(tienda.id, { sinResponder: true, limite: 50, usuarioId: sesion.id }),
    resenasDeTienda(tienda.id, { limite: 50, usuarioId: sesion.id }),
  ]);
  // Por defecto, lo que requiere acción: las que esperan respuesta (si hay)
  const filtro =
    sp.ver === "todas" || (sp.ver !== "sin-responder" && pendientes.total === 0) ? "todas" : "sin-responder";
  const lista = filtro === "todas" ? todas : pendientes;

  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0">
        {/* Resumen en línea */}
        <dl className="mb-6 grid grid-cols-2 items-end gap-x-6 gap-y-4 border-y border-borde py-4 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <dt className="sr-only">Promedio</dt>
            <dd className="font-display text-4xl font-semibold leading-none">
              {tienda.valoracion_promedio?.toLocaleString("es-PE", { minimumFractionDigits: 1 }) ?? "—"}
            </dd>
            <dd className="mt-1.5">
              <FilaEstrellas valor={tienda.valoracion_promedio ?? 0} />
            </dd>
          </div>
          <div>
            <dt className="text-sm text-piedra-600">Valoraciones</dt>
            <dd className="text-lg font-semibold tabular-nums">{tienda.valoraciones_total}</dd>
          </div>
          <div>
            <dt className="text-sm text-piedra-600">Con comentario</dt>
            <dd className="text-lg font-semibold tabular-nums">{todas.total}</dd>
          </div>
          <div>
            <dt className="text-sm text-piedra-600">Sin responder</dt>
            <dd className={cn("text-lg font-semibold tabular-nums", pendientes.total > 0 && "text-aviso-700")}>
              {pendientes.total}
            </dd>
          </div>
        </dl>

        <nav aria-label="Filtrar reseñas" className="mb-2 flex gap-1 border-b border-borde">
          {(
            [
              ["sin-responder", `Sin responder (${pendientes.total})`],
              ["todas", `Todas (${todas.total})`],
            ] as const
          ).map(([v, etiqueta]) => (
            <Link
              key={v}
              href={`/negocios/valoraciones?ver=${v}`}
              aria-current={filtro === v ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-piedra-700 hover:text-piedra-900",
                filtro === v && "border-lago-700 text-lago-800",
              )}
            >
              {etiqueta}
            </Link>
          ))}
        </nav>

        {lista.resenas.length === 0 ? (
          filtro === "sin-responder" ? (
            <VacioPanel>Respondiste todas las reseñas con comentario. ¡Bien hecho!</VacioPanel>
          ) : (
            <VacioPanel tono="neutro" Icono={MessageSquareText}>
              Aún no tienes reseñas con comentario. Cuando un comprador comente, te avisaremos.
            </VacioPanel>
          )
        ) : (
          <ul className="divide-y divide-borde border-b border-borde animar-entrada">
            {lista.resenas.map((r) => (
              <li key={r.id}>
                <ItemResena
                  r={r}
                  tiendaNombre={tienda.nombre}
                  acciones={
                    <ResponderResena key={r.respuesta ?? ""} id={r.id} autor={r.autor} respuesta={r.respuesta} />
                  }
                />
              </li>
            ))}
          </ul>
        )}
        {tienda.valoraciones_total > todas.total && (
          <p className="mt-4 flex items-center gap-2 text-sm text-piedra-600">
            <Star aria-hidden className="size-4" />
            {plural(
              tienda.valoraciones_total - todas.total,
              "valoración solo tiene estrellas",
              "valoraciones solo tienen estrellas",
            )}{" "}
            (sin comentario que responder).
          </p>
        )}
      </div>

      <aside aria-labelledby="t-consejos" className="h-fit border-y border-borde py-4 xl:sticky xl:top-24">
        <h2 id="t-consejos" className="flex items-center gap-2 font-sans text-base font-semibold">
          <Lightbulb aria-hidden className="size-4.5 text-cielo-600" /> Cómo responder
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-piedra-700">
          <li>Agradece siempre, también las críticas.</li>
          <li>Responde con datos: horario, precio, si ya tienes stock.</li>
          <li>Si hubo un problema, explica qué cambiaste.</li>
          <li>No compartas datos personales del comprador ni discutas.</li>
          <li>Si un comentario es falso u ofensivo, repórtalo: lo revisa el equipo de CercaPuno.</li>
        </ul>
      </aside>
    </div>
  );
}
