import "server-only";
import { io } from "next/cache";
import postgres from "postgres";

/**
 * Acceso a PostgreSQL.
 * La app se conecta con un rol SIN privilegios propios (cercapuno_app).
 * Cada consulta corre dentro de una transacción que adopta el rol de Supabase
 * correspondiente (anon / authenticated / service_role) y, si hay usuario,
 * fija el claim "sub" que lee auth.uid(). Así las políticas RLS se aplican
 * igual que en Supabase.
 */

const globalDb = globalThis as unknown as { sql?: postgres.Sql };

export const sql =
  globalDb.sql ??
  postgres(process.env.DATABASE_URL!, {
    // En Vercel cada función abre pocas conexiones; el pooler de Supabase (modo transacción,
    // puerto 6543) multiplexa y no admite sentencias preparadas.
    max: process.env.VERCEL ? 3 : 10,
    idle_timeout: 20,
    prepare: !process.env.DATABASE_URL?.includes(":6543"),
    onnotice: () => {},
  });

if (process.env.NODE_ENV !== "production") globalDb.sql = sql;

export type Tx = postgres.TransactionSql;

/*
 * `await io()` avisa a Next que sigue una operación de E/S: el driver usa
 * crypto.randomBytes al autenticarse, y con Cache Components eso no puede
 * ocurrir durante el prerenderizado. Dentro de "use cache" no hace nada.
 */

/** Consultas públicas (visitante anónimo). */
export async function comoAnon<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  await io();
  return sql.begin(async (tx) => {
    await tx`set local role anon`;
    return fn(tx);
  }) as Promise<T>;
}

/** Consultas como usuario autenticado: RLS usa su id. */
export async function comoUsuario<T>(usuarioId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  await io();
  return sql.begin(async (tx) => {
    await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: usuarioId, role: "authenticated" })}, true)`;
    await tx`set local role authenticated`;
    return fn(tx);
  }) as Promise<T>;
}

/** Solo para autenticación (equivale al servicio de Auth de Supabase). */
export async function comoServicio<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  await io();
  return sql.begin(async (tx) => {
    await tx`set local role service_role`;
    return fn(tx);
  }) as Promise<T>;
}

export function esUuid(valor: unknown): valor is string {
  return typeof valor === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor);
}
