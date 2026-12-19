"use client";

import { useActionState } from "react";
import { LoaderCircle, Megaphone } from "lucide-react";
import { guardarSolicitudAccion } from "@/app/acciones/solicitudes";
import { AreaTexto, Alerta, SelectCategoria, SelectZona, SubirImagen } from "@/components/formularios/controles";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import type { CategoriaConHijas, Zona } from "@/lib/datos";
import type { EstadoForm } from "@/lib/formularios";

type Inicial = {
  id?: string;
  nombre?: string;
  caracteristicas?: string | null;
  categoria_id?: number | null;
  zona_id?: number | null;
  foto_url?: string | null;
};

/** HU-05: publicar (o editar) una solicitud de búsqueda inversa. */
export function FormularioSolicitud({ categorias, zonas, inicial = {} }: { categorias: CategoriaConHijas[]; zonas: Zona[]; inicial?: Inicial }) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarSolicitudAccion, {});
  const c = estado.campos;
  const editando = !!inicial.id;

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
        defaultValue={c?.nombre ?? inicial.nombre}
        error={estado.errores?.nombre}
      />
      <AreaTexto
        etiqueta="Características (opcional)"
        name="caracteristicas"
        maxLength={600}
        placeholder="Marca, modelo, medida, color, para cuándo lo necesitas…"
        defaultValue={c?.caracteristicas ?? inicial.caracteristicas ?? ""}
        error={estado.errores?.caracteristicas}
        ayuda="Mientras más detalles, mejores respuestas recibirás."
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectCategoria categorias={categorias} opcional defaultValue={c?.categoria_id ?? inicial.categoria_id} error={estado.errores?.categoria_id} />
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

      <p className="rounded-xl bg-piedra-100 p-3.5 text-sm text-piedra-700">
        Tu nombre y tu número no se muestran. Los comercios te responden aquí y tú decides a cuál escribir.
      </p>

      <div>
        <Boton type="submit" variante="acento" tamano="lg" disabled={pendiente} className="w-full sm:w-auto">
          {pendiente ? <LoaderCircle className="animate-spin" /> : <Megaphone />}
          {pendiente ? "Guardando…" : editando ? "Guardar cambios" : "Publicar solicitud"}
        </Boton>
      </div>
    </form>
  );
}
