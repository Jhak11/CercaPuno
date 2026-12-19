import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Megaphone, Search } from "lucide-react";
import { TarjetaSolicitud } from "@/components/solicitud/tarjeta-solicitud";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { Esqueleto, EstadoVacio, MigasDePan } from "@/components/ui/varios";
import { obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { miTienda } from "@/lib/datos-negocios";
import { listarSolicitudesAbiertas } from "@/lib/datos-solicitudes";
import { obtenerSesion } from "@/lib/sesion";
import { plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Pedir un producto" };

export default function PaginaSolicitudes({ searchParams }: PageProps<"/solicitudes">) {
  return (
    <div className="contenedor py-6">
      <MigasDePan migas={[{ etiqueta: "Inicio", href: "/" }, { etiqueta: "Pedir un producto" }]} className="mb-4" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Pedir un producto</h1>
          <p className="mt-1 max-w-2xl text-piedra-700">
            ¿No lo encontraste en los comercios? Publícalo y los comercios de Puno que lo tengan te responderán con su precio.
          </p>
        </div>
        <Link href="/solicitudes/nueva" className={clasesBoton("acento", "lg")}>
          <Megaphone /> Nueva solicitud
        </Link>
      </div>
      <Suspense fallback={<div className="space-y-3">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-28" />)}</div>}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const num = (v: unknown) => (typeof v === "string" && /^\d+$/.test(v) ? Number(v) : null);

async function Lista({ searchParams }: { searchParams: PageProps<"/solicitudes">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const cat = num(sp.cat);
  const zona = num(sp.zona);
  const sesion = await obtenerSesion();
  const tienda = sesion?.rol === "comerciante" ? await miTienda(sesion.id) : null;
  const [categorias, zonas, solicitudes] = await Promise.all([
    obtenerCategorias(),
    obtenerZonas(),
    listarSolicitudesAbiertas({ q, cat, zona, excluirRespondidasPor: tienda?.id }, sesion?.id),
  ]);

  return (
    <>
      <h2 className="sr-only">Solicitudes abiertas</h2>
      <Form action="/solicitudes" className="grid gap-3 rounded-tarjeta border border-piedra-200 bg-white p-4 sm:grid-cols-[1fr_200px_200px_auto]">
        <div className="relative">
          <label htmlFor="s-q" className="sr-only">Buscar en solicitudes</label>
          <Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-piedra-500" />
          <input id="s-q" name="q" type="search" defaultValue={q} placeholder="¿Qué buscan las personas?" className={clasesInput(false, "pl-9")} />
        </div>
        <select name="cat" aria-label="Categoría" defaultValue={cat ?? ""} className={clasesInput(false)}>
          <option value="">Todas las categorías</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <select name="zona" aria-label="Zona" defaultValue={zona ?? ""} className={clasesInput(false)}>
          <option value="">Todas las zonas</option>
          {zonas.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}
        </select>
        <Boton type="submit">Filtrar</Boton>
      </Form>

      <p className="mt-5 text-piedra-700" aria-live="polite">{plural(solicitudes.length, "solicitud abierta", "solicitudes abiertas")}</p>
      {solicitudes.length === 0 ? (
        <EstadoVacio
          className="mt-3"
          icono={<Megaphone />}
          titulo="No hay solicitudes con estos filtros"
          acciones={<Link href="/solicitudes/nueva" className={clasesBoton("acento")}>Publicar la primera</Link>}
        />
      ) : (
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {solicitudes.map((s) => <TarjetaSolicitud key={s.id} solicitud={s} respondida={s.respondida} />)}
        </div>
      )}
    </>
  );
}
