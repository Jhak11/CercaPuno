import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Megaphone, Plus } from "lucide-react";
import { FiltrosPedidos } from "@/components/solicitud/filtros-pedidos";
import { TarjetaSolicitud } from "@/components/solicitud/tarjeta-solicitud";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto, EstadoVacio, MigasDePan } from "@/components/ui/varios";
import { obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { miTienda } from "@/lib/datos-negocios";
import { estadisticasPedidos, listarSolicitudesAbiertas } from "@/lib/datos-solicitudes";
import { hayFiltrosPedidos, leerFiltrosPedidos } from "@/lib/pedidos";
import { obtenerSesion } from "@/lib/sesion";
import { plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Pedidos" };

/**
 * Lista pública de pedidos: al mismo nivel que Buscar (productos) y Comercios.
 * Publicar uno es un acceso directo (botón y FAB), no el contenido de la página.
 */
export default function PaginaPedidos({ searchParams }: PageProps<"/pedidos">) {
  return (
    <div className="contenedor-ancho py-8">
      <MigasDePan
        migas={[{ etiqueta: "Inicio", href: "/" }, { etiqueta: "Pedidos" }]}
        className="mb-4"
        volver={false}
      />
      <header className="fondo-directorio relative overflow-hidden rounded-3xl bg-cielo-800 px-5 py-7 text-white sm:px-8 sm:py-9">
        <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cielo-100">Pedidos de la comunidad</p>
            <h1 className="mt-1.5 text-titulo font-semibold text-white">Lo que se busca en Puno</h1>
            <p className="mt-2 max-w-xl text-cielo-50">
              Productos que alguien no encontró en los comercios. Mira qué comercios ya respondieron o súmate si buscas
              lo mismo.
            </p>
            <Link
              href="/pedidos/nuevo"
              className={clasesBoton(
                "secundario",
                "lg",
                "mt-5 hidden border-transparent text-cielo-800 sm:inline-flex",
              )}
            >
              <Megaphone /> Hacer un pedido
            </Link>
          </div>
          <Suspense fallback={<div className="h-20 w-72" />}>
            <Estadisticas />
          </Suspense>
        </div>
      </header>

      <Suspense
        fallback={
          <div className="mt-6 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <Esqueleto key={i} className="h-28" />
            ))}
          </div>
        }
      >
        <Lista searchParams={searchParams} />
      </Suspense>

      {/* Acceso directo en móvil, sobre la barra de pestañas */}
      <Link
        href="/pedidos/nuevo"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-14 items-center gap-2 rounded-full bg-cielo-700 px-5 font-semibold text-white shadow-elevada hover:bg-cielo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lago-600 sm:hidden"
      >
        <Plus aria-hidden className="size-5" /> Hacer un pedido
      </Link>
    </div>
  );
}

async function Estadisticas() {
  const e = await estadisticasPedidos();
  const datos = [
    { etiqueta: "Abiertos", valor: e.abiertos },
    { etiqueta: "Esta semana", valor: e.semana },
    { etiqueta: "Respondidos", valor: `${e.pct_respondidos} %` },
  ];
  return (
    <dl className="flex gap-3">
      {datos.map((d) => (
        <div key={d.etiqueta} className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
          <dt className="text-xs text-cielo-50">{d.etiqueta}</dt>
          <dd className="font-display text-3xl font-semibold tabular-nums">{d.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

async function Lista({ searchParams }: { searchParams: PageProps<"/pedidos">["searchParams"] }) {
  const f = leerFiltrosPedidos(await searchParams);
  const sesion = await obtenerSesion();
  const tienda = sesion?.rol === "comerciante" ? await miTienda(sesion.id) : null;
  const [categorias, zonas, pedidos] = await Promise.all([
    obtenerCategorias(),
    obtenerZonas(),
    listarSolicitudesAbiertas({ ...f, excluirRespondidasPor: tienda?.id }, sesion?.id),
  ]);

  return (
    <>
      <FiltrosPedidos
        filtros={f}
        rubros={categorias.map((c) => ({
          id: c.id,
          nombre: c.nombre,
          icono: c.icono,
        }))}
        zonas={zonas.map((z) => ({ id: z.id, nombre: z.nombre }))}
      />
      <h2 className="sr-only">Pedidos abiertos</h2>
      <p className="mt-4 text-piedra-700" aria-live="polite">
        <strong className="font-semibold text-piedra-900">
          {plural(pedidos.length, "pedido abierto", "pedidos abiertos")}
        </strong>
        {tienda && <> · sin contar los que ya respondiste</>}
      </p>
      {pedidos.length === 0 ? (
        <EstadoVacio
          className="mt-3"
          icono={<Megaphone />}
          titulo={hayFiltrosPedidos(f) ? "Nadie ha pedido esto todavía" : "Aún no hay pedidos abiertos"}
          acciones={
            <Link
              href={f.q ? `/pedidos/nuevo?nombre=${encodeURIComponent(f.q)}` : "/pedidos/nuevo"}
              className={clasesBoton("acento")}
            >
              <Megaphone /> {f.q ? `Pedir «${f.q}»` : "Hacer un pedido"}
            </Link>
          }
        >
          Publícalo y los comercios de Puno que lo tengan te responderán.
        </EstadoVacio>
      ) : (
        <div data-lista className="mt-3 grid border-t border-borde pb-20 sm:pb-0 lg:grid-cols-2 lg:gap-x-10">
          {pedidos.map((s) => (
            <TarjetaSolicitud key={s.id} solicitud={s} respondida={s.respondida} />
          ))}
        </div>
      )}
    </>
  );
}
