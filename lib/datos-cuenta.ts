import "server-only";
import bcrypt from "bcryptjs";
import { comoServicio, comoUsuario } from "./db";
import type { Rol } from "./jwt";

/** Datos de "Cuenta y ajustes": lo de la cuenta (compartido por los dos perfiles). */
export type DatosCuenta = {
  nombre: string;
  rol: Rol;
  telefono: string | null;
  correo: string;
  creado_en: Date;
  password_cambiada_en: Date | null;
};

export async function datosCuenta(usuarioId: string): Promise<DatosCuenta | null> {
  const [perfil, [correo]] = await Promise.all([
    comoUsuario(
      usuarioId,
      (tx) => tx<Omit<DatosCuenta, "correo">[]>`
        select nombre, rol, telefono, creado_en, password_cambiada_en from perfiles where id = ${usuarioId}::uuid`,
    ),
    comoServicio((tx) => tx<{ correo: string | null }[]>`select correo_de(${usuarioId}::uuid) as correo`),
  ]);
  if (!perfil[0]) return null;
  return { ...perfil[0], correo: correo?.correo ?? "" };
}

// ------------------------------------------------------------------ Notificaciones por perfil

/** Avisos que se pueden apagar, agrupados como los entiende el usuario. Moderación no está: no se apaga. */
export const AVISOS_CONFIGURABLES = {
  comprador: [
    {
      clave: "respuestas",
      tipos: ["respuesta_nueva", "respuesta_actualizada"],
      titulo: "Respuestas a mis pedidos",
      detalle: "Cuando un comercio responde o actualiza su respuesta a un pedido tuyo.",
    },
    {
      clave: "novedades",
      tipos: ["tienda_novedad"],
      titulo: "Novedades de comercios que sigo",
      detalle: "Productos nuevos, reposiciones y ofertas de los comercios que sigues.",
    },
    {
      clave: "resenas",
      tipos: ["valoracion_respondida"],
      titulo: "Respuestas a mis reseñas",
      detalle: "Cuando un comercio responde a una reseña que escribiste.",
    },
  ],
  negocios: [
    {
      clave: "pedidos",
      tipos: ["solicitud_nueva"],
      titulo: "Pedidos nuevos de mi rubro",
      detalle: "Cuando un comprador pide algo de tu rubro. Es la forma de captar clientes nuevos.",
    },
    {
      clave: "cerrados",
      tipos: ["solicitud_cerrada"],
      titulo: "Pedidos cerrados que respondí",
      detalle: "Cuando un comprador cierra un pedido al que respondiste.",
    },
    {
      clave: "valoraciones",
      tipos: ["valoracion_nueva"],
      titulo: "Valoraciones nuevas",
      detalle: "Cuando un comprador califica o comenta tu comercio.",
    },
  ],
} as const;

export type GrupoAvisos = keyof typeof AVISOS_CONFIGURABLES;

export async function tiposSilenciados(usuarioId: string): Promise<Set<string>> {
  const filas = await comoUsuario(
    usuarioId,
    (tx) => tx<{ tipo: string }[]>`select tipo from notificaciones_silenciadas where usuario_id = ${usuarioId}::uuid`,
  );
  return new Set(filas.map((f) => f.tipo));
}

export async function fijarSilenciados(usuarioId: string, tipos: readonly string[], activo: boolean) {
  await comoUsuario(usuarioId, (tx) =>
    activo
      ? tx`delete from notificaciones_silenciadas where usuario_id = ${usuarioId}::uuid and tipo = any(${tipos as string[]}::text[])`
      : tx`insert into notificaciones_silenciadas (usuario_id, tipo)
           select ${usuarioId}::uuid, t from unnest(${tipos as string[]}::text[]) as t
           on conflict do nothing`,
  );
}

// ------------------------------------------------------------------ Descargar mis datos

/**
 * Copia de los datos personales (derecho de acceso, Ley 29733).
 * Se lee como servicio porque authenticated solo tiene permisos por columna en algunas tablas:
 * quien llama ya verificó la sesión, y cada consulta filtra por el id de esa sesión.
 */
export async function exportarDatos(usuarioId: string) {
  const cuenta = await datosCuenta(usuarioId);
  const datos = await comoServicio(async (tx) => {
    const id = usuarioId;
    const [pedidos, guardados, seguidos, valoraciones, notificaciones, comercios] = await Promise.all([
      tx`select to_jsonb(s) as fila from solicitudes s where s.autor = ${id}::uuid order by s.creado_en`,
      tx`select jsonb_build_object('producto', p.nombre, 'producto_id', p.id, 'guardado_en', g.creado_en) as fila
         from guardados g join productos p on p.id = g.producto_id where g.usuario = ${id}::uuid`,
      tx`select jsonb_build_object('comercio', t.nombre, 'comercio_id', t.id, 'desde', f.creado_en) as fila
         from tiendas_favoritas f join tiendas t on t.id = f.tienda_id where f.usuario_id = ${id}::uuid`,
      tx`select to_jsonb(v) || jsonb_build_object('comercio', t.nombre) as fila
         from valoraciones v join tiendas t on t.id = v.tienda_id where v.usuario_id = ${id}::uuid`,
      tx`select to_jsonb(n) as fila from notificaciones n where n.usuario_id = ${id}::uuid order by n.creado_en desc`,
      tx`select (to_jsonb(t) - 'busqueda') || jsonb_build_object(
                 'productos', coalesce((select jsonb_agg(to_jsonb(p) - 'busqueda') from productos p where p.tienda_id = t.id), '[]'::jsonb)
               ) as fila
         from tiendas t where t.propietario = ${id}::uuid`,
    ]);
    const filas = (r: readonly Record<string, unknown>[]) => r.map((x) => x.fila);
    return {
      pedidos: filas(pedidos),
      productos_guardados: filas(guardados),
      comercios_que_sigo: filas(seguidos),
      valoraciones: filas(valoraciones),
      notificaciones: filas(notificaciones),
      comercios: filas(comercios),
    };
  });
  return {
    generado_en: new Date().toISOString(),
    nota: "Copia de tus datos en CercaPuno. La contraseña no se incluye: se guarda cifrada y nadie puede leerla.",
    cuenta: cuenta && {
      nombre: cuenta.nombre,
      correo: cuenta.correo,
      celular: cuenta.telefono,
      rol: cuenta.rol,
      creada_en: cuenta.creado_en,
      contrasena_cambiada_en: cuenta.password_cambiada_en,
    },
    ...datos,
  };
}

/** Comprueba la contraseña actual (antes de acciones irreversibles o de cambiarla). */
export async function contrasenaCorrecta(usuarioId: string, password: string) {
  const [f] = await comoServicio((tx) => tx<{ hash: string | null }[]>`select hash_de(${usuarioId}::uuid) as hash`);
  return f?.hash ? bcrypt.compare(password, f.hash) : false;
}
