import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Ban, Clock, EyeOff, Flag, Megaphone, Package, Store, UserPlus, Users } from "lucide-react";
import {
  EsqueletoResumen,
  AnilloProgreso,
  BandaPanel,
  clasesBotonBanda,
  clasesBotonBandaSecundario,
  FilaPanel,
  ListaPanel,
  Metrica,
  RejillaMetricas,
  SeccionPanel,
  VacioPanel,
} from "@/components/panel/panel";
import { Tiempo } from "@/components/ui/tiempo";
import { listarReportes, metricas, solicitudesSinRespuesta } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";
import { MOTIVOS_REPORTE, TIPOS_OBJETIVO } from "@/lib/taxonomia";

export const metadata: Metadata = { title: "CercaPuno Admin" };

export default function PaginaAdmin() {
  return (
    <Suspense fallback={<EsqueletoResumen metricas={8} />}>
      <Resumen />
    </Suspense>
  );
}

async function Resumen() {
  const s = await exigirAdmin("/admin");
  const [m, reportes, sinRespuesta] = await Promise.all([
    metricas(s.id),
    listarReportes(s.id, { estado: "pendiente", pagina: 1 }),
    solicitudesSinRespuesta(s.id),
  ]);
  const pct = m.productos_publicados ? Math.round((m.productos_desactualizados / m.productos_publicados) * 100) : 0;

  const tarjetas = [
    {
      etiqueta: "Reportes pendientes",
      valor: m.reportes_pendientes,
      sub: `${m.reportes_7d} en los últimos 7 días`,
      Icono: Flag,
      href: "/admin/reportes",
      tono: m.reportes_pendientes ? ("aviso" as const) : ("exito" as const),
      destacada: m.reportes_pendientes > 0,
    },
    {
      etiqueta: "Usuarios",
      valor: m.usuarios,
      sub: `${m.consumidores} compradores · ${m.comerciantes} comerciantes`,
      Icono: Users,
      href: "/admin/usuarios",
      tono: "lago" as const,
    },
    {
      etiqueta: "Altas en 7 días",
      valor: m.altas_7d,
      sub: "Cuentas nuevas",
      Icono: UserPlus,
      href: "/admin/usuarios",
      tono: "lago" as const,
    },
    {
      etiqueta: "Comercios",
      valor: m.tiendas,
      sub: `${m.tiendas_suspendidas} suspendidos · ${m.tiendas_sin_productos} sin productos`,
      Icono: Store,
      href: "/admin/tiendas",
      tono: "adobe" as const,
    },
    {
      etiqueta: "Productos publicados",
      valor: m.productos_publicados,
      sub: `${m.productos_ocultos} ocultos por moderación`,
      Icono: Package,
      href: "/admin/contenido/productos",
      tono: "lago" as const,
    },
    {
      etiqueta: "Sin actualizar +15 días",
      valor: pct,
      sufijo: "%",
      sub: `${m.productos_desactualizados} productos`,
      Icono: Clock,
      href: "/admin/tiendas",
      tono: pct > 30 ? ("aviso" as const) : ("exito" as const),
    },
    {
      etiqueta: "Pedidos abiertos",
      valor: m.solicitudes_abiertas,
      sub: `${m.solicitudes_sin_respuesta} sin respuesta hace +3 días`,
      Icono: Megaphone,
      href: "/admin/contenido/solicitudes",
      tono: "adobe" as const,
    },
    {
      etiqueta: "Cuentas suspendidas",
      valor: m.usuarios_suspendidos,
      sub: `${m.contenido_oculto} elementos ocultos`,
      Icono: Ban,
      href: "/admin/usuarios?estado=suspendida",
      tono: "error" as const,
    },
  ];
  const atencion = m.reportes_pendientes + sinRespuesta.length;

  return (
    <>
      <BandaPanel
        tono="lago"
        antetitulo={`Hola, ${s.nombre.split(" ")[0]}`}
        titulo="Así está CercaPuno hoy"
        descripcion={
          atencion === 0
            ? "Nada pendiente: no hay reportes ni pedidos olvidados. ¡Todo en orden!"
            : `Hay ${m.reportes_pendientes === 1 ? "1 reporte pendiente" : `${m.reportes_pendientes} reportes pendientes`} y ${sinRespuesta.length === 1 ? "1 pedido" : `${sinRespuesta.length} pedidos`} sin respuesta. Empieza por lo más reportado.`
        }
        acciones={
          <>
            <Link href="/admin/reportes" className={clasesBotonBanda}>
              <Flag /> Abrir la bandeja
            </Link>
            <Link href="/admin/usuarios" className={clasesBotonBandaSecundario}>
              <Users /> Buscar un usuario
            </Link>
          </>
        }
        lateral={
          <div className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-inset ring-white/15 backdrop-blur md:min-w-64">
            <AnilloProgreso pct={100 - pct} claro tamano={76} etiqueta={`${100 - pct} % del catálogo al día`} />
            <p className="text-sm text-lago-100">
              <span className="block font-semibold text-white">Catálogo al día</span>
              Productos actualizados en los últimos 15 días.
            </p>
          </div>
        }
      />

      <RejillaMetricas className="md:grid-cols-4">
        {tarjetas.map((t, i) => (
          <Metrica key={t.etiqueta} {...t} indice={i} />
        ))}
      </RejillaMetricas>

      <div className="mt-10 grid gap-8 xl:grid-cols-2">
        <SeccionPanel
          id="t-rep"
          titulo="Requiere atención"
          descripcion="Lo más reportado primero."
          enlace={{ href: "/admin/reportes", etiqueta: "Ver bandeja" }}
        >
          {reportes.filas.length === 0 ? (
            <VacioPanel>No hay reportes pendientes. ¡Todo en orden!</VacioPanel>
          ) : (
            <ListaPanel>
              {reportes.filas.slice(0, 5).map((r) => (
                <FilaPanel
                  key={`${r.tipo}-${r.objetivo_id}`}
                  href={`/admin/reportes/${r.tipo}/${r.objetivo_id}`}
                  inicio={
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-aviso-50 text-sm font-bold text-aviso-700 ring-1 ring-inset ring-aviso-100">
                      {r.reportes}
                    </span>
                  }
                  fin={r.oculto ? <EyeOff aria-label="Ya oculto" className="size-4 text-piedra-500" /> : undefined}
                >
                  <span className="block truncate font-medium">{r.nombre ?? "Contenido eliminado"}</span>
                  <span className="block text-sm text-piedra-600">
                    {TIPOS_OBJETIVO[r.tipo].etiqueta} · {MOTIVOS_REPORTE[r.motivos[0]].etiqueta} ·{" "}
                    <Tiempo fecha={r.primero} />
                  </span>
                </FilaPanel>
              ))}
            </ListaPanel>
          )}
        </SeccionPanel>

        <SeccionPanel
          id="t-sin"
          titulo="Compradores sin respuesta"
          descripcion="Pedidos abiertos hace más de 3 días sin ninguna respuesta."
        >
          {sinRespuesta.length === 0 ? (
            <VacioPanel>Todos los pedidos recientes tienen respuesta.</VacioPanel>
          ) : (
            <ListaPanel>
              {sinRespuesta.map((x) => (
                <FilaPanel
                  key={x.id}
                  href={`/admin/reportes/solicitud/${x.id}`}
                  inicio={
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-adobe-50 text-adobe-700 ring-1 ring-inset ring-adobe-100">
                      <Megaphone aria-hidden className="size-4" />
                    </span>
                  }
                >
                  <span className="block truncate font-medium">{x.nombre}</span>
                  <span className="block text-sm text-piedra-600">
                    {x.categoria ?? "Sin categoría"} · <Tiempo fecha={x.creado_en} />
                  </span>
                </FilaPanel>
              ))}
            </ListaPanel>
          )}
          <p className="border-t border-borde bg-piedra-50/60 px-5 py-3 text-sm text-piedra-600">
            Sugerencia: si se repiten en una categoría, faltan comercios de ese rubro. Revisa la taxonomía o invita
            comercios.
          </p>
        </SeccionPanel>
      </div>
    </>
  );
}
