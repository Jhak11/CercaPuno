import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Toaster } from "sonner";
import { Encabezado } from "@/components/navegacion/encabezado";
import { BarraInferior } from "@/components/navegacion/nav-global";
import { BandejaComparador } from "@/components/comparador/bandeja-comparador";
import { SugerenciaValoracion } from "@/components/valoraciones/sugerencia-valoracion";
import { PiePagina } from "@/components/navegacion/pie-pagina";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: { default: "CercaPuno · Encuentra productos en comercios de Puno", template: "%s · CercaPuno" },
  description:
    "Busca productos específicos en comercios locales de Puno, revisa su disponibilidad y contacta al comercio por WhatsApp. Si no lo encuentras, pídelo.",
  applicationName: "CercaPuno",
};

export const viewport: Viewport = {
  themeColor: "#1a5267",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-PE" className={`${inter.variable} ${fraunces.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <Encabezado />
        <main id="contenido" className="flex-1 pb-20 md:pb-0">
          {children}
        </main>
        <PiePagina />
        <BarraInferior />
        <Suspense fallback={null}>
          <BandejaComparador />
          <SugerenciaValoracion />
        </Suspense>
        <Toaster
          position="top-center"
          toastOptions={{
            classNames: {
              toast: "!rounded-xl !border-piedra-200 !font-sans",
              actionButton: "!bg-lago-700 !text-white",
            },
          }}
        />
      </body>
    </html>
  );
}
