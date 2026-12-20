# CercaPuno — Informe técnico

**Curso:** Interacción Humano Computador · Unidad 2
**Producto:** aplicación web responsive (base PWA) para encontrar productos en tiendas locales de Puno
**Versión del documento:** 1.0 · 18/12/2026
**Estado:** Fases 0 a 5 completadas (MVP funcional en entorno local). Pendientes: Fase 6 (PWA, accesibilidad y pulido) y Fase 7 (evaluación de usabilidad y despliegue).

---

## Índice

1. [Resumen](#1-resumen)
2. [Problema, objetivos y alcance](#2-problema-objetivos-y-alcance)
3. [Usuarios e historias de usuario](#3-usuarios-e-historias-de-usuario)
4. [Arquitectura del sistema](#4-arquitectura-del-sistema)
5. [Stack tecnológico](#5-stack-tecnológico)
6. [Arquitectura de la información y navegación](#6-arquitectura-de-la-información-y-navegación)
7. [Modelo de datos](#7-modelo-de-datos)
8. [Seguridad: autenticación y RLS](#8-seguridad-autenticación-y-rls)
9. [Funcionalidades implementadas](#9-funcionalidades-implementadas)
10. [Búsqueda con tolerancia tipográfica](#10-búsqueda-con-tolerancia-tipográfica)
11. [Sistema de diseño y accesibilidad](#11-sistema-de-diseño-y-accesibilidad)
12. [Aplicación de principios de IHC](#12-aplicación-de-principios-de-ihc)
13. [Estructura del código](#13-estructura-del-código)
14. [Pruebas](#14-pruebas)
15. [Instalación y ejecución](#15-instalación-y-ejecución)
16. [Despliegue previsto](#16-despliegue-previsto)
17. [Decisiones técnicas y supuestos](#17-decisiones-técnicas-y-supuestos)
18. [Problemas encontrados y soluciones](#18-problemas-encontrados-y-soluciones)
19. [Limitaciones y trabajo futuro](#19-limitaciones-y-trabajo-futuro)

---

## 1. Resumen

CercaPuno conecta a **compradores** que buscan un artículo concreto con **comercios locales** de Puno que lo tienen. Ofrece dos flujos:

- **Búsqueda directa:** el comprador busca, filtra por categoría, zona, disponibilidad, precio o cercanía, ve la ficha del producto y contacta a la tienda por **WhatsApp** o ve su ubicación en el mapa.
- **Búsqueda inversa:** si no encuentra el producto, publica una **solicitud** ("Pedir un producto"). Las tiendas la ven, responden con precio y disponibilidad, y el comprador compara las respuestas.

Los comercios administran su tienda, su catálogo y su stock desde el panel **CercaPuno Negocios**.

La aplicación está construida con **Next.js 16 + React 19** y **PostgreSQL 16** (en Docker). La seguridad de los datos se aplica en la base de datos mediante **Row Level Security (RLS)** compatible con Supabase, el destino de despliegue.

---

## 2. Problema, objetivos y alcance

**Problema.** En Puno, encontrar un producto específico (un repuesto, un cargador concreto, un medicamento) exige recorrer tiendas o preguntar por redes sociales. Los comercios pequeños no tienen presencia digital ni forma de saber qué buscan los compradores.

**Objetivos.**

| # | Objetivo | Cómo se cumple |
|---|---|---|
| O1 | Reducir el tiempo para saber dónde hay un producto | Búsqueda tolerante a errores de escritura, filtros combinables y orden por cercanía |
| O2 | Dar confianza sobre la información mostrada | Disponibilidad con tres estados y fecha de actualización siempre visible, con aviso pasados 15 días |
| O3 | Resolver la búsqueda cuando no hay resultados | Solicitudes de búsqueda inversa enlazadas desde el estado vacío |
| O4 | Facilitar el contacto con el canal habitual | Botón de WhatsApp con mensaje prellenado |
| O5 | Que el comerciante mantenga su catálogo con poco esfuerzo | Cambio de stock en un toque con deshacer; "Sigue igual" para renovar la fecha |
| O6 | Proteger los datos de cada usuario | Políticas RLS verificadas con pruebas automáticas |

**Fuera de alcance:** pagos en línea, delivery, chat interno, sincronización automática de inventarios.

---

## 3. Usuarios e historias de usuario

| Perfil | Necesidad principal |
|---|---|
| **Consumidor** | Saber rápido qué tienda cercana tiene un producto, a qué precio, y escribirle |
| **Comerciante** | Mostrar su catálogo, mantener el stock al día y captar compradores que piden productos |

| HU | Historia | Estado | Pantallas |
|---|---|---|---|
| HU-01 | Buscar y filtrar productos | ✅ | `/`, `/buscar` |
| HU-02 | Ver ficha y disponibilidad | ✅ | `/producto/[id]` |
| HU-03 | Contactar por WhatsApp o guardar | ✅ | `/producto/[id]`, `/cuenta/guardados` |
| HU-04 | Directorio y perfil de tiendas | ✅ | `/tiendas`, `/tiendas/[slug]` |
| HU-05 | Publicar solicitud con foto opcional | ✅ | `/solicitudes/nueva` |
| HU-06 | Administrar mis solicitudes y comparar respuestas | ✅ | `/cuenta/solicitudes`, `/solicitudes/[id]`, `/solicitudes/[id]/editar` |
| HU-07 | Registrar tienda y gestionar productos y stock | ✅ | `/negocios/tienda`, `/negocios/productos/*` |
| HU-08 | Ver y responder solicitudes de compradores | ✅ | `/negocios/solicitudes`, `/solicitudes/[id]` |
| HU-09 | Historial de mis respuestas | ✅ | `/negocios/respuestas` |

---

## 4. Arquitectura del sistema

```mermaid
flowchart LR
    U[Navegador<br/>móvil / escritorio] -->|HTTPS| P[proxy.ts<br/>control optimista de sesión]
    P --> N[Next.js 16<br/>Server Components<br/>Server Actions]
    N -->|SQL + SET LOCAL ROLE<br/>+ claims JWT| DB[(PostgreSQL 16<br/>RLS)]
    N --> FS[Almacenamiento de imágenes<br/>storage/uploads → Supabase Storage]
    U -->|wa.me| W[WhatsApp de la tienda]
    U -->|teselas| OSM[OpenStreetMap<br/>Leaflet]
```

**Características principales:**

- **Renderizado en el servidor** con *Cache Components* y *Partial Prerendering*: la estructura de cada página (encabezado, títulos, esqueletos) se sirve al instante, y los datos dinámicos (sesión, resultados) llegan por streaming dentro de `<Suspense>`.
- **Mutaciones mediante Server Actions** (formularios con `useActionState`): funcionan aunque el JavaScript aún no haya cargado (mejora progresiva).
- **Datos casi estáticos cacheados** (`"use cache"`, `cacheLife("hours")`): categorías y zonas.
- **Sin API REST propia** para la lógica de negocio. Solo hay dos Route Handlers auxiliares: sugerencias del buscador e imágenes. Un tercero, `/salir`, cierra la sesión.
- **Seguridad en la base de datos**: la aplicación nunca consulta con privilegios de administrador. Cada consulta asume el rol del usuario y PostgreSQL decide qué filas puede ver o modificar.

---

## 5. Stack tecnológico

| Capa | Tecnología | Motivo |
|---|---|---|
| Framework | **Next.js 16.5** (App Router, Turbopack, Cache Components) | SSR + streaming, Server Actions, buen rendimiento en redes móviles |
| UI | **React 19.3** (`useActionState`, `useOptimistic`, `useTransition`) | Formularios con estado de servidor, interfaz optimista |
| Estilos | **Tailwind CSS 4.3** (tokens con `@theme`) | Sistema de diseño en variables CSS, sin CSS muerto |
| Componentes accesibles | **Radix UI** (Dialog, DropdownMenu) | Foco, teclado y ARIA resueltos |
| Íconos / avisos | lucide-react · sonner | Íconos consistentes; toasts con acción "Deshacer" |
| Validación | **Zod 4** | Mismos esquemas para errores por campo en español |
| Base de datos | **PostgreSQL 16** (Docker, `postgres:16-alpine`) | Requisito del curso; compatible con Supabase |
| Driver | postgres.js | Transacciones con `SET LOCAL ROLE` |
| Extensiones | `unaccent`, `pg_trgm`, `pgcrypto` | Búsqueda sin tildes y tolerante a errores; hash de contraseñas |
| Autenticación | JWT HS256 con **jose** en cookie `httpOnly`; bcrypt | Sesión propia en desarrollo, reemplazable por Supabase Auth |
| Mapas | Leaflet + react-leaflet + OpenStreetMap | Gratuito, sin clave de API |
| Pruebas | **Vitest** (BD/RLS) · **Playwright** (E2E escritorio y móvil) | Cubren seguridad y flujos completos |

---

## 6. Arquitectura de la información y navegación

Siguiendo a Cardello (NN/g), **la arquitectura de la información se definió antes que la navegación**. La documentación completa (inventario, auditoría, agrupación, taxonomía y metadatos) está en `PlanDesarrollo.md §3`.

### 6.1 Mapa del sitio

```mermaid
graph TD
    A[Inicio] --> B[Buscar / Resultados]
    B --> B1[Ficha de producto]
    B1 --> C1
    A --> C[Tiendas]
    C --> C1[Perfil de tienda]
    A --> D[Pedir un producto]
    D --> D1[Detalle de solicitud]
    D --> D2[Nueva solicitud]
    D1 --> D3[Editar solicitud]
    A --> E[Mi cuenta]
    E --> E1[Mis solicitudes]
    E --> E2[Guardados]
    E --> E3[Mi perfil]
    A --> F[CercaPuno Negocios]
    F --> F1[Resumen]
    F --> F2[Mis productos] --> F21[Publicar / Editar producto]
    F --> F3[Solicitudes de compradores] --> D1
    F --> F4[Mis respuestas]
    F --> F5[Mi tienda]
    A --> G[Ingresar / Crear cuenta]
    A --> H[Cómo funciona · Ayuda · Términos · Privacidad]
```

### 6.2 Sistemas de navegación

| Sistema | Implementación |
|---|---|
| **Global** | Encabezado fijo con logo, buscador, *Buscar · Tiendas · Pedir un producto* y menú de usuario. En móvil, **barra inferior** con 4 destinos y el buscador en su propia fila, porque buscar es la tarea principal |
| **Local** | *Mi cuenta*: pestañas (Guardados, Mis solicitudes, Perfil). *Negocios*: riel lateral en escritorio y pestañas desplazables en móvil |
| **Contextual** | "Más de esta tienda", "Productos similares", "¿No lo encontraste? Pídelo" en el estado vacío |
| **Utilidad** | Menú de cuenta (Radix DropdownMenu), enlace "Saltar al contenido" |
| **Ubicación** | Migas de pan en todas las páginas internas; `aria-current` en el ítem activo |
| **Facetas** | Filtros reflejados en la URL (`/buscar?q=&cat=&zona=&disp=&orden=`), compartibles y compatibles con el botón Atrás |

### 6.3 Vocabulario controlado (extracto)

| Concepto | Término visible | Valor interno |
|---|---|---|
| Disponibilidad | Disponible / Por confirmar / Agotado | `disponible` / `por_confirmar` / `agotado` |
| Búsqueda inversa | "Pedir un producto" / "Solicitud" | `solicitudes` |
| Estado de solicitud | Abierta / Cerrada / Vencida | `abierta` / `cerrada` / `expirada` |
| Frescura | "Actualizado hace X días" (aviso pasados 15 días) | `actualizado_en` |
| Precio vacío | "Precio a consultar" | `precio IS NULL` |

---

## 7. Modelo de datos

### 7.1 Diagrama entidad-relación

```mermaid
erDiagram
    AUTH_USERS ||--|| PERFILES : "trigger crea"
    PERFILES ||--o| TIENDAS : "propietario (1 tienda)"
    PERFILES ||--o{ SOLICITUDES : publica
    PERFILES ||--o{ GUARDADOS : guarda
    TIENDAS ||--o{ PRODUCTOS : ofrece
    TIENDAS ||--o{ RESPUESTAS : envía
    SOLICITUDES ||--o{ RESPUESTAS : recibe
    PRODUCTOS ||--o{ GUARDADOS : ""
    PRODUCTOS |o--o{ RESPUESTAS : "vinculado (opcional)"
    CATEGORIAS ||--o{ CATEGORIAS : "padre_id"
    CATEGORIAS ||--o{ PRODUCTOS : clasifica
    CATEGORIAS ||--o{ TIENDAS : "rubro"
    CATEGORIAS |o--o{ SOLICITUDES : ""
    ZONAS ||--o{ TIENDAS : ubica
    ZONAS |o--o{ SOLICITUDES : "zona de interés"

    PERFILES { uuid id PK; text nombre; rol_usuario rol; text telefono }
    TIENDAS { uuid id PK; uuid propietario UK; text slug UK; text whatsapp; float lat; float lng }
    PRODUCTOS { uuid id PK; numeric precio; disponibilidad disponibilidad; text_arr etiquetas; tsvector busqueda; bool activo; timestamptz actualizado_en }
    SOLICITUDES { uuid id PK; uuid autor FK; estado_solicitud estado; text foto_url; timestamptz expira_en }
    RESPUESTAS { uuid id PK; uuid solicitud_id FK; uuid tienda_id FK; numeric precio; text mensaje }
```

### 7.2 Migraciones

| Archivo | Contenido |
|---|---|
| `db/local/00_supabase_compat.sql` | **Solo en local.** Reproduce lo que Supabase ya trae: roles `anon`, `authenticated`, `service_role`, esquema `auth` con `auth.users`, `auth.uid()` y `auth.role()` |
| `0001_esquema.sql` | Enums, tablas, índices GIN (trigramas y tsvector), columna generada `busqueda`, triggers `crear_perfil_desde_auth` y `tocar_actualizado` |
| `0002_rls.sql` | Habilita RLS en todas las tablas; políticas y funciones auxiliares `es_mi_tienda()`, `es_comerciante()` |
| `0003_busqueda.sql` | `distancia_km()` (Haversine), `buscar_productos(...)`, `sugerencias_busqueda(...)` |
| `0004_solicitudes.sql` | `contar_respuestas()`, `expirar_solicitudes()`, bloqueo de respuestas a solicitudes vencidas |
| `0006_valoraciones_horarios.sql` | Tabla `valoraciones` (1–5 estrellas, una por usuario y tienda) con promedio en `tiendas`; `horarios_tienda` con `estado_apertura()` / `esta_abierta()` en hora de Puno; filtro `p_abierta` en la búsqueda |
| `0005_notificaciones_limite.sql` | Límite de 20 productos publicados por tienda (trigger); tabla `notificaciones` con RLS y disparadores que las generan |

`scripts/db.mjs` aplica solo las migraciones pendientes (registro en `migraciones_aplicadas`) y permite reiniciar la base y cargar la semilla. La semilla incluye 13 zonas reales de Puno, 28 categorías en dos niveles, 8 tiendas, 55 productos, 5 solicitudes y 11 usuarios de prueba.

---

## 8. Seguridad: autenticación y RLS

### 8.1 Sesión

1. El registro crea una fila en `auth.users` con la contraseña cifrada (`crypt` + bcrypt). Un trigger crea su `perfil` con nombre y rol.
2. Al ingresar se firma un JWT HS256 (7 días) con `sub`, `nombre` y `rol`, y se guarda en la cookie `cp_sesion` (`httpOnly`, `sameSite=lax`, `secure` en producción).
3. `proxy.ts` hace una **comprobación optimista**: redirige a `/ingresar?siguiente=…` sin sesión y a `/cuenta/perfil` si un consumidor entra a `/negocios`. Cada página y cada Server Action **vuelve a verificar** la sesión en el servidor (`exigirSesion`, `exigirComerciante`, `obtenerSesionVigente`).
4. Si la cuenta del token ya no existe, `/salir` borra la cookie y lleva a "Tu sesión ya no es válida".
5. Las redirecciones tras ingresar solo aceptan rutas internas (`destinoSeguro`), lo que evita *open redirects*.

### 8.2 Modelo de roles (compatible con Supabase)

La aplicación se conecta como `cercapuno_app`, un rol **sin privilegios propios** (`NOINHERIT`). Cada consulta se ejecuta así:

```sql
begin;
  set local role authenticated;                         -- o anon / service_role
  select set_config('request.jwt.claims', '{"sub":"<uuid>","role":"authenticated"}', true);
  -- consulta: auth.uid() devuelve <uuid> y RLS filtra las filas
commit;
```

Así, **un error en el código de la aplicación no puede exponer datos ajenos**: PostgreSQL rechaza la operación.

**Roles de cuenta** (`rol_usuario`): `consumidor` (comprador), `comerciante` y `administrador` (migraciones 0010 y 0011).

- El registro público solo crea compradores o comerciantes: el trigger `crear_perfil_desde_auth()` ignora cualquier otro rol que llegue en los metadatos (antes se podía pedir el rol por la API). Un administrador se crea con `npm run db:admin -- <correo>` o lo promueve otro administrador.
- El trigger `proteger_perfil` impide que un usuario cambie su propio `rol` o su suspensión, y `proteger_moderacion` impide que un dueño desoculte su contenido o reactive su tienda.
- El administrador **tampoco se salta RLS**: lee lo que las políticas le permiten con `es_admin()` y escribe solo mediante funciones `admin_*` (`security definer`), que comprueban el rol, exigen un motivo de 5 a 300 caracteres, notifican al afectado y escriben en `bitacora_admin` dentro de la misma transacción.
- El rol se lee de la BD en cada petición (`obtenerSesionVigente`), no solo del token: un cambio de rol surte efecto al instante y una cuenta suspendida se cierra en su siguiente petición (`/salir?motivo=cuenta-suspendida`). También se rechaza al ingresar.

### 8.3 Políticas principales

| Tabla | Lectura | Escritura |
|---|---|---|
| `perfiles` | Solo el propio | Solo el propio |
| `tiendas` | Pública | Crear: solo comerciantes, una por usuario. Editar o borrar: el propietario |
| `productos` | Pública si `activo`; el dueño ve también los ocultos | Solo la tienda propia |
| `solicitudes` | Pública | Solo el autor |
| `respuestas` | La tienda que respondió y el autor de la solicitud | Insertar solo en solicitudes **abiertas y no vencidas**; editar o borrar solo las propias |
| `guardados` | Solo los propios | Solo los propios |
| `reportes` | El autor y el admin | Insertar: usuario activo, uno pendiente por objeto, máx. 10 por día, nunca sobre lo propio. Nadie los edita desde la app |
| `bitacora_admin` | Solo el admin | Nadie desde la app (solo las funciones `admin_*`) |

Lo oculto por moderación (`oculto_en`) y las tiendas suspendidas (`suspendida_en`) desaparecen de toda lectura pública, incluida `buscar_productos()` (que es *security invoker*); su dueño y el admin siguen viéndolos. Una cuenta suspendida no puede escribir en ninguna tabla (`cuenta_activa()`).

El número de respuestas de una solicitud es público, pero su contenido no. Por eso `contar_respuestas()` es `security definer` y solo devuelve el conteo.

### 8.4 Otras medidas

- Validación de todas las entradas con Zod en el servidor.
- Imágenes: se aceptan solo JPEG, PNG o WEBP hasta 4 MB; el nombre de archivo es un UUID generado por el servidor, y la ruta de lectura valida carpeta y nombre (sin *path traversal*).
- WhatsApp normalizado a `51` + 9 dígitos y validado también con un `CHECK` en la base de datos.
- Secretos en `.env.local`, excluido de git; `.env.example` documenta las variables.

---

## 9. Funcionalidades implementadas

### 9.1 Comprador

| Función | Detalle |
|---|---|
| Buscador | Combobox ARIA con sugerencias (productos, tiendas, categorías), búsquedas recientes y atajo `/` |
| Resultados | Filtros por categoría, zona, disponibilidad, rango de precio y radio de 1, 2 o 5 km desde la ubicación del usuario. Orden por relevancia, precio, cercanía o recientes. Paginación de 24 en 24. Panel lateral en escritorio y hoja inferior en móvil |
| Ficha de producto | Precio, disponibilidad, frescura, tienda, mapa, WhatsApp con mensaje prellenado, guardar con deshacer, productos similares. Barra de acción fija en móvil |
| Tiendas | Directorio filtrable y perfil con catálogo, horario, mapa y otras tiendas de la zona |
| Guardados | Lista persistente con interfaz optimista |
| Comparador | Hasta 4 productos (selección guardada en el navegador, bandeja flotante). Tabla lado a lado en `/comparar?ids=…` con el más barato resaltado, diferencia de precio, disponibilidad, tienda, valoración y horario; enlace compartible |
| Valoraciones | 1 a 5 estrellas por tienda, editable. Se sugiere al volver de WhatsApp (no bloqueante, no se repite en 30 días) y está siempre en el perfil de la tienda |
| Abierto ahora | Estado "Abierto ahora · cierra a las 19:30" / "Cerrado · abre mañana a las 8:00" en tarjetas, perfil, ficha y comparador; filtro en `/buscar` y `/tiendas` |
| Contacto por WhatsApp | Diálogo de vista previa: muestra destinatario y número, permite editar o copiar el mensaje antes de abrir WhatsApp |
| Notificaciones | Campana con no leídas en el encabezado, página `/cuenta/notificaciones` e insignias en "Mis solicitudes". Se marcan como leídas al abrir la solicitud |
| Solicitudes | Publicar con foto (comprimida en el navegador a 1280 px JPEG), editar, cerrar ("Ya lo encontré"), reabrir (30 días más), eliminar con confirmación. Respuestas ordenadas por precio, con "Mejor precio" y WhatsApp a cada tienda |

### 9.2 Comerciante (CercaPuno Negocios)

| Función | Detalle |
|---|---|
| Resumen | Contadores de publicados, agotados, por confirmar, sin actualizar (más de 15 días) y respuestas enviadas, cada uno enlazado a su lista filtrada. Solicitudes pendientes de su rubro |
| Mi tienda | Alta y edición; ubicación por GPS o, si no se registra, el centro de la zona; editor de horario semanal con hasta 2 turnos por día |
| Perfil público | Catálogo con buscador propio, filtro por disponibilidad y paginación de 8 en 8 (estado en la URL) |
| Límite de catálogo | Plan «Básico»: máximo **20 productos por comercio, contando también los ocultos**, y **2 comercios por cuenta** (migración 0018, tablas `planes` y `suscripciones`). Barra de cupo en "Mis productos" y en "Agregar comercio"; lo impone también la BD |
| Notificaciones | Solicitud nueva de su rubro y solicitud cerrada que respondió; insignias en "Solicitudes" y "Mis respuestas" |
| Mis productos | Control segmentado de stock en un toque con `useOptimistic` y toast "Deshacer"; "Sigue igual" renueva la fecha; ocultar o mostrar; filtros y búsqueda |
| Publicar / editar | Formulario con foto, categoría preseleccionada según el rubro y palabras clave. Eliminar con confirmación que sugiere marcar "Agotado" en su lugar |
| Solicitudes | Filtradas por el rubro de la tienda por defecto, por zona y "solo sin responder"; marca "Ya respondiste" |
| Responder | En el detalle de la solicitud: mensaje, precio, disponibilidad y producto vinculado. Se puede actualizar o retirar |
| Mis respuestas | Historial con el estado actual de cada solicitud |
| Moderación | Aviso con el motivo si un producto, respuesta o la tienda fueron ocultados o suspendidos, y notificación al instante |

### 9.3 Administrador (CercaPuno Admin)

| Sección | Detalle |
|---|---|
| Resumen | Indicadores de salud: reportes pendientes, usuarios por rol y altas de 7 días, tiendas suspendidas o sin productos, % de productos sin actualizar más de 15 días, solicitudes sin respuesta hace más de 3 días. Lista "Requiere atención" |
| Reportes | Bandeja agrupada por objeto (lo más reportado y lo más antiguo primero), pestañas Pendientes / Resueltos / Descartados. Detalle con vista previa y todas las denuncias; *Ocultar* (o *Suspender* una tienda) resuelve todos los reportes y avisa a quienes reportaron; *Descartar* también avisa |
| Usuarios | Búsqueda por nombre, correo o tienda; filtros de rol y estado. Detalle con actividad; *Cambiar rol* y *Suspender / Reactivar* (incluye su tienda). No puede aplicarse a sí mismo ni dejar la plataforma sin administradores |
| Tiendas | Filtros por rubro, zona y estado; frescura del catálogo y valoración; suspender la tienda o ocultar productos sueltos |
| Contenido | Pestañas Productos / Solicitudes / Respuestas con *Ocultar / Restaurar* (nunca borrado) |
| Taxonomía | CRUD de categorías (2 niveles, ícono, orden) y zonas (coordenadas). Si algo está en uso, se **fusiona** en otro elemento en vez de borrarse; las cachés `categorias`/`zonas` se invalidan con `updateTag` |
| Bitácora | Registro inmutable y filtrable: quién, qué, sobre qué, motivo y cuándo |
| Reportar (usuarios) | Botón discreto en ficha de producto, perfil de tienda, solicitud y cada respuesta: motivo de una lista cerrada + detalle opcional |

---

## 10. Búsqueda con tolerancia tipográfica

`buscar_productos()` combina tres señales sobre texto normalizado con `unaccent`:

1. **Texto completo en español** (`tsvector` generado a partir de nombre, descripción y etiquetas) → `ts_rank`.
2. **Similitud por trigramas** (`word_similarity`, índice GIN `gin_trgm_ops`) → tolera errores como "camra" → "Cámara".
3. **Coincidencia de prefijo** en el nombre.

La relevancia final pondera las tres señales. Cuando hay coordenadas del usuario, se calcula `distancia_km` con Haversine, que puede filtrar por radio y ordenar por cercanía. La función devuelve el `total` de resultados en la misma consulta (`count(*) over()`) para paginar sin una segunda consulta.

---

## 11. Sistema de diseño y accesibilidad

### 11.1 Paleta "Altiplano"

Inspirada en Puno: **piedra** (sillar), **lago** (Titicaca) y **adobe** (terracota). Cada familia tiene una escala de 50 a 950 definida en `app/globals.css`.

| Familia | Uso | Tono clave |
|---|---|---|
| `piedra` | Fondos, bordes, texto | 50 `#faf7f2` · 900 `#231f1b` |
| `lago` (primario) | Botones, enlaces, foco | 700 `#1a5267` |
| `adobe` (acento) | "Pedir un producto", marca | 600 `#b5461f` |
| `exito` / `aviso` / `error` | Disponible / Por confirmar / Agotado | 700 sobre fondo 50 |
| `whatsapp` | Contacto | `#157a45` |

Contrastes verificados con WCAG 2.2 AA: texto principal 15.3:1, botón primario 8.6:1, insignias de estado ≥ 5.7:1. Tipografías: **Fraunces** (títulos) e **Inter** (interfaz).

### 11.2 Accesibilidad aplicada

- Los estados nunca dependen solo del color: siempre llevan **ícono + texto + color**.
- HTML semántico, un `h1` por página, migas de pan y `aria-current`.
- Formularios con `<label>` asociado, `aria-invalid`, `aria-describedby` y errores por campo en lenguaje claro.
- Controles personalizados con roles ARIA (`combobox`, `radiogroup`) y manejo de teclado.
- Regiones `aria-live` para conteos de resultados y avisos.
- Áreas táctiles de al menos 44 px; diseño probado a 375 px y a 1280 px.
- Enlace "Saltar al contenido" y foco visible en todos los controles.

### 11.3 Componentes reutilizables

`Boton` (6 variantes), `Campo`, `AreaTexto` (con contador), `SelectCategoria`, `SelectZona`, `SubirImagen`, `Tarjeta`, `EstadoVacio`, `Esqueleto`, `MigasDePan`, `Confirmar` (diálogo), `AvisoUrl`, `Tiempo`, `InsigniaDisponibilidad`, `MarcaFrescura`, `TarjetaProducto`, `TarjetaTienda`, `TarjetaSolicitud`, `BotonWhatsApp`, `BotonGuardar`, `ControlStock`, `Buscador`, `PanelFiltros`, `MapaTienda`.

---

## 12. Aplicación de principios de IHC

| Heurística de Nielsen | Aplicación en CercaPuno |
|---|---|
| 1. Visibilidad del estado del sistema | Insignia de disponibilidad, "Actualizado hace X", contador de resultados y de respuestas, botones con estado "Guardando…", esqueletos de carga |
| 2. Relación con el mundo real | Zonas y vocabulario de Puno; WhatsApp como canal de contacto; "Ya lo encontré" |
| 3. Control y libertad del usuario | Deshacer al guardar y al cambiar stock; reabrir solicitudes; retirar respuestas |
| 4. Consistencia y estándares | Vocabulario controlado; mismos componentes y patrones en todo el sitio |
| 5. Prevención de errores | Validación por campo, confirmación antes de eliminar, formato de WhatsApp guiado, bloqueo de respuestas a solicitudes vencidas |
| 6. Reconocer antes que recordar | Búsquedas recientes, sugerencias, categorías visibles, nombre prellenado al pedir un producto |
| 7. Flexibilidad y eficiencia | Stock en un toque, atajo `/`, filtros en URL compartibles |
| 8. Diseño estético y minimalista | Una acción principal por pantalla; paleta sobria |
| 9. Ayudar a reconocer y recuperarse de errores | Mensajes claros en español; estado vacío con salida ("Pídelo") |
| 10. Ayuda y documentación | Páginas "Cómo funciona" y "Ayuda"; textos de ayuda en formularios del panel |

**Ley de Fitts y uso móvil:** acciones principales grandes y al alcance del pulgar (barra inferior, botón de WhatsApp fijo).
**Ley de Hick:** filtros agrupados y plegables; pocos destinos en la navegación global.

---

## 13. Estructura del código

```
CercaPunoV2/
├── PlanDesarrollo.md          # plan, IA detallada y cronograma
├── InformeTecnico.md          # este documento
└── cercapuno/
    ├── app/
    │   ├── acciones/          # Server Actions: auth, cuenta, solicitudes, negocios
    │   ├── api/               # sugerencias, imágenes
    │   ├── salir/             # cierre de sesión por enlace
    │   ├── buscar/ producto/ tiendas/ solicitudes/
    │   ├── cuenta/            # layout + guardados, solicitudes, perfil
    │   ├── negocios/          # layout + resumen, productos, solicitudes, respuestas, tienda
    │   └── ingresar/ registro/ como-funciona/ ayuda/ terminos/ privacidad/
    ├── components/            # ui, navegacion, busqueda, producto, tienda, solicitud, negocios, formularios, auth
    ├── lib/
    │   ├── db.ts              # comoAnon / comoUsuario / comoServicio (SET LOCAL ROLE)
    │   ├── jwt.ts sesion.ts   # sesión
    │   ├── datos*.ts          # capa de acceso a datos
    │   ├── busqueda.ts taxonomia.ts formularios.ts imagenes.ts utils.ts
    ├── db/                    # local/00_supabase_compat.sql, migrations/, seed.sql
    ├── scripts/db.mjs         # reset · migrate · seed
    ├── tests/db/              # Vitest: RLS
    ├── tests/e2e/             # Playwright
    ├── proxy.ts               # control de acceso optimista
    └── docker-compose.yml
```

---

## 14. Pruebas

| Suite | Herramienta | Qué verifica | Último resultado |
|---|---|---|---|
| `tests/db/rls.test.ts` | Vitest | 16 casos: anónimo sin acceso a datos privados; un usuario no puede leer ni modificar perfiles, solicitudes, guardados ni productos ajenos; solo comerciantes crean tiendas; las respuestas solo las ven el autor y la tienda; un consumidor no puede responder | 16/16 ✔ |
| `tests/e2e/flujo-busqueda.spec.ts` | Playwright (escritorio 1280 px y móvil Pixel 7) | HU-01 a HU-04: búsqueda con error tipográfico, filtros, ficha, WhatsApp, guardar con deshacer, tiendas, protección de rutas, registro de comerciante | 18/18 ✔ (Fase 4) |
| `tests/e2e/flujo-inverso.spec.ts` | Playwright | HU-05 a HU-09: publicar solicitud → la tienda publica un producto, cambia el stock y responde → el comprador ve la respuesta y cierra | 3/3 ✔ |
| `tests/e2e/sesion.spec.ts` | Playwright | Cerrar sesión desde el menú; limpieza de una sesión cuya cuenta ya no existe | 2/2 ✔ |

También se ejecutan TypeScript estricto (`tsc --noEmit`), ESLint y `next build` sin errores.

```bash
npm test                     # pruebas de BD (requiere el contenedor activo)
npx playwright test          # E2E (requiere la app en :3000 o E2E_URL)
```

---

## 15. Instalación y ejecución

**Requisitos:** Node.js 20 o superior y Docker Desktop.

```bash
cd cercapuno
npm install
cp .env.example .env.local        # completar SESSION_SECRET
npm run db:up                     # PostgreSQL 16 en localhost:5433
npm run db:reset                  # esquema + migraciones + semilla (borra los datos)
npm run dev                       # http://localhost:3000
```

| Script | Acción |
|---|---|
| `db:up` / `db:down` | Levantar o detener el contenedor `cercapuno-db` |
| `db:migrate` | Aplicar solo las migraciones pendientes (conserva los datos) |
| `db:reset` | Reconstruir la base desde cero (**borra las cuentas creadas a mano**) |
| `db:seed` | Cargar la semilla |

**Cuentas de prueba** (contraseña `cercapuno123`):

| Rol | Correos |
|---|---|
| Comerciante | `altiplano@`, `tecnopuno@`, `titicaca@`, `wari@`, `saludandina@`, `laykakota@`, `lagosagrado@`, `patitas@` + `cercapuno.pe` |
| Consumidor | `lucia@`, `kevin@`, `sofia@` + `cercapuno.pe` |
| Administrador | `admin@cercapuno.pe` |

---

**Vista de mapa en /buscar (orientación espacial).** El selector "Lista | Mapa" (`?vista=mapa`) muestra los mismos resultados con los mismos filtros, agrupados en un marcador por tienda con su precio más bajo ("S/ 35 · 3"). El color indica la mejor disponibilidad, siempre acompañado de texto. Así, una distancia abstracta ("a 1,2 km") se convierte en una posición que se percibe de un vistazo: el encuadre inicial incluye al usuario (el punto "Tú estás aquí", desde la URL o con "Mostrar mi ubicación", sin guardarla) y el círculo del radio de búsqueda; la lista y el popup traducen la distancia a tiempo a pie. La lista es la alternativa textual equivalente y está sincronizada con el mapa: al pasar el cursor se resalta el marcador y al hacer clic se abre su popup. Las tiendas sin coordenadas se listan aparte y, si ninguna tiene ubicación, se muestra un estado vacío con enlace a la lista en vez de un mapa vacío. Se muestran hasta 300 productos, sin paginación (`resultadosEnMapa` en `lib/datos.ts`, sin migración).

**Mis tiendas (migración 0007).** El comprador con sesión guarda sus tiendas de confianza (♡ en el perfil, en la ficha del producto y en el directorio). Así reconoce la tienda en vez de tener que recordarla y buscarla, y el usuario frecuente tiene un acelerador en la pestaña `/cuenta/tiendas`, con las abiertas primero y WhatsApp directo.
- **Datos:** la tabla `tiendas_favoritas` usa RLS para que cada usuario vea solo sus filas y nadie pueda guardar su propia tienda.
- **Avisos:** el trigger `notificar_novedad_tienda` envía un aviso `tienda_novedad` cuando la tienda publica un producto o uno vuelve a tener stock. Los avisos se agrupan: uno sin leer de la misma tienda en las últimas 12 h se actualiza ("X tiene novedades") en lugar de crear otro. Cada tienda tiene su interruptor "Avisarme novedades".
- **Comerciante:** solo ve cuántas personas guardaron su tienda (`seguidores_de_tienda`), nunca quiénes.

**Imágenes de ejemplo.** Los productos de la semilla usan fotos referenciales con licencias libres (Wikimedia Commons y Openverse: CC0, PDM, CC BY, CC BY-SA), recortadas a 800×600 en `public/productos/`. La atribución está en `public/productos/creditos.json` y en la página `/creditos` (enlace en el pie). Cuatro productos sin una foto adecuada conservan el ícono de su categoría.

## 16. Despliegue previsto

| Componente | Destino | Pasos |
|---|---|---|
| Base de datos | **Supabase** (PostgreSQL gestionado) | Ejecutar `0001` a `0004` en el editor SQL. `00_supabase_compat.sql` **no** se ejecuta porque Supabase ya trae roles y `auth` |
| Autenticación | Supabase Auth | Sustituir `lib/jwt.ts` y `lib/sesion.ts` por `@supabase/ssr`; las políticas RLS no cambian porque ya usan `auth.uid()` |
| Imágenes | Supabase Storage | Reimplementar `guardarImagen()` con la misma firma; buckets `productos` y `solicitudes` |
| Frontend | Vercel u otro host de Node | Variables `DATABASE_URL`, `SESSION_SECRET`; HTTPS obligatorio, también para la geolocalización |

---

## 17. Decisiones técnicas y supuestos

| Decisión | Justificación |
|---|---|
| RLS en lugar de comprobaciones solo en la aplicación | Defensa en profundidad y paridad con Supabase |
| Autenticación propia en desarrollo | Permite trabajar sin conexión a Supabase; misma forma de claims (`sub`, `role`) |
| Server Actions en vez de API REST | Menos código, validación en el servidor, mejora progresiva |
| Filtros en la URL | Resultados compartibles, el botón Atrás funciona y se pueden marcar |
| WhatsApp como único canal de contacto | Es el canal habitual en Puno; evita construir un chat (fuera de alcance) |
| El autor de una solicitud es anónimo para las tiendas | Privacidad: el comprador decide a quién escribir |
| Solicitudes con vigencia de 30 días | Evita listas con pedidos obsoletos; reabrir extiende el plazo |
| Respuesta con dos estados (disponible / puedo conseguirlo) | "Agotado" no tiene sentido al responder |
| Fotos comprimidas en el navegador | Ahorro de datos móviles y almacenamiento |
| Frescura de 15 días | Umbral para advertir información posiblemente desactualizada |

---

## 18. Problemas encontrados y soluciones

| Problema | Causa | Solución |
|---|---|---|
| La columna generada `tsvector` fue rechazada | `array_to_string` no es `IMMUTABLE` | Envoltorios inmutables `f_unir_texto` y `f_unaccent` |
| Datos "del usuario anterior" en consultas anónimas | Los claims persistían dentro de la transacción | Limpiar `request.jwt.claims` antes de `set local role anon` |
| Errores de *prerender* (`usePathname`, `crypto`, `new Date()`) | Con Cache Components no se pueden leer valores de petición o tiempo en la parte estática | Envolver en `<Suspense>` y llamar a `await io()` antes de consultar la BD y verificar el JWT |
| El comerciante recién registrado llegaba a Inicio | Se enviaba un `siguiente` vacío | Destino según el rol (`destinoSeguro`) |
| `/negocios` accesible tras redirección de Server Action | El proxy no intercepta esas navegaciones | Verificación también en cada página (`exigirComerciante`) |
| "Cerrar sesión" no funcionaba | El `<form>` dentro del menú Radix se desmontaba antes de enviarse | Ejecutar la acción en `onSelect` con `useTransition` |
| No se podían guardar productos tras reiniciar la BD | Cookie válida de una cuenta borrada | `obtenerSesionVigente()` comprueba el perfil y `/salir` limpia la cookie |
| `db:migrate` volvía a ejecutar todo | No había registro de migraciones | Tabla `migraciones_aplicadas` |

---

## 19. Limitaciones y trabajo futuro

**Limitaciones actuales**

- Las imágenes se guardan en el disco local (`storage/uploads`), lo que no sirve en hosting *serverless*.
- No hay notificaciones: el comprador debe entrar a revisar si recibió respuestas.
- No hay recuperación de contraseña (llegará con Supabase Auth).
- Fases 1 y 2 de IHC en versión ligera: faltan *card sorting*, *tree testing* y prueba de guerrilla.

**Fase 6 — PWA, accesibilidad y pulido**

- Manifest, íconos, *service worker* (caché de la estructura y de búsquedas recientes) e instalación en pantalla de inicio.
- Auditoría con Lighthouse y axe; navegación completa con teclado y lector de pantalla.
- Optimización de imágenes y métricas Core Web Vitals en 4G.

**Fase 7 — Evaluación y cierre**

- Prueba de usabilidad con 5 compradores y 3 comerciantes (tareas, tasa de éxito, tiempo, SUS).
- Corrección de hallazgos, despliegue en Supabase y Vercel, y video demostrativo.

**Ideas posteriores:** aviso de nuevas respuestas (insignia o correo), reputación de tiendas, estadísticas de búsquedas sin resultados para orientar a los comercios.
