import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { EyeOff, Package, Pencil, Plus, Search, ShieldAlert } from "lucide-react";
import { AccionesProducto, ControlStock } from "@/components/negocios/control-stock";
import { SinTienda } from "@/components/negocios/sin-tienda";
import { ImagenProducto } from "@/components/producto/imagen-producto";
import { MarcaFrescura } from "@/components/producto/marca-frescura";
import { AvisoUrl } from "@/components/ui/aviso-url";
import { clasesBoton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { miTienda, misProductos } from "@/lib/datos-negocios";
import { exigirComerciante } from "@/lib/sesion";
import { DISPONIBILIDAD, LIMITE_PRODUCTOS, MENSAJE_LIMITE, type Disponibilidad } from "@/lib/taxonomia";
import { cn, estaDesactualizado, formatearPrecio, plural } from "@/lib/utils";
import { TituloPanel } from "@/components/panel/panel";

export const metadata: Metadata = { title: "Mis productos" };

export default function PaginaMisProductos({ searchParams }: PageProps<"/negocios/productos">) {
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios · Catálogo"
        titulo="Mis productos"
        descripcion="Cambia la disponibilidad con un toque: la fecha de actualización se renueva sola."
      />
      <Suspense
        fallback={
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <Esqueleto key={i} className="h-24" />
            ))}
          </div>
        }
      >
        <Lista searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Lista({ searchParams }: { searchParams: PageProps<"/negocios/productos">["searchParams"] }) {
  const [sesion, sp] = await Promise.all([exigirComerciante("/negocios/productos"), searchParams]);
  const tienda = await miTienda(sesion.id);
  if (!tienda) return <SinTienda />;
  const disp = (typeof sp.disp === "string" && sp.disp in DISPONIBILIDAD ? sp.disp : null) as Disponibilidad | null;
  const q = typeof sp.q === "string" ? sp.q : "";
  const [productos, todos] = await Promise.all([misProductos(sesion.id, { disp, q }), misProductos(sesion.id)]);
  const publicados = todos.filter((p) => p.activo).length;
  const lleno = publicados >= LIMITE_PRODUCTOS;

  const filtro = (d: Disponibilidad | null) => {
    const p = new URLSearchParams();
    if (d) p.set("disp", d);
    if (q) p.set("q", q);
    return `/negocios/productos${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <Cupo publicados={publicados} lleno={lleno} />
      <AvisoUrl
        aviso={sp.aviso}
        mensajes={{
          creado: "Producto publicado. Ya aparece en las búsquedas.",
          actualizado: "Producto actualizado.",
          eliminado: "Producto eliminado.",
        }}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <nav aria-label="Filtrar por disponibilidad">
          <ul className="flex flex-wrap gap-2">
            {[null, ...(Object.keys(DISPONIBILIDAD) as Disponibilidad[])].map((d) => (
              <li key={d ?? "todos"}>
                <Link
                  href={filtro(d)}
                  aria-current={disp === d ? "true" : undefined}
                  className={cn(
                    "interactivo pulsable inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium",
                    disp === d
                      ? "border-lago-700 bg-lago-700 text-white"
                      : "border-borde-fuerte bg-white text-piedra-800 hover:border-lago-400 hover:bg-lago-50",
                  )}
                >
                  {d ? DISPONIBILIDAD[d].corta : "Todos"}
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-xs tabular-nums",
                      disp === d ? "bg-white/20" : "bg-piedra-100 text-piedra-600",
                    )}
                  >
                    {d ? todos.filter((p) => p.disponibilidad === d).length : todos.length}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Form action="/negocios/productos" className="relative ml-auto w-full sm:w-64">
          {disp && <input type="hidden" name="disp" value={disp} />}
          <label htmlFor="p-q" className="sr-only">
            Buscar en mis productos
          </label>
          <Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-piedra-500" />
          <input
            id="p-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Buscar en mis productos"
            className={clasesInput(false, "pl-9")}
          />
        </Form>
      </div>

      {productos.length === 0 ? (
        <EstadoVacio
          icono={<Package />}
          titulo={disp || q ? "No hay productos con este filtro" : "Aún no publicaste productos"}
          acciones={
            <Link href="/negocios/productos/nuevo" className={clasesBoton("primario")}>
              <Plus /> Publicar el primero
            </Link>
          }
        >
          Empieza por los artículos que más te piden o que son difíciles de encontrar en Puno.
        </EstadoVacio>
      ) : (
        <>
          <p className="mb-2 text-sm text-piedra-600">{plural(productos.length, "producto")}</p>
          <ul className="animar-entrada divide-y divide-borde overflow-hidden rounded-tarjeta border border-borde bg-white shadow-tarjeta">
            {productos.map((p) => {
              const viejo = estaDesactualizado(p.actualizado_en);
              return (
                <li
                  key={p.id}
                  className={cn(
                    "group relative flex flex-col gap-3 p-4 interactivo hover:bg-piedra-50/70 sm:flex-row sm:items-center sm:px-5",
                    !p.activo && "bg-piedra-50",
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <ImagenProducto
                      src={p.foto_url}
                      alt={p.nombre}
                      icono={p.categoria_icono}
                      zoom
                      className={cn(
                        "size-16 shrink-0 rounded-xl ring-1 ring-borde [&_svg]:size-7",
                        !p.activo && "opacity-60",
                      )}
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/negocios/productos/${p.id}`}
                        className="group/editar flex items-center gap-1.5 font-semibold interactivo hover:text-lago-700"
                      >
                        <span className="truncate">{p.nombre}</span>
                        <Pencil
                          aria-hidden
                          className="size-3.5 shrink-0 text-piedra-400 interactivo group-hover/editar:-rotate-12 group-hover/editar:text-lago-700"
                        />
                      </Link>
                      <p className="text-sm text-piedra-700">
                        {formatearPrecio(p.precio)} · {p.categoria}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <MarcaFrescura fecha={p.actualizado_en} />
                        {p.oculto_en ? (
                          <span
                            className="inline-flex items-center gap-1 rounded-full bg-error-50 px-2 py-0.5 text-xs font-semibold text-error-700"
                            title={p.oculto_motivo ?? undefined}
                          >
                            <ShieldAlert aria-hidden className="size-3.5" /> Oculto por moderación
                          </span>
                        ) : (
                          !p.activo && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-piedra-600">
                              <EyeOff aria-hidden className="size-3.5" /> Oculto
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ControlStock id={p.id} nombre={p.nombre} disponibilidad={p.disponibilidad} />
                    <AccionesProducto id={p.id} activo={p.activo} desactualizado={viejo} />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

/** Cupo de publicación: visibilidad del estado antes de chocar con el límite. */
function Cupo({ publicados, lleno }: { publicados: number; lleno: boolean }) {
  const pct = Math.min(100, Math.round((publicados / LIMITE_PRODUCTOS) * 100));
  return (
    <div className="animar-entrada mb-5 flex flex-wrap items-center justify-between gap-4 rounded-tarjeta border border-borde bg-white p-4 shadow-tarjeta sm:p-5">
      <div className="min-w-56 flex-1">
        <p className="text-sm font-medium text-piedra-800">
          {publicados} de {LIMITE_PRODUCTOS} productos publicados
          <span className="font-normal text-piedra-600"> · los ocultos no cuentan</span>
        </p>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-piedra-100"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={LIMITE_PRODUCTOS}
          aria-valuenow={publicados}
          aria-label="Cupo de productos publicados"
        >
          <div
            className={cn(
              "barra-crece h-full rounded-full",
              lleno ? "bg-error-700" : pct >= 80 ? "bg-aviso-700" : "bg-lago-700",
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        {lleno && <p className="mt-2 text-sm text-error-700">{MENSAJE_LIMITE}</p>}
      </div>
      {lleno ? (
        <span aria-disabled="true" className={clasesBoton("primario", "md", "pointer-events-none opacity-50")}>
          <Plus /> Publicar producto
        </span>
      ) : (
        <Link href="/negocios/productos/nuevo" className={clasesBoton("primario")}>
          <Plus /> Publicar producto
        </Link>
      )}
    </div>
  );
}
