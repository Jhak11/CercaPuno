import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink, Flag, ScrollText, ShieldAlert } from "lucide-react";
import { BotonModerar } from "@/components/admin/acciones";
import { InsigniaEstado } from "@/components/admin/varios";
import { Tiempo } from "@/components/ui/tiempo";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";
import { obtenerTiendaAdmin, productosDeTiendaAdmin } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";
import { estaDesactualizado } from "@/lib/utils";
import { urlPrevia } from "@/lib/modo";

export const metadata: Metadata = { title: "Comercio · CercaPuno Admin" };

export default function PaginaTienda({ params }: PageProps<"/admin/tiendas/[id]">) {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Detalle params={params} />
    </Suspense>
  );
}

async function Detalle({ params }: { params: PageProps<"/admin/tiendas/[id]">["params"] }) {
  const { id } = await params;
  const s = await exigirAdmin(`/admin/tiendas/${id}`);
  const t = await obtenerTiendaAdmin(s.id, id);
  if (!t) notFound();
  const productos = await productosDeTiendaAdmin(s.id, t.id);

  return (
    <>
      <MigasDePan
        className="mb-4"
        migas={[
          { etiqueta: "Admin", href: "/admin" },
          { etiqueta: "Comercios", href: "/admin/tiendas" },
          { etiqueta: t.nombre },
        ]}
      />

      <section className="rounded-tarjeta border border-borde bg-white p-5 shadow-tarjeta">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-titulo font-semibold">{t.nombre}</h1>
              <InsigniaEstado estado={t.suspendida_en ? "suspendida" : "activa"} />
            </div>
            <p className="mt-1 text-piedra-700">
              {t.rubro ?? "Sin rubro"} · {t.zona ?? "Sin zona"} · Dueño:{" "}
              <Link href={`/admin/usuarios/${t.propietario}`} className="text-lago-700 enlace">
                {t.dueno}
              </Link>
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <Link
                href={urlPrevia(`/comercios/${t.slug}`)}
                target="_blank"
                className="inline-flex items-center gap-1 font-medium text-lago-700 enlace"
              >
                <ExternalLink aria-hidden className="size-4" /> Ver en el sitio
                <span className="sr-only"> (se abre en otra pestaña)</span>
              </Link>
              {t.reportes_pendientes > 0 && (
                <Link
                  href="/admin/reportes"
                  className="inline-flex items-center gap-1 font-medium text-aviso-700 hover:underline"
                >
                  <Flag aria-hidden className="size-4" /> {t.reportes_pendientes} reportes pendientes
                </Link>
              )}
              <Link
                href={`/admin/bitacora?objetivo=${t.id}`}
                className="inline-flex items-center gap-1 font-medium text-lago-700 enlace"
              >
                <ScrollText aria-hidden className="size-4" /> Bitácora
              </Link>
            </div>
          </div>
          <BotonModerar tipo="tienda" id={t.id} nombre={t.nombre} oculto={!!t.suspendida_en} tamano="md" />
        </div>
        {t.suspendida_en && (
          <p className="mt-4 flex gap-2 rounded-xl bg-error-50 p-3 text-sm text-error-700">
            <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              Suspendida <Tiempo fecha={t.suspendida_en} />. Motivo: {t.suspendida_motivo}. Ni el comercio ni su
              catálogo se ven en CercaPuno.
            </span>
          </p>
        )}
      </section>

      <dl className="mt-4 grid grid-cols-3 gap-3">
        {[
          ["Publicados", t.productos],
          ["Sin actualizar +15 días", t.desactualizados],
          ["Valoración", t.valoracion_promedio !== null ? `${t.valoracion_promedio} ★` : "—"],
        ].map(([e, v]) => (
          <div key={e} className="rounded-tarjeta border border-borde bg-white p-4 shadow-tarjeta">
            <dt className="text-sm text-piedra-700">{e}</dt>
            <dd className="text-2xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-6" aria-labelledby="t-prod">
        <h2 id="t-prod" className="mb-3 text-xl font-semibold">
          Catálogo
        </h2>
        <ul className="divide-y divide-borde rounded-tarjeta border border-borde bg-white animar-entrada shadow-tarjeta overflow-hidden">
          {productos.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4 interactivo hover:bg-piedra-50/70">
              <div className="min-w-0">
                <Link href={urlPrevia(`/producto/${p.id}`)} target="_blank" className="font-medium hover:underline">
                  {p.nombre}
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </Link>
                <p className="flex flex-wrap items-center gap-2 text-sm text-piedra-600">
                  {p.oculto_en ? (
                    <InsigniaEstado estado="oculto" />
                  ) : !p.activo ? (
                    <span>Oculto por el comercio</span>
                  ) : null}
                  <span className={estaDesactualizado(p.actualizado_en) ? "font-medium text-aviso-700" : undefined}>
                    Actualizado <Tiempo fecha={p.actualizado_en} />
                  </span>
                </p>
              </div>
              <BotonModerar tipo="producto" id={p.id} nombre={p.nombre} oculto={!!p.oculto_en} />
            </li>
          ))}
          {productos.length === 0 && <li className="p-4 text-piedra-700">Aún no publica productos.</li>}
        </ul>
      </section>
    </>
  );
}
