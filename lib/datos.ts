import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { comoAnon, comoUsuario, esUuid } from "./db";
import { MAX_MAPA, POR_PAGINA, type FiltrosBusqueda } from "./busqueda";
import type { EstadoAperturaDatos } from "./horario";
import type { Rol } from "./jwt";
import type { Disponibilidad } from "./taxonomia";

// ---------------------------------------------------------------- Tipos

export type Categoria = {
  id: number;
  nombre: string;
  slug: string;
  icono: string;
  padre_id: number | null;
  /** Foto para el inicio (la elige el administrador). */
  imagen_url: string | null;
};
export type CategoriaConHijas = Categoria & { hijas: Categoria[] };

export type Zona = { id: number; nombre: string; slug: string; lat: number | null; lng: number | null };

export type ProductoResumen = {
  id: string;
  nombre: string;
  precio: number | null;
  foto_url: string | null;
  disponibilidad: Disponibilidad;
  actualizado_en: Date;
  categoria_id: number;
  categoria: string;
  categoria_icono: string;
  tienda_id: string;
  tienda: string;
  tienda_slug: string;
  zona: string | null;
  distancia_km: number | null;
  /** Oferta vigente hoy (la mejor entre la del producto y las del comercio); null sin oferta. */
  precio_oferta: number | null;
  descuento: number | null;
  oferta_hasta: Date | null;
};

export type ProductoDetalle = ProductoResumen & {
  descripcion: string | null;
  /** Fotos adicionales de la galería (la principal es foto_url) */
  fotos_extra: string[];
  etiquetas: string[];
  categoria_slug: string;
  categoria_padre_id: number | null;
  categoria_padre: string | null;
  tienda_whatsapp: string;
  tienda_direccion: string | null;
  tienda_referencia: string | null;
  tienda_horario: string | null;
  tienda_lat: number | null;
  tienda_lng: number | null;
  tienda_valoracion: number | null;
  tienda_valoraciones: number;
  apertura: EstadoApertura;
  /** Nombre de la campaña del comercio, si la oferta viene de una ("Campaña de frío"). */
  oferta_titulo: string | null;
};

/** Estado de apertura calculado en la BD con la hora de Puno (America/Lima). */
export type EstadoApertura = EstadoAperturaDatos;

export type Turno = { dia: number; abre: string; cierra: string };

export type TiendaResumen = {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string | null;
  rubro: string | null;
  rubro_icono: string | null;
  zona: string | null;
  horario: string | null;
  productos_activos: number;
  actualizado_en: Date | null;
  valoracion_promedio: number | null;
  valoraciones_total: number;
  apertura: EstadoApertura;
  portada_url: string | null;
  logo_url: string | null;
  /** Aviso vigente del comercio (null si no hay o ya venció). */
  aviso: string | null;
  lat: number | null;
  lng: number | null;
  productos_disponibles: number;
};

export type TiendaDetalle = TiendaResumen & {
  whatsapp: string;
  direccion: string | null;
  referencia: string | null;
  zona_id: number | null;
  rubro_id: number | null;
  /** Aviso tal como lo guardó el comercio (para el formulario), con su vencimiento. */
  aviso_texto?: string | null;
  aviso_hasta?: string | null;
  /** Solo en el comercio propio (miTienda): suspensión por moderación. */
  suspendida_en?: Date | null;
  suspendida_motivo?: string | null;
};

// ---------------------------------------------------------------- Catálogos (cacheados)

export async function obtenerCategorias(): Promise<CategoriaConHijas[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categorias");
  const filas = await comoAnon(
    (tx) =>
      tx<Categoria[]>`select id, nombre, slug, icono, padre_id, imagen_url from categorias order by orden, nombre`,
  );
  const padres = filas.filter((c) => c.padre_id === null);
  return padres.map((p) => ({ ...p, hijas: filas.filter((c) => c.padre_id === p.id) }));
}

export async function obtenerZonas(): Promise<Zona[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("zonas");
  return comoAnon(
    (tx) => tx<Zona[]>`
      select id, nombre, slug, lat::float8 as lat, lng::float8 as lng
      from zonas order by (slug = 'otras'), nombre`,
  );
}

// ---------------------------------------------------------------- Productos

/**
 * Datos públicos (rol anon): se cachean unos minutos para que la precarga de enlaces
 * los resuelva antes del clic. Toda acción que cambie productos, tiendas o valoraciones
 * llama a updateTag(ETIQUETA_CATALOGO), así el cambio se ve al instante.
 */
