import { FormularioSolicitud } from "@/components/solicitud/formulario-solicitud";
import { obtenerCategorias, obtenerZonas } from "@/lib/datos";
import { exigirSesion } from "@/lib/sesion";

/** Formulario "Hacer un pedido", compartido por la página completa y el modal de acceso directo. */
export async function NuevoPedido({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const nombre = typeof sp.nombre === "string" ? sp.nombre.slice(0, 120) : "";
  await exigirSesion(`/pedidos/nuevo${nombre ? `?nombre=${encodeURIComponent(nombre)}` : ""}`);
  const [categorias, zonas] = await Promise.all([obtenerCategorias(), obtenerZonas()]);
  return <FormularioSolicitud categorias={categorias} zonas={zonas} inicial={{ nombre }} />;
}
