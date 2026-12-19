/**
 * Pruebas del rol administrador: escalada de privilegios, moderación,
 * reportes y bitácora. Requiere `npm run db:reset`.
 * Cada prueba corre en una transacción que se revierte.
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
const ADMIN = "00000000-0000-4000-a000-000000000301";
const SOL_LUCIA = "00000000-0000-4000-b000-000000000001";

type Tx = postgres.TransactionSql;
class Revertir extends Error {}

/** Cambia el usuario actual dentro de la transacción (null = anónimo). */
async function ser(tx: Tx, usuario: string | null) {
  await tx`reset role`;
  if (usuario) {
    await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: usuario, role: "authenticated" })}, true)`;
    await tx`set local role authenticated`;
  } else {
    await tx`select set_config('request.jwt.claims', '', true)`;
    await tx`set local role anon`;
  }
}

async function como<T>(usuario: string | null, fn: (tx: Tx) => Promise<T>): Promise<T> {
  let resultado: T;
  try {
    await sql.begin(async (tx) => {
      await ser(tx, usuario);
      resultado = await fn(tx);
      throw new Revertir();
    });
  } catch (e) {
    if (!(e instanceof Revertir)) throw e;
  }
  return resultado!;
}

const idProducto = async (tx: Tx, nombre: string) =>
  (await tx`select id from productos where nombre = ${nombre}`)[0].id as string;

afterAll(() => sql.end());

describe("Roles · escalada de privilegios", () => {
  it("registrarse pidiendo rol administrador crea un consumidor", async () => {
    const rol = await como(null, async (tx) => {
      await tx`reset role`;
      await tx`set local role service_role`;
      const [{ id }] = await tx`select registrar_usuario('intruso@x.pe', 'hash', ${tx.json({ nombre: "Intruso", rol: "administrador" })}) as id`;
      return (await tx`select rol from public.perfiles where id = ${id}`)[0].rol;
    });
    expect(rol).toBe("consumidor");
  });

  it("un usuario no puede cambiar su propio rol", async () => {
    await expect(
      como(KEVIN, (tx) => tx`update perfiles set rol = 'administrador' where id = ${KEVIN}`),
    ).rejects.toThrow(/CAMPO_PROTEGIDO/);
  });

  it("un comerciante no puede desocultar su producto", async () => {
    await expect(
      como(ROSA, (tx) => tx`update productos set oculto_en = now() where nombre = 'Taladro percutor 650 W'`),
    ).rejects.toThrow(/CAMPO_PROTEGIDO/);
  });

  it("un no administrador no puede usar las funciones admin_*", async () => {
    await expect(como(LUIS, (tx) => tx`select admin_metricas()`)).rejects.toThrow(/NO_AUTORIZADO/);
    await expect(
      como(LUCIA, (tx) => tx`select admin_cambiar_rol(${KEVIN}, 'administrador', 'Quiero ser admin')`),
    ).rejects.toThrow(/NO_AUTORIZADO/);
  });

  it("un anónimo ni siquiera puede invocarlas", async () => {
    await expect(como(null, (tx) => tx`select admin_metricas()`)).rejects.toThrow(/permission denied/);
  });

  it("el administrador no puede quitarse el rol ni suspenderse", async () => {
    await expect(
      como(ADMIN, (tx) => tx`select admin_cambiar_rol(${ADMIN}, 'consumidor', 'Ya no quiero ser admin')`),
    ).rejects.toThrow(/ACCION_SOBRE_SI_MISMO/);
    await expect(
      como(ADMIN, (tx) => tx`select admin_suspender_usuario(${ADMIN}, true, 'Prueba de suspensión')`),
    ).rejects.toThrow(/ACCION_SOBRE_SI_MISMO/);
  });

  it("toda acción exige un motivo", async () => {
    await expect(
      como(ADMIN, async (tx) => tx`select admin_moderar('producto', ${await idProducto(tx, "Taladro percutor 650 W")}, true, 'x')`),
    ).rejects.toThrow(/MOTIVO_INVALIDO/);
  });
});

describe("Moderación · ocultar y restaurar", () => {
  it("un producto oculto desaparece del público y de la búsqueda, pero lo ven su dueño y el admin", async () => {
    const r = await como(ADMIN, async (tx) => {
      const id = await idProducto(tx, "Taladro percutor 650 W");
      await tx`select admin_moderar('producto', ${id}, true, 'Información engañosa')`;
      const contar = async () => (await tx`select count(*)::int n from productos where id = ${id}`)[0].n;
      const admin = await contar();
      await ser(tx, ROSA);
      const dueno = await contar();
      await ser(tx, null);
      const anon = await contar();
      const busqueda = (await tx`select count(*)::int n from buscar_productos('taladro percutor') where id = ${id}`)[0].n;
      return { admin, dueno, anon, busqueda };
    });
    expect(r).toEqual({ admin: 1, dueno: 1, anon: 0, busqueda: 0 });
  });

  it("ocultar no cambia la fecha de actualización del producto", async () => {
    const r = await como(ADMIN, async (tx) => {
      const id = await idProducto(tx, "Taladro percutor 650 W");
      const [antes] = await tx`select actualizado_en from productos where id = ${id}`;
      await tx`select admin_moderar('producto', ${id}, true, 'Información engañosa')`;
      const [despues] = await tx`select actualizado_en from productos where id = ${id}`;
      return [antes.actualizado_en, despues.actualizado_en].map((d) => new Date(d).getTime());
    });
    expect(r[1]).toBe(r[0]);
  });

  it("cada acción deja constancia en la bitácora y notifica al dueño", async () => {
    const r = await como(ADMIN, async (tx) => {
      const id = await idProducto(tx, "Taladro percutor 650 W");
      // Solo cuenta lo de esta transacción: las pruebas E2E pueden haber dejado avisos previos.
      const contarAvisos = async () => {
        await ser(tx, ROSA); // RLS: solo la dueña lee sus notificaciones
        const [{ n }] = await tx`select count(*)::int n from notificaciones where tipo = 'moderacion'`;
        await ser(tx, ADMIN);
        return n;
      };
      const antes = await contarAvisos();
      const [{ previo }] = await tx`select coalesce(max(id), 0) previo from bitacora_admin`;
      await tx`select admin_moderar('producto', ${id}, true, 'Información engañosa')`;
      await tx`select admin_moderar('producto', ${id}, false, 'Revisado con la tienda')`;
      const bitacora = await tx`select accion from bitacora_admin where objetivo_id = ${id} and id > ${previo} order by id`;
      const avisos = (await contarAvisos()) - antes;
      await ser(tx, ROSA);
      const bitacoraDueno = (await tx`select count(*)::int n from bitacora_admin`)[0].n;
      return { acciones: bitacora.map((b) => b.accion), avisos, bitacoraDueno };
    });
    expect(r).toEqual({ acciones: ["ocultar", "restaurar"], avisos: 2, bitacoraDueno: 0 });
  });

  it("al ocultar se resuelven los reportes pendientes y se avisa a quien reportó", async () => {
    const r = await como(ADMIN, async (tx) => {
      const id = await idProducto(tx, "Cargador rápido USB tipo C 25 W");
      await tx`select admin_moderar('producto', ${id}, true, 'Precio engañoso confirmado')`;
      const pendientes = (await tx`select count(*)::int n from reportes where objetivo_id = ${id} and estado = 'pendiente'`)[0].n;
      await ser(tx, LUCIA);
      const avisos = (await tx`select count(*)::int n from notificaciones where tipo = 'reporte_resuelto'`)[0].n;
      return { pendientes, avisos };
    });
    expect(r).toEqual({ pendientes: 0, avisos: 1 });
  });

  it("una tienda suspendida oculta su perfil y su catálogo", async () => {
    const r = await como(ADMIN, async (tx) => {
      const [t] = await tx`select id from tiendas where slug = 'ferreteria-el-altiplano'`;
      await tx`select admin_moderar('tienda', ${t.id}, true, 'Reportes repetidos de estafa')`;
      await ser(tx, null);
      const tienda = (await tx`select count(*)::int n from tiendas where id = ${t.id}`)[0].n;
      const productos = (await tx`select count(*)::int n from productos where tienda_id = ${t.id}`)[0].n;
      return { tienda, productos };
    });
    expect(r).toEqual({ tienda: 0, productos: 0 });
  });

  it("una solicitud oculta solo la ven su autor y el admin", async () => {
    const r = await como(ADMIN, async (tx) => {
      await tx`select admin_moderar('solicitud', ${SOL_LUCIA}, true, 'Contenido duplicado')`;
      const ver = async () => (await tx`select count(*)::int n from solicitudes where id = ${SOL_LUCIA}`)[0].n;
      const admin = await ver();
      await ser(tx, LUCIA);
      const autora = await ver();
      await ser(tx, KEVIN);
      const otro = await ver();
      return { admin, autora, otro };
    });
    expect(r).toEqual({ admin: 1, autora: 1, otro: 0 });
  });
});

describe("Cuentas · suspensión y rol", () => {
  it("un usuario suspendido no puede publicar", async () => {
    await expect(
      como(ADMIN, async (tx) => {
        await tx`select admin_suspender_usuario(${KEVIN}, true, 'Publicaciones de spam')`;
        await ser(tx, KEVIN);
        await tx`insert into solicitudes (autor, nombre) values (${KEVIN}, 'Spam')`;
      }),
    ).rejects.toThrow(/row-level security/);
  });

  it("suspender a un comerciante suspende también su tienda", async () => {
    const r = await como(ADMIN, async (tx) => {
      await tx`select admin_suspender_usuario(${ROSA}, true, 'Estafa confirmada')`;
      return (await tx`select suspendida_en is not null as s from tiendas where propietario = ${ROSA}`)[0].s;
    });
    expect(r).toBe(true);
  });

  it("el admin cambia el rol y queda registrado", async () => {
    const r = await como(ADMIN, async (tx) => {
      await tx`select admin_cambiar_rol(${KEVIN}, 'comerciante', 'Abrió una tienda')`;
      const [p] = await tx`select rol from perfiles where id = ${KEVIN}`;
      const [b] = await tx`select detalle from bitacora_admin where accion = 'cambiar_rol' and objetivo_id = ${KEVIN}`;
      return { rol: p.rol, detalle: b.detalle };
    });
    expect(r).toEqual({ rol: "comerciante", detalle: { antes: "consumidor", despues: "comerciante" } });
  });

  it("el listado de usuarios incluye el correo solo para el admin", async () => {
    const [u] = await como(ADMIN, (tx) => tx`select email from admin_listar_usuarios(p_id => ${LUCIA})`);
    expect(u.email).toBe("lucia@cercapuno.pe");
  });
});

describe("Reportes", () => {
  it("un usuario reporta, ve su reporte y no ve los ajenos", async () => {
    const r = await como(KEVIN, async (tx) => {
      const id = await idProducto(tx, "Wincha métrica 5 m");
      await tx`insert into reportes (autor, tipo, objetivo_id, motivo) values (${KEVIN}, 'producto', ${id}, 'spam')`;
      return (await tx`select autor from reportes`).map((x) => x.autor);
    });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((a) => a === KEVIN)).toBe(true);
  });

  it("no se repite un reporte pendiente sobre lo mismo", async () => {
    await expect(
      como(LUCIA, async (tx) => {
        const id = await idProducto(tx, "Cargador rápido USB tipo C 25 W");
        await tx`insert into reportes (autor, tipo, objetivo_id, motivo) values (${LUCIA}, 'producto', ${id}, 'spam')`;
      }),
    ).rejects.toThrow(/reportes_unico_pendiente/);
  });

  it("no se puede reportar contenido propio", async () => {
    await expect(
      como(ROSA, async (tx) => {
        const id = await idProducto(tx, "Taladro percutor 650 W");
        await tx`insert into reportes (autor, tipo, objetivo_id, motivo) values (${ROSA}, 'producto', ${id}, 'spam')`;
      }),
    ).rejects.toThrow(/REPORTE_PROPIO/);
  });

  it("máximo 10 reportes por día", async () => {
    await expect(
      como(KEVIN, async (tx) => {
        const ids = await tx`select id from productos order by nombre limit 11`;
        for (const { id } of ids) {
          await tx`insert into reportes (autor, tipo, objetivo_id, motivo) values (${KEVIN}, 'producto', ${id}, 'otro')`;
        }
      }),
    ).rejects.toThrow(/LIMITE_REPORTES/);
  });

  it("nadie modifica un reporte desde la app", async () => {
    await expect(como(LUCIA, (tx) => tx`update reportes set estado = 'resuelto'`)).rejects.toThrow(/permission denied/);
  });
});

describe("Taxonomía", () => {
  it("una categoría en uso no se elimina sin destino; con destino se fusiona", async () => {
    await expect(
      como(ADMIN, async (tx) => {
        const [c] = await tx`select id from categorias where slug = 'gasfiteria'`;
        await tx`select admin_eliminar_categoria(${c.id}::smallint)`;
      }),
    ).rejects.toThrow(/EN_USO/);

    const r = await como(ADMIN, async (tx) => {
      const [c] = await tx`select id from categorias where slug = 'gasfiteria'`;
      const [d] = await tx`select id from categorias where slug = 'herramientas'`;
      await tx`select admin_eliminar_categoria(${c.id}::smallint, ${d.id}::smallint)`;
      return (await tx`select count(*)::int n from categorias where slug = 'gasfiteria'`)[0].n;
    });
    expect(r).toBe(0);
  });

  it("un consumidor no puede editar categorías", async () => {
    await expect(como(KEVIN, (tx) => tx`update categorias set nombre = 'x'`)).rejects.toThrow(/permission denied/);
  });
});
