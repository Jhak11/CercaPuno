// Utilidad de base de datos local (Docker).
//   node scripts/db.mjs reset   → borra todo y vuelve a crear esquema + RLS + búsqueda + taxonomía + demostración
//   node scripts/db.mjs migrate → aplica solo las migraciones
//   node scripts/db.mjs seed    → carga la taxonomía y los datos de demostración
//   node scripts/db.mjs demo --confirmar → BORRA cuentas (salvo administradores) y contenido, y recarga la demostración.
//                                          Sirve para dejar la base desplegada lista para pruebas de usabilidad.
//   node scripts/db.mjs setup   → base remota nueva (Supabase): migraciones + semilla, sin la capa de compatibilidad
//   node scripts/db.mjs admin <correo> → convierte una cuenta existente en administrador (no hay registro público de admins)
//
// Para Supabase: DATABASE_ADMIN_URL=<cadena directa o session pooler> node scripts/db.mjs setup
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import postgres from "postgres";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
// Una variable ya definida en el entorno tiene prioridad sobre .env.local
config({ path: join(raiz, ".env.local"), override: false });

const url = process.env.DATABASE_ADMIN_URL;
if (!url) {
  console.error("Falta DATABASE_ADMIN_URL en .env.local");
  process.exit(1);
}

const sql = postgres(url, { onnotice: () => {} });
const comando = process.argv[2] ?? "reset";

async function ejecutar(ruta) {
  const nombre = ruta.replace(raiz, "").replaceAll("\\", "/");
  process.stdout.write(`  → ${nombre} ... `);
  await sql.unsafe(readFileSync(ruta, "utf8"));
  console.log("ok");
}

/** Aplica las migraciones que aún no figuran en public.migraciones_aplicadas. */
async function migrar() {
  await sql.unsafe(`create table if not exists public.migraciones_aplicadas (nombre text primary key, aplicada_en timestamptz default now())`);
  await sql.unsafe(`revoke all on public.migraciones_aplicadas from anon, authenticated`);
  const hechas = new Set((await sql`select nombre from public.migraciones_aplicadas`).map((f) => f.nombre));
  for (const m of migraciones()) {
    const nombre = m.split(/[\\/]/).pop();
    if (hechas.has(nombre)) continue;
    await ejecutar(m);
    await sql`insert into public.migraciones_aplicadas (nombre) values (${nombre})`;
  }
}

const migraciones = () =>
  readdirSync(join(raiz, "db", "migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => join(raiz, "db", "migrations", f));

try {
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  if (comando === "reset") {
    if (!local) throw new Error("reset solo se permite en la base local (borra los esquemas). Para Supabase usa: setup");
    console.log("Reiniciando base de datos local…");
    await sql.unsafe(`
      drop schema if exists public cascade;
      drop schema if exists auth cascade;
      drop schema if exists extensions cascade;
      create schema public;
      grant all on schema public to postgres;
    `);
    await ejecutar(join(raiz, "db", "local", "00_supabase_compat.sql"));
    await migrar();
    await ejecutar(join(raiz, "db", "seed.sql"));
    await ejecutar(join(raiz, "db", "demo.sql"));
  } else if (comando === "migrate") {
    await migrar();
  } else if (comando === "setup") {
    if (local) throw new Error("setup es para una base remota nueva; en local usa reset o migrate");
    const [{ hay }] = await sql`select to_regclass('public.tiendas') is not null as hay`;
    if (hay) throw new Error("La base remota ya tiene el esquema. Usa migrate para aplicar solo lo pendiente.");
    console.log("Preparando base remota (Supabase)…");
    await migrar();
    await ejecutar(join(raiz, "db", "seed.sql"));
    await ejecutar(join(raiz, "db", "demo.sql"));
  } else if (comando === "admin") {
    const correo = (process.argv[3] ?? "").trim().toLowerCase();
    if (!correo) throw new Error("Uso: node scripts/db.mjs admin <correo>");
    const filas = await sql`
      update public.perfiles p set rol = 'administrador'
      from auth.users u where u.id = p.id and u.email = ${correo}
      returning p.nombre`;
    if (!filas.length) throw new Error(`No existe una cuenta con el correo ${correo}. Primero regístrala en la app.`);
    await sql`
      insert into public.bitacora_admin (admin_id, accion, objetivo_tipo, objetivo_id, objetivo_nombre, motivo, detalle)
      select null, 'cambiar_rol', 'usuario', p.id::text, p.nombre, 'Promovido desde la consola (scripts/db.mjs)', '{"despues":"administrador"}'
      from public.perfiles p join auth.users u on u.id = p.id where u.email = ${correo}`;
    console.log(`${filas[0].nombre} ahora es administrador.`);
  } else if (comando === "seed") {
    await ejecutar(join(raiz, "db", "seed.sql"));
    await ejecutar(join(raiz, "db", "demo.sql"));
  } else if (comando === "demo") {
    if (!process.argv.includes("--confirmar")) {
      throw new Error("demo borra todas las cuentas (salvo administradores) y el contenido. Repite con --confirmar.");
    }
    console.log(`Recargando datos de demostración en ${local ? "la base local" : "la base REMOTA"}…`);
    // Una sola transacción: si algo falla, la base queda como estaba
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync(join(raiz, "db", "demo", "limpiar.sql"), "utf8"));
      await tx.unsafe(readFileSync(join(raiz, "db", "demo.sql"), "utf8"));
    });
  } else {
    console.error(`Comando desconocido: ${comando}`);
    process.exitCode = 1;
  }
  console.log("Listo.");
} catch (e) {
  console.error("\nError:", e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
