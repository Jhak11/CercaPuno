import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  CircleX,
  Megaphone,
  Clock,
  CircleDashed,
  MessageSquareReply,
  Package,
  Plus,
  ExternalLink,
  Heart,
  ChartColumn,
  Star,
} from "lucide-react";
import { SinTienda } from "@/components/negocios/sin-tienda";
import { PerfilCompleto } from "@/components/negocios/perfil-completo";
import { AvisoModeracion } from "@/components/moderacion/aviso-moderacion";
import { TarjetaSolicitud } from "@/components/solicitud/tarjeta-solicitud";
import { EstadoApertura } from "@/components/tienda/estado-apertura";
import {
  EsqueletoResumen,
  TituloPanel,
  BandaPanel,
  clasesBotonBanda,
  clasesBotonBandaSecundario,
  Metrica,
  RejillaMetricas,
  SeccionPanel,
  VacioPanel,
} from "@/components/panel/panel";
import { miTienda, resumenNegocio } from "@/lib/datos-negocios";
import { estadisticasComercio } from "@/lib/datos-estadisticas";
import { resenasDeTienda } from "@/lib/datos-valoraciones";
import { seguidoresDeMiTienda } from "@/lib/datos-tiendas-favoritas";
import { listarSolicitudesAbiertas } from "@/lib/datos-solicitudes";
import { exigirComerciante } from "@/lib/sesion";
import { urlPrevia } from "@/lib/modo";
import { plural } from "@/lib/utils";

export const metadata: Metadata = { title: "CercaPuno Negocios" };

