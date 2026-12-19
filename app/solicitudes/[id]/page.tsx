import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarClock, Lock, MapPin, Megaphone, MessageSquareText, Package, Store } from "lucide-react";
import { BotonWhatsApp } from "@/components/producto/boton-whatsapp";
import { InsigniaDisponibilidad } from "@/components/producto/insignia-disponibilidad";
import { AccionesAutor } from "@/components/solicitud/acciones-autor";
import { FormularioRespuesta } from "@/components/solicitud/formulario-respuesta";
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
import { obtenerSolicitud, type Respuesta } from "@/lib/datos-solicitudes";
import { obtenerSesion } from "@/lib/sesion";
import { fechaLarga, formatearPrecio, plural } from "@/lib/utils";

export default function PaginaSolicitud({ params, searchParams }: PageProps<"/solicitudes/[id]">) {
  return (
    <div className="contenedor max-w-4xl py-6">
      <Suspense fallback={<Esqueleto className="h-[30rem]" />}>
        <Detalle params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Detalle({ params, searchParams }: Pick<PageProps<"/solicitudes/[id]">, "params" | "searchParams">) {
  const [{ id }, sp, sesion] = await Promise.all([params, searchParams, obtenerSesion()]);
  const s = await obtenerSolicitud(id, sesion?.id);
  if (!s) notFound();
  const esAutor = sesion?.id === s.autor;
  const esComerciante = sesion?.rol === "comerciante" && !esAutor;

  return (
    <>
      <title>{`${s.nombre} · Solicitud · CercaPuno`}</title>
      {sesion && <MarcarLeidas enlace={`/solicitudes/${s.id}`} />}
      <MigasDePan
        className="mb-5"
        migas={
          esAutor
            ? [{ etiqueta: "Mi cuenta", href: "/cuenta/guardados" }, { etiqueta: "Mis solicitudes", href: "/cuenta/solicitudes" }, { etiqueta: s.nombre }]
            : esComerciante
              ? [{ etiqueta: "Negocios", href: "/negocios" }, { etiqueta: "Solicitudes", href: "/negocios/solicitudes" }, { etiqueta: s.nombre }]
              : [{ etiqueta: "Inicio", href: "/" }, { etiqueta: "Pedir un producto", href: "/solicitudes" }, { etiqueta: s.nombre }]
        }
      />
      {esAutor && (
        <AvisoUrl
          aviso={sp.aviso}
          mensajes={{
            publicada: "¡Solicitud publicada! Los comercios ya pueden verla. Revisa esta página para ver sus respuestas.",
            editada: "Cambios guardados.",
          }}
        />
      )}

      {s.oculto_en && (
        <AvisoModeracion className="mb-5" titulo="Ocultamos esta solicitud: los comercios ya no la ven." motivo={s.oculto_motivo} />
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
            <li className="flex items-center gap-2">
              <CalendarClock aria-hidden className="size-4 text-piedra-500" />
              Publicada <Tiempo fecha={s.creado_en} />
              {s.estado === "abierta" && <> · vence el {fechaLarga(s.expira_en).split(",")[0]}</>}
            </li>
          </ul>
          {esAutor ? (
            <div className="mt-5">
              <AccionesAutor id={s.id} estado={s.estado} />
            </div>
          ) : (
            <Reportar tipo="solicitud" id={s.id} dueno={s.autor} className="-ml-2 mt-3" />
          )}
        </div>
      </article>

      {esAutor ? (
        <RespuestasAutor respuestas={s.respuestas} nombre={s.nombre} />
      ) : esComerciante ? (
        <Suspense fallback={<Esqueleto className="mt-8 h-64" />}>
          <ZonaComerciante usuarioId={sesion!.id} solicitudId={s.id} abierta={s.estado === "abierta"} existente={s.respuestas[0] ?? null} />
        </Suspense>
      ) : (
        <section className="mt-8 flex flex-col items-start gap-4 rounded-tarjeta border border-piedra-200 bg-piedra-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex gap-2 text-piedra-800">
            <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-piedra-600" />
            Las respuestas de los comercios solo las ve quien publicó la solicitud.
          </p>
          <Link href={`/solicitudes/nueva?nombre=${encodeURIComponent(s.nombre)}`} className={clasesBoton("acento")}>
            <Megaphone /> Yo también lo busco
          </Link>
        </section>
      )}
    </>
  );
}

function RespuestasAutor({ respuestas, nombre }: { respuestas: Respuesta[]; nombre: string }) {
  return (
    <section aria-labelledby="t-respuestas" className="mt-10">
      <h2 id="t-respuestas" className="text-2xl font-semibold">Respuestas de los comercios</h2>
      {respuestas.length > 1 && <p className="mt-1 text-piedra-700">Ordenadas de menor a mayor precio para que compares.</p>}
      {respuestas.length === 0 ? (
        <EstadoVacio className="mt-4" icono={<MessageSquareText />} titulo="Aún no hay respuestas">
          Los comercios de la categoría y zona que elegiste ya pueden ver tu solicitud. Vuelve más tarde.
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
                mensaje={`Hola ${r.tienda}, vi su respuesta a mi solicitud "${nombre}" en CercaPuno. ¿Sigue disponible?`}
                etiqueta="Escribir al comercio"
                tamano="md"
                className="mt-4"
              />
              <Reportar tipo="respuesta" id={r.id} className="-ml-2 mt-2" />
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
}: {
  usuarioId: string;
  solicitudId: string;
  abierta: boolean;
  existente: Respuesta | null;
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
      {abierta ? (
        <FormularioRespuesta solicitudId={solicitudId} existente={existente} productos={productos} />
      ) : (
        <p className="rounded-xl bg-white p-4 text-piedra-700">Esta solicitud ya no recibe respuestas.{existente && ` Tu respuesta: "${existente.mensaje}"`}</p>
      )}
    </section>
  );
}