export const ETIQUETA_CATALOGO = "catalogo";

export async function buscarProductos(f: FiltrosBusqueda) {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  const filas = await comoAnon(
    (tx) => tx<(ProductoResumen & { total: string })[]>`
      select * from buscar_productos(
        q           => ${f.q || null},
        p_categoria => ${f.cat}::smallint,
        p_disp      => ${f.disp}::disponibilidad,
        p_zona      => ${f.zona}::smallint,
        p_min       => ${f.min}::numeric,
        p_max       => ${f.max}::numeric,
        p_lat       => ${f.lat}::float8,
        p_lng       => ${f.lng}::float8,
        p_radio_km  => ${f.radio}::float8,
        p_abierta   => ${f.abierto ? true : null}::boolean,
        p_oferta    => ${f.oferta ? true : null}::boolean,
        p_orden     => ${f.orden},
        p_limite    => ${POR_PAGINA},
        p_offset    => ${(f.pag - 1) * POR_PAGINA}
      )`,
  );
  return { productos: filas as ProductoResumen[], total: filas.length ? Number(filas[0].total) : 0 };
}

// ---------------------------------------------------------------- Vista de mapa

export type ProductoEnMapa = Pick<ProductoResumen, "id" | "nombre" | "precio" | "disponibilidad" | "descuento">;

/** Un comercio con sus productos que coinciden con la búsqueda (un marcador). */
export type TiendaEnMapa = {
  id: string;
  nombre: string;
  slug: string;
  zona: string | null;
  lat: number | null;
  lng: number | null;
  distancia_km: number | null;
  valoracion_promedio: number | null;
  valoraciones_total: number;
  apertura: EstadoApertura;
  /** Precio más bajo entre sus coincidencias */
  desde: number | null;
  /** Mejor disponibilidad: decide el color del marcador */
  mejorDisp: Disponibilidad;
  productos: ProductoEnMapa[];
};

const RANGO_DISP: Record<Disponibilidad, number> = { disponible: 0, por_confirmar: 1, agotado: 2 };

/** Todos los resultados de la búsqueda (sin paginar) agrupados por tienda, con sus coordenadas. */
export async function resultadosEnMapa(f: FiltrosBusqueda) {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  type Fila = ProductoResumen & {
    total: string;
    lat: number | null;
    lng: number | null;
    valoracion_promedio: number | null;
    valoraciones_total: number;
    apertura: EstadoApertura;
  };
  const filas = await comoAnon(
    (tx) => tx<Fila[]>`
      select b.*, t.lat::float8 as lat, t.lng::float8 as lng,
             t.valoracion_promedio::float8 as valoracion_promedio, t.valoraciones_total,
             to_jsonb(ea) as apertura
      from buscar_productos(
        q           => ${f.q || null},
        p_categoria => ${f.cat}::smallint,
        p_disp      => ${f.disp}::disponibilidad,
        p_zona      => ${f.zona}::smallint,
        p_min       => ${f.min}::numeric,
        p_max       => ${f.max}::numeric,
        p_lat       => ${f.lat}::float8,
        p_lng       => ${f.lng}::float8,
        p_radio_km  => ${f.radio}::float8,
        p_abierta   => ${f.abierto ? true : null}::boolean,
        p_oferta    => ${f.oferta ? true : null}::boolean,
        p_orden     => ${f.orden},
        p_limite    => ${MAX_MAPA},
        p_offset    => 0
      ) b
      join tiendas t on t.id = b.tienda_id
      cross join lateral estado_apertura(t.id) ea`,
  );
  // Agrupa respetando el orden de la búsqueda: la primera aparición decide la posición del comercio
  const tiendas = new Map<string, TiendaEnMapa>();
  for (const r of filas) {
    let t = tiendas.get(r.tienda_id);
    if (!t) {
      t = {
        id: r.tienda_id,
        nombre: r.tienda,
        slug: r.tienda_slug,
        zona: r.zona,
        lat: r.lat,
        lng: r.lng,
        distancia_km: r.distancia_km,
        valoracion_promedio: r.valoracion_promedio,
        valoraciones_total: r.valoraciones_total,
        apertura: r.apertura,
        desde: null,
        mejorDisp: r.disponibilidad,
        productos: [],
      };
      tiendas.set(r.tienda_id, t);
    }
    // En el mapa se muestra el precio vigente (con la oferta ya aplicada)
    const precio = r.precio_oferta ?? r.precio;
    t.productos.push({ id: r.id, nombre: r.nombre, precio, disponibilidad: r.disponibilidad, descuento: r.descuento });
    if (precio !== null && r.disponibilidad !== "agotado" && (t.desde === null || precio < t.desde)) t.desde = precio;
    if (RANGO_DISP[r.disponibilidad] < RANGO_DISP[t.mejorDisp]) t.mejorDisp = r.disponibilidad;
  }
  // Si todo está agotado, el "desde" usa igual el precio más bajo
  for (const t of tiendas.values()) {
    if (t.desde === null) {
      const precios = t.productos.map((p) => p.precio).filter((p): p is number => p !== null);
      t.desde = precios.length ? Math.min(...precios) : null;
    }
  }
  const lista = [...tiendas.values()];
  return {
    total: filas.length ? Number(filas[0].total) : 0,
    mostrados: filas.length,
    conUbicacion: lista.filter((t) => t.lat !== null && t.lng !== null),
    sinUbicacion: lista.filter((t) => t.lat === null || t.lng === null),
  };
}

