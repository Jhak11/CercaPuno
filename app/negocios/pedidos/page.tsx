import type { Metadata } from "next";
import Form from "next/form";
import { Suspense } from "react";
import { Megaphone } from "lucide-react";
import { SinTienda } from "@/components/negocios/sin-tienda";
import { TarjetaSolicitud } from "@/components/solicitud/tarjeta-solicitud";
import { Boton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { Esqueleto, EstadoVacio } from "@/components/ui/varios";
import { obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { miTienda } from "@/lib/datos-negocios";
import { listarSolicitudesAbiertas } from "@/lib/datos-solicitudes";
import { exigirComerciante } from "@/lib/sesion";
import { plural } from "@/lib/utils";
import { TituloPanel } from "@/components/panel/panel";

export const metadata: Metadata = { title: "Pedidos de compradores" };

export default function PaginaSolicitudesNegocio({ searchParams }: PageProps<"/negocios/pedidos">) {
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios · Compradores"
        titulo="Pedidos de compradores"
        descripcion="Personas de Puno que buscan algo que quizá tienes. Respóndeles con tu precio."
      />
      <Suspense
        fallback={
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Esqueleto key={i} className="h-28" />
            ))}
          </div>
        }
      >
        <Lista searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const num = (v: unknown) => (typeof v === "string" && /^\d+$/.test(v) ? Number(v) : null);

async function Lista({ searchParams }: { searchParams: PageProps<"/negocios/pedidos">["searchParams"] }) {
  const [sesion, sp] = await Promise.all([exigirComerciante("/negocios/pedidos"), searchParams]);
  const tienda = await miTienda(sesion.id);
  if (!tienda) return <SinTienda />;

  // Por defecto se filtra por el rubro del comercio; "cat=todas" muestra todo.
  const cat = sp.cat === "todas" ? null : (num(sp.cat) ?? tienda.rubro_id);
  const zona = num(sp.zona);
  const pendientes = sp.pendientes === "1";
  const [categorias, zonas, todas] = await Promise.all([
    obtenerCategorias(),
    obtenerZonas(),
    listarSolicitudesAbiertas({ cat, zona, excluirRespondidasPor: tienda.id }, sesion.id),
  ]);
  // Primero los que más personas buscan: una respuesta llega a todas ellas.
  const solicitudes = (pendientes ? todas.filter((s) => !s.respondida) : todas).toSorted(
    (a, b) => b.interesados - a.interesados,
  );

  return (
    <>
      <Form
        action="/negocios/pedidos"
        className="grid gap-3 rounded-tarjeta border border-borde bg-white p-4 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center shadow-tarjeta"
      >
        <select name="cat" aria-label="Categoría" defaultValue={cat ?? "todas"} className={clasesInput(false)}>
          <option value="todas">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
        <select name="zona" aria-label="Zona" defaultValue={zona ?? ""} className={clasesInput(false)}>
          <option value="">Todas las zonas</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nombre}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm font-medium text-piedra-800">
          <input
            type="checkbox"
            name="pendientes"
            value="1"
            defaultChecked={pendientes}
            className="size-4.5 accent-lago-700"
          />
          Solo sin responder
        </label>
        <Boton type="submit">Filtrar</Boton>
      </Form>

      <p className="mt-5 text-piedra-700" aria-live="polite">
        {plural(solicitudes.length, "pedido")} · primero los que más personas buscan
      </p>
      {solicitudes.length === 0 ? (
        <EstadoVacio className="mt-3" icono={<Megaphone />} titulo="No hay pedidos con estos filtros">
          Prueba con «Todas las categorías» o con otra zona.
        </EstadoVacio>
      ) : (
        <div className="mt-3 grid gap-3 xl:grid-cols-2">
          {solicitudes.map((s) => (
            <TarjetaSolicitud key={s.id} solicitud={s} respondida={s.respondida} href={`/negocios/pedidos/${s.id}`} />
          ))}
        </div>
      )}
    </>
  );
}
