"use client";

import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import { useActionState, useState } from "react";
import { CircleCheck, LoaderCircle, LocateFixed, Save } from "lucide-react";
import { toast } from "sonner";
import { guardarTiendaAccion } from "@/app/acciones/negocios";
import { AreaTexto, Alerta, SelectCategoria, SelectZona, SubirImagen } from "@/components/formularios/controles";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import type { CategoriaConHijas, TiendaDetalle, Turno, Zona } from "@/lib/datos";
import { hoyEnPuno } from "@/lib/utils";
import { EditorHorario } from "./editor-horario";
import type { EstadoForm } from "@/lib/formularios";

export function FormularioTienda({
  tienda,
  categorias,
  zonas,
  horarios,
  nuevo = false,
}: {
  tienda: TiendaDetalle | null;
  categorias: CategoriaConHijas[];
  zonas: Zona[];
  horarios: Turno[];
  /** Registrar otro comercio en la misma cuenta (no editar el activo) */
  nuevo?: boolean;
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(async (prev, datos) => {
    const r = await guardarTiendaAccion(prev, datos);
    // Nombrar el comercio evita dudas cuando la cuenta tiene más de uno
    if (r.ok) toast.success(tienda ? `Guardado en «${tienda.nombre}»` : "Datos del comercio guardados");
    return r;
  }, {});
  const c = estado.campos;
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    tienda?.lat != null && tienda?.lng != null ? { lat: tienda.lat, lng: tienda.lng } : null,
  );
  const [geo, setGeo] = useState<"" | "buscando" | "error">("");

  function ubicar() {
    setGeo("buscando");
    navigator.geolocation?.getCurrentPosition(
      (p) => {
        setCoords({
          lat: +p.coords.latitude.toFixed(6),
          lng: +p.coords.longitude.toFixed(6),
        });
        setGeo("");
      },
      () => setGeo("error"),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  const whatsappInicial = tienda?.whatsapp?.replace(/^51/, "") ?? "";

  return (
    <form action={accion} className="grid gap-5" noValidate>
      {estado.error && <Alerta>{estado.error}</Alerta>}
      <Campo
        etiqueta="Nombre del comercio"
        name="nombre"
        required
        maxLength={80}
        defaultValue={c?.nombre ?? tienda?.nombre}
        error={estado.errores?.nombre}
      />

      <fieldset id="imagen" className="scroll-mt-24 rounded-xl border border-borde p-4">
        <legend className="px-1 text-sm font-semibold text-piedra-900">Imagen del comercio</legend>
        <p className="mb-4 text-sm text-piedra-600">
          Una foto de la fachada o del mostrador ayuda a que te reconozcan al llegar.
        </p>
        <div className="grid gap-5 md:grid-cols-[auto_1fr]">
          <SubirImagen
            nombre="portada"
            etiqueta="Foto del local"
            ayuda="Horizontal. JPG, PNG o WEBP, hasta 4 MB."
            actual={tienda?.portada_url}
            error={estado.errores?.portada}
            ancha
            compacta
          />
          <SubirImagen
            nombre="logo"
            etiqueta="Logo (opcional)"
            ayuda="Cuadrado. Se muestra sobre la foto."
            actual={tienda?.logo_url}
            compacta
          />
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectCategoria
          categorias={categorias}
          name="rubro_id"
          etiqueta="Rubro principal"
          soloPadres
          defaultValue={c?.rubro_id ?? tienda?.rubro_id}
          error={estado.errores?.rubro_id}
        />
        <Campo
          etiqueta="WhatsApp del comercio"
          name="whatsapp"
          type="tel"
          inputMode="tel"
          placeholder="9XX XXX XXX"
          defaultValue={c?.whatsapp ?? whatsappInicial}
          error={estado.errores?.whatsapp}
          ayuda="Los compradores te escribirán a este número. Es público."
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectZona
          zonas={zonas}
          etiqueta="Zona"
          textoVacio="Elige la zona"
          defaultValue={c?.zona_id ?? tienda?.zona_id}
          error={estado.errores?.zona_id}
        />
        <Campo
          etiqueta="Nota del horario (opcional)"
          name="horario"
          placeholder="Ej.: Feriados solo mañana"
          defaultValue={c?.horario ?? tienda?.horario ?? ""}
          error={estado.errores?.horario}
        />
      </div>
      <div id="direccion" className="grid scroll-mt-24 gap-5 sm:grid-cols-2">
        <Campo
          etiqueta="Dirección (opcional)"
          name="direccion"
          placeholder="Jr. Lima 123"
          defaultValue={c?.direccion ?? tienda?.direccion ?? ""}
          error={estado.errores?.direccion}
        />
        <Campo
          etiqueta="Referencia (opcional)"
          name="referencia"
          placeholder="Frente al parque…"
          defaultValue={c?.referencia ?? tienda?.referencia ?? ""}
          error={estado.errores?.referencia}
        />
      </div>

      <div id="horario" className="scroll-mt-24">
        <EditorHorario
          key={c?.horarios ?? "inicial"}
          inicial={c?.horarios ? (JSON.parse(c.horarios) as Turno[]) : horarios}
          error={estado.errores?.horarios}
        />
      </div>

      <div className="rounded-xl border border-borde p-4">
        <p className="text-sm font-medium text-piedra-800">Ubicación en el mapa</p>
        {nuevo && <input type="hidden" name="nuevo" value="1" />}
        <input type="hidden" name="lat" value={coords?.lat ?? ""} />
        <input type="hidden" name="lng" value={coords?.lng ?? ""} />
        <p className="mt-1 text-sm text-piedra-600">
          {coords ? (
            <span className="inline-flex items-center gap-1 text-exito-700">
              <CircleCheck className="size-4" /> Ubicación registrada ({coords.lat}, {coords.lng})
            </span>
          ) : (
            "Si no la registras, usaremos el centro de la zona elegida."
          )}
        </p>
        <Boton variante="secundario" tamano="sm" className="mt-3" onClick={ubicar} disabled={geo === "buscando"}>
          {geo === "buscando" ? <LoaderCircle className="animate-spin" /> : <LocateFixed />}
          Estoy en mi comercio: usar mi ubicación
        </Boton>
        {geo === "error" && (
          <p role="alert" className="mt-2 text-sm text-error-700">
            No pudimos obtener tu ubicación. Revisa el permiso del navegador.
          </p>
        )}
      </div>

      <fieldset id="aviso" className="scroll-mt-24 rounded-xl border border-borde p-4">
        <legend className="px-1 text-sm font-semibold text-piedra-900">Aviso para tus clientes (opcional)</legend>
        <div className="grid gap-5 sm:grid-cols-[1fr_200px]">
          <Campo
            etiqueta="Aviso corto"
            name="aviso"
            maxLength={120}
            placeholder="Ej.: Llegó la campaña escolar"
            defaultValue={c?.aviso ?? tienda?.aviso_texto ?? ""}
            error={estado.errores?.aviso}
            ayuda="Se muestra en tu perfil y en el directorio. Máximo 120 caracteres."
          />
          <Campo
            etiqueta="Visible hasta"
            name="aviso_hasta"
            type="date"
            min={hoyEnPuno()}
            defaultValue={c?.aviso_hasta ?? tienda?.aviso_hasta ?? ""}
            error={estado.errores?.aviso_hasta}
            ayuda="Vacío: sin fecha de fin."
          />
        </div>
      </fieldset>

      <div id="descripcion" className="scroll-mt-24">
        <AreaTexto
          etiqueta="Descripción (opcional)"
          name="descripcion"
          maxLength={400}
          rows={3}
          placeholder="Qué vendes, desde cuándo, qué te diferencia…"
          defaultValue={c?.descripcion ?? tienda?.descripcion ?? ""}
          error={estado.errores?.descripcion}
        />
      </div>
      <ErroresFormulario estado={estado} />
      <div>
        <Boton type="submit" tamano="lg" cargando={pendiente} textoCargando="Guardando…">
          <Save />
          {tienda ? "Guardar cambios" : "Registrar comercio"}
        </Boton>
      </div>
    </form>
  );
}