export async function productosRecientes(limite = 8) {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  return comoAnon(
    (tx) => tx<ProductoResumen[]>`
      select * from buscar_productos(p_orden => 'recientes', p_limite => ${limite})
      where disponibilidad <> 'agotado'`,
  );
}

export async function productosDeTienda(
  tiendaId: string,
  opciones: { excluir?: string; limite?: number; disp?: Disponibilidad | null } = {},
) {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  const filas = await comoAnon(
    (tx) => tx<ProductoResumen[]>`
      select * from buscar_productos(
        p_tienda => ${tiendaId}::uuid, p_disp => ${opciones.disp ?? null}::disponibilidad,
        p_orden => 'recientes', p_limite => ${opciones.limite ?? 100})`,
  );
  return filas.filter((p) => p.id !== opciones.excluir);
}

/** Catálogo público de un comercio con búsqueda y paginación. */
export async function catalogoDeTienda(
  tiendaId: string,
  f: { q?: string; disp?: Disponibilidad | null; pagina: number; porPagina: number },
) {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  const q = f.q?.trim() || null;
  const filas = await comoAnon(
    (tx) => tx<(ProductoResumen & { total: string })[]>`
      select * from buscar_productos(
        q => ${q}, p_tienda => ${tiendaId}::uuid, p_disp => ${f.disp ?? null}::disponibilidad,
        p_orden => ${q ? "relevancia" : "recientes"}, p_limite => ${f.porPagina}, p_offset => ${(f.pagina - 1) * f.porPagina})`,
  );
  return { productos: filas as ProductoResumen[], total: filas.length ? Number(filas[0].total) : 0 };
}

export async function productosSimilares(p: Pick<ProductoDetalle, "id" | "categoria_id" | "tienda_id">, limite = 4) {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  const filas = await comoAnon(
    (tx) => tx<ProductoResumen[]>`
      select * from buscar_productos(p_categoria => ${p.categoria_id}::smallint, p_limite => 20)
      where id <> ${p.id}::uuid and tienda_id <> ${p.tienda_id}::uuid`,
  );
  return filas.slice(0, limite);
}

export async function obtenerProducto(id: string): Promise<ProductoDetalle | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  if (!esUuid(id)) return null;
  const [fila] = await comoAnon(
    (tx) => tx<ProductoDetalle[]>`
      select p.id, p.nombre, p.descripcion, p.precio::float8 as precio, p.foto_url, disponibilidad_publica(p.disponibilidad, p.actualizado_en) as disponibilidad,
             p.actualizado_en, p.etiquetas, p.fotos_extra,
             c.id as categoria_id, c.nombre as categoria, c.slug as categoria_slug, c.icono as categoria_icono,
             c.padre_id as categoria_padre_id, cp.nombre as categoria_padre,
             t.id as tienda_id, t.nombre as tienda, t.slug as tienda_slug, t.whatsapp as tienda_whatsapp,
             t.direccion as tienda_direccion, t.referencia as tienda_referencia, t.horario as tienda_horario,
             t.lat::float8 as tienda_lat, t.lng::float8 as tienda_lng,
             t.valoracion_promedio::float8 as tienda_valoracion, t.valoraciones_total as tienda_valoraciones,
             to_jsonb(ea) as apertura,
             z.nombre as zona, null::float8 as distancia_km,
             o.precio_oferta, o.descuento, o.oferta_hasta, o.oferta_titulo
      from productos p
      join categorias c on c.id = p.categoria_id
      left join categorias cp on cp.id = c.padre_id
      join tiendas t on t.id = p.tienda_id
      left join zonas z on z.id = t.zona_id
      cross join lateral estado_apertura(t.id) ea
      left join lateral oferta_vigente(p.id) o on true
      where p.id = ${id}::uuid and p.activo`,
  );
  return fila ?? null;
}

