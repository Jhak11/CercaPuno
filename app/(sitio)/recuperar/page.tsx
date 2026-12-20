import type { Metadata } from "next";
import { MarcoAuth } from "@/components/auth/marco-auth";
import { FormularioRecuperar } from "@/components/auth/recuperacion";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function PaginaRecuperar() {
  return (
    <MarcoAuth titulo="Recupera tu contraseña" subtitulo="Escribe el correo de tu cuenta y te enviamos un enlace para crear una nueva.">
      <FormularioRecuperar />
    </MarcoAuth>
  );
}
