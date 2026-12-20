export function MarcoAuth({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string;
  subtitulo: string;
  children: React.ReactNode;
}) {
  return (
    <div className="contenedor grid min-h-[70vh] place-items-center py-10">
      <div className="w-full max-w-md">
        <h1 className="text-center text-titulo font-semibold">{titulo}</h1>
        <p className="mt-2 text-center text-piedra-700">{subtitulo}</p>
        <div className="mt-8 rounded-3xl border border-borde bg-white p-6 shadow-tarjeta sm:p-8">{children}</div>
      </div>
    </div>
  );
}

export function leerSiguiente(v: string | string[] | undefined) {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.startsWith("/") && !s.startsWith("//") ? s : "";
}
