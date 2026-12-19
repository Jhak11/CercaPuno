import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, CircleX, Clock, HelpCircle, MessageSquareReply, Package, Plus, Heart } from "lucide-react";
import { SinTienda } from "@/components/negocios/sin-tienda";
import { PerfilCompleto } from "@/components/negocios/perfil-completo";
import { AvisoModeracion } from "@/components/moderacion/aviso-moderacion";
import { TarjetaSolicitud } from "@/components/solicitud/tarjeta-solicitud";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto, TituloSeccion } from "@/components/ui/varios";
import { miTienda, resumenNegocio } from "@/lib/datos-negocios";
import { seguidoresDeMiTienda } from "@/lib/datos-tiendas-favoritas";
import { listarSolicitudesAbiertas } from "@/lib/datos-solicitudes";
import { exigirComerciante } from "@/lib/sesion";
import { cn } from "@/lib/utils";
import { urlPrevia } from "@/lib/modo";

export const metadata: Metadata = { title: "CercaPuno Negocios" };

export default function PaginaNegocios() {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Resumen />
    </Suspense>
  );
}

async function Resumen() {
  const sesion = await exigirComerciante("/negocios");
  const tienda = await miTienda(sesion.id);
  if (!tienda) {
    return (
      <>
        <h1 className="mb-6 text-3xl font-semibold">Hola, {sesion.nombre.split(" ")[0]}</h1>
        <SinTienda />
      </>
    );
  }
  const [r, solicitudes, seguidores] = await Promise.all([
    resumenNegocio(sesion.id, tienda.id),
    listarSolicitudesAbiertas({ cat: tienda.rubro_id, excluirRespondidasPor: tienda.id }, sesion.id),
    seguidoresDeMiTienda(sesion.id, tienda.id),
  ]);
  const pendientes = solicitudes.filter((s) => !s.respondida);

  const tarjetas = [
    { etiqueta: "Productos publicados", valor: r.activos, Icono: Package, href: "/negocios/productos", tono: "text-lago-700 bg-lago-50" },
    { etiqueta: "Agotados", valor: r.agotados, Icono: CircleX, href: "/negocios/productos?disp=agotado", tono: "text-error-700 bg-error-50" },
    { etiqueta: "Por confirmar", valor: r.por_confirmar, Icono: HelpCircle, href: "/negocios/productos?disp=por_confirmar", tono: "text-aviso-700 bg-aviso-50" },
    { etiqueta: "Sin actualizar +15 días", valor: r.desactualizados, Icono: Clock, href: "/negocios/productos", tono: "text-aviso-700 bg-aviso-50" },
    { etiqueta: "Respuestas enviadas", valor: r.respuestas, Icono: MessageSquareReply, href: "/negocios/respuestas", tono: "text-exito-700 bg-exito-50" },
  ];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">{tienda.nombre}</h1>
          <Link href={urlPrevia(`/comercios/${tienda.slug}`)} target="_blank" className="text-sm font-medium text-lago-700 hover:underline">Ver mi perfil público</Link>
        </div>
        <Link href="/negocios/productos/nuevo" className={clasesBoton("primario")}>
          <Plus /> Publicar producto
        </Link>
      </div>

      {tienda.suspendida_en && (
        <AvisoModeracion
          className="mb-6"
          titulo="Tu comercio está suspendido: ni él ni sus productos se ven en CercaPuno."
          motivo={tienda.suspendida_motivo ?? null}
        />
      )}

      <PerfilCompleto tienda={tienda} className="mb-6" />

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {tarjetas.map(({ etiqueta, valor, Icono, href, tono }) => (
          <li key={etiqueta}>
            <Link href={href} className="block h-full rounded-tarjeta border border-piedra-200 bg-white p-4 transition hover:border-piedra-300 hover:shadow-tarjeta">
              <span className={cn("grid size-9 place-items-center rounded-lg", tono)}>
                <Icono aria-hidden className="size-4.5" />
              </span>
              <p className="mt-3 text-3xl font-bold">{valor}</p>
              <p className="text-sm text-piedra-700">{etiqueta}</p>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-4 flex items-start gap-2 rounded-xl border border-adobe-100 bg-adobe-50 p-3.5 text-sm text-adobe-800">
        <Heart aria-hidden className="mt-0.5 size-4 shrink-0 fill-adobe-600 text-adobe-600" />
        {seguidores > 0
          ? `${seguidores === 1 ? "1 persona tiene" : `${seguidores} personas tienen`} tu comercio en «Mis comercios». Reciben un aviso cuando publicas un producto o uno vuelve a tener stock.`
          : "Aún nadie guardó tu comercio en «Mis comercios». Un catálogo al día y un buen trato hacen que los compradores vuelvan."}
      </p>

      {r.desactualizados > 0 && (
        <p className="mt-4 rounded-xl bg-aviso-50 p-3.5 text-sm text-aviso-700">
          Tienes {r.desactualizados} producto(s) sin actualizar hace más de 15 días. Los compradores verán un aviso: confirma su disponibilidad en Mis productos.
        </p>
      )}

      <section className="mt-10" aria-labelledby="t-pend">
        <TituloSeccion
          id="t-pend"
          titulo="Compradores buscando en tu rubro"
          descripcion={pendientes.length ? "Pedidos que aún no respondiste." : undefined}
          enlace={{ href: "/negocios/pedidos", etiqueta: "Ver todas" }}
        />
        {pendientes.length === 0 ? (
          <p className="rounded-tarjeta border border-dashed border-piedra-300 p-5 text-piedra-700">
            No hay pedidos nuevos de {tienda.rubro ?? "tu rubro"}.{" "}
            <Link href="/negocios/pedidos" className="inline-flex items-center gap-1 font-medium text-lago-700 hover:underline">
              Revisa otras categorías <ArrowRight className="size-4" />
            </Link>
          </p>
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {pendientes.slice(0, 4).map((s) => <TarjetaSolicitud key={s.id} solicitud={s} />)}
          </div>
        )}
      </section>
    </>
  );
}
