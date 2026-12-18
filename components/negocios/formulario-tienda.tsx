"use client";

import { useActionState, useState } from "react";
import { CircleCheck, LoaderCircle, LocateFixed, Save } from "lucide-react";
import { toast } from "sonner";
import { guardarTiendaAccion } from "@/app/acciones/negocios";
import { AreaTexto, Alerta, SelectCategoria, SelectZona } from "@/components/formularios/controles";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import type { CategoriaConHijas, TiendaDetalle, Turno, Zona } from "@/lib/datos";
import { EditorHorario } from "./editor-horario";
import type { EstadoForm } from "@/lib/formularios";

export function FormularioTienda({
  tienda,
  categorias,
  zonas,
  horarios,
}: {
  tienda: TiendaDetalle | null;
  categorias: CategoriaConHijas[];
  zonas: Zona[];
  horarios: Turno[];
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(async (prev, datos) => {
    const r = await guardarTiendaAccion(prev, datos);
    if (r.ok) toast.success("Datos de la tienda guardados");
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
        setCoords({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) });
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
      <Campo etiqueta="Nombre de la tienda" name="nombre" required maxLength={80} defaultValue={c?.nombre ?? tienda?.nombre} error={estado.errores?.nombre} />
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
          etiqueta="WhatsApp de la tienda"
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
        <SelectZona zonas={zonas} etiqueta="Zona" textoVacio="Elige la zona" defaultValue={c?.zona_id ?? tienda?.zona_id} error={estado.errores?.zona_id} />
        <Campo
          etiqueta="Nota del horario (opcional)"
          name="horario"
          placeholder="Ej.: Feriados solo mañana"
          defaultValue={c?.horario ?? tienda?.horario ?? ""}
          error={estado.errores?.horario}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo etiqueta="Dirección (opcional)" name="direccion" placeholder="Jr. Lima 123" defaultValue={c?.direccion ?? tienda?.direccion ?? ""} error={estado.errores?.direccion} />
        <Campo etiqueta="Referencia (opcional)" name="referencia" placeholder="Frente al parque…" defaultValue={c?.referencia ?? tienda?.referencia ?? ""} error={estado.errores?.referencia} />
      </div>

      <EditorHorario
        key={c?.horarios ?? "inicial"}
        inicial={c?.horarios ? (JSON.parse(c.horarios) as Turno[]) : horarios}
        error={estado.errores?.horarios}
      />

      <div className="rounded-xl border border-piedra-200 p-4">
        <p className="text-sm font-medium text-piedra-800">Ubicación en el mapa</p>
        <input type="hidden" name="lat" value={coords?.lat ?? ""} />
        <input type="hidden" name="lng" value={coords?.lng ?? ""} />
        <p className="mt-1 text-sm text-piedra-600">
          {coords ? (
            <span className="inline-flex items-center gap-1 text-exito-700"><CircleCheck className="size-4" /> Ubicación registrada ({coords.lat}, {coords.lng})</span>
          ) : (
            "Si no la registras, usaremos el centro de la zona elegida."
          )}
        </p>
        <Boton variante="secundario" tamano="sm" className="mt-3" onClick={ubicar} disabled={geo === "buscando"}>
          {geo === "buscando" ? <LoaderCircle className="animate-spin" /> : <LocateFixed />}
          Estoy en mi tienda: usar mi ubicación
        </Boton>
        {geo === "error" && <p role="alert" className="mt-2 text-sm text-error-700">No pudimos obtener tu ubicación. Revisa el permiso del navegador.</p>}
      </div>

      <AreaTexto
        etiqueta="Descripción (opcional)"
        name="descripcion"
        maxLength={400}
        rows={3}
        placeholder="Qué vendes, desde cuándo, qué te diferencia…"
        defaultValue={c?.descripcion ?? tienda?.descripcion ?? ""}
        error={estado.errores?.descripcion}
      />
      <div>
        <Boton type="submit" tamano="lg" disabled={pendiente}>
          {pendiente ? <LoaderCircle className="animate-spin" /> : <Save />}
          {tienda ? "Guardar cambios" : "Registrar tienda"}
        </Boton>
      </div>
    </form>
  );
}
