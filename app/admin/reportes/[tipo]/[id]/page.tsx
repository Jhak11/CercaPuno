import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink, Flag, ScrollText, ShieldAlert, UserRound } from "lucide-react";
import { BotonDescartar, BotonModerar } from "@/components/admin/acciones";
import { InsigniaEstado } from "@/components/admin/varios";
import { Tiempo } from "@/components/ui/tiempo";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";
import { obtenerObjetivo } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";
import { ESTADOS_REPORTE, MOTIVOS_REPORTE, TIPOS_OBJETIVO, type TipoObjetivo } from "@/lib/taxonomia";
import { cn } from "@/lib/utils";
import { urlPrevia } from "@/lib/modo";

export const metadata: Metadata = {
  title: "Revisar reporte · CercaPuno Admin",
};

export default function PaginaRevisar({ params }: PageProps<"/admin/reportes/[tipo]/[id]">) {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Revisar params={params} />
    </Suspense>
  );
}

async function Revisar({ params }: { params: PageProps<"/admin/reportes/[tipo]/[id]">["params"] }) {
  const { tipo, id } = await params;
  const s = await exigirAdmin(`/admin/reportes/${tipo}/${id}`);
  if (!(tipo in TIPOS_OBJETIVO)) notFound();
  const datos = await obtenerObjetivo(s.id, tipo as TipoObjetivo, id);
  if (!datos) notFound();
  const { objetivo: o, reportes } = datos;
  const t = tipo as TipoObjetivo;
  const pendientes = reportes.filter((r) => r.estado === "pendiente");
  const oculto = !!o.oculto_en;

  return (
    <>
      <MigasDePan
        className="mb-4"
        migas={[
          { etiqueta: "Admin", href: "/admin" },
          { etiqueta: "Reportes", href: "/admin/reportes" },
          { etiqueta: o.nombre },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <section className="rounded-tarjeta border border-borde bg-white p-5 shadow-tarjeta" aria-labelledby="t-obj">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-piedra-100 px-2 py-0.5 text-xs font-semibold text-piedra-700">
                {TIPOS_OBJETIVO[t].etiqueta}
              </span>
              <InsigniaEstado
                estado={oculto ? (t === "tienda" ? "suspendida" : "oculto") : t === "tienda" ? "activa" : "visible"}
              />
            </div>
            <h1 id="t-obj" className="mt-2 text-titulo font-semibold">
              {o.nombre}
            </h1>
            {o.extra && <p className="mt-1 font-medium text-piedra-800">{o.extra}</p>}
            {o.descripcion && <p className="mt-3 whitespace-pre-line text-piedra-700">{o.descripcion}</p>}
            <dl className="mt-4 grid gap-1 text-sm text-piedra-700">
              {o.tienda && (
                <div className="flex gap-1">
                  <dt className="font-medium">Comercio:</dt>
                  <dd>{o.tienda}</dd>
                </div>
              )}
              {o.dueno && (
                <div className="flex gap-1">
                  <dt className="font-medium">{t === "solicitud" ? "Autor:" : "Dueño:"}</dt>
                  <dd>
                    <Link href={`/admin/usuarios/${o.dueno_id}`} className="text-lago-700 enlace">
                      {o.dueno}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
            {oculto && o.oculto_motivo && (
              <p className="mt-4 flex gap-2 rounded-xl bg-error-50 p-3 text-sm text-error-700">
                <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span>
                  {t === "tienda" ? "Suspendida" : "Oculto"} <Tiempo fecha={o.oculto_en!} />. Motivo: {o.oculto_motivo}
                </span>
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {o.enlace_publico && (
                <Link
                  href={urlPrevia(o.enlace_publico)}
                  target="_blank"
                  className="inline-flex items-center gap-1 font-medium text-lago-700 enlace"
                >
                  <ExternalLink aria-hidden className="size-4" /> Vista previa en el sitio
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </Link>
              )}
              <Link
                href={`/admin/bitacora?objetivo=${o.id}`}
                className="inline-flex items-center gap-1 font-medium text-lago-700 enlace"
              >
                <ScrollText aria-hidden className="size-4" /> Acciones en bitácora
              </Link>
            </div>
          </section>

          <section className="mt-6" aria-labelledby="t-reps">
            <h2 id="t-reps" className="mb-3 text-xl font-semibold">
              Reportes ({reportes.length})
            </h2>
            <ul className="grid gap-3">
              {reportes.map((r) => (
                <li
                  key={r.id}
                  className={cn(
                    "rounded-tarjeta border bg-white p-4",
                    r.estado === "pendiente" ? "border-aviso-100" : "border-borde",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 font-semibold">
                      <Flag aria-hidden className="size-4 text-aviso-700" /> {MOTIVOS_REPORTE[r.motivo].etiqueta}
                    </p>
                    <span className="rounded-full bg-piedra-100 px-2.5 py-0.5 text-xs font-semibold text-piedra-700">
                      {ESTADOS_REPORTE[r.estado]}
                    </span>
                  </div>
                  {r.detalle && <p className="mt-2 text-piedra-800">«{r.detalle}»</p>}
                  <p className="mt-2 flex items-center gap-1 text-sm text-piedra-600">
                    <UserRound aria-hidden className="size-3.5" />
                    <Link href={`/admin/usuarios/${r.autor_id}`} className="hover:underline">
                      {r.autor}
                    </Link>{" "}
                    · <Tiempo fecha={r.creado_en} />
                  </p>
                  {r.resolucion && (
                    <p className="mt-2 text-sm text-piedra-700">
                      Resolución{r.resuelto_por ? ` de ${r.resuelto_por}` : ""}: {r.resolucion}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <div className="rounded-tarjeta border border-borde bg-white p-5 shadow-tarjeta">
            <h2 className="text-lg font-semibold">Decidir</h2>
            {pendientes.length === 0 ? (
              <p className="mt-2 text-sm text-piedra-700">No hay reportes pendientes sobre este contenido.</p>
            ) : (
              <p className="mt-2 text-sm text-piedra-700">
                {pendientes.length} pendiente
                {pendientes.length === 1 ? "" : "s"}. Al {t === "tienda" ? "suspender" : "ocultar"}, se resuelven todos
                y avisamos a quienes reportaron.
              </p>
            )}
            <div className="mt-4 grid gap-2 [&_button]:w-full">
              <BotonModerar tipo={t} id={o.id} nombre={o.nombre} oculto={oculto} tamano="md" />
              {pendientes.length > 0 && <BotonDescartar tipo={t} id={o.id} nombre={o.nombre} />}
              {o.dueno_id && (
                <Link
                  href={`/admin/usuarios/${o.dueno_id}`}
                  className="mt-1 text-center text-sm font-medium text-lago-700 enlace"
                >
                  ¿Es reincidente? Revisa la cuenta de {o.dueno}
                </Link>
              )}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
