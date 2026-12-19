import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarClock, Eye, History, Lock, MapPin, MessageCircle, MessageSquareText, Package, Store, ThumbsDown, Users } from "lucide-react";
import { BotonWhatsApp } from "@/components/producto/boton-whatsapp";
import { InsigniaDisponibilidad } from "@/components/producto/insignia-disponibilidad";
import { AccionesAutor } from "@/components/solicitud/acciones-autor";
import { FormularioRespuesta } from "@/components/solicitud/formulario-respuesta";
import { BotonInteres, BotonNoTenia } from "@/components/solicitud/interaccion-pedido";
import { InsigniaEstadoSolicitud } from "@/components/solicitud/tarjeta-solicitud";
import { MarcarLeidas } from "@/components/notificaciones/marcar-leidas";
import { AvisoModeracion } from "@/components/moderacion/aviso-moderacion";
import { Reportar } from "@/components/moderacion/reportar";
import { AvisoUrl } from "@/components/ui/aviso-url";
import { clasesBoton } from "@/components/ui/boton";
import { IconoCategoria } from "@/components/ui/icono-categoria";
import { Tiempo } from "@/components/ui/tiempo";
import { Esqueleto, EstadoVacio, MigasDePan } from "@/components/ui/varios";
import { miTienda, misProductos } from "@/lib/datos-negocios";
import { obtenerSolicitud, type Respuesta, type RespuestaPublica } from "@/lib/datos-solicitudes";
import { obtenerSesion } from "@/lib/sesion";
import { fechaLarga, formatearPrecio, plural } from "@/lib/utils";

