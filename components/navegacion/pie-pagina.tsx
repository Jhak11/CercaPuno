import Link from "next/link";
import { Logo } from "./encabezado";

const GRUPOS = [
  {
    titulo: "Explorar",
    enlaces: [
      { href: "/buscar", etiqueta: "Buscar productos" },
      { href: "/comercios", etiqueta: "Directorio de comercios" },
      { href: "/pedidos", etiqueta: "Pedidos de la comunidad" },
    ],
  },
  {
    titulo: "Para comercios",
    enlaces: [
      {
        href: "/registro?rol=comerciante",
        etiqueta: "¿Tienes un comercio? Únete",
      },
      // Navegación completa (sin precarga): entrar al panel cambia de perfil y eso lo decide el proxy.
      { href: "/negocios", etiqueta: "CercaPuno Negocios", documento: true },
    ],
  },
  {
    titulo: "Ayuda",
    enlaces: [
      { href: "/como-funciona", etiqueta: "Cómo funciona" },
      { href: "/ayuda", etiqueta: "Preguntas frecuentes" },
      { href: "/terminos", etiqueta: "Términos de uso" },
      { href: "/privacidad", etiqueta: "Privacidad" },
      { href: "/creditos", etiqueta: "Créditos de imágenes" },
    ],
  },
];

export function PiePagina() {
  return (
    <footer className="zona-tinta mt-16 bg-tinta pb-24 md:pb-0">
      <div className="contenedor-ancho grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-piedra-700">
            Encuentra en los comercios de Puno lo que necesitas antes de salir de casa. Y si no está, pídelo.
          </p>
        </div>
        {GRUPOS.map((g) => (
          <nav key={g.titulo} aria-label={g.titulo}>
            <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-piedra-800">{g.titulo}</h2>
            <ul className="mt-3 space-y-2">
              {g.enlaces.map((e) => (
                <li key={e.href}>
{"documento" in e ? (
                    <a href={e.href} className="enlace text-sm text-piedra-700 hover:text-piedra-900">
                    {e.etiqueta}
                  </a>
                  ) : (
                                      <Link href={e.href} className="enlace text-sm text-piedra-700 hover:text-piedra-900">
                    {e.etiqueta}
                  </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-borde">
        <div className="contenedor-ancho py-4">
          <p className="text-xs text-piedra-600">
            CercaPuno · Proyecto académico de Interacción Humano Computador · Puno, Perú
          </p>
        </div>
      </div>
    </footer>
  );
}
