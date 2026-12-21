import { Download, Info, Link2, LogOut, ShieldCheck, ShoppingBag, Store } from "lucide-react";
import { salir } from "@/app/acciones/auth";
import { BotonCambiarPerfil } from "@/components/navegacion/cambio-perfil";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { AVISOS_CONFIGURABLES, datosCuenta, tiposSilenciados } from "@/lib/datos-cuenta";
import { misTiendas } from "@/lib/datos-negocios";
import { exigirSesion } from "@/lib/sesion";
import { cn, fechaLarga } from "@/lib/utils";
import {
  AbrirMiComercio,
  CambiarContrasena,
  EliminarCuenta,
  IndiceAjustes,
  InterruptoresAvisos,
  type SeccionIndice,
} from "./ajustes-cliente";
import { FormularioPerfil } from "./formulario-perfil";

export type EntornoAjustes = "sitio" | "negocios" | "admin";

/**
 * "Cuenta y ajustes", compartida por el sitio (/cuenta/perfil) y los paneles (/negocios/perfil, /admin/perfil).
 * Se ordena por la pregunta "¿esto es de la cuenta o de este perfil?" (ver docs/PropuestasSeccionPerfil.md):
 * primero lo de la cuenta (compartido), luego lo del perfil actual, después los perfiles,
 * la privacidad (lo irreversible, al final) y la sesión.
 */
