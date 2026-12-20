import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BadgePercent, Scale } from "lucide-react";
import { AccionesOferta, NuevaCampana } from "@/components/negocios/campana-oferta";
import { InsigniaEstadoOferta, periodoOferta } from "@/components/negocios/estado-oferta";
import { SinTienda } from "@/components/negocios/sin-tienda";
import { SeccionPanel, TituloPanel, VacioPanel } from "@/components/panel/panel";
import { InsigniaOferta } from "@/components/producto/precio-producto";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto } from "@/components/ui/varios";
import { miTienda } from "@/lib/datos-negocios";
import { categoriasDelComercio, misOfertas, type Oferta } from "@/lib/datos-ofertas";
import { exigirComerciante } from "@/lib/sesion";
import { formatearPrecio, plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Ofertas" };

export default function PaginaOfertas() {
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios · Catálogo"
        titulo="Ofertas"
        descripcion="Descuentos con fecha de fin: se retiran solos al vencer. Los compradores los ven en el producto, en Buscar («En oferta») y en el inicio."
      />
      <Suspense fallback={<Esqueleto className="h-80" />}>
        <Contenido />
      </Suspense>
    </>
  );
}

function descuentoDe(o: Oferta) {
  if (o.tipo === "porcentaje") return Math.round(o.valor);
  return o.precio ? Math.round(((o.precio - o.valor) / o.precio) * 100) : 0;
}

async function Contenido() {
  const sesion = await exigirComerciante("/negocios/ofertas");
  const tienda = await miTienda(sesion.id);
  if (!tienda) return <SinTienda />;
  const [ofertas, categorias] = await Promise.all([
    misOfertas(sesion.id, tienda.id),
    categoriasDelComercio(sesion.id, tienda.id),
  ]);
  const campanas = ofertas.filter((o) => o.alcance !== "producto");
  const deProducto = ofertas.filter((o) => o.alcance === "producto");
  const vigentes = ofertas.filter((o) => o.estado === "vigente").length;

  return (
    <div className="grid gap-12">
      <p className="-mt-2 text-sm text-piedra-700">
        {vigentes > 0
          ? `${plural(vigentes, "oferta vigente", "ofertas vigentes")} hoy.`
          : "No tienes ofertas vigentes hoy."}{" "}
        Si a un producto le alcanzan varias, el comprador ve el mayor descuento.
      </p>

      <SeccionPanel
        id="t-campanas"
        titulo="Campañas del comercio"
        descripcion="Un porcentaje para todo el comercio o para una categoría (por ejemplo, −10 % en textiles)."
        sinMarco
      >
        <div className="mb-4">
          <NuevaCampana categorias={categorias} />
        </div>
        {campanas.length === 0 ? (
          <div className="border-y border-borde">
            <VacioPanel tono="neutro" Icono={BadgePercent}>
              Aún no creaste campañas. Úsalas para fechas especiales: Candelaria, fin de mes, temporada de frío.
            </VacioPanel>
          </div>
        ) : (
          <ul className="divide-y divide-borde border-y border-borde">
            {campanas.map((o) => (
              <li key={o.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <InsigniaEstadoOferta estado={o.estado} />
                    <InsigniaOferta descuento={descuentoDe(o)} />
                    <span className="font-semibold">{o.titulo}</span>
                  </div>
                  <p className="mt-1 text-sm text-piedra-700">
                    {o.alcance === "comercio" ? "Todo el comercio" : o.categoria} · {periodoOferta(o.desde, o.hasta)} ·{" "}
                    {plural(o.productos, "producto", "productos")}
                  </p>
                </div>
                <AccionesOferta oferta={o} categorias={categorias} />
              </li>
            ))}
          </ul>
        )}
      </SeccionPanel>

      <SeccionPanel
        id="t-ofertas-producto"
        titulo="Productos en oferta"
        descripcion="Ofertas de un solo producto: por porcentaje o con un precio de oferta. Se crean desde la página del producto."
        sinMarco
      >
        {deProducto.length === 0 ? (
          <div className="border-y border-borde">
            <VacioPanel tono="neutro" Icono={BadgePercent}>
              <span>
                Ningún producto tiene oferta propia. Abre un producto en{" "}
                <Link href="/negocios/productos" className="font-medium text-lago-700 enlace">
                  Mis productos
                </Link>{" "}
                y usa «Poner en oferta».
              </span>
            </VacioPanel>
          </div>
        ) : (
          <ul className="divide-y divide-borde border-y border-borde">
            {deProducto.map((o) => (
              <li key={o.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <InsigniaEstadoOferta estado={o.estado} />
                    <InsigniaOferta descuento={descuentoDe(o)} />
                    <Link href={`/negocios/productos/${o.producto_id}#oferta`} className="font-semibold enlace">
                      {o.producto}
                    </Link>
                  </div>
                  <p className="mt-1 text-sm tabular-nums text-piedra-700">
                    {o.precio !== null && (
                      <>
                        {formatearPrecio(o.tipo === "precio" ? o.valor : Math.round(o.precio * (100 - o.valor)) / 100)},
                        antes <s>{formatearPrecio(o.precio)}</s> ·{" "}
                      </>
                    )}
                    {periodoOferta(o.desde, o.hasta)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/negocios/productos/${o.producto_id}#oferta`}
                    className={clasesBoton("secundario", "sm")}
                  >
                    Abrir producto
                  </Link>
                  <AccionesOferta oferta={o} categorias={categorias} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </SeccionPanel>

      <aside className="flex max-w-3xl items-start gap-3 border-y border-borde py-4 text-sm text-piedra-700">
        <Scale aria-hidden className="mt-0.5 size-5 shrink-0 text-cielo-600" />
        <p>
          <strong className="text-piedra-900">Regla de precio justo.</strong> El descuento se aplica sobre un precio que
          no subió en los últimos 7 días. Si subes el precio de un producto, su oferta se pausa una semana. Así el
          «antes» que ve el comprador siempre es real, y las ofertas siguen siendo creíbles para todos los comercios.
        </p>
      </aside>
    </div>
  );
}
