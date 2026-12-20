import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Store } from "lucide-react";
import { BotonCambiarPerfil } from "@/components/navegacion/cambio-perfil";
import { AvisoModeracion } from "@/components/moderacion/aviso-moderacion";
import { Reportar } from "@/components/moderacion/reportar";
import { MarcarLeidas } from "@/components/notificaciones/marcar-leidas";
import { AccionesAutor } from "@/components/solicitud/acciones-autor";
import { CabeceraPedido, NotaAntiguedad, RespuestasAutor, ResumenPublico } from "@/components/solicitud/detalle-pedido";
import { BotonInteres } from "@/components/solicitud/interaccion-pedido";
import { AvisoUrl } from "@/components/ui/aviso-url";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";
import { obtenerSolicitud } from "@/lib/datos-solicitudes";
import { obtenerSesion } from "@/lib/sesion";

export default function PaginaSolicitud({
  params,
  searchParams,
}: PageProps<"/pedidos/[id]">) {
  return (
    <div className="contenedor max-w-4xl py-6">
      <Suspense fallback={<Esqueleto className="h-[30rem]" />}>
        <Detalle params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Detalle({
  params,
  searchParams,
}: Pick<PageProps<"/pedidos/[id]">, "params" | "searchParams">) {
  const [{ id }, sp, sesion] = await Promise.all([
    params,
    searchParams,
    obtenerSesion(),
  ]);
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
            ? [
                { etiqueta: "Mi cuenta", href: "/cuenta/guardados" },
                { etiqueta: "Mis pedidos", href: "/cuenta/pedidos" },
                { etiqueta: s.nombre },
              ]
            : [
                { etiqueta: "Inicio", href: "/" },
                { etiqueta: "Pedidos", href: "/pedidos" },
                { etiqueta: s.nombre },
              ]
        }
      />
      {esAutor && (
        <AvisoUrl
          aviso={sp.aviso}
          mensajes={{
            publicada:
              "¡Pedido publicado! Los comercios ya pueden verlo. Revisa esta página para ver sus respuestas.",
            editada: "Cambios guardados.",
          }}
        />
      )}

      {s.oculto_en && (
        <AvisoModeracion
          className="mb-5"
          titulo="Ocultamos este pedido: los comercios ya no lo ven."
          motivo={s.oculto_motivo}
        />
      )}

      <CabeceraPedido
        s={s}
        acciones={
          esAutor ? (
            <div className="mt-5">
              <AccionesAutor id={s.id} estado={s.estado} />
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {esComerciante ? (
                // Responder es del perfil de comercio: se cambia de perfil de forma explícita
                <BotonCambiarPerfil
                  perfil="panel"
                  entorno="negocios"
                  ruta={`/negocios/pedidos/${s.id}`}
                  className={clasesBoton("primario")}
                >
                  <Store /> Responder como comercio
                </BotonCambiarPerfil>
              ) : (
                s.estado === "abierta" && (
                  <BotonInteres
                    solicitudId={s.id}
                    sigo={s.sigo}
                    interesados={s.interesados}
                    conSesion={!!sesion}
                  />
                )
              )}
              <Reportar tipo="solicitud" id={s.id} />
            </div>
          )
        }
      />

      <NotaAntiguedad s={s} />

      {esAutor ? (
        <RespuestasAutor
          respuestas={s.respuestas}
          resumen={s.resumen}
          nombre={s.nombre}
          solicitudId={s.id}
        />
      ) : (
        <>
          <ResumenPublico
            resumen={s.resumen}
            nombre={s.nombre}
            solicitudId={s.id}
            puedeMarcar={s.sigo}
          />
        </>
      )}
    </>
  );
}