export async function PerfilCuenta({
  searchParams,
  volverA,
  entorno = "sitio",
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  volverA: string;
  entorno?: EntornoAjustes;
}) {
  const [sesion, sp] = await Promise.all([exigirSesion(volverA), searchParams]);
  const [cuenta, silenciados, comercios] = await Promise.all([
    datosCuenta(sesion.id),
    tiposSilenciados(sesion.id),
    sesion.rol === "comerciante" ? misTiendas(sesion.id) : [],
  ]);
  if (!cuenta) return null;

  const rol = cuenta.rol;
  const dosPerfiles = rol === "comerciante" || rol === "administrador";
  const enComprador = entorno === "sitio";
  const nombreComercio = comercios[0]?.nombre;
  const nombrePanel = rol === "administrador" ? "CercaPuno Admin" : (nombreComercio ?? "CercaPuno Negocios");
  const perfilActual = enComprador ? "tu perfil de comprador" : rol === "administrador" ? "CercaPuno Admin" : "tu perfil de Negocios";
  const otroPerfil = !dosPerfiles ? undefined : enComprador ? nombrePanel : "tu perfil de comprador";
  const entornoPanel = rol === "administrador" ? "admin" : "negocios";

  // Avisos configurables del perfil actual (el administrador solo recibe moderación, que no se apaga)
  const grupoAvisos = enComprador ? "comprador" : entorno === "negocios" ? "negocios" : null;
  const opcionesAvisos = grupoAvisos
    ? AVISOS_CONFIGURABLES[grupoAvisos].map((o) => ({
        clave: o.clave,
        titulo: o.titulo,
        detalle: o.detalle,
        activo: !o.tipos.some((t) => silenciados.has(t)),
      }))
    : [];

  const secciones: SeccionIndice[] = [
    { id: "datos", etiqueta: "Datos personales", grupo: "Tu cuenta" },
    { id: "seguridad", etiqueta: "Inicio de sesión y seguridad" },
    { id: "notificaciones", etiqueta: "Notificaciones", grupo: "Este perfil" },
    { id: "perfiles", etiqueta: "Perfiles", grupo: "Más" },
    { id: "privacidad", etiqueta: "Privacidad y datos" },
    { id: "sesion", etiqueta: "Cerrar sesión" },
  ];

  const inicial = cuenta.nombre.trim().charAt(0).toUpperCase() || "?";
  const colorInicial = enComprador
    ? "bg-cielo-100 text-cielo-800"
    : entorno === "admin"
      ? "bg-lago-700 text-white"
      : "bg-cielo-600 text-white";

  return (
    <div className="max-w-5xl">
      {sp.aviso === "solo-comerciantes" && (
        <p role="status" className="mb-6 flex gap-2 rounded-xl bg-aviso-50 p-4 text-aviso-700">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          CercaPuno Negocios es solo para cuentas de comerciante. Si tienes un comercio, crea una cuenta de comerciante.
        </p>
      )}
      {sp.aviso === "solo-administradores" && (
        <p role="status" className="mb-6 flex gap-2 rounded-xl bg-aviso-50 p-4 text-aviso-700">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          CercaPuno Admin es solo para el equipo que administra la plataforma.
        </p>
      )}

      {/* Cabecera: quién soy, con qué correo entro y en qué perfil estoy */}
      <header className="flex flex-wrap items-center gap-4 border-b border-borde pb-6">
        <span className={cn("grid size-14 shrink-0 place-items-center rounded-full font-display text-2xl font-semibold", colorInicial)}>
          {inicial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-2xl font-semibold">{cuenta.nombre}</p>
          <p className="truncate text-piedra-700">{cuenta.correo}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-piedra-600">
            {enComprador ? <ShoppingBag aria-hidden className="size-4" /> : entorno === "admin" ? <ShieldCheck aria-hidden className="size-4" /> : <Store aria-hidden className="size-4" />}
            <span className="font-medium text-piedra-800">
              {enComprador ? "Perfil de comprador" : entorno === "admin" ? "CercaPuno Admin" : nombreComercio ? `Perfil de Negocios · ${nombreComercio}` : "Perfil de Negocios"}
            </span>
            {dosPerfiles && (
              <span>
                · también tienes{" "}
                <BotonCambiarPerfil
                  perfil={enComprador ? "panel" : "comprador"}
                  entorno={entornoPanel}
                  className="font-medium text-lago-700 underline-offset-2 hover:underline"
                >
                  {enComprador ? nombrePanel : "tu perfil de comprador"} ⇄
                </BotonCambiarPerfil>
              </span>
            )}
            {!dosPerfiles && <span>· cuenta creada el {fechaLarga(cuenta.creado_en)}</span>}
          </p>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
        <IndiceAjustes secciones={secciones} />

        <div className="min-w-0">
          {/* ---------------- Tu cuenta (compartido) ---------------- */}
          <Seccion id="datos" titulo="Datos personales" ambito={dosPerfiles ? "Compartido con tus 2 perfiles" : undefined} primera>
            <FormularioPerfil nombre={cuenta.nombre} telefono={cuenta.telefono ?? ""} otroPerfil={otroPerfil} />
          </Seccion>

          <Seccion id="seguridad" titulo="Inicio de sesión y seguridad" ambito={dosPerfiles ? "Compartido con tus 2 perfiles" : undefined}>
            <dl className="divide-y divide-borde border-t border-borde">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4">
                <dt className="text-sm text-piedra-600">Correo</dt>
                <dd className="min-w-0 break-all font-medium text-piedra-900">{cuenta.correo}</dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <dt className="text-sm text-piedra-600">Contraseña</dt>
                  <dd className="font-medium text-piedra-900">
                    <span aria-hidden>••••••••</span>
                    <span className="ml-2 text-sm font-normal text-piedra-600">
                      {cuenta.password_cambiada_en
                        ? `Cambiada el ${fechaLarga(cuenta.password_cambiada_en)}`
                        : `Sin cambios desde que creaste la cuenta (${fechaLarga(cuenta.creado_en)})`}
                    </span>
                  </dd>
                </div>
                <CambiarContrasena />
              </div>
            </dl>
          </Seccion>

          {/* ---------------- Este perfil (propio) ---------------- */}
          <Seccion id="notificaciones" titulo="Notificaciones" ambito={dosPerfiles ? `Solo en ${perfilActual}` : undefined}>
            {opcionesAvisos.length > 0 && grupoAvisos ? (
              <>
                <p className="mb-3 text-piedra-700">Elige qué avisos quieres recibir en la campana.</p>
                <InterruptoresAvisos grupo={grupoAvisos} opciones={opcionesAvisos} />
              </>
            ) : (
              <p className="text-piedra-700">En CercaPuno Admin recibes los avisos de reportes y moderación.</p>
            )}
            <p className="mt-3 text-sm text-piedra-600">
              Los avisos de moderación (contenido oculto, reportes resueltos) siempre llegan: te explican qué pasó y qué hacer.
            </p>
          </Seccion>

          {/* ---------------- Perfiles ---------------- */}
          <Seccion id="perfiles" titulo="Perfiles">
            {!dosPerfiles ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-tarjeta border border-cielo-100 bg-cielo-50 p-5">
                <div className="max-w-md">
                  <p className="font-semibold text-piedra-900">¿Tienes un comercio en Puno?</p>
                  <p className="text-piedra-700">Publica tus productos y responde pedidos con tu misma cuenta. Es gratis.</p>
                </div>
                <AbrirMiComercio />
              </div>
            ) : (
              <ul className="divide-y divide-borde border-t border-borde">
                <FilaPerfil
                  icono={<ShoppingBag aria-hidden className="size-4" />}
                  titulo="Perfil de comprador"
                  detalle="Buscar, guardar, seguir comercios y hacer pedidos."
                  actual={enComprador}
                  accion={
                    <BotonCambiarPerfil perfil="comprador" entorno={entornoPanel} className={clasesBoton("secundario")}>
                      Cambiar a comprador
                    </BotonCambiarPerfil>
                  }
                />
                <FilaPerfil
                  icono={rol === "administrador" ? <ShieldCheck aria-hidden className="size-4" /> : <Store aria-hidden className="size-4" />}
                  titulo={rol === "administrador" ? "CercaPuno Admin" : nombreComercio ? `Negocios · ${nombreComercio}` : "CercaPuno Negocios"}
                  detalle={
                    rol === "administrador"
                      ? "Reportes, moderación, comercios y usuarios."
                      : comercios.length > 1
                        ? `Tus ${comercios.length} comercios: productos, pedidos de tu rubro y reseñas.`
                        : "Productos, pedidos de tu rubro y reseñas."
                  }
                  actual={!enComprador}
                  accion={
                    <BotonCambiarPerfil perfil="panel" entorno={entornoPanel} className={clasesBoton("secundario")}>
                      Cambiar a {rol === "administrador" ? "Admin" : "Negocios"}
                    </BotonCambiarPerfil>
                  }
                />
              </ul>
            )}
          </Seccion>

          {/* ---------------- Privacidad y datos (lo irreversible, al final) ---------------- */}
          <Seccion id="privacidad" titulo="Privacidad y datos" ambito={dosPerfiles ? "Compartido con tus 2 perfiles" : undefined}>
            <div className="divide-y divide-borde border-t border-borde">
              <div className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="max-w-md">
                  <p className="font-medium text-piedra-900">Descargar mis datos</p>
                  <p className="text-sm text-piedra-600">
                    Un archivo con tu cuenta, pedidos, guardados, comercios que sigues, valoraciones
                    {rol === "comerciante" && " y tus comercios con sus productos"}.
                  </p>
                </div>
                <a href="/api/mis-datos" download className={clasesBoton("secundario")}>
                  <Download aria-hidden /> Descargar
                </a>
              </div>
              {rol !== "administrador" && (
                <div className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="max-w-md">
                    <p className="font-medium text-piedra-900">Eliminar mi cuenta</p>
                    <p className="text-sm text-piedra-600">
                      {dosPerfiles ? "Borra la cuenta y sus dos perfiles para siempre" : "Borra tu cuenta para siempre"}
                      {rol === "comerciante" ? ", incluidos tus comercios" : ""}. No se puede deshacer.
                    </p>
                  </div>
                  <EliminarCuenta conComercio={rol === "comerciante" && comercios.length > 0} />
                </div>
              )}
            </div>
          </Seccion>

          <Seccion id="sesion" titulo="Cerrar sesión">
            <form action={salir} className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-piedra-700">Cierra la sesión en este dispositivo. Tus datos no se borran.</p>
              <Boton type="submit" variante="fantasma">
                <LogOut /> Cerrar sesión
              </Boton>
            </form>
          </Seccion>
        </div>
      </div>
    </div>
  );
}

