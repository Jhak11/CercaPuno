"use client";

import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Megaphone, PhoneOff, Users } from "lucide-react";
import { guardarSolicitudAccion, pedidosParecidosAccion } from "@/app/acciones/solicitudes";
import { AreaTexto, Alerta, SelectCategoria, SelectZona, SubirImagen } from "@/components/formularios/controles";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import type { CategoriaConHijas, Zona } from "@/lib/datos";
import type { EstadoForm } from "@/lib/formularios";
import type { PedidoParecido } from "@/lib/datos-solicitudes";
import { cn } from "@/lib/utils";

/** Igual que en el servidor: celular peruano de 9 dígitos escrito en un texto público. */
const TELEFONO = /(?:\+?51[\s.-]*)?9(?:[\s.-]*\d){8}/;

type Inicial = {
  id?: string;
  nombre?: string;
  caracteristicas?: string | null;
  categoria_id?: number | null;
  zona_id?: number | null;
  foto_url?: string | null;
  contacto_whatsapp?: string | null;
};

/** HU-05: publicar (o editar) un pedido de búsqueda inversa. */
export function FormularioSolicitud({
  categorias,
  zonas,
  inicial = {},
}: {
  categorias: CategoriaConHijas[];
  zonas: Zona[];
  inicial?: Inicial;
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarSolicitudAccion, {});
  const c = estado.campos;
  const editando = !!inicial.id;
  const [nombre, setNombre] = useState(c?.nombre ?? inicial.nombre ?? "");
  const [detalles, setDetalles] = useState(c?.caracteristicas ?? inicial.caracteristicas ?? "");
  const [compartir, setCompartir] = useState(c ? c.compartir_whatsapp === "1" : !!inicial.contacto_whatsapp);
  const [parecidos, setParecidos] = useState<PedidoParecido[]>([]);
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hayTelefono = TELEFONO.test(nombre) || TELEFONO.test(detalles);

  // Sugerencias mientras escribe: quizá alguien ya lo pidió y los comercios ya respondieron.
  useEffect(() => {
    if (editando) return;
    clearTimeout(temporizador.current);
    const t = nombre.trim();
    if (t.length < 3) {
      temporizador.current = setTimeout(() => setParecidos([]), 0);
      return;
    }
    temporizador.current = setTimeout(() => {
      pedidosParecidosAccion(t)
        .then(setParecidos)
        .catch(() => setParecidos([]));
    }, 450);
    return () => clearTimeout(temporizador.current);
  }, [nombre, editando]);

  return (
    <form action={accion} className="grid gap-5" noValidate>
      {inicial.id && <input type="hidden" name="id" value={inicial.id} />}
      {estado.error && <Alerta>{estado.error}</Alerta>}

      <Campo
        etiqueta="Producto que necesitas"
        name="nombre"
        required
        maxLength={120}
        placeholder="Ej.: Cargador para laptop Lenovo IdeaPad"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        autoComplete="off"
        error={estado.errores?.nombre}
      />
      {parecidos.length > 0 && (
        <section
          aria-live="polite"
          aria-labelledby="t-parecidos"
          className="-mt-2 rounded-2xl border border-lago-100 bg-lago-50 p-4"
        >
          <h3 id="t-parecidos" className="flex items-center gap-2 font-sans text-sm font-semibold text-lago-900">
            <Users aria-hidden className="size-4" /> ¿Es alguno de estos? Ya lo pidieron
          </h3>
          <p className="mt-0.5 text-sm text-lago-900/80">
            Puedes ver qué comercios respondieron y sumarte, sin publicar otro pedido.
          </p>
          <ul className="mt-3 grid gap-2">
            {parecidos.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/pedidos/${p.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2.5 text-sm ring-1 ring-lago-100 hover:ring-lago-400"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-piedra-900">{p.nombre}</span>
                    <span className="text-piedra-600">
                      {p.estado === "abierta" ? "Abierto" : "Cerrado"} · {p.zona ?? "Cualquier zona"}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-right font-medium",
                      p.lo_tienen > 0 ? "text-exito-700" : "text-piedra-600",
                    )}
                  >
                    {p.lo_tienen > 0
                      ? `${p.lo_tienen} ${p.lo_tienen === 1 ? "comercio lo tiene" : "comercios lo tienen"}`
                      : p.num_respuestas > 0
                        ? `${p.num_respuestas} ${p.num_respuestas === 1 ? "respuesta" : "respuestas"}`
                        : "Sin respuestas aún"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <AreaTexto
        etiqueta="Características (opcional)"
        name="caracteristicas"
        maxLength={600}
        placeholder="Marca, modelo, medida, color, para cuándo lo necesitas…"
        value={detalles}
        onChange={(e) => setDetalles(e.target.value)}
        error={estado.errores?.caracteristicas}
        ayuda="Mientras más detalles, mejores respuestas recibirás."
      />
      {hayTelefono && (
        <p role="alert" className="-mt-2 flex gap-2 rounded-xl bg-aviso-50 p-3 text-sm text-aviso-700">
          <PhoneOff aria-hidden className="mt-0.5 size-4 shrink-0" />
          Parece que escribiste un número. Este texto es público: quítalo y, si quieres que te escriban, usa la opción
          de WhatsApp de abajo.
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectCategoria
          categorias={categorias}
          opcional
          defaultValue={c?.categoria_id ?? inicial.categoria_id}
          error={estado.errores?.categoria_id}
        />
        <SelectZona
          zonas={zonas}
          etiqueta="Zona de interés"
          defaultValue={c?.zona_id ?? inicial.zona_id}
          ayuda="Dónde te gustaría recogerlo."
          error={estado.errores?.zona_id}
        />
      </div>
      <SubirImagen
        etiqueta="Foto de referencia"
        ayuda="Opcional. Una foto ayuda a los comercios a saber exactamente qué buscas."
        actual={inicial.foto_url}
        error={estado.errores?.foto}
      />

      <fieldset className="rounded-2xl border border-borde p-4">
        <legend className="px-1 text-sm font-medium text-piedra-800">¿Cómo te contactan?</legend>
        <label className="flex cursor-pointer gap-3 text-sm">
          <input
            type="checkbox"
            name="compartir_whatsapp"
            value="1"
            checked={compartir}
            onChange={(e) => setCompartir(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-lago-700"
          />
          <span>
            <span className="font-medium text-piedra-900">Compartir mi WhatsApp con los comercios que respondan</span>
            <span className="block text-piedra-600">
              Opcional. Sin esto, tú decides a qué comercio escribir desde sus respuestas.
            </span>
          </span>
        </label>
        {compartir && (
          <Campo
            className="mt-3"
            etiqueta="Tu celular"
            name="contacto_whatsapp"
            inputMode="tel"
            autoComplete="tel-national"
            maxLength={15}
            placeholder="987 654 321"
            defaultValue={c?.contacto_whatsapp ?? inicial.contacto_whatsapp?.replace(/^51/, "") ?? ""}
            ayuda="Solo lo verán los comercios que respondan a este pedido. Nunca aparece en la lista pública."
            error={estado.errores?.contacto_whatsapp}
          />
        )}
      </fieldset>

      <div className="grid gap-2 rounded-xl bg-piedra-100 p-3.5 text-sm text-piedra-700 sm:grid-cols-2">
        <p className="flex gap-2">
          <Eye aria-hidden className="mt-0.5 size-4 shrink-0 text-piedra-600" />
          <span>
            <strong className="font-semibold text-piedra-900">Público:</strong> el producto, los detalles, la foto y la
            zona.
          </span>
        </p>
        <p className="flex gap-2">
          <EyeOff aria-hidden className="mt-0.5 size-4 shrink-0 text-piedra-600" />
          <span>
            <strong className="font-semibold text-piedra-900">Nunca se muestra:</strong> tu nombre ni tu cuenta.
          </span>
        </p>
      </div>

      <ErroresFormulario estado={estado} />
      <div>
        <Boton
          type="submit"
          variante="acento"
          tamano="lg"
          cargando={pendiente}
          textoCargando={editando ? "Guardando…" : "Publicando…"}
          className="w-full sm:w-auto"
        >
          <Megaphone />
          {editando ? "Guardar cambios" : "Publicar pedido"}
        </Boton>
      </div>
    </form>
  );
}
