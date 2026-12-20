"use client";

import { useState } from "react";
import { Ban, Eye, EyeOff, RotateCcw, ShieldX, UserCog } from "lucide-react";
import { cambiarRolAccion, descartarReportesAccion, moderarAccion, suspenderUsuarioAccion } from "@/app/acciones/admin";
import { Boton, type TamanoBoton } from "@/components/ui/boton";
import { clasesInput } from "@/components/ui/campo";
import { ROLES, TIPOS_OBJETIVO, type RolCuenta, type TipoObjetivo } from "@/lib/taxonomia";
import { DialogoMotivo } from "./dialogo-motivo";

const SUGERENCIAS_OCULTAR = [
  "Información falsa o engañosa",
  "Precio engañoso confirmado",
  "Contenido inapropiado",
  "Publicación repetida (spam)",
];
const SUGERENCIAS_SUSPENDER = [
  "Reportes repetidos de estafa",
  "Incumplimiento reiterado de las normas",
  "Suplantación de identidad",
];

/** Ocultar / restaurar contenido; en comercios: suspender / reactivar. */
export function BotonModerar({
  tipo,
  id,
  nombre,
  oculto,
  tamano = "sm",
}: {
  tipo: TipoObjetivo;
  id: string;
  nombre: string;
  oculto: boolean;
  tamano?: TamanoBoton;
}) {
  const esTienda = tipo === "tienda";
  const etiqueta = TIPOS_OBJETIVO[tipo].etiqueta.toLowerCase();
  if (oculto) {
    return (
      <DialogoMotivo
        variante="primario"
        disparador={
          <Boton variante="secundario" tamano={tamano}>
            <RotateCcw /> {esTienda ? "Reactivar" : "Restaurar"}
          </Boton>
        }
        titulo={esTienda ? `¿Reactivar «${nombre}»?` : `¿Restaurar este ${etiqueta}?`}
        descripcion={
          esTienda
            ? "El comercio y su catálogo volverán a ser visibles para todos."
            : `«${nombre}» volverá a ser visible para todos.`
        }
        textoConfirmar={esTienda ? "Reactivar comercio" : "Restaurar"}
        sugerencias={["Revisado: cumple las normas", "El comercio corrigió la información"]}
        alConfirmar={(m) => moderarAccion(tipo, id, false, m)}
      />
    );
  }
  return (
    <DialogoMotivo
      disparador={
        <Boton variante="secundario" tamano={tamano} className="text-error-700">
          {esTienda ? <Ban /> : <EyeOff />} {esTienda ? "Suspender" : "Ocultar"}
        </Boton>
      }
      titulo={esTienda ? `¿Suspender «${nombre}»?` : `¿Ocultar este ${etiqueta}?`}
      descripcion={
        esTienda
          ? "El comercio y todo su catálogo dejarán de verse en CercaPuno. Su dueño recibirá un aviso con el motivo. Podrás reactivarlo."
          : `«${nombre}» dejará de verse en CercaPuno. Su autor recibirá un aviso con el motivo. Podrás restaurarlo cuando quieras.`
      }
      textoConfirmar={esTienda ? "Suspender comercio" : "Ocultar"}
      sugerencias={esTienda ? SUGERENCIAS_SUSPENDER : SUGERENCIAS_OCULTAR}
      alConfirmar={(m) => moderarAccion(tipo, id, true, m)}
    />
  );
}

export function BotonDescartar({ tipo, id, nombre }: { tipo: TipoObjetivo; id: string; nombre: string }) {
  return (
    <DialogoMotivo
      variante="primario"
      disparador={
        <Boton variante="secundario" tamano="md">
          <Eye /> Descartar reportes
        </Boton>
      }
      titulo="¿Descartar los reportes?"
      descripcion={`«${nombre}» seguirá visible. Quienes lo reportaron recibirán un aviso de que lo revisamos.`}
      textoConfirmar="Descartar"
      ayuda="Queda en la bitácora. A quien reportó solo le decimos que no hubo infracción."
      sugerencias={["Revisado: no incumple las normas", "La información es correcta", "Reporte duplicado"]}
      alConfirmar={(m) => descartarReportesAccion(tipo, id, m)}
    />
  );
}