export default function PaginaSolicitud({ params, searchParams }: PageProps<"/pedidos/[id]">) {
  return (
    <div className="contenedor max-w-4xl py-6">
      <Suspense fallback={<Esqueleto className="h-[30rem]" />}>
        <Detalle params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Detalle({ params, searchParams }: Pick<PageProps<"/pedidos/[id]">, "params" | "searchParams">) {
  const [{ id }, sp, sesion] = await Promise.all([params, searchParams, obtenerSesion()]);
  const s = await obtenerSolicitud(id, sesion?.id);
  if (!s) notFound();
  const esAutor = s.mia;
  const esComerciante = sesion?.rol === "comerciante" && !esAutor;

  return (
    <>
      <title>{`${s.nombre} · Pedido · CercaPuno`}</title>
      {sesion && <MarcarLeidas enlace={`/pedidos/${s.id}`} />}
      <MigasDePan
        className="mb-5"
        migas={
          esAutor
            ? [{ etiqueta: "Mi cuenta", href: "/cuenta/guardados" }, { etiqueta: "Mis pedidos", href: "/cuenta/pedidos" }, { etiqueta: s.nombre }]
            : esComerciante
              ? [{ etiqueta: "Negocios", href: "/negocios" }, { etiqueta: "Pedidos", href: "/negocios/pedidos" }, { etiqueta: s.nombre }]
              : [{ etiqueta: "Inicio", href: "/" }, { etiqueta: "Pedidos", href: "/pedidos" }, { etiqueta: s.nombre }]
        }
      />
      {esAutor && (
        <AvisoUrl
          aviso={sp.aviso}
          mensajes={{
            publicada: "¡Pedido publicado! Los comercios ya pueden verlo. Revisa esta página para ver sus respuestas.",
            editada: "Cambios guardados.",
          }}
        />
      )}

      {s.oculto_en && (
        <AvisoModeracion className="mb-5" titulo="Ocultamos este pedido: los comercios ya no lo ven." motivo={s.oculto_motivo} />
      )}

      <article className="grid gap-6 rounded-3xl border border-piedra-200 bg-white p-5 sm:grid-cols-[200px_1fr] sm:p-7">
        <div className="relative grid aspect-square place-items-center overflow-hidden rounded-2xl bg-adobe-50 text-adobe-700">
          {s.foto_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.foto_url} alt={`Foto de referencia de ${s.nombre}`} className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <IconoCategoria nombre={s.categoria_icono} className="size-16" />
          )}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <InsigniaEstadoSolicitud estado={s.estado} />
            {s.categoria && <span className="text-sm font-medium uppercase tracking-wide text-piedra-600">{s.categoria}</span>}
          </div>
          <h1 className="mt-2 text-3xl font-semibold leading-tight">{s.nombre}</h1>
          {s.caracteristicas && <p className="mt-3 whitespace-pre-line text-piedra-800">{s.caracteristicas}</p>}
          <ul className="mt-4 grid gap-1.5 text-sm text-piedra-700">
            <li className="flex items-center gap-2"><MapPin aria-hidden className="size-4 text-piedra-500" /> {s.zona ?? "Cualquier zona de Puno"}</li>
            <li className="flex items-center gap-2"><MessageSquareText aria-hidden className="size-4 text-piedra-500" /> {plural(s.num_respuestas, "respuesta")}</li>
            {s.interesados > 0 && (
              <li className="flex items-center gap-2">
                <Users aria-hidden className="size-4 text-piedra-500" />
                {s.interesados === 1 ? "1 persona más lo busca" : `${s.interesados} personas más lo buscan`}
              </li>
            )}
            <li className="flex items-center gap-2">
              <CalendarClock aria-hidden className="size-4 text-piedra-500" />
              Publicado <Tiempo fecha={s.creado_en} />
              {s.estado === "abierta" && <> · vence el {fechaLarga(s.expira_en).split(",")[0]}</>}
            </li>
          </ul>
          {esAutor ? (
            <div className="mt-5">
              <AccionesAutor id={s.id} estado={s.estado} />
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {!esComerciante && s.estado === "abierta" && (
                <BotonInteres solicitudId={s.id} sigo={s.sigo} interesados={s.interesados} conSesion={!!sesion} />
              )}
              <Reportar tipo="solicitud" id={s.id} />
            </div>
          )}
        </div>
      </article>

      {s.antiguo && s.resumen.length > 0 && (
        <p className="mt-6 flex gap-2 rounded-xl bg-aviso-50 p-3.5 text-sm text-aviso-700">
          <History aria-hidden className="mt-0.5 size-4 shrink-0" />
          {s.estado === "abierta" ? "Este pedido tiene más de un mes" : "Este pedido ya está cerrado"}: confirma con el comercio que todavía lo tenga antes de ir.
        </p>
      )}

      {esAutor ? (
        <RespuestasAutor respuestas={s.respuestas} resumen={s.resumen} nombre={s.nombre} solicitudId={s.id} />
      ) : (
        <>
          {esComerciante && (
            <Suspense fallback={<Esqueleto className="mt-8 h-64" />}>
              <ZonaComerciante
                usuarioId={sesion!.id}
                solicitudId={s.id}
                abierta={s.estado === "abierta"}
                existente={s.respuestas[0] ?? null}
                contacto={s.contacto}
              />
            </Suspense>
          )}
          <ResumenPublico resumen={s.resumen} nombre={s.nombre} solicitudId={s.id} puedeMarcar={s.sigo} />
        </>
      )}
    </>
  );
}

/**
 * Resumen público de las respuestas: sirve a cualquiera que busque lo mismo.
 * Nunca muestra el mensaje; el precio solo si el comercio lo permitió.
 */