export async function sugerencias(q: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  if (q.trim().length < 2) return [];
  return comoAnon(
    (tx) => tx<{ texto: string; tipo: "producto" | "categoria"; ref: string }[]>`
      select * from sugerencias_busqueda(${q.slice(0, 60)}, 6)`,
  );
}

// ---------------------------------------------------------------- Tiendas

export async function listarTiendas(f: { q?: string; rubro?: number | null; zona?: number | null; abierta?: boolean }) {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  const q = f.q?.trim() || null;
  return comoAnon(
    (tx) => tx<TiendaResumen[]>`
      select t.id, t.nombre, t.slug, t.descripcion, t.horario,
             c.nombre as rubro, c.icono as rubro_icono, z.nombre as zona,
             count(p.id) filter (where p.activo)::int as productos_activos,
             count(p.id) filter (where p.activo and disponibilidad_publica(p.disponibilidad, p.actualizado_en) = 'disponible')::int as productos_disponibles,
             max(p.actualizado_en) as actualizado_en,
             t.valoracion_promedio::float8 as valoracion_promedio, t.valoraciones_total,
             (select to_jsonb(ea) from estado_apertura(t.id) ea) as apertura,
             t.portada_url, t.logo_url, t.lat::float8 as lat, t.lng::float8 as lng,
             case when t.aviso_hasta is null or t.aviso_hasta >= (now() at time zone 'America/Lima')::date then t.aviso end as aviso
      from tiendas t
      left join categorias c on c.id = t.rubro_id
      left join zonas z on z.id = t.zona_id
      left join productos p on p.tienda_id = t.id
      where (${f.rubro ?? null}::smallint is null or t.rubro_id = ${f.rubro ?? null}::smallint
             or c.padre_id = ${f.rubro ?? null}::smallint)
        and (${f.zona ?? null}::smallint is null or t.zona_id = ${f.zona ?? null}::smallint)
        and (not ${!!f.abierta}::boolean or esta_abierta(t.id))
        and (${q}::text is null
             or f_unaccent(lower(t.nombre)) like '%' || f_unaccent(lower(${q}::text)) || '%'
             or f_unaccent(lower(coalesce(t.descripcion, ''))) like '%' || f_unaccent(lower(${q}::text)) || '%')
      group by t.id, c.nombre, c.icono, z.nombre
      order by productos_activos desc, t.nombre`,
  );
}

export async function obtenerTienda(slug: string): Promise<TiendaDetalle | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const [fila] = await comoAnon(
    (tx) => tx<TiendaDetalle[]>`
      select t.id, t.nombre, t.slug, t.descripcion, t.horario, t.whatsapp, t.direccion, t.referencia,
             t.lat::float8 as lat, t.lng::float8 as lng, t.zona_id, t.rubro_id,
             c.nombre as rubro, c.icono as rubro_icono, z.nombre as zona,
             (select count(*)::int from productos p where p.tienda_id = t.id and p.activo) as productos_activos,
             (select count(*)::int from productos p where p.tienda_id = t.id and p.activo and disponibilidad_publica(p.disponibilidad, p.actualizado_en) = 'disponible') as productos_disponibles,
             (select max(actualizado_en) from productos p where p.tienda_id = t.id) as actualizado_en,
             t.valoracion_promedio::float8 as valoracion_promedio, t.valoraciones_total,
             (select to_jsonb(ea) from estado_apertura(t.id) ea) as apertura,
             t.portada_url, t.logo_url, case when t.aviso_hasta is null or t.aviso_hasta >= (now() at time zone 'America/Lima')::date then t.aviso end as aviso
      from tiendas t
      left join categorias c on c.id = t.rubro_id
      left join zonas z on z.id = t.zona_id
      where t.slug = ${slug}`,
  );
  return fila ?? null;
}

export async function otrasTiendasDeZona(zonaId: number | null, excluir: string, limite = 3) {
  if (zonaId === null) return [];
  const todas = await listarTiendas({ zona: zonaId });
  return todas.filter((t) => t.id !== excluir).slice(0, limite);
}

