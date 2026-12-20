import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import QRCode from "qrcode";
import { Download, Lightbulb } from "lucide-react";
import { CopiarEnlace, ImprimirCartel } from "@/components/negocios/acciones-compartir";
import { SinTienda } from "@/components/negocios/sin-tienda";
import { SeccionPanel, TituloPanel } from "@/components/panel/panel";
import { IconoWhatsApp } from "@/components/producto/boton-whatsapp";
import { clasesBoton } from "@/components/ui/boton";
import { Esqueleto } from "@/components/ui/varios";
import { miTienda } from "@/lib/datos-negocios";
import { exigirComerciante } from "@/lib/sesion";

export const metadata: Metadata = { title: "Compartir mi comercio" };

export default function PaginaCompartir() {
  return (
    <>
      <TituloPanel
        antetitulo="CercaPuno Negocios · Comercio"
        titulo="Compartir mi comercio"
        descripcion="Lleva a tus clientes de la tienda física a tu catálogo en CercaPuno: un QR para el mostrador, tu enlace corto y un mensaje listo para WhatsApp."
      />
      <Suspense fallback={<Esqueleto className="h-[30rem]" />}>
        <Contenido />
      </Suspense>
    </>
  );
}

async function Contenido() {
  const sesion = await exigirComerciante("/negocios/compartir");
  const tienda = await miTienda(sesion.id);
  if (!tienda) return <SinTienda />;

  // Dirección pública del sitio, tomada de la petición (sirve igual en local y en producción)
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "cercapuno.vercel.app";
  const protocolo = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const corto = `${protocolo}://${host}/c/${tienda.slug}`;
  const visible = corto.replace(/^https?:\/\//, "");
  const urlQr = `${corto}?ref=qr`;

  const opciones = { errorCorrectionLevel: "M" as const, margin: 1, color: { dark: "#1b222b", light: "#ffffff" } };
  const [svg, png] = await Promise.all([
    QRCode.toString(urlQr, { ...opciones, type: "svg" }),
    QRCode.toDataURL(urlQr, { ...opciones, width: 1024 }),
  ]);
  const mensaje = `¡Hola! Ahora puedes ver el catálogo de ${tienda.nombre}, con precios y disponibilidad, en CercaPuno. Síguenos para enterarte de las novedades: ${corto}`;
  const archivo = `qr-${tienda.slug}.png`;

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      {/* Cartel para imprimir: es lo único que sale en papel */}
      <section aria-labelledby="t-cartel">
        <h2 id="t-cartel" className="sr-only">
          Cartel con el QR
        </h2>
        <div
          id="cartel"
          className="imprimir-solo-cartel mx-auto max-w-sm rounded-2xl border border-borde bg-white p-7 text-center shadow-sm"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-piedra-600">Estamos en CercaPuno</p>
          <p className="mt-2 font-display text-2xl font-semibold leading-tight text-piedra-900">{tienda.nombre}</p>
          <div
            className="mx-auto mt-5 w-56 [&_svg]:h-auto [&_svg]:w-full"
            role="img"
            aria-label={`Código QR que abre ${visible}`}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
          <p className="mt-5 text-base font-medium text-piedra-900">Mira nuestro catálogo y síguenos</p>
          <p className="mt-1 text-sm text-piedra-700">Escanea con la cámara de tu celular</p>
          <p className="mt-3 break-all font-mono text-sm text-piedra-700">{visible}</p>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <ImprimirCartel />
          <a href={png} download={archivo} className={clasesBoton("secundario")}>
            <Download /> Descargar QR
          </a>
        </div>
      </section>

      <div className="grid content-start gap-10">
        <SeccionPanel
          id="t-enlace"
          titulo="Tu enlace corto"
          descripcion="Fácil de dictar y de escribir: llévalo a tus estados, redes, bolsas o tarjetas."
          sinMarco
        >
          <div className="flex flex-wrap items-center gap-3 border-y border-borde py-4">
            <code className="min-w-0 flex-1 break-all rounded-lg bg-piedra-100 px-3 py-2 text-[0.9375rem] text-piedra-900">
              {visible}
            </code>
            <CopiarEnlace url={corto} />
          </div>
        </SeccionPanel>

        <SeccionPanel
          id="t-whatsapp"
          titulo="Compartir en WhatsApp"
          descripcion="Abre WhatsApp con este mensaje listo; eliges a quién o a qué grupo enviarlo."
          sinMarco
        >
          <blockquote className="border-l-2 border-cielo-400 pl-4 text-piedra-800">{mensaje}</blockquote>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={clasesBoton("whatsapp", "md", "mt-4")}
          >
            <IconoWhatsApp className="size-5" /> Compartir en WhatsApp
          </a>
        </SeccionPanel>

        <aside aria-labelledby="t-ideas-qr" className="border-y border-borde py-4">
          <h2 id="t-ideas-qr" className="flex items-center gap-2 font-sans text-base font-semibold">
            <Lightbulb aria-hidden className="size-4.5 text-cielo-600" /> Dónde ponerlo
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-piedra-700">
            <li>En el mostrador o junto a la caja, a la altura de los ojos.</li>
            <li>En la puerta o la vitrina, para quien pasa cuando está cerrado.</li>
            <li>En tus bolsas, boletas o tarjetas de presentación.</li>
            <li>Imprímelo en tamaño A5 o más grande: se escanea mejor.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
