import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink, Shapes, ShieldAlert } from "lucide-react";
import { BotonModerar } from "@/components/admin/acciones";
import {
  BarraFiltros,
  InsigniaEstado,
  InsigniaReportes,
  Pestanas,
  SelectFiltro,
  TituloAdmin,
  hrefCon,
  leerPagina,
  leerTexto,
} from "@/components/admin/varios";
import { Paginacion } from "@/components/ui/paginacion";
import { Tiempo } from "@/components/ui/tiempo";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { listarProductosAdmin, listarRespuestasAdmin, listarSolicitudesAdmin } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";
import { urlPrevia } from "@/lib/modo";

export const metadata: Metadata = { title: "Contenido · CercaPuno Admin" };

const APARTADOS = {
  productos: {
    etiqueta: "Productos",
    tipo: "producto",
    listar: listarProductosAdmin,
    buscar: "Producto o comercio",
  },
  solicitudes: {
    etiqueta: "Pedidos",
    tipo: "solicitud",
    listar: listarSolicitudesAdmin,
    buscar: "Solicitud o autor",
  },
  respuestas: {
    etiqueta: "Respuestas",
    tipo: "respuesta",
    listar: listarRespuestasAdmin,
    buscar: "Solicitud, comercio o mensaje",
  },
} as const;

export default function PaginaContenido(props: PageProps<"/admin/contenido/[tipo]">) {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Lista {...props} />
    </Suspense>
  );
}

async function Lista({ params, searchParams }: PageProps<"/admin/contenido/[tipo]">) {
  const [{ tipo: apartado }, sp] = await Promise.all([params, searchParams]);
  const s = await exigirAdmin(`/admin/contenido/${apartado}`);
  if (!(apartado in APARTADOS)) notFound();
  const conf = APARTADOS[apartado as keyof typeof APARTADOS];
  const base = `/admin/contenido/${apartado}`;
  const q = leerTexto(sp.q);
  const estadoTxt = leerTexto(sp.estado);
  const estado = estadoTxt === "visible" || estadoTxt === "oculto" ? estadoTxt : null;
  const pagina = leerPagina(sp.pagina);
  const r = await conf.listar(s.id, { q, estado, pagina });

  return (
    <>
      <TituloAdmin
        titulo="Contenido"
        descripcion="Oculta lo que incumple las normas. Nada se borra: puedes restaurarlo y su autor recibe un aviso con el motivo."
      />
      <Pestanas
        activa={base}
        items={Object.entries(APARTADOS).map(([k, v]) => ({
          href: `/admin/contenido/${k}`,
          etiqueta: v.etiqueta,
        }))}
      />
      <BarraFiltros accion={base} q={q} placeholder={conf.buscar} hayFiltros={!!(q || estado)}>
        <SelectFiltro
          name="estado"
          etiqueta="Estado"
          valor={estado}
          opciones={[
            ["visible", "Visible"],
            ["oculto", "Oculto"],
          ]}
        />
      </BarraFiltros>

      {r.filas.length === 0 ? (
        <EstadoVacio icono={<Shapes />} titulo="No hay resultados con esos filtros" />
      ) : (
        <ul className="divide-y divide-borde rounded-tarjeta border border-borde bg-white animar-entrada shadow-tarjeta overflow-hidden">
          {r.filas.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 p-4 sm:flex-nowrap interactivo hover:bg-piedra-50/70">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/reportes/${conf.tipo}/${c.id}`} className="font-semibold hover:underline">
                    {c.nombre}
                  </Link>
                  <Link
                    href={urlPrevia(c.enlace_publico)}
                    target="_blank"
                    aria-label={`Vista previa de ${c.nombre} en el sitio (se abre en otra pestaña)`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-lago-700 enlace"
                  >
                    Vista previa <ExternalLink aria-hidden className="size-3.5" />
                  </Link>
                  {c.oculto_en && <InsigniaEstado estado="oculto" />}
                  <InsigniaReportes n={c.reportes_pendientes} />
                </div>
                {c.detalle && <p className="line-clamp-2 text-sm text-piedra-700">{c.detalle}</p>}
                <p className="text-xs text-piedra-600">
                  {c.contexto && c.contexto_href && (
                    <Link href={c.contexto_href} className="text-lago-700 enlace">
                      {c.contexto}
                    </Link>
                  )}{" "}
                  · <Tiempo fecha={c.fecha} />
                </p>
                {c.oculto_motivo && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-error-700">
                    <ShieldAlert aria-hidden className="size-3.5" /> {c.oculto_motivo}
                  </p>
                )}
              </div>
              <BotonModerar tipo={conf.tipo} id={c.id} nombre={c.nombre} oculto={!!c.oculto_en} />
            </li>
          ))}
        </ul>
      )}
      <Paginacion pagina={pagina} paginas={r.paginas} href={(p) => hrefCon(base, { q, estado, pagina: p })} />
    </>
  );
}