/** Turnos de la semana de un comercio (públicos). */
export async function horariosDeTienda(tiendaId: string): Promise<Turno[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  return comoAnon(
    (tx) => tx<Turno[]>`
      select dia, to_char(abre, 'HH24:MI') as abre, to_char(cierra, 'HH24:MI') as cierra
      from horarios_tienda where tienda_id = ${tiendaId}::uuid order by dia, abre`,
  );
}

export async function distribucionValoraciones(tiendaId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  return comoAnon(
    (tx) => tx<{ estrellas: number; cantidad: number }[]>`select * from distribucion_valoraciones(${tiendaId}::uuid)`,
  );
}

// ---------------------------------------------------------------- Comparador

export type ProductoComparado = ProductoDetalle;

/** Productos a comparar, en el mismo orden en que se pidieron. */
export async function compararProductos(ids: string[]): Promise<ProductoComparado[]> {
  const validos = [...new Set(ids.filter(esUuid))].slice(0, 4);
  const filas = await Promise.all(validos.map((id) => obtenerProducto(id)));
  return filas.filter((p): p is ProductoDetalle => p !== null);
}

// ---------------------------------------------------------------- Guardados (requieren usuario)

export async function idsGuardados(usuarioId: string): Promise<Set<string>> {
  const filas = await comoUsuario(usuarioId, (tx) => tx<{ producto_id: string }[]>`select producto_id from guardados`);
  return new Set(filas.map((f) => f.producto_id));
}

export async function listarGuardados(usuarioId: string) {
  return comoUsuario(
    usuarioId,
    (tx) => tx<(ProductoResumen & { guardado_en: Date })[]>`
      select p.id, p.nombre, p.precio::float8 as precio, p.foto_url, disponibilidad_publica(p.disponibilidad, p.actualizado_en) as disponibilidad, p.actualizado_en,
             c.id as categoria_id, c.nombre as categoria, c.icono as categoria_icono,
             t.id as tienda_id, t.nombre as tienda, t.slug as tienda_slug, z.nombre as zona,
             null::float8 as distancia_km, g.creado_en as guardado_en,
             o.precio_oferta, o.descuento, o.oferta_hasta
      from guardados g
      join productos p on p.id = g.producto_id
      left join lateral oferta_vigente(p.id) o on true
      join categorias c on c.id = p.categoria_id
      join tiendas t on t.id = p.tienda_id
      left join zonas z on z.id = t.zona_id
      order by g.creado_en desc`,
  );
}

export async function alternarGuardado(usuarioId: string, productoId: string): Promise<boolean> {
  return comoUsuario(usuarioId, async (tx) => {
    const borrados = await tx`delete from guardados where producto_id = ${productoId}::uuid returning 1`;
    if (borrados.length) return false;
    await tx`insert into guardados (usuario, producto_id) values (${usuarioId}::uuid, ${productoId}::uuid)`;
    return true;
  });
}

export async function obtenerPerfil(usuarioId: string) {
  const [fila] = await comoUsuario(
    usuarioId,
    (tx) => tx<{ nombre: string; rol: Rol; telefono: string | null; creado_en: Date }[]>`
      select nombre, rol, telefono, creado_en from perfiles where id = ${usuarioId}::uuid`,
  );
  return fila ?? null;
}

export async function actualizarPerfil(usuarioId: string, datos: { nombre: string; telefono: string | null }) {
  await comoUsuario(
    usuarioId,
    (tx) =>
      tx`update perfiles set nombre = ${datos.nombre}, telefono = ${datos.telefono} where id = ${usuarioId}::uuid`,
  );
}

// ---------------------------------------------------------------- Ofertas públicas

export type CampanaPublica = {
  id: string;
  titulo: string | null;
  valor: number;
  categoria: string | null;
  hasta: Date;
};

/** Campañas vigentes hoy de un comercio (por categoría o de todo el comercio), para su perfil. */
export async function campanasVigentes(tiendaId: string): Promise<CampanaPublica[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(ETIQUETA_CATALOGO);
  if (!esUuid(tiendaId)) return [];
  return comoAnon(
    (tx) => tx<CampanaPublica[]>`
      select o.id, o.titulo, o.valor::float8 as valor, c.nombre as categoria, o.hasta
      from ofertas o left join categorias c on c.id = o.categoria_id
      where o.tienda_id = ${tiendaId}::uuid and o.alcance <> 'producto'
        and (now() at time zone 'America/Lima')::date between o.desde and o.hasta
      order by o.valor desc`,
  );
}
