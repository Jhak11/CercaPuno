# CercaPuno

Plataforma de búsqueda local de productos y demanda inversa para Puno.
Proyecto del curso Interacción Humano Computador. El plan está en [`docs/PlanDesarrollo.md`](docs/PlanDesarrollo.md) y la documentación técnica en [`docs/InformeTecnico.md`](docs/InformeTecnico.md).

## Requisitos

- Node.js 20 o superior
- Docker Desktop

## Puesta en marcha

```bash
npm install
cp .env.example .env.local      # y cambia SESSION_SECRET por un valor aleatorio
npm run db:up                   # levanta PostgreSQL 16 en Docker (puerto 5433)
npm run db:reset                # crea esquema + RLS + búsqueda + datos semilla
npm run dev                     # http://localhost:3000
```

## Cuentas de prueba

Todas usan la contraseña `cercapuno123`.

| Rol | Correo |
|---|---|
| Comerciante (Ferretería El Altiplano) | altiplano@cercapuno.pe |
| Comerciante (TecnoPuno Accesorios) | tecnopuno@cercapuno.pe |
| Comprador | lucia@cercapuno.pe · kevin@cercapuno.pe · sofia@cercapuno.pe |
| Administrador (CercaPuno Admin, `/admin`) | admin@cercapuno.pe |

Para convertir otra cuenta en administrador (p. ej. en Supabase): `npm run db:admin -- correo@ejemplo.pe`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run db:up` / `db:down` | Inicia / detiene el contenedor de PostgreSQL |
| `npm run db:reset` | Borra la BD local y la vuelve a crear con la semilla |
| `npm run db:migrate` | Aplica solo las migraciones |
| `npm test` | Pruebas de RLS y búsqueda (Vitest, requiere la BD) |
| `npx playwright test` | Pruebas E2E en 1280 px y 375 px (requiere `npm run build && npm start`) |

## Cómo se aplica RLS

La app se conecta como `cercapuno_app`, un rol **sin privilegios propios**. Cada consulta
(`lib/db.ts`) abre una transacción que adopta el rol de Supabase que corresponde
(`anon`, `authenticated` o `service_role`) y fija el claim `sub` que lee `auth.uid()`.
Así las políticas de `db/migrations/0002_rls.sql` se aplican siempre, igual que en Supabase.

## Paso a Supabase

1. Ejecutar `db/migrations/*.sql` en Supabase. **No** ejecutar `db/local/`, porque Supabase ya
   tiene esos roles, `auth.users` y `auth.uid()`.
2. Sustituir el ingreso propio (`app/acciones/auth.ts`) por Supabase Auth. El trigger
   `crear_perfil_desde_auth` ya crea el perfil a partir de `raw_user_meta_data`.
3. Apuntar `DATABASE_URL` a la conexión de Supabase, o migrar las consultas al cliente de Supabase.

## Despliegue (Vercel + Supabase)

1. **Supabase.** Crea un proyecto, de preferencia en la región São Paulo (`sa-east-1`), la más cercana a Puno.
   - **Base de datos:** prepárala desde tu máquina con la cadena *Session pooler* (puerto 5432):
     ```bash
     DATABASE_ADMIN_URL="postgres://postgres.<ref>:<password>@aws-0-sa-east-1.pooler.supabase.com:5432/postgres" npm run db:setup
     ```
     `db:setup` aplica `db/migrations` y la semilla. **No** ejecuta `db/local/00_supabase_compat.sql`, que solo emula Supabase en Docker. Para cambios futuros usa `npm run db:migrate` con la misma variable.
   - **Storage:** crea un bucket **público** llamado `imagenes`, donde se guardan las fotos subidas por tiendas y compradores.
2. **Vercel.** Importa el repositorio y define estas variables de entorno (Production):
   | Variable | Valor |
   |---|---|
   | `DATABASE_URL` | Cadena *Transaction pooler* (puerto **6543**) |
   | `SESSION_SECRET` | Valor aleatorio largo (distinto del de desarrollo) |
   | `SUPABASE_URL` | `https://<ref>.supabase.co` |
   | `SUPABASE_SERVICE_ROLE_KEY` | Clave *service_role* / *secret* (solo servidor) |

   Configura la región de las funciones en *Settings → Functions* como `gru1` (São Paulo), igual que la base.

La app no usa Supabase Auth: tiene sesión propia (JWT en una cookie httpOnly) y aplica RLS cambiando de rol (`anon`, `authenticated` o `service_role`) en cada transacción. El acceso a `auth.users` pasa por las funciones de `0008_cuentas.sql`.
