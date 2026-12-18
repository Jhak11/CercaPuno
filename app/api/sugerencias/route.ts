import { NextResponse, type NextRequest } from "next/server";
import { sugerencias } from "@/lib/datos";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const filas = await sugerencias(q);
  return NextResponse.json(filas, { headers: { "Cache-Control": "public, max-age=60" } });
}
