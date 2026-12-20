"use client";

import { ErroresFormulario } from "@/components/formularios/errores-formulario";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, ShoppingBag, Store, TriangleAlert } from "lucide-react";
import { ingresar, registrarse, type EstadoFormulario } from "@/app/acciones/auth";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { cn } from "@/lib/utils";

export function Alerta({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex gap-2 rounded-xl bg-error-50 p-3 text-sm font-medium text-error-700">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      {children}
    </div>
  );
}

/** Contraseña con "Mostrar". Se reutiliza en ingreso, registro, cambio y recuperación. */
export function CampoContrasena({
  error,
  autoComplete,
  ayuda,
  etiqueta = "Contraseña",
  name = "password",
}: {
  error?: string;
  autoComplete: string;
  ayuda?: string;
  etiqueta?: string;
  name?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Campo
      etiqueta={etiqueta}
      name={name}
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      required
      error={error}
      ayuda={ayuda}
      className="relative"
    >
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-1.5 top-[1.9rem] grid size-9 place-items-center rounded-lg text-piedra-600 hover:bg-piedra-100"
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        aria-pressed={visible}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </Campo>
  );
}

export function FormularioIngreso({ siguiente }: { siguiente: string }) {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(ingresar, {});
  return (
    <form action={accion} className="space-y-4" noValidate>
      {siguiente && <input type="hidden" name="siguiente" value={siguiente} />}
      {estado.error && <Alerta>{estado.error}</Alerta>}
      <Campo
        etiqueta="Correo electrónico"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={estado.campos?.email}
        error={estado.errores?.email}
      />
      <div>
        <CampoContrasena autoComplete="current-password" error={estado.errores?.password} />
        <p className="mt-2 text-right text-sm">
          <Link href="/recuperar" className="font-medium text-lago-700 hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </p>
      </div>
      <ErroresFormulario estado={estado} />
      <Boton type="submit" tamano="lg" className="w-full" cargando={pendiente} textoCargando="Ingresando…">
        Ingresar
      </Boton>
      <p className="text-center text-sm text-piedra-700">
        ¿No tienes cuenta?{" "}
        <Link
          href={`/registro${siguiente ? `?siguiente=${encodeURIComponent(siguiente)}` : ""}`}
          className="font-medium text-lago-700 hover:underline"
        >
          Crea una gratis
        </Link>
      </p>
    </form>
  );
}

export function FormularioRegistro({
  siguiente,
  rolInicial,
}: {
  siguiente: string;
  rolInicial: "consumidor" | "comerciante";
}) {
  const [estado, accion, pendiente] = useActionState<EstadoFormulario, FormData>(registrarse, {});
  const [rol, setRol] = useState(estado.campos?.rol || rolInicial);

  const opciones = [
    {
      valor: "consumidor",
      titulo: "Quiero comprar",
      texto: "Busco productos y publico pedidos",
      Icono: ShoppingBag,
    },
    {
      valor: "comerciante",
      titulo: "Tengo un comercio",
      texto: "Publico productos y respondo pedidos",
      Icono: Store,
    },
  ] as const;

  return (
    <form action={accion} className="space-y-4" noValidate>
      {siguiente && <input type="hidden" name="siguiente" value={siguiente} />}
      {estado.error && <Alerta>{estado.error}</Alerta>}

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-piedra-800">¿Cómo usarás CercaPuno?</legend>
        <div className="grid grid-cols-2 gap-3">
          {opciones.map(({ valor, titulo, texto, Icono }) => (
            <label
              key={valor}
              className={cn(
                "relative flex cursor-pointer flex-col gap-1 rounded-xl border-2 p-3.5 interactivo has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-lago-600",
                rol === valor ? "border-lago-700 bg-lago-50" : "border-borde bg-white hover:border-borde-fuerte",
              )}
            >
              <input
                type="radio"
                name="rol"
                value={valor}
                checked={rol === valor}
                onChange={() => setRol(valor)}
                className="sr-only"
              />
              <Icono aria-hidden className={cn("size-6", rol === valor ? "text-lago-700" : "text-piedra-500")} />
              <span className="font-semibold">{titulo}</span>
              <span className="text-sm text-piedra-700">{texto}</span>
            </label>
          ))}
        </div>
        {estado.errores?.rol && <p className="mt-1.5 text-sm font-medium text-error-700">{estado.errores.rol}</p>}
      </fieldset>

      <Campo
        etiqueta={rol === "comerciante" ? "Tu nombre (responsable del comercio)" : "Tu nombre"}
        name="nombre"
        autoComplete="name"
        required
        defaultValue={estado.campos?.nombre}
        error={estado.errores?.nombre}
      />
      <Campo
        etiqueta="Correo electrónico"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={estado.campos?.email}
        error={estado.errores?.email}
      />
      <CampoContrasena autoComplete="new-password" error={estado.errores?.password} ayuda="Mínimo 8 caracteres." />

      <ErroresFormulario estado={estado} />
      <Boton type="submit" tamano="lg" className="w-full" cargando={pendiente} textoCargando="Creando cuenta…">
        Crear cuenta
      </Boton>
      <p className="text-center text-sm text-piedra-700">
        ¿Ya tienes cuenta?{" "}
        <Link
          href={`/ingresar${siguiente ? `?siguiente=${encodeURIComponent(siguiente)}` : ""}`}
          className="font-medium text-lago-700 hover:underline"
        >
          Ingresa
        </Link>
      </p>
    </form>
  );
}
