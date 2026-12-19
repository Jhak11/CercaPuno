import type { Metadata } from "next";
import Link from "next/link";
import { PaginaInfo } from "@/components/ui/pagina-info";

export const metadata: Metadata = { title: "Cómo funciona" };

export default function ComoFunciona() {
  return (
    <PaginaInfo titulo="Cómo funciona" intro="CercaPuno te ayuda a saber qué comercio de Puno tiene lo que buscas antes de salir de casa.">
      <h2>Si vienes a comprar</h2>
      <ul>
        <li><strong>Busca</strong> el producto escribiendo su nombre. No importa si te olvidas una tilde o te equivocas en una letra.</li>
        <li><strong>Filtra</strong> por categoría, zona de Puno, distancia, precio o disponibilidad.</li>
        <li><strong>Revisa la ficha</strong>: precio, características, estado de disponibilidad y cuándo el comercio actualizó la información.</li>
        <li><strong>Consulta por WhatsApp</strong> para confirmar antes de ir, o <strong>guárdalo</strong> para verlo después.</li>
        <li>¿No lo encuentras? <Link href="/solicitudes" className="text-lago-700 underline">Pídelo</Link>: los comercios te responderán con su precio.</li>
      </ul>
      <h2>Qué significa cada estado</h2>
      <ul>
        <li><strong>Disponible según comercio</strong>: el comercio declaró que lo tiene. Es su palabra, no una garantía.</li>
        <li><strong>Por confirmar</strong>: el comercio no ha confirmado la existencia; consulta antes.</li>
        <li><strong>Agotado</strong>: por ahora no lo tienen.</li>
      </ul>
      <p>Si la información tiene más de 15 días, te avisamos para que confirmes con el comercio.</p>
      <h2>Si tienes un comercio</h2>
      <p>
        Crea una <Link href="/registro?rol=comerciante" className="text-lago-700 underline">cuenta de comerciante</Link>, registra tu comercio y publica
        los productos que más te piden. Mantén la disponibilidad al día con un toque y responde a las solicitudes de compradores.
      </p>
    </PaginaInfo>
  );
}
