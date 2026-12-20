import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { SCRIPT_TEMA } from "@/components/ui/tema";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Títulos: sans moderna con carácter (identidad); texto: Inter (lectura). Máximo dos familias.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});

export const metadata: Metadata = {
  title: {
    default: "CercaPuno · Encuentra productos en comercios de Puno",
    template: "%s · CercaPuno",
  },
  description:
    "Busca productos específicos en comercios locales de Puno, revisa su disponibilidad y contacta al comercio por WhatsApp. Si no lo encuentras, pídelo.",
  applicationName: "CercaPuno",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#050607" },
    { media: "(prefers-color-scheme: dark)", color: "#050607" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-PE" className={`${inter.variable} ${bricolage.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="flex min-h-full flex-col">
        {/* Cada entorno pone su carcasa: (sitio) para compradores, negocios/ y admin/ para los paneles */}
        {children}
        {/* Retroalimentación con un solo tono: ícono + color + texto, 4 s, se puede cerrar */}
        <Toaster
          position="top-center"
          duration={4000}
          closeButton
          gap={10}
          offset={76}
          mobileOffset={{ top: 72 }}
          toastOptions={{
            classNames: {
              toast:
                "!rounded-2xl !border !border-borde !bg-white !font-sans !text-piedra-900 !shadow-flotante !gap-3 !py-3.5 !pl-4 !pr-4",
              title: "!text-[0.9375rem] !font-semibold",
              description: "!text-sm !text-piedra-600",
              icon: "!size-5",
              success: "!border-l-4 !border-l-exito-600 [&_[data-icon]]:!text-exito-600",
              error: "!border-l-4 !border-l-error-600 [&_[data-icon]]:!text-error-600",
              warning: "!border-l-4 !border-l-aviso-600 [&_[data-icon]]:!text-aviso-600",
              info: "!border-l-4 !border-l-lago-600 [&_[data-icon]]:!text-lago-600",
              actionButton:
                "!h-8 !rounded-lg !bg-lago-700 !px-3 !text-sm !font-semibold !text-white hover:!bg-lago-800",
              cancelButton: "!h-8 !rounded-lg !bg-piedra-100 !px-3 !text-sm !text-piedra-800",
              closeButton: "!border-borde !bg-white !text-piedra-600 hover:!bg-piedra-100",
            },
          }}
        />
      </body>
    </html>
  );
}
