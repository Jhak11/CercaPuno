import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Ban, CircleCheck, Clock, EyeOff, Flag, Megaphone, Package, Store, UserPlus, Users } from "lucide-react";
import { TituloAdmin } from "@/components/admin/varios";
import { Tiempo } from "@/components/ui/tiempo";
import { Esqueleto, TituloSeccion } from "@/components/ui/varios";
import { listarReportes, metricas, solicitudesSinRespuesta } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";
import { MOTIVOS_REPORTE, TIPOS_OBJETIVO } from "@/lib/taxonomia";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "CercaPuno Admin" };

export default function PaginaAdmin() {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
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
    { etiqueta: "Reportes pendientes", valor: m.reportes_pendientes, sub: `${m.reportes_7d} en los últimos 7 días`, Icono: Flag, href: "/admin/reportes", tono: m.reportes_pendientes ? "text-aviso-700 bg-aviso-50" : "text-exito-700 bg-exito-50" },
    { etiqueta: "Usuarios", valor: m.usuarios, sub: `${m.consumidores} compradores · ${m.comerciantes} comerciantes`, Icono: Users, href: "/admin/usuarios", tono: "text-lago-700 bg-lago-50" },
    { etiqueta: "Altas en 7 días", valor: m.altas_7d, sub: "Cuentas nuevas", Icono: UserPlus, href: "/admin/usuarios", tono: "text-lago-700 bg-lago-50" },
    { etiqueta: "Comercios", valor: m.tiendas, sub: `${m.tiendas_suspendidas} suspendidos · ${m.tiendas_sin_productos} sin productos`, Icono: Store, href: "/admin/tiendas", tono: "text-adobe-700 bg-adobe-50" },
    { etiqueta: "Productos publicados", valor: m.productos_publicados, sub: `${m.productos_ocultos} ocultos por moderación`, Icono: Package, href: "/admin/contenido/productos", tono: "text-lago-700 bg-lago-50" },
    { etiqueta: "Sin actualizar +15 días", valor: `${pct}%`, sub: `${m.productos_desactualizados} productos`, Icono: Clock, href: "/admin/tiendas", tono: pct > 30 ? "text-aviso-700 bg-aviso-50" : "text-exito-700 bg-exito-50" },
    { etiqueta: "Pedidos abiertos", valor: m.solicitudes_abiertas, sub: `${m.solicitudes_sin_respuesta} sin respuesta hace +3 días`, Icono: Megaphone, href: "/admin/contenido/solicitudes", tono: "text-adobe-700 bg-adobe-50" },
    { etiqueta: "Cuentas suspendidas", valor: m.usuarios_suspendidos, sub: `${m.contenido_oculto} elementos ocultos`, Icono: Ban, href: "/admin/usuarios?estado=suspendida", tono: "text-error-700 bg-error-50" },
  ];

  return (
    <>
      <TituloAdmin titulo={`Hola, ${s.nombre.split(" ")[0]}`} descripcion="Así está CercaPuno hoy. Empieza por lo que requiere tu atención." />

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {tarjetas.map(({ etiqueta, valor, sub, Icono, href, tono }) => (
          <li key={etiqueta}>
            <Link href={href} className="block h-full rounded-tarjeta border border-piedra-200 bg-white p-4 transition hover:border-piedra-300 hover:shadow-tarjeta">
              <span className={cn("grid size-9 place-items-center rounded-lg", tono)}>
                <Icono aria-hidden className="size-4.5" />
              </span>
              <p className="mt-3 text-3xl font-bold">{valor}</p>
              <p className="text-sm font-medium text-piedra-800">{etiqueta}</p>
              <p className="mt-0.5 text-xs text-piedra-600">{sub}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-10 grid gap-8 xl:grid-cols-2">
        <section aria-labelledby="t-rep">
          <TituloSeccion id="t-rep" titulo="Requiere atención" descripcion="Lo más reportado primero." enlace={{ href: "/admin/reportes", etiqueta: "Ver bandeja" }} />
          {reportes.filas.length === 0 ? (
            <p className="flex items-center gap-2 rounded-tarjeta border border-dashed border-piedra-300 p-5 text-piedra-700">
              <CircleCheck aria-hidden className="size-5 text-exito-700" /> No hay reportes pendientes. ¡Todo en orden!
            </p>
          ) : (
            <ul className="divide-y divide-piedra-200 rounded-tarjeta border border-piedra-200 bg-white">
              {reportes.filas.slice(0, 5).map((r) => (
                <li key={`${r.tipo}-${r.objetivo_id}`}>
                  <Link href={`/admin/reportes/${r.tipo}/${r.objetivo_id}`} className="flex items-center gap-3 p-4 hover:bg-piedra-50">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-aviso-50 text-sm font-bold text-aviso-700">{r.reportes}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{r.nombre ?? "Contenido eliminado"}</span>
                      <span className="block text-sm text-piedra-600">
                        {TIPOS_OBJETIVO[r.tipo].etiqueta} · {MOTIVOS_REPORTE[r.motivos[0]].etiqueta} · <Tiempo fecha={r.primero} />
                      </span>
                    </span>
                    {r.oculto && <EyeOff aria-label="Ya oculto" className="size-4 text-piedra-500" />}
                    <ArrowRight aria-hidden className="size-4 text-piedra-500" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="t-sin">
          <TituloSeccion id="t-sin" titulo="Compradores sin respuesta" descripcion="Pedidos abiertos hace más de 3 días sin ninguna respuesta." />
          {sinRespuesta.length === 0 ? (
            <p className="flex items-center gap-2 rounded-tarjeta border border-dashed border-piedra-300 p-5 text-piedra-700">
              <CircleCheck aria-hidden className="size-5 text-exito-700" /> Todos los pedidos recientes tienen respuesta.
            </p>
          ) : (
            <ul className="divide-y divide-piedra-200 rounded-tarjeta border border-piedra-200 bg-white">
              {sinRespuesta.map((x) => (
                <li key={x.id}>
                  <Link href={`/admin/reportes/solicitud/${x.id}`} className="flex items-center gap-3 p-4 hover:bg-piedra-50">
                    <Megaphone aria-hidden className="size-4.5 shrink-0 text-adobe-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{x.nombre}</span>
                      <span className="block text-sm text-piedra-600">
                        {x.categoria ?? "Sin categoría"} · <Tiempo fecha={x.creado_en} />
                      </span>
                    </span>
                    <ArrowRight aria-hidden className="size-4 text-piedra-500" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-sm text-piedra-600">
            Sugerencia: si se repiten en una categoría, faltan comercios de ese rubro. Revisa la taxonomía o invita comercios.
          </p>
        </section>
      </div>
    </>
  );
}
