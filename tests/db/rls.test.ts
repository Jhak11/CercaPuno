/**
 * Pruebas de la Fase 3: políticas RLS y búsqueda.
 * Requiere el contenedor Docker activo y `npm run db:reset` ejecutado.
 * Cada prueba corre en una transacción que se revierte: no ensucia la BD.
 */
import { afterAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { config } from "dotenv";

config({ path: ".env.local" });
const sql = postgres(process.env.DATABASE_URL!, { onnotice: () => {} });

const ROSA = "00000000-0000-4000-a000-000000000101"; // Ferretería El Altiplano
const LUIS = "00000000-0000-4000-a000-000000000102"; // TecnoPuno Accesorios
const LUCIA = "00000000-0000-4000-a000-000000000201"; // consumidora
const KEVIN = "00000000-0000-4000-a000-000000000202"; // consumidor

class Revertir extends Error {}

/** Ejecuta fn como un usuario (o anónimo) y revierte todo al final. */
async function como<T>(usuario: string | null, fn: (tx: postgres.TransactionSql) => Promise<T>): Promise<T> {
  let resultado: T;
  try {
    await sql.begin(async (tx) => {
      if (usuario) {
        await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: usuario, role: "authenticated" })}, true)`;
        await tx`set local role authenticated`;
      } else {
        await tx`set local role anon`;
      }
      resultado = await fn(tx);
      throw new Revertir();
    });
  } catch (e) {
    if (!(e instanceof Revertir)) throw e;
  }
  return resultado!;
}

afterAll(() => sql.end());

describe("RLS · productos", () => {
  it("un comerciante NO puede editar productos de otra tienda", async () => {
    const filas = await como(LUIS, (tx) => tx`
      update productos set precio = 1
      where tienda_id = (select id from tiendas where slug = 'ferreteria-el-altiplano')
      returning id`);
    expect(filas.length).toBe(0);
  });

  it("un comerciante SÍ puede marcar como agotado su propio producto", async () => {
    const filas = await como(ROSA, (tx) => tx`
      update productos set disponibilidad = 'agotado'
      where nombre = 'Taladro percutor 650 W'
      returning disponibilidad, actualizado_en`);
    expect(filas.length).toBe(1);
    expect(filas[0].disponibilidad).toBe("agotado");
  });

  it("al actualizar un producto se renueva su fecha de actualización", async () => {
    const [antes] = await como(null, (tx) => tx`select actualizado_en from productos where nombre = 'Wincha métrica 5 m'`);
    const [despues] = await como(ROSA, (tx) => tx`
      update productos set precio = 13 where nombre = 'Wincha métrica 5 m' returning actualizado_en`);
    expect(new Date(despues.actualizado_en).getTime()).toBeGreaterThan(new Date(antes.actualizado_en).getTime());
  });

  it("un comerciante NO puede crear productos en una tienda ajena", async () => {
    await expect(
      como(LUIS, (tx) => tx`
        insert into productos (tienda_id, categoria_id, nombre)
        values ((select id from tiendas where slug = 'ferreteria-el-altiplano'), 1, 'Producto intruso')`),
    ).rejects.toThrow(/row-level security/);
  });

  it("un visitante anónimo no puede escribir", async () => {
    await expect(como(null, (tx) => tx`update productos set precio = 0`)).rejects.toThrow();
  });

  it("los productos inactivos solo los ve su dueño", async () => {
    const visibles = await como(ROSA, async (tx) => {
      await tx`update productos set activo = false where nombre = 'Wincha métrica 5 m'`;
      const [{ n: dueno }] = await tx`select count(*)::int n from productos where nombre = 'Wincha métrica 5 m'`;
      await tx`select set_config('request.jwt.claims', '', true)`;
      await tx`set local role anon`;
      const [{ n: anon }] = await tx`select count(*)::int n from productos where nombre = 'Wincha métrica 5 m'`;
      return { dueno, anon };
    });
    expect(visibles).toEqual({ dueno: 1, anon: 0 });
  });
});

describe("RLS · tiendas", () => {
  it("nadie puede editar la tienda de otro", async () => {
    const filas = await como(LUIS, (tx) => tx`
      update tiendas set whatsapp = '51900000000' where slug = 'ferreteria-el-altiplano' returning id`);
    expect(filas.length).toBe(0);
  });

  it("un consumidor no puede registrar una tienda", async () => {
    await expect(
      como(KEVIN, (tx) => tx`
        insert into tiendas (propietario, nombre, slug, whatsapp)
        values (${KEVIN}, 'Tienda falsa', 'tienda-falsa', '51999999999')`),
    ).rejects.toThrow(/row-level security/);
  });
});

describe("RLS · solicitudes, respuestas y guardados", () => {
  it("un usuario NO puede editar ni borrar solicitudes de otro", async () => {
    const r = await como(KEVIN, async (tx) => ({
      upd: (await tx`update solicitudes set nombre = 'x' where autor = ${LUCIA} returning id`).length,
      del: (await tx`delete from solicitudes where autor = ${LUCIA} returning id`).length,
    }));
    expect(r).toEqual({ upd: 0, del: 0 });
  });

  it("las respuestas solo las ven el autor de la solicitud y la tienda que respondió", async () => {
    const sol = "00000000-0000-4000-b000-000000000001"; // de Lucía, respondida por TecnoPuno
    const contar = (u: string | null) =>
      como(u, async (tx) => (await tx`select count(*)::int n from respuestas where solicitud_id = ${sol}`)[0].n);
    expect(await contar(LUCIA)).toBe(1);
    expect(await contar(LUIS)).toBe(1);
    expect(await contar(KEVIN)).toBe(0);
    expect(await contar(null)).toBe(0);
  });

  it("no se puede responder una solicitud cerrada", async () => {
    await expect(
      como(ROSA, (tx) => tx`
        insert into respuestas (solicitud_id, tienda_id, mensaje)
        values ('00000000-0000-4000-b000-000000000004',
                (select id from tiendas where propietario = ${ROSA}), 'Tengo uno')`),
    ).rejects.toThrow(/row-level security/);
  });

  it("los guardados son privados", async () => {
    const n = await como(KEVIN, async (tx) => (await tx`select count(*)::int n from guardados`)[0].n);
    expect(n).toBe(0);
  });
});

describe("Búsqueda con tolerancia tipográfica", () => {
  const buscar = (q: string) =>
    como(null, async (tx) => (await tx`select nombre from buscar_productos(${q})`).map((r) => r.nombre as string));

  it("sin tildes: 'camara' encuentra 'Cámara'", async () => {
    expect((await buscar("camara"))[0]).toMatch(/Cámara/);
  });

  it("con error de tipeo: 'tornilo' encuentra 'Tornillo'", async () => {
    expect((await buscar("tornilo"))[0]).toMatch(/Tornillo/);
  });

  it("plural y mayúsculas: 'CHOMPAS' encuentra 'Chompa'", async () => {
    expect(await buscar("CHOMPAS")).toEqual(expect.arrayContaining([expect.stringMatching(/Chompa/)]));
  });

  it("filtra por distancia", async () => {
    const r = await como(null, (tx) => tx`
      select distancia_km from buscar_productos(null, p_lat => -15.8402, p_lng => -70.028, p_radio_km => 0.5)`);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((x) => x.distancia_km <= 0.5)).toBe(true);
  });
});
