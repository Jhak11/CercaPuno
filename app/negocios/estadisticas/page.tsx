import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Lightbulb,
  Minus,
  Navigation,
  ShieldCheck,
  Store,
  Package,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { GraficoVisitas } from "@/components/estadisticas/grafico-visitas";
import { SinTienda } from "@/components/negocios/sin-tienda";
import { SeccionPanel, TituloPanel, VacioPanel } from "@/components/panel/panel";
import { Esqueleto } from "@/components/ui/varios";
import { miTienda } from "@/lib/datos-negocios";
import { estadisticasComercio, type Estadisticas } from "@/lib/datos-estadisticas";
import { exigirComerciante } from "@/lib/sesion";
import { cn, plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Estadísticas" };

export default function PaginaEstadisticas({ searchParams }: PageProps<"/negocios/estadisticas">) {
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios · Resumen"
        titulo="Estadísticas"
        descripcion="Cuántas personas ven tu comercio y tus productos, y cuántas piden cómo llegar."
      />
      <Suspense fallback={<Esqueleto className="h-96" />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** Variación frente al periodo anterior, con ícono + texto (nunca solo color). */
function Variacion({ actual, previo, dias }: { actual: number; previo: number; dias: number }) {
  const contra = `que los ${dias} días anteriores`;
  if (previo === 0)
    return (
      <span className="text-sm text-piedra-600">
        {actual > 0 ? "Sin datos del periodo anterior" : "Sin movimiento todavía"}
      </span>
    );
  const pct = Math.round(((actual - previo) / previo) * 100);
  const [Icono, clase, texto]: [LucideIcon, string, string] =
    pct > 0
      ? [ArrowUpRight, "text-exito-700", `${pct} % más ${contra}`]
      : pct < 0
        ? [ArrowDownRight, "text-aviso-700", `${-pct} % menos ${contra}`]
        : [Minus, "text-piedra-600", `Igual ${contra}`];
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm font-medium", clase)}>
      <Icono aria-hidden className="size-4 shrink-0" /> {texto}
    </span>
  );
}

function Cifra({
  etiqueta,
  Icono,
  actual,
  previo,
  dias,
}: {
  etiqueta: string;
  Icono: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  actual: number;
  previo: number;
  dias: number;
}) {
  return (
    <div className="py-4 sm:px-5 sm:first:pl-0">
      <dt className="flex items-center gap-1.5 text-sm text-piedra-700">
        <Icono aria-hidden className="size-4 text-piedra-500" /> {etiqueta}
      </dt>
      <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{actual.toLocaleString("es-PE")}</dd>
      <dd className="mt-0.5">
        <Variacion actual={actual} previo={previo} dias={dias} />
      </dd>
    </div>
  );
}

/** Sugerencias en lenguaje simple a partir de las cifras (máximo 3, de la más útil a la menos). */
function sugerencias(e: Estadisticas, slug: string): { texto: string; href: string; accion: string }[] {
  const s: { texto: string; href: string; accion: string }[] = [];
  const { actual: a } = e;
  const visitas = a.visita_comercio + a.visita_producto;
  if (e.masVistos.length > 0)
    s.push({
      texto: `«${e.masVistos[0].nombre}» es tu producto más visto. Confirma que su precio y su disponibilidad estén al día.`,
      href: `/negocios/productos/${e.masVistos[0].id}`,
      accion: "Revisar producto",
    });
  if (visitas >= 10 && a.como_llegar === 0)
    s.push({
      texto: "Nadie pidió cómo llegar a tu comercio. Comprueba que tu ubicación y tu horario estén bien.",
      href: "/negocios/tienda",
      accion: "Revisar mi comercio",
    });
  if (e.franja)
    s.push({
      texto: `Entre las ${e.franja.desde}:00 y las ${e.franja.hasta}:00 llegan más visitas: es un buen momento para tener el celular a mano y publicar novedades.`,
      href: "/negocios/productos",
      accion: "Ver mis productos",
    });
  if (e.seguidores.nuevos === 0)
    s.push({
      texto: "No ganaste seguidores en este periodo. Comparte el enlace o el QR de tu comercio con tus clientes.",
      href: "/negocios/compartir",
      accion: "Compartir mi comercio",
    });
  if (visitas < 10)
    s.push({
      texto: "Aún tienes pocas visitas. Los productos con precio, foto y datos al día aparecen más arriba en Buscar.",
      href: "/negocios/productos",
      accion: "Completar productos",
    });
  if (a.visita_producto >= 10 && e.franja === null)
    s.push({
      texto: "Prueba una oferta con fecha de fin para destacar en el inicio.",
      href: "/negocios/ofertas",
      accion: "Crear una oferta",
    });
  void slug;
  return s.slice(0, 3);
}

async function Contenido({ searchParams }: Pick<PageProps<"/negocios/estadisticas">, "searchParams">) {
  const sesion = await exigirComerciante("/negocios/estadisticas");
  const tienda = await miTienda(sesion.id);
  if (!tienda) return <SinTienda />;
  const sp = await searchParams;
  const dias = sp.dias === "30" ? 30 : 7;
  const e = await estadisticasComercio(sesion.id, tienda.id, dias);
  const { actual: a, previo: p } = e;
  const totalVisitas = a.visita_comercio + a.visita_producto;
  const hora = (h: number) => `${h}:00`;
  const ideas = sugerencias(e, tienda.slug);

  return (
    <div className="grid gap-12">
      {/* Periodo: un control segmentado arriba de todo */}
      <nav aria-label="Periodo" className="-mt-2 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl bg-piedra-100 p-1">
          {[7, 30].map((d) => (
            <Link
              key={d}
              href={`/negocios/estadisticas?dias=${d}`}
              aria-current={dias === d ? "page" : undefined}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-sm font-medium text-piedra-700 hover:text-piedra-900",
                dias === d && "bg-white text-piedra-900 shadow-sm",
              )}
            >
              Últimos {d} días
            </Link>
          ))}
        </div>
        <span className="text-sm text-piedra-600">Comparado con los {dias} días anteriores.</span>
      </nav>

      <section aria-labelledby="t-cifras">
        <h2 id="t-cifras" className="sr-only">
          Cifras del periodo
        </h2>
        <dl className="grid divide-y divide-borde border-y border-borde sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Cifra
            etiqueta="Visitas a tu comercio"
            Icono={Store}
            actual={a.visita_comercio}
            previo={p.visita_comercio}
            dias={dias}
          />
          <Cifra
            etiqueta="Visitas a tus productos"
            Icono={Package}
            actual={a.visita_producto}
            previo={p.visita_producto}
            dias={dias}
          />
          <Cifra
            etiqueta="Pidieron cómo llegar"
            Icono={Navigation}
            actual={a.como_llegar}
            previo={p.como_llegar}
            dias={dias}
          />
        </dl>
      </section>

      {totalVisitas === 0 && a.como_llegar === 0 ? (
        <div className="border-y border-borde">
          <VacioPanel tono="neutro" Icono={Store}>
            Aún no hay visitas en este periodo. Cuando alguien vea tu comercio o tus productos, lo verás aquí al día
            siguiente como muy tarde.
          </VacioPanel>
        </div>
      ) : (
        <>
          {ideas.length > 0 && (
            <section aria-labelledby="t-ideas" className="border-y border-borde py-5">
              <h2 id="t-ideas" className="flex items-center gap-2 font-sans text-lg font-semibold">
                <Lightbulb aria-hidden className="size-5 text-cielo-600" /> Qué puedes hacer ahora
              </h2>
              <ul className="mt-3 divide-y divide-borde">
                {ideas.map((i) => (
                  <li key={i.texto} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
                    <p className="max-w-prose text-piedra-800">{i.texto}</p>
                    <Link href={i.href} className="shrink-0 text-sm font-medium text-lago-700 enlace">
                      {i.accion}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <SeccionPanel
            id="t-dias"
            titulo="Visitas por día"
            descripcion="Visitas a tu comercio y a tus productos, sumadas. Pasa el cursor sobre un día para ver también cuántos pidieron cómo llegar."
            sinMarco
          >
            <GraficoVisitas datos={e.porDia} />
          </SeccionPanel>

          <SeccionPanel
            id="t-quien"
            titulo="Quién te visita"
            descripcion="En conjunto, sin nombres: CercaPuno no te muestra quién es cada persona."
            sinMarco
          >
            <dl className="grid divide-y divide-borde border-y border-borde sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="py-4 sm:pr-5">
                <dt className="flex items-center gap-1.5 text-sm text-piedra-700">
                  <Clock aria-hidden className="size-4 text-piedra-500" /> Horas con más visitas
                </dt>
                <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">
                  {e.franja ? `${hora(e.franja.desde)}–${hora(e.franja.hasta)}` : "—"}
                </dd>
                <dd className="text-sm text-piedra-600">
                  {e.franja
                    ? `${e.franja.pct} % de las visitas. Buen momento para responder rápido.`
                    : "Hacen falta más visitas para calcularlo."}
                </dd>
              </div>
              <div className="py-4 sm:pl-5">
                <dt className="flex items-center gap-1.5 text-sm text-piedra-700">
                  <UserCheck aria-hidden className="size-4 text-piedra-500" /> Ya te seguían
                </dt>
                <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">
                  {e.seguidorPct === null ? "—" : `${e.seguidorPct} %`}
                </dd>
                <dd className="text-sm text-piedra-600">
                  {plural(e.seguidores.total, "seguidor", "seguidores")} en total ·{" "}
                  {e.seguidores.nuevos > 0
                    ? `+${e.seguidores.nuevos} en este periodo`
                    : "ninguno nuevo en este periodo"}
                  {e.seguidores.nuevos_previos > 0 && ` (antes: +${e.seguidores.nuevos_previos})`}
                </dd>
              </div>
            </dl>
          </SeccionPanel>

          <SeccionPanel
            id="t-vistos"
            titulo="Tus productos más vistos"
            descripcion="Las 5 fichas con más visitas en el periodo."
            sinMarco
          >
            {e.masVistos.length === 0 ? (
              <p className="border-y border-borde py-4 text-sm text-piedra-600">
                Aún nadie abrió la ficha de tus productos.
              </p>
            ) : (
              <ol className="max-w-3xl divide-y divide-borde border-y border-borde">
                {e.masVistos.map((x, i) => (
                  <li key={x.id} className="flex items-baseline gap-3 py-3">
                    <span className="w-4 shrink-0 text-sm tabular-nums text-piedra-500">{i + 1}</span>
                    <Link href={`/negocios/productos/${x.id}`} className="min-w-0 flex-1 truncate font-medium enlace">
                      {x.nombre}
                    </Link>
                    <span className="shrink-0 text-sm tabular-nums text-piedra-700">
                      {plural(x.visitas, "visita", "visitas")}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </SeccionPanel>
        </>
      )}

      <aside className="flex max-w-3xl items-start gap-3 border-y border-borde py-4 text-sm text-piedra-700">
        <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-cielo-600" />
        <p>
          <strong className="text-piedra-900">Las cifras son anónimas y agregadas.</strong> Contamos visitas y pedidos
          de «Cómo llegar» por día y hora, sin guardar quién es cada persona. No contamos los mensajes de WhatsApp:
          ocurren fuera de CercaPuno y no podemos confirmarlos. Tus propias visitas no se cuentan, y cada persona suma
          una sola visita por sesión.
        </p>
      </aside>
    </div>
  );
}
