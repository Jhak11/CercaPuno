import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { InsigniaOferta, PrecioProducto } from "@/components/producto/precio-producto";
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
import { miPlan, miTienda, misProductos, type Plan } from "@/lib/datos-negocios";
import { exigirComerciante } from "@/lib/sesion";
import { DISPONIBILIDAD, mensajeLimiteProductos, type Disponibilidad } from "@/lib/taxonomia";
import { CupoPlan } from "@/components/negocios/cupo-plan";
import { cn, estaDesactualizado, plural } from "@/lib/utils";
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
  const plan = await miPlan(sesion.id);

  const filtro = (d: Disponibilidad | null) => {
    const p = new URLSearchParams();
    if (d) p.set("disp", d);
    if (q) p.set("q", q);
    return `/negocios/productos${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <Cupo total={todos.length} plan={plan} />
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
                  {d === "por_confirmar" ? "Sin actualizar" : d ? DISPONIBILIDAD[d].corta : "Todos"}
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-xs tabular-nums",
                      disp === d ? "bg-white/20" : "bg-piedra-100 text-piedra-600",
                    )}
                  >
                    {d ? todos.filter((p) => p.disponibilidad_publica === d).length : todos.length}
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
          <ul className="animar-entrada divide-y divide-borde border-y border-borde">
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
                      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-piedra-700">
                        <PrecioProducto precio={p.precio} oferta={p} variante="linea" /> · {p.categoria}
                        {p.descuento !== null && (
                          <Link href={`/negocios/productos/${p.id}#oferta`} className="rounded-full">
                            <InsigniaOferta descuento={p.descuento} />
                          </Link>
                        )}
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

/** Cupo del plan: todos los productos cuentan (también los ocultos), para no sorprender al llegar al límite. */
function Cupo({ total, plan }: { total: number; plan: Plan }) {
  const lleno = total >= plan.max_productos;
  return (
    <CupoPlan
      className="mb-5"
      usados={total}
      maximo={plan.max_productos}
      plan={plan.nombre}
      unidad={["producto", "productos"]}
      detalle="cuentan también los ocultos"
    >
      {lleno && (
        <p className="w-full text-sm text-error-700 sm:order-last">
          {mensajeLimiteProductos(plan.max_productos, plan.nombre)}
        </p>
      )}
      {lleno ? (
        <span aria-disabled="true" className={clasesBoton("primario", "md", "pointer-events-none opacity-50")}>
          <Plus /> Publicar producto
        </span>
      ) : (
        <Link href="/negocios/productos/nuevo" className={clasesBoton("primario")}>
          <Plus /> Publicar producto
        </Link>
      )}
    </CupoPlan>
  );
}
