import { exportarDatos } from "@/lib/datos-cuenta";
import { obtenerSesionVigente } from "@/lib/sesion";

/** "Descargar mis datos": JSON con todo lo de la cuenta (derecho de acceso, Ley 29733). */
export async function GET() {
  const sesion = await obtenerSesionVigente();
  if (!sesion) return new Response("Necesitas ingresar para descargar tus datos.", { status: 401 });
  const datos = await exportarDatos(sesion.id);
  const fecha = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(datos, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="cercapuno-mis-datos-${fecha}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
