import { clasesBoton } from "@/components/ui/boton";
import Form from "next/form";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, CircleCheck, EyeOff } from "lucide-react";
import { Pestanas, SelectFiltro, TituloAdmin, hrefCon, leerPagina, leerTexto } from "@/components/admin/varios";
import { Paginacion } from "@/components/ui/paginacion";
import { Tiempo } from "@/components/ui/tiempo";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { listarReportes } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";
import {
  ESTADOS_REPORTE,
  MOTIVOS_REPORTE,
  TIPOS_OBJETIVO,
  type EstadoReporte,
  type TipoObjetivo,
} from "@/lib/taxonomia";

export const metadata: Metadata = { title: "Reportes · CercaPuno Admin" };

export default function PaginaReportes({ searchParams }: PageProps<"/admin/reportes">) {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Bandeja searchParams={searchParams} />
    </Suspense>
  );
}

async function Bandeja({ searchParams }: { searchParams: PageProps<"/admin/reportes">["searchParams"] }) {
  const [s, sp] = await Promise.all([exigirAdmin("/admin/reportes"), searchParams]);
  const estadoTxt = leerTexto(sp.estado);
  const estado: EstadoReporte = estadoTxt && estadoTxt in ESTADOS_REPORTE ? (estadoTxt as EstadoReporte) : "pendiente";
  const tipoTxt = leerTexto(sp.tipo);
  const tipo = tipoTxt && tipoTxt in TIPOS_OBJETIVO ? (tipoTxt as TipoObjetivo) : null;
  const pagina = leerPagina(sp.pagina);
  const r = await listarReportes(s.id, { estado, tipo, pagina });

  return (
    <>
      <TituloAdmin
        titulo="Reportes"
        descripcion="Lo que los usuarios señalan. Agrupamos los reportes por contenido: primero lo más reportado y lo más antiguo."
      />
      <Pestanas
        activa={hrefCon("/admin/reportes", {
          estado: estado === "pendiente" ? undefined : estado,
        })}
        items={(Object.entries(ESTADOS_REPORTE) as [EstadoReporte, string][]).map(([v, e]) => ({
          href: hrefCon("/admin/reportes", {
            estado: v === "pendiente" ? undefined : v,
          }),
          etiqueta: e,
        }))}
      />
      <Form
        action="/admin/reportes"
        className="animar-entrada mb-5 flex flex-wrap items-end gap-3 rounded-tarjeta border border-borde bg-white p-3 shadow-tarjeta sm:p-4"
      >
        {estado !== "pendiente" && <input type="hidden" name="estado" value={estado} />}
        <SelectFiltro
          name="tipo"
          etiqueta="Tipo de contenido"
          valor={tipo}
          opciones={Object.entries(TIPOS_OBJETIVO).map(([v, t]) => [v, t.plural])}
        />
        <button type="submit" className={clasesBoton("primario")}>
          Aplicar
        </button>
      </Form>

      {r.filas.length === 0 ? (
        <EstadoVacio
          icono={<CircleCheck />}
          titulo={estado === "pendiente" ? "No hay reportes pendientes" : "Sin reportes en este estado"}
        >
          {estado === "pendiente"
            ? "Cuando alguien reporte un producto, comercio, pedido o respuesta aparecerá aquí."
            : undefined}
        </EstadoVacio>
      ) : (
        <ul className="grid gap-3">
          {r.filas.map((g) => (
            <li key={`${g.tipo}-${g.objetivo_id}`}>
              <Link
                href={`/admin/reportes/${g.tipo}/${g.objetivo_id}`}
                className="flex items-center gap-4 rounded-tarjeta border border-borde bg-white p-4 group interactivo hover:border-borde-fuerte hover:shadow-elevada"
              >
                <span
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-aviso-50 text-lg font-bold text-aviso-700"
                  aria-label={`${g.reportes} reportes`}
                >
                  {g.reportes}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-piedra-100 px-2 py-0.5 text-xs font-semibold text-piedra-700">
                      {TIPOS_OBJETIVO[g.tipo].etiqueta}
                    </span>
                    <span className="truncate font-semibold">{g.nombre ?? "Contenido eliminado"}</span>
                    {g.oculto && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-error-700">
                        <EyeOff aria-hidden className="size-3.5" /> {g.tipo === "tienda" ? "Suspendida" : "Oculto"}
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-sm text-piedra-600">
                    {g.motivos.map((m) => MOTIVOS_REPORTE[m].etiqueta).join(" · ")}
                  </span>
                  <span className="block text-xs text-piedra-500">
                    Primer reporte <Tiempo fecha={g.primero} />
                  </span>
                </span>
                <ArrowRight aria-hidden className="size-4 shrink-0 text-piedra-500" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Paginacion
        pagina={pagina}
        paginas={r.paginas}
        href={(p) =>
          hrefCon("/admin/reportes", {
            estado: estado === "pendiente" ? undefined : estado,
            tipo,
            pagina: p,
          })
        }
      />
    </>
  );
}