export default function PaginaNegocios() {
  return (
    <Suspense fallback={<EsqueletoResumen metricas={5} />}>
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
        <TituloPanel antetitulo="CercaPuno Negocios" titulo={`Hola, ${sesion.nombre.split(" ")[0]}`} />
        <SinTienda />
      </>
    );
  }
  const [r, solicitudes, seguidores, semana, sinResponder] = await Promise.all([
    resumenNegocio(sesion.id, tienda.id),
    listarSolicitudesAbiertas({ cat: tienda.rubro_id, excluirRespondidasPor: tienda.id }, sesion.id),
    seguidoresDeMiTienda(sesion.id, tienda.id),
    estadisticasComercio(sesion.id, tienda.id, 7),
    resenasDeTienda(tienda.id, { sinResponder: true, limite: 1, usuarioId: sesion.id }),
  ]);
  const visitasSemana = semana.actual.visita_comercio + semana.actual.visita_producto;
  const comoLlegarSemana = semana.actual.como_llegar;
  const pendientes = solicitudes.filter((s) => !s.respondida);

  const tarjetas = [
    {
      etiqueta: "Productos publicados",
      valor: r.activos,
      Icono: Package,
      href: "/negocios/productos",
      tono: "lago" as const,
    },
    {
      etiqueta: "Agotados",
      valor: r.agotados,
      Icono: CircleX,
      href: "/negocios/productos?disp=agotado",
      tono: "error" as const,
    },
    {
      etiqueta: "Por confirmar",
      valor: r.por_confirmar,
      Icono: CircleDashed,
      href: "/negocios/productos?disp=por_confirmar",
      tono: "aviso" as const,
    },
    {
      etiqueta: "Sin actualizar +15 días",
      valor: r.desactualizados,
      Icono: Clock,
      href: "/negocios/productos",
      tono: "aviso" as const,
      destacada: r.desactualizados > 0,
    },
    {
      etiqueta: "Respuestas enviadas",
      valor: r.respuestas,
      Icono: MessageSquareReply,
      href: "/negocios/respuestas",
      tono: "exito" as const,
    },
  ];

  return (
    <>
      <BandaPanel
        tono="cielo"
        antetitulo={`Hola, ${sesion.nombre.split(" ")[0]}`}
        titulo={tienda.nombre}
        descripcion={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-sm">
              <EstadoApertura estado={tienda.apertura} className="text-sm" />
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm">
              <Heart aria-hidden className="size-4 fill-white/90 text-white/90" />
              {seguidores === 0 ? "Aún sin seguidores" : seguidores === 1 ? "1 seguidor" : `${seguidores} seguidores`}
            </span>
            {pendientes.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-sm">
                <Megaphone aria-hidden className="size-4" />
                {pendientes.length === 1 ? "1 pedido por responder" : `${pendientes.length} pedidos por responder`}
              </span>
            )}
          </span>
        }
        acciones={
          <>
            <Link href="/negocios/productos/nuevo" className={clasesBotonBanda}>
              <Plus /> Publicar producto
            </Link>
            <Link href={urlPrevia(`/comercios/${tienda.slug}`)} target="_blank" className={clasesBotonBandaSecundario}>
              Ver la página de mi comercio <ExternalLink aria-hidden />
              <span className="sr-only"> (se abre en otra pestaña)</span>
            </Link>
          </>
        }
      />

      {tienda.suspendida_en && (
        <AvisoModeracion
          className="mb-6"
          ayuda="/negocios/ayuda#moderacion"
          titulo="Tu comercio está suspendido: ni él ni sus productos se ven en CercaPuno."
          motivo={tienda.suspendida_motivo ?? null}
        />
      )}

      <RejillaMetricas className="xl:grid-cols-5">
        {tarjetas.map((t, i) => (
          <Metrica key={t.etiqueta} {...t} indice={i} />
        ))}
      </RejillaMetricas>

      {r.desactualizados > 0 && (
        <p className="animar-entrada mt-4 flex items-start gap-3 rounded-tarjeta border border-aviso-600/20 bg-aviso-50 p-4 text-sm text-aviso-700">
          <Clock aria-hidden className="mt-0.5 size-4.5 shrink-0" />
          <span>
            Tienes {r.desactualizados} producto(s) sin actualizar hace más de 15 días. Los compradores verán un aviso.{" "}
            <Link href="/negocios/productos" className="enlace font-semibold">
              Confírmalos en Mis productos
            </Link>
          </span>
        </p>
      )}

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <PerfilCompleto tienda={tienda} className="self-start" />

        <SeccionPanel
          id="t-pend"
          titulo="Compradores buscando en tu rubro"
          descripcion={pendientes.length ? "Pedidos que aún no respondiste." : undefined}
          enlace={{ href: "/negocios/pedidos", etiqueta: "Ver todos" }}
          sinMarco={pendientes.length > 0}
        >
          {pendientes.length === 0 ? (
            <VacioPanel>
              <span>
                No hay pedidos nuevos de {tienda.rubro ?? "tu rubro"}.{" "}
                <Link href="/negocios/pedidos" className="enlace font-medium text-lago-700">
                  Revisa otras categorías
                </Link>
              </span>
            </VacioPanel>
          ) : (
            <div className="grid border-t border-borde">
              {pendientes.slice(0, 3).map((s) => (
                <TarjetaSolicitud key={s.id} solicitud={s} href={`/negocios/pedidos/${s.id}`} />
              ))}
            </div>
          )}
        </SeccionPanel>
      </div>

      <ul className="mt-10 divide-y divide-borde border-y border-borde">
        <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
          <p className="flex items-center gap-2.5 text-piedra-800">
            <ChartColumn aria-hidden className="size-4.5 shrink-0 text-piedra-500" />
            {visitasSemana === 0
              ? "Esta semana aún no hay visitas a tu comercio ni a tus productos."
              : `Esta semana: ${plural(visitasSemana, "visita", "visitas")}; ${plural(comoLlegarSemana, "persona pidió", "personas pidieron")} cómo llegar.`}
          </p>
          <Link href="/negocios/estadisticas" className="text-sm font-medium text-lago-700 enlace">
            Ver estadísticas
          </Link>
        </li>
        <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
          <p className="flex items-center gap-2.5 text-piedra-800">
            <Star aria-hidden className="size-4.5 shrink-0 text-piedra-500" />
            {sinResponder.total > 0
              ? `${plural(sinResponder.total, "reseña espera", "reseñas esperan")} tu respuesta.`
              : "No tienes reseñas por responder."}
          </p>
          <Link href="/negocios/valoraciones" className="text-sm font-medium text-lago-700 enlace">
            {sinResponder.total > 0 ? "Responder" : "Ver valoraciones"}
          </Link>
        </li>
      </ul>

      <p className="mt-6 flex items-start gap-2.5 text-sm text-piedra-600">
        <Heart aria-hidden className="mt-0.5 size-4 shrink-0 text-cielo-600" />
        {seguidores > 0
          ? `${seguidores === 1 ? "1 persona sigue" : `${seguidores} personas siguen`} a tu comercio. Reciben un aviso cuando publicas un producto o uno vuelve a tener stock.`
          : "Aún nadie sigue a tu comercio. Un catálogo al día y un buen trato hacen que los compradores vuelvan."}
      </p>
    </>
  );
}