function ResumenPublico({
  resumen,
  nombre,
  solicitudId,
  puedeMarcar,
}: {
  resumen: RespuestaPublica[];
  nombre: string;
  solicitudId: string;
  puedeMarcar: boolean;
}) {
  return (
    <section aria-labelledby="t-resumen" className="mt-10">
      <h2 id="t-resumen" className="text-2xl font-semibold">Comercios que respondieron</h2>
      <p className="mt-1 flex gap-2 text-sm text-piedra-700">
        <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-piedra-500" />
        Ves qué comercios lo tienen. El mensaje y el precio cotizado solo los ve quien publicó, salvo que el comercio muestre su precio.
      </p>
      {resumen.length === 0 ? (
        <EstadoVacio className="mt-4" icono={<MessageSquareText />} titulo="Aún no responde ningún comercio">
          Súmate con «Yo también lo busco» y te avisaremos cuando alguien responda.
        </EstadoVacio>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {resumen.map((r) => (
            <li key={r.id} className="flex flex-col rounded-tarjeta border border-piedra-200 bg-white p-4 shadow-tarjeta">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/comercios/${r.tienda_slug}`} className="flex items-center gap-2 font-semibold hover:text-lago-700 hover:underline">
                    <Store aria-hidden className="size-4 shrink-0 text-adobe-600" /> <span className="truncate">{r.tienda}</span>
                  </Link>
                  <p className="text-sm text-piedra-600">{r.zona ?? "Puno"} · <Tiempo fecha={r.creado_en} /></p>
                </div>
                {r.precio !== null && <p className="shrink-0 text-xl font-bold">{formatearPrecio(r.precio)}</p>}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <InsigniaDisponibilidad estado={r.disponibilidad} completa />
                {r.producto_id && (
                  <Link href={`/producto/${r.producto_id}`} className="inline-flex items-center gap-1 text-sm font-medium text-lago-700 hover:underline">
                    <Package aria-hidden className="size-4" /> {r.producto}
                  </Link>
                )}
              </div>
              {r.no_tenia > 0 && (
                <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-error-700">
                  <ThumbsDown aria-hidden className="size-4" />
                  {r.no_tenia === 1 ? "1 persona dice que no lo tenía" : `${r.no_tenia} personas dicen que no lo tenían`}
                </p>
              )}
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                <BotonWhatsApp
                  numero={r.tienda_whatsapp}
                  destinatario={r.tienda}
                  tienda={{ id: r.tienda_id, slug: r.tienda_slug }}
                  mensaje={`Hola ${r.tienda}, vi en CercaPuno que respondieron a un pedido de "${nombre}". ¿Todavía lo tienen?`}
                  etiqueta="Escribir al comercio"
                  tamano="md"
                />
                {puedeMarcar && <BotonNoTenia respuestaId={r.id} solicitudId={solicitudId} marcada={r.marcada_por_mi} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RespuestasAutor({
  respuestas,
  resumen,
  nombre,
  solicitudId,
}: {
  respuestas: Respuesta[];
  resumen: RespuestaPublica[];
  nombre: string;
  solicitudId: string;
}) {
  const marcas = new Map(resumen.map((r) => [r.id, r]));
  return (
    <section aria-labelledby="t-respuestas" className="mt-10">
      <h2 id="t-respuestas" className="text-2xl font-semibold">Respuestas de los comercios</h2>
      {respuestas.length > 1 && <p className="mt-1 text-piedra-700">Ordenadas de menor a mayor precio para que compares.</p>}
      <p className="mt-1 flex gap-2 text-sm text-piedra-600">
        <Eye aria-hidden className="mt-0.5 size-4 shrink-0" />
        Otras personas solo ven qué comercio respondió y si lo tiene; el mensaje y el precio son solo para ti.
      </p>
      {respuestas.length === 0 ? (
        <EstadoVacio className="mt-4" icono={<MessageSquareText />} titulo="Aún no hay respuestas">
          Los comercios de la categoría y zona que elegiste ya pueden ver tu pedido. Vuelve más tarde.
        </EstadoVacio>
      ) : (
        <ul className="mt-4 grid gap-3">
          {respuestas.map((r, i) => (
            <li key={r.id} className="rounded-tarjeta border border-piedra-200 bg-white p-5 shadow-tarjeta">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/comercios/${r.tienda_slug}`} className="flex items-center gap-2 text-lg font-semibold hover:text-lago-700 hover:underline">
                    <Store aria-hidden className="size-5 text-adobe-600" /> {r.tienda}
                  </Link>
                  <p className="text-sm text-piedra-600">{r.zona} · respondió <Tiempo fecha={r.creado_en} /></p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold">{formatearPrecio(r.precio)}</p>
                  {i === 0 && respuestas.length > 1 && r.precio !== null && <p className="text-xs font-semibold text-exito-700">Mejor precio</p>}
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-piedra-800">{r.mensaje}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <InsigniaDisponibilidad estado={r.disponibilidad} completa />
                {r.producto_id && (
                  <Link href={`/producto/${r.producto_id}`} className="inline-flex items-center gap-1 text-sm font-medium text-lago-700 hover:underline">
                    <Package aria-hidden className="size-4" /> Ver producto: {r.producto}
                  </Link>
                )}
              </div>
              <BotonWhatsApp
                numero={r.tienda_whatsapp}
                destinatario={r.tienda}
                tienda={{ id: r.tienda_id, slug: r.tienda_slug }}
                mensaje={`Hola ${r.tienda}, vi su respuesta a mi pedido "${nombre}" en CercaPuno. ¿Sigue disponible?`}
                etiqueta="Escribir al comercio"
                tamano="md"
                className="mt-4"
              />
              <div className="-ml-2 mt-2 flex flex-wrap items-center gap-1">
                <BotonNoTenia respuestaId={r.id} solicitudId={solicitudId} marcada={marcas.get(r.id)?.marcada_por_mi ?? false} />
                <Reportar tipo="respuesta" id={r.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function ZonaComerciante({
  usuarioId,
  solicitudId,
  abierta,
  existente,
  contacto,
}: {
  usuarioId: string;
  solicitudId: string;
  abierta: boolean;
  existente: Respuesta | null;
  contacto: string | null;
}) {
  const tienda = await miTienda(usuarioId);
  if (!tienda) {
    return (
      <EstadoVacio
        className="mt-8"
        icono={<Store />}
        titulo="Registra tu comercio para responder"
        acciones={<Link href="/negocios/tienda" className={clasesBoton("primario")}>Registrar mi comercio</Link>}
      />
    );
  }
  const productos = (await misProductos(usuarioId)).filter((p) => p.activo).map((p) => ({ id: p.id, nombre: p.nombre }));
  return (
    <section aria-labelledby="t-responder" className="mt-8 rounded-3xl border border-lago-100 bg-lago-50/60 p-5 sm:p-7">
      <h2 id="t-responder" className="text-2xl font-semibold">{existente ? "Tu respuesta" : "Responder como " + tienda.nombre}</h2>
      {existente?.oculto_en && (
        <AvisoModeracion className="mt-3" titulo="Ocultamos tu respuesta: el comprador ya no la ve." motivo={existente.oculto_motivo} />
      )}
      <p className="mb-5 mt-1 text-piedra-700">El comprador verá tu mensaje, precio y un botón para escribirte por WhatsApp.</p>
      {existente && contacto && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-exito-100">
          <p className="flex gap-2 text-sm text-piedra-800">
            <MessageCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-exito-700" />
            El comprador compartió su WhatsApp con los comercios que respondan. Puedes escribirle tú.
          </p>
          <BotonWhatsApp
            numero={contacto}
            destinatario="el comprador"
            mensaje={`Hola, le escribo de ${tienda.nombre} por su pedido en CercaPuno.`}
            etiqueta="Escribir al comprador"
            tamano="md"
          />
        </div>
      )}
      {abierta ? (
        <FormularioRespuesta solicitudId={solicitudId} existente={existente} productos={productos} />
      ) : (
        <p className="rounded-xl bg-white p-4 text-piedra-700">Este pedido ya no recibe respuestas.{existente && ` Tu respuesta: "${existente.mensaje}"`}</p>
      )}
    </section>
  );
}
