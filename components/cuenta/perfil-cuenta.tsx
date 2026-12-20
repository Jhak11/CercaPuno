import { Info, ShieldCheck, Store } from "lucide-react";
import { BotonCambiarPerfil } from "@/components/navegacion/cambio-perfil";
import { ROLES } from "@/lib/taxonomia";
import { salir } from "@/app/acciones/auth";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { miTienda } from "@/lib/datos-negocios";
import { obtenerPerfil } from "@/lib/datos";
import { exigirSesion } from "@/lib/sesion";
import { fechaLarga } from "@/lib/utils";
import { FormularioPerfil } from "./formulario-perfil";

/**
 * Datos de la cuenta, compartidos por el sitio (/cuenta/perfil) y los paneles (/negocios/perfil, /admin/perfil).
 * En un panel no se ofrece "Ir a…": ya se está en el entorno del rol.
 */
export async function PerfilCuenta({
  searchParams,
  volverA,
  enPanel = false,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  volverA: string;
  enPanel?: boolean;
}) {
  const [sesion, sp] = await Promise.all([exigirSesion(volverA), searchParams]);
  const perfil = await obtenerPerfil(sesion.id);
  if (!perfil) return null;
  // En el sitio, un comerciante o administrador está en su perfil de comprador: se le muestran sus dos perfiles
  const conPanel = !enPanel && (perfil.rol === "comerciante" || perfil.rol === "administrador");
  const tienda = conPanel && perfil.rol === "comerciante" ? await miTienda(sesion.id) : null;

  return (
    <div className="grid max-w-3xl gap-6">
      {sp.aviso === "solo-comerciantes" && (
        <p role="status" className="flex gap-2 rounded-xl bg-aviso-50 p-4 text-aviso-700">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          CercaPuno Negocios es solo para cuentas de comerciante. Si tienes un comercio, crea una cuenta de comerciante.
        </p>
      )}
      {sp.aviso === "solo-administradores" && (
        <p role="status" className="flex gap-2 rounded-xl bg-aviso-50 p-4 text-aviso-700">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          CercaPuno Admin es solo para el equipo que administra la plataforma.
        </p>
      )}
      <section className="border-t border-borde py-6">
        <h2 className="text-xl font-semibold">Datos personales</h2>
        <p className="mt-1 text-sm text-piedra-600">
          {conPanel ? "Perfil de comprador" : `Cuenta de ${ROLES[perfil.rol].toLowerCase()}`} · creada el{" "}
          {fechaLarga(perfil.creado_en)}
        </p>
        <FormularioPerfil nombre={perfil.nombre} telefono={perfil.telefono ?? ""} />
      </section>

      {conPanel && (
        <section className="flex flex-wrap items-center justify-between gap-4 border-t border-borde py-6 last:border-b">
          <div className="max-w-md">
            <h2 className="text-xl font-semibold">Tus perfiles</h2>
            <p className="text-piedra-700">
              {perfil.rol === "comerciante"
                ? `Estás usando tu perfil de comprador. ${tienda?.nombre ?? "Tu comercio"} se gestiona en CercaPuno Negocios: productos, pedidos de tu rubro y reseñas.`
                : "Estás usando tu perfil de comprador. La moderación de reportes, comercios y usuarios está en CercaPuno Admin."}
            </p>
          </div>
          <BotonCambiarPerfil
            perfil="panel"
            entorno={perfil.rol === "administrador" ? "admin" : "negocios"}
            className={clasesBoton("primario")}
          >
            {perfil.rol === "administrador" ? <ShieldCheck /> : <Store />} Cambiar a{" "}
            {perfil.rol === "administrador" ? "CercaPuno Admin" : "CercaPuno Negocios"}
          </BotonCambiarPerfil>
        </section>
      )}

      <form action={salir}>
        <Boton type="submit" variante="secundario">
          Cerrar sesión
        </Boton>
      </form>
    </div>
  );
}