function Seccion({
  id,
  titulo,
  ambito,
  primera,
  children,
}: {
  id: string;
  titulo: string;
  /** Etiqueta de ámbito: qué es compartido y qué es solo de este perfil. */
  ambito?: string;
  primera?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`t-${id}`} className={cn("scroll-mt-28 py-8", primera ? "pt-0" : "border-t border-borde")}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`t-${id}`} className="text-xl font-semibold">
          {titulo}
        </h2>
        {ambito && (
          <p className="flex items-center gap-1.5 text-sm text-piedra-600">
            <Link2 aria-hidden className="size-3.5" /> {ambito}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

function FilaPerfil({
  icono,
  titulo,
  detalle,
  actual,
  accion,
}: {
  icono: React.ReactNode;
  titulo: string;
  detalle: string;
  actual: boolean;
  accion: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-piedra-100 text-piedra-700">{icono}</span>
        <div className="min-w-0">
          <p className="font-medium text-piedra-900">
            {titulo}
            {actual && (
              <span className="ml-2 rounded-full bg-lago-50 px-2 py-0.5 text-xs font-semibold text-lago-800">Estás aquí</span>
            )}
          </p>
          <p className="text-sm text-piedra-600">{detalle}</p>
        </div>
      </div>
      {!actual && accion}
    </li>
  );
}