export function BotonSuspenderUsuario({
  id,
  nombre,
  suspendido,
  tieneTienda,
}: {
  id: string;
  nombre: string;
  suspendido: boolean;
  tieneTienda: boolean;
}) {
  if (suspendido) {
    return (
      <DialogoMotivo
        variante="primario"
        disparador={
          <Boton variante="secundario">
            <RotateCcw /> Reactivar cuenta
          </Boton>
        }
        titulo={`¿Reactivar la cuenta de ${nombre}?`}
        descripcion={`Podrá volver a ingresar y publicar.${tieneTienda ? " Su comercio también se reactivará." : ""}`}
        textoConfirmar="Reactivar"
        sugerencias={["Apelación aceptada", "Suspensión por error"]}
        alConfirmar={(m) => suspenderUsuarioAccion(id, false, m)}
      />
    );
  }
  return (
    <DialogoMotivo
      disparador={
        <Boton variante="secundario" className="text-error-700">
          <ShieldX /> Suspender cuenta
        </Boton>
      }
      titulo={`¿Suspender la cuenta de ${nombre}?`}
      descripcion={`No podrá ingresar ni publicar; su sesión se cerrará en su próxima acción.${
        tieneTienda ? " Su comercio y catálogo también dejarán de verse." : ""
      } Nada se borra: puedes reactivarla.`}
      textoConfirmar="Suspender cuenta"
      sugerencias={SUGERENCIAS_SUSPENDER}
      alConfirmar={(m) => suspenderUsuarioAccion(id, true, m)}
    />
  );
}

export function SelectorRol({
  id,
  nombre,
  rol,
  tieneTienda,
}: {
  id: string;
  nombre: string;
  rol: RolCuenta;
  tieneTienda: boolean;
}) {
  const [nuevo, setNuevo] = useState<RolCuenta>(rol);
  const opciones = Object.entries(ROLES) as [RolCuenta, string][];
  return (
    <DialogoMotivo
      variante="primario"
      disparador={
        <Boton variante="secundario">
          <UserCog /> Cambiar rol
        </Boton>
      }
      titulo={`Cambiar el rol de ${nombre}`}
      descripcion={`Hoy es ${ROLES[rol].toLowerCase()}. El cambio se aplica en su próxima visita y le avisaremos.`}
      textoConfirmar="Cambiar rol"
      sugerencias={["Abrió un comercio en Puno", "Ya no tiene comercio", "Se une al equipo de CercaPuno"]}
      alConfirmar={(m) =>
        nuevo === rol
          ? Promise.resolve({
              ok: false,
              error: "Elige un rol distinto al actual.",
            })
          : cambiarRolAccion(id, nuevo, m)
      }
    >
      <label className="mt-4 block">
        <span className="mb-1.5 block text-sm font-medium text-piedra-800">Nuevo rol</span>
        <select
          value={nuevo}
          onChange={(e) => setNuevo(e.target.value as RolCuenta)}
          className={clasesInput(false, "pr-8")}
        >
          {opciones.map(([v, e]) => (
            <option key={v} value={v}>
              {e}
            </option>
          ))}
        </select>
      </label>
      {rol === "comerciante" && tieneTienda && nuevo !== "comerciante" && (
        <p className="mt-3 rounded-xl bg-aviso-50 p-3 text-sm text-aviso-700">
          Tiene un comercio: seguirá visible, pero no podrá administrarla. Si debe dejar de verse, suspéndela.
        </p>
      )}
      {nuevo === "administrador" && rol !== "administrador" && (
        <p className="mt-3 rounded-xl bg-aviso-50 p-3 text-sm text-aviso-700">
          Tendrá acceso a CercaPuno Admin: podrá ver correos, moderar contenido y suspender cuentas.
        </p>
      )}
    </DialogoMotivo>
  );
}
