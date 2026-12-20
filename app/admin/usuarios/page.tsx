import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Flag, Store, Users } from "lucide-react";
import {
  BarraFiltros,
  InsigniaEstado,
  SelectFiltro,
  TituloAdmin,
  hrefCon,
  leerPagina,
  leerTexto,
} from "@/components/admin/varios";
import { Paginacion } from "@/components/ui/paginacion";
import { Tiempo } from "@/components/ui/tiempo";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { listarUsuarios } from "@/lib/datos-admin";
import type { Rol } from "@/lib/jwt";
import { exigirAdmin } from "@/lib/sesion";
import { ROLES } from "@/lib/taxonomia";

export const metadata: Metadata = { title: "Usuarios · CercaPuno Admin" };

export default function PaginaUsuarios({ searchParams }: PageProps<"/admin/usuarios">) {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Lista searchParams={searchParams} />
    </Suspense>
  );
}

async function Lista({ searchParams }: { searchParams: PageProps<"/admin/usuarios">["searchParams"] }) {
  const [s, sp] = await Promise.all([exigirAdmin("/admin/usuarios"), searchParams]);
  const q = leerTexto(sp.q);
  const rolTxt = leerTexto(sp.rol);
  const rol = rolTxt && rolTxt in ROLES ? (rolTxt as Rol) : null;
  const estadoTxt = leerTexto(sp.estado);
  const estado = estadoTxt === "activa" || estadoTxt === "suspendida" ? estadoTxt : null;
  const pagina = leerPagina(sp.pagina);
  const r = await listarUsuarios(s.id, { q, rol, estado, pagina });

  return (
    <>
      <TituloAdmin
        titulo="Usuarios"
        descripcion={`${r.total} cuenta${r.total === 1 ? "" : "s"}. Las suspendidas aparecen primero.`}
      />
      <BarraFiltros
        accion="/admin/usuarios"
        q={q}
        placeholder="Nombre, correo o comercio"
        hayFiltros={!!(q || rol || estado)}
      >
        <SelectFiltro name="rol" etiqueta="Rol" valor={rol} opciones={Object.entries(ROLES)} />
        <SelectFiltro
          name="estado"
          etiqueta="Estado"
          valor={estado}
          opciones={[
            ["activa", "Activa"],
            ["suspendida", "Suspendida"],
          ]}
          todos="Todas"
        />
      </BarraFiltros>

      {r.filas.length === 0 ? (
        <EstadoVacio icono={<Users />} titulo="No encontramos cuentas con esos filtros" />
      ) : (
        <ul className="divide-y divide-borde rounded-tarjeta border border-borde bg-white animar-entrada shadow-tarjeta overflow-hidden">
          {r.filas.map((u) => (
            <li key={u.id}>
              <Link
                href={`/admin/usuarios/${u.id}`}
                className="group flex items-center gap-3 p-4 interactivo hover:bg-piedra-50"
              >
                <span
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-adobe-100 font-semibold text-adobe-800"
                  aria-hidden
                >
                  {u.nombre.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{u.nombre}</span>
                    <span className="rounded-md bg-piedra-100 px-2 py-0.5 text-xs font-semibold text-piedra-700">
                      {ROLES[u.rol]}
                    </span>
                    {u.suspendido_en && <InsigniaEstado estado="suspendida" />}
                  </span>
                  <span className="block truncate text-sm text-piedra-600">{u.email}</span>
                  <span className="flex flex-wrap items-center gap-x-3 text-xs text-piedra-600">
                    <span>
                      Desde <Tiempo fecha={u.creado_en} />
                    </span>
                    {u.tienda_nombre && (
                      <span className="inline-flex items-center gap-1">
                        <Store aria-hidden className="size-3.5" /> {u.tienda_nombre}
                      </span>
                    )}
                    {u.reportes_recibidos > 0 && (
                      <span className="inline-flex items-center gap-1 font-medium text-aviso-700">
                        <Flag aria-hidden className="size-3.5" /> {u.reportes_recibidos} reportes recibidos
                      </span>
                    )}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="size-4 shrink-0 text-piedra-500 interactivo group-hover:translate-x-0.5 group-hover:text-lago-700"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Paginacion
        pagina={pagina}
        paginas={r.paginas}
        href={(p) => hrefCon("/admin/usuarios", { q, rol, estado, pagina: p })}
      />
    </>
  );
}
