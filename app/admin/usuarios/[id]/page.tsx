import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Mail, Phone, ScrollText, ShieldAlert, Store } from "lucide-react";
import { BotonSuspenderUsuario, SelectorRol } from "@/components/admin/acciones";
import { InsigniaEstado } from "@/components/admin/varios";
import { Tiempo } from "@/components/ui/tiempo";
import { Esqueleto, MigasDePan } from "@/components/ui/varios";
import { obtenerUsuario, solicitudesDeUsuario } from "@/lib/datos-admin";
import { exigirAdmin } from "@/lib/sesion";
import { ROLES } from "@/lib/taxonomia";
import { fechaLarga, formatearTelefono } from "@/lib/utils";

export const metadata: Metadata = { title: "Usuario · CercaPuno Admin" };

export default function PaginaUsuario({ params }: PageProps<"/admin/usuarios/[id]">) {
  return (
    <Suspense fallback={<Esqueleto className="h-96" />}>
      <Detalle params={params} />
    </Suspense>
  );
}

async function Detalle({ params }: { params: PageProps<"/admin/usuarios/[id]">["params"] }) {
  const { id } = await params;
  const s = await exigirAdmin(`/admin/usuarios/${id}`);
  const u = await obtenerUsuario(s.id, id);
  if (!u) notFound();
  const solicitudes = await solicitudesDeUsuario(s.id, id);
  const yo = u.id === s.id;

  return (
    <>
      <MigasDePan
        className="mb-4"
        migas={[
          { etiqueta: "Admin", href: "/admin" },
          { etiqueta: "Usuarios", href: "/admin/usuarios" },
          { etiqueta: u.nombre },
        ]}
      />

      <section className="rounded-tarjeta border border-borde bg-white p-5 shadow-tarjeta">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-titulo font-semibold">{u.nombre}</h1>
              <span className="rounded-md bg-piedra-100 px-2 py-0.5 text-xs font-semibold text-piedra-700">
                {ROLES[u.rol]}
              </span>
              <InsigniaEstado estado={u.suspendido_en ? "suspendida" : "activa"} />
            </div>
            <ul className="mt-2 grid gap-1 text-sm text-piedra-700">
              <li className="flex items-center gap-1.5">
                <Mail aria-hidden className="size-4 text-piedra-500" /> {u.email}
              </li>
              {u.telefono && (
                <li className="flex items-center gap-1.5">
                  <Phone aria-hidden className="size-4 text-piedra-500" /> {formatearTelefono(u.telefono)}
                </li>
              )}
              <li>Cuenta creada el {fechaLarga(u.creado_en)}</li>
            </ul>
          </div>
          {yo ? (
            <p className="max-w-xs rounded-xl bg-piedra-100 p-3 text-sm text-piedra-700">
              Es tu cuenta: otro administrador debe cambiar su rol o suspenderla.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <SelectorRol id={u.id} nombre={u.nombre} rol={u.rol} tieneTienda={!!u.tienda_id} />
              <BotonSuspenderUsuario
                id={u.id}
                nombre={u.nombre}
                suspendido={!!u.suspendido_en}
                tieneTienda={!!u.tienda_id}
              />
            </div>
          )}
        </div>
        {u.suspendido_en && (
          <p className="mt-4 flex gap-2 rounded-xl bg-error-50 p-3 text-sm text-error-700">
            <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              Suspendida <Tiempo fecha={u.suspendido_en} />. Motivo: {u.suspendido_motivo}
            </span>
          </p>
        )}
      </section>

      <dl className="mt-4 grid grid-cols-3 gap-3">
        {[
          ["Pedidos", u.solicitudes],
          ["Reportes hechos", u.reportes_hechos],
          ["Reportes recibidos", u.reportes_recibidos],
        ].map(([e, v]) => (
          <div key={e} className="rounded-tarjeta border border-borde bg-white p-4 shadow-tarjeta">
            <dt className="text-sm text-piedra-700">{e}</dt>
            <dd className="text-2xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>

      {u.tienda_id && (
        <section className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-tarjeta border border-borde bg-white p-5 shadow-tarjeta">
          <div className="flex items-center gap-3">
            <Store aria-hidden className="size-5 text-adobe-600" />
            <div>
              <h2 className="font-semibold">{u.tienda_nombre}</h2>
              <InsigniaEstado estado={u.tienda_suspendida ? "suspendida" : "activa"} />
            </div>
          </div>
          <Link href={`/admin/tiendas/${u.tienda_id}`} className="font-medium text-lago-700 enlace">
            Gestionar comercio
          </Link>
        </section>
      )}

      <section className="mt-6" aria-labelledby="t-sol">
        <h2 id="t-sol" className="mb-3 text-xl font-semibold">
          Últimos pedidos
        </h2>
        {solicitudes.length === 0 ? (
          <p className="text-piedra-700">No ha publicado pedidos.</p>
        ) : (
          <ul className="divide-y divide-borde rounded-tarjeta border border-borde bg-white animar-entrada shadow-tarjeta overflow-hidden">
            {solicitudes.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 p-4 interactivo hover:bg-piedra-50/70">
                <Link
                  href={`/admin/reportes/solicitud/${x.id}`}
                  className="inline-flex items-center gap-1 font-medium hover:underline"
                >
                  {x.nombre}
                </Link>
                <span className="flex items-center gap-2 text-sm text-piedra-600">
                  {x.oculto_en && <InsigniaEstado estado="oculto" />} <Tiempo fecha={x.creado_en} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        href={`/admin/bitacora?objetivo=${u.id}`}
        className="mt-6 inline-flex items-center gap-1 font-medium text-lago-700 enlace"
      >
        <ScrollText aria-hidden className="size-4" /> Ver acciones sobre esta cuenta en la bitácora
      </Link>
    </>
  );
}
