import { clasesBoton } from "@/components/ui/boton";
import Form from "next/form";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ScrollText, X } from "lucide-react";
import { SelectFiltro, TituloAdmin, hrefCon, leerPagina, leerTexto } from "@/components/admin/varios";
import { Paginacion } from "@/components/ui/paginacion";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { listarBitacora, type EntradaBitacora } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";
import { ACCIONES_BITACORA, ROLES, type RolCuenta } from "@/lib/taxonomia";
import { fechaLarga } from "@/lib/utils";

export const metadata: Metadata = { title: "Bitácora · CercaPuno Admin" };

/** Enlace al objeto afectado dentro del panel (si sigue existiendo). */
function enlace(b: EntradaBitacora) {
  if (!b.objetivo_id) return null;
  switch (b.objetivo_tipo) {
    case "usuario":
      return `/admin/usuarios/${b.objetivo_id}`;
    case "tienda":
      return `/admin/tiendas/${b.objetivo_id}`;
    case "producto":
    case "solicitud":
    case "respuesta":
    case "valoracion":
      return `/admin/reportes/${b.objetivo_tipo}/${b.objetivo_id}`;
    case "categoria":
      return "/admin/taxonomia/categorias";
    case "zona":
      return "/admin/taxonomia/zonas";
    default:
      return null;
  }
}

function detalle(b: EntradaBitacora) {
  const d = b.detalle as Record<string, string | number | null>;
  if (b.accion === "cambiar_rol")
    return `${ROLES[d.antes as RolCuenta] ?? d.antes} → ${ROLES[d.despues as RolCuenta] ?? d.despues}`;
  if (b.accion.startsWith("fusionar")) return `Fusionada en «${d.destino}» (${d.reasignados} reasignados)`;
  if (b.accion === "descartar_reporte") return `${d.reportes} reporte(s)`;
  return null;
}

export default function PaginaBitacora({ searchParams }: PageProps<"/admin/bitacora">) {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Lista searchParams={searchParams} />
    </Suspense>
  );
}

async function Lista({ searchParams }: { searchParams: PageProps<"/admin/bitacora">["searchParams"] }) {
  const [s, sp] = await Promise.all([exigirAdmin("/admin/bitacora"), searchParams]);
  const accionTxt = leerTexto(sp.accion);
  const accion = accionTxt && accionTxt in ACCIONES_BITACORA ? accionTxt : null;
  const objetivo = leerTexto(sp.objetivo) ?? null;
  const pagina = leerPagina(sp.pagina);
  const r = await listarBitacora(s.id, { accion, objetivo, pagina });

  return (
    <>
      <TituloAdmin
        titulo="Bitácora"
        descripcion="Registro de cada acción del equipo de administración: quién, qué, sobre qué y por qué. No se puede editar ni borrar."
      />
      <Form
        action="/admin/bitacora"
        className="animar-entrada mb-6 flex flex-wrap items-end gap-3 border-b border-borde pb-5"
      >
        {objetivo && <input type="hidden" name="objetivo" value={objetivo} />}
        <SelectFiltro
          name="accion"
          etiqueta="Acción"
          valor={accion}
          opciones={Object.entries(ACCIONES_BITACORA)}
          todos="Todas"
        />
        <button type="submit" className={clasesBoton("primario")}>
          Aplicar
        </button>
        {(accion || objetivo) && (
          <Link
            href="/admin/bitacora"
            className="inline-flex h-11 items-center gap-1 px-2 font-medium text-lago-700 enlace"
          >
            <X aria-hidden className="size-4" /> Ver todo
          </Link>
        )}
      </Form>
      {objetivo && <p className="mb-4 text-sm text-piedra-700">Mostrando solo las acciones sobre un elemento.</p>}

      {r.filas.length === 0 ? (
        <EstadoVacio icono={<ScrollText />} titulo="Aún no hay acciones registradas" />
      ) : (
        <ol className="divide-y divide-borde border-y border-borde">
          {r.filas.map((b) => {
            const href = enlace(b);
            const extra = detalle(b);
            return (
              <li key={b.id} className="p-4 interactivo hover:bg-piedra-50/70">
                <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-semibold">{ACCIONES_BITACORA[b.accion] ?? b.accion}</span>
                  <time dateTime={new Date(b.creado_en).toISOString()} className="text-xs text-piedra-600">
                    {fechaLarga(b.creado_en)}
                  </time>
                </p>
                <p className="text-piedra-800">
                  {href ? (
                    <Link href={href} className="text-lago-700 enlace">
                      {b.objetivo_nombre ?? b.objetivo_id}
                    </Link>
                  ) : (
                    b.objetivo_nombre
                  )}
                  {extra && <span className="text-piedra-600"> · {extra}</span>}
                </p>
                {b.motivo && <p className="mt-1 text-sm text-piedra-700">Motivo: {b.motivo}</p>}
                <p className="mt-1 text-xs text-piedra-600">Por{" "}
                  {b.admin ??
                    (["abrir_comercio", "eliminar_cuenta", "eliminar_comercio"].includes(b.accion)
                      ? "el propio usuario"
                      : "un administrador eliminado")}</p>
              </li>
            );
          })}
        </ol>
      )}
      <Paginacion
        pagina={pagina}
        paginas={r.paginas}
        href={(p) => hrefCon("/admin/bitacora", { accion, objetivo, pagina: p })}
      />
    </>
  );
}
