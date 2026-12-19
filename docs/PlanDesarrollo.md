# Plan de Desarrollo — CercaPuno (MVP)

> Plataforma de búsqueda local de productos y demanda inversa para Puno.
> Curso: Interacción Humano Computador — Unidad 2
> Fecha del plan: 18/12/2026

---

## 0. Índice

1. [Resumen del proyecto](#1-resumen-del-proyecto)
2. [Stack tecnológico](#2-stack-tecnológico)
3. [Arquitectura de la Información (IA)](#3-arquitectura-de-la-información-ia)
4. [Diseño de la navegación](#4-diseño-de-la-navegación)
5. [Modelo de datos (PostgreSQL)](#5-modelo-de-datos-postgresql)
6. [Sistema de diseño y componentes web](#6-sistema-de-diseño-y-componentes-web)
7. [Trazabilidad: Historias de usuario → Pantallas → Componentes → Tablas](#7-trazabilidad)
8. [Estructura del proyecto (código)](#8-estructura-del-proyecto)
9. [Fases y cronograma](#9-fases-y-cronograma)
10. [Evaluación de usabilidad (IHC)](#10-evaluación-de-usabilidad-ihc)
11. [Definición de Terminado](#11-definición-de-terminado)
12. [Riesgos y mitigaciones](#12-riesgos-y-mitigaciones)
13. [Entregables](#13-entregables)

---

## 1. Resumen del proyecto

| Campo | Detalle |
|---|---|
| Producto | PWA / Web responsive |
| Usuarios | **Consumidor** (busca artículos específicos), **Comerciante** (*CercaPuno Negocios*) y **Administrador** (*CercaPuno Admin*: modera y mantiene la plataforma) |
| Flujo 1 — Búsqueda directa | Buscar → filtrar → ver ficha → contactar por WhatsApp / ver ubicación / guardar |
| Flujo 2 — Búsqueda inversa | Publicar solicitud → comercios la ven → responden con cotización → consumidor compara |
| Fuera de alcance | Pagos en línea, delivery, sincronización automática de inventarios, chat interno |

**Principio rector del plan:** siguiendo a Cardello (NN/g), *primero se define la Arquitectura de la Información y después la navegación*. La IA se documenta en tablas y diagramas (sección 3); la navegación es la "punta del iceberg" y se diseña a partir de ella (sección 4).

---

## 2. Stack tecnológico

| Capa | Tecnología | Justificación |
|---|---|---|
| Base de datos | **PostgreSQL 16 en Docker** (desarrollo) → **Supabase** (producción) | Requisito del curso. Las migraciones son compatibles con Supabase: localmente una capa `db/local/00_supabase_compat.sql` recrea los roles `anon`/`authenticated`/`service_role`, `auth.users` y `auth.uid()`, así las mismas políticas **RLS** funcionan en ambos entornos. |
| Autenticación | Propia en desarrollo (bcrypt + cookie JWT firmada con `jose`); Supabase Auth al desplegar | La app fija el claim `sub` por transacción y adopta el rol `authenticated`: `auth.uid()` se comporta igual que en Supabase. |
| Almacenamiento | Carpeta local en desarrollo → Supabase Storage al desplegar (Fase 5) | Fotos de productos y foto opcional de solicitudes. |
| Búsqueda | Extensiones `unaccent` + `pg_trgm` + `tsvector` en español | Tolerancia tipográfica ("tornilo" → "tornillo", "camara" → "cámara"). |
| Frontend | **Next.js 16 (App Router, Cache Components) + TypeScript** | SSR para fichas compartibles, rutas claras que reflejan la IA. |
| Estilos | **Tailwind CSS v4** (`@theme`) | La paleta proporcionada ya está en sintaxis `@theme` de Tailwind v4. |
| Componentes | Componentes propios + **Radix UI** (Dialog, DropdownMenu) | Primitivas accesibles (teclado, ARIA, foco) estilizadas con la paleta. |
| Formularios | React Hook Form + Zod | Validación en cliente y servidor con mensajes claros. |
| Íconos | lucide-react | Íconos consistentes; acompañan siempre a los estados (no solo color). |
| Mapa | Leaflet + OpenStreetMap | Gratuito; muestra ubicación de tiendas. |
| PWA | `@serwist/next` + `manifest.webmanifest` | Instalable en móvil, caché de páginas visitadas. |
| Pruebas | Vitest, Playwright, axe-core | Unitarias, E2E de los flujos y accesibilidad. |
| Despliegue | Supabase (BD) + Vercel u otro servidor Node (frontend) | Se define al final del proyecto. |

> **Acceso a datos:** la app se conecta con un rol sin privilegios (`cercapuno_app`, NOINHERIT). Cada consulta corre en una transacción con `SET LOCAL ROLE anon | authenticated | service_role`, de modo que **es imposible saltarse RLS desde la aplicación**.

---

## 3. Arquitectura de la Información (IA)

Se aplican las cinco actividades descritas en el texto de referencia.

### 3.1 Inventario de contenido

Al ser un proyecto nuevo, el inventario identifica **qué contenido y funcionalidad existirá**:

| ID | Objeto de información / funcionalidad | Tipo | Dueño | Público | HU |
|---|---|---|---|---|---|
| C-01 | Producto (nombre, precio, descripción, foto, estado, fecha de actualización) | Contenido | Comerciante | Sí | HU-01, 02, 07 |
| C-02 | Tienda (nombre, rubro, zona, dirección, mapa, horario, WhatsApp, catálogo) | Contenido | Comerciante | Sí | HU-03, 04 |
| C-03 | Solicitud de búsqueda inversa (nombre, características, foto, categoría, zona, estado) | Contenido | Consumidor | Sí (para comercios) | HU-05, 06, 08 |
| C-04 | Respuesta / cotización a solicitud | Contenido | Comerciante | Dueño de la solicitud + autor | HU-06, 08, 09 |
| C-05 | Productos guardados (favoritos) | Contenido personal | Consumidor | No | HU-03 |
| C-06 | Perfil de usuario | Contenido personal | Usuario | No | Todas |
| F-01 | Buscador con tolerancia tipográfica | Funcionalidad | — | — | HU-01 |
| F-02 | Filtros facetados (categoría, disponibilidad, zona/distancia, precio) | Funcionalidad | — | — | HU-01, 04, 08 |
| F-03 | Contacto WhatsApp (`https://wa.me/51XXXXXXXXX?text=...`) | Funcionalidad | — | — | HU-03 |
| F-04 | Cambio rápido de stock | Funcionalidad | Comerciante | — | HU-07 |
| C-07 | Páginas institucionales (Cómo funciona, Ayuda/FAQ, Términos, Privacidad) | Contenido | Admin | Sí | — |
| C-08 | Reporte (objeto reportado, motivo, detalle, estado, resolución) | Contenido | Usuario → Admin | No | HU-10, 13 |
| C-09 | Bitácora de administración (quién, qué, a quién, motivo, cuándo) | Registro | Sistema | No (solo admin) | HU-10, 11, 12 |
| C-10 | Estado de moderación (oculto / suspendida, motivo, fecha) | Metadato | Admin | Solo dueño + admin | HU-10 |
| F-05 | Suspender / reactivar cuenta, cambiar rol | Funcionalidad | Admin | — | HU-11 |
| F-06 | Ocultar / restaurar producto, solicitud o respuesta; suspender tienda | Funcionalidad | Admin | — | HU-10 |
| F-07 | CRUD de categorías y zonas con "Fusionar en…" | Funcionalidad | Admin | — | HU-12 |
| F-08 | Indicadores de salud de la plataforma | Funcionalidad | Admin | — | HU-10 |

### 3.2 Auditoría de contenido (criterios de calidad)

Como no hay contenido previo, se definen **reglas de calidad** que el sistema obliga a cumplir:

| Criterio | Regla aplicada |
|---|---|
| Utilidad | Un producto sin precio debe mostrar "Precio a consultar", nunca vacío. |
| Precisión | Todo producto muestra **"Actualizado hace X"**; si supera 15 días se muestra aviso "Información posiblemente desactualizada". |
| Tono de voz | Lenguaje cercano y local: "¿No lo encuentras? Pídelo a las tiendas de Puno". Sin tecnicismos. |
| Eficacia | Cada ficha de producto tiene **una acción principal** clara: "Consultar por WhatsApp". |
| Honestidad del estado | El estado es **declarado por el comercio** ("Disponible según comercio"), no garantizado. |

### 3.3 Agrupación de información (centrada en el usuario)

Agrupamos por **la tarea del usuario**, no por la estructura interna de la base de datos. Se validará con un **card sorting abierto** (5–8 participantes) en la Fase 1.

```
CercaPuno
├── 1. Buscar             (tarea: "quiero encontrar algo")
│   ├── Resultados de productos
│   └── Ficha de producto
├── 2. Tiendas            (tarea: "quiero conocer comercios")
│   ├── Directorio (por rubro / zona)
│   └── Perfil de tienda + catálogo
├── 3. Pedir un producto  (tarea: "no lo encontré")
│   ├── Solicitudes públicas
│   ├── Nueva solicitud
│   └── Detalle de solicitud + respuestas
├── 4. Mi cuenta          (tarea: "mis cosas")
│   ├── Mis solicitudes
│   ├── Guardados
│   └── Perfil
└── 5. CercaPuno Negocios (tarea: "vender / responder")
    ├── Resumen (dashboard)
    ├── Mis productos (CRUD + stock rápido)
    ├── Solicitudes de compradores
    ├── Mis respuestas
    └── Mi tienda (perfil público)
└── 6. CercaPuno Admin    (tarea: "cuidar la plataforma")
    ├── Resumen            ¿qué requiere mi atención?
    ├── Reportes           bandeja → revisar y decidir
    ├── Usuarios           lista → detalle (rol, suspensión)
    ├── Tiendas            lista → detalle (suspender, catálogo)
    ├── Contenido          Productos · Solicitudes · Respuestas
    ├── Taxonomía          Categorías · Zonas
    └── Bitácora           registro inmutable
```

La rama 6 se agrupa por **la tarea del administrador** (atender → personas → contenido → vocabulario → historial), no por tablas, y respeta la misma profundidad: Admin › Usuarios › Detalle.

**Profundidad máxima: 3 niveles** (p. ej. Inicio → Tiendas → Perfil de tienda → Producto). Esto permite una navegación simple sin megamenús.

### 3.4 Desarrollo de taxonomía (vocabulario controlado)

Se estandariza la nomenclatura para que **la misma cosa se llame igual en toda la interfaz** y en la BD.

#### a) Términos de interfaz

| Concepto | Término oficial en UI | Términos prohibidos (evitar sinónimos) |
|---|---|---|
| Búsqueda inversa | **Solicitud** / "Pedir un producto" | pedido, requerimiento, anuncio, post |
| Respuesta del comercio | **Respuesta** (con precio = cotización) | oferta, propuesta, comentario |
| Comercio | **Tienda** | negocio, local, establecimiento (solo "Negocios" para el panel) |
| Favorito | **Guardado** | favorito, wishlist, me gusta |
| Inventario | **Disponibilidad** | stock (solo en el panel interno se admite "stock rápido") |
| Quitar contenido de la vista pública | **Ocultar** / **Restaurar** ("Oculto por moderación" para distinguirlo del "Oculto" que decide la tienda) | borrar, eliminar, banear |
| Bloquear cuenta o tienda | **Suspender** / **Reactivar** | banear, bloquear, desactivar |
| Denuncia de un usuario | **Reporte** / "Reportar" | denuncia, queja, flag |
| Panel de administración | **CercaPuno Admin** | backoffice, dashboard |

#### a.2) Roles y moderación (`lib/taxonomia.ts`)

| Enum BD | Valores → etiqueta UI |
|---|---|
| `rol_usuario` | `consumidor` Comprador · `comerciante` Comerciante · `administrador` Administrador |
| `motivo_reporte` | Información falsa o desactualizada · Precio engañoso · Contenido inapropiado · Spam o repetido · Posible estafa · Otro motivo |
| `estado_reporte` | Pendiente · Resuelto · Descartado |
| `tipo_objetivo` | Producto · Tienda · Solicitud · Respuesta |

#### b) Estados de disponibilidad (enum `disponibilidad`)

| Valor BD | Etiqueta UI | Color | Ícono |
|---|---|---|---|
| `disponible` | Disponible según comercio | verde oliva | `CheckCircle` |
| `por_confirmar` | Por confirmar | ámbar | `HelpCircle` |
| `agotado` | Agotado | rojo terroso | `XCircle` |

#### c) Estados de solicitud (enum `estado_solicitud`)

| Valor BD | Etiqueta UI |
|---|---|
| `abierta` | Abierta — recibiendo respuestas |
| `cerrada` | Cerrada — ya lo encontré |
| `expirada` | Expirada (30 días sin cerrar) |

#### d) Categorías (taxonomía de 2 niveles, tabla `categorias`)

| Categoría padre | Subcategorías (ejemplos) |
|---|---|
| Tecnología | Accesorios de celular, Repuestos de PC, Cables y cargadores |
| Ferretería | Herramientas, Eléctricos, Gasfitería |
| Hogar | Menaje, Decoración, Limpieza |
| Moda y textiles | Ropa, Calzado, Textiles andinos |
| Salud y belleza | Farmacia, Cuidado personal |
| Librería y oficina | Útiles, Impresiones |
| Autopartes | Repuestos, Lubricantes |
| Mascotas | Alimentos, Accesorios |
| Otros | — |

#### e) Zonas de Puno (tabla `zonas`)

Centro (Plaza de Armas), Mercado Central, Bellavista, Barrio Mañazo, Orkopata, Huajsapata, Chanu Chanu, Salcedo, Jayllihuaya, Alto Puno, Laykakota, Ciudad Universitaria (UNA), Otras. (Validar con usuarios en la Fase 1.)

### 3.5 Información descriptiva (metadatos)

Metadatos que alimentan componentes de navegación y descubrimiento:

| Objeto | Metadatos | Uso en navegación |
|---|---|---|
| Producto | categoría, subcategoría, zona (heredada de la tienda), precio, disponibilidad, `actualizado_en`, etiquetas libres, `tsvector` | Facetas, "Productos similares", orden por actualización, badge de frescura |
| Tienda | rubro (categoría), zona, lat/lng, horario, nº productos activos | Directorio filtrable, mapa, "Otras tiendas en esta zona" |
| Solicitud | categoría, zona, estado, nº respuestas, fecha | Filtros del panel de comerciantes, contador de respuestas |
| Respuesta | precio ofrecido, disponibilidad, producto vinculado (opcional) | Comparación de respuestas, "Mis respuestas" |
| Usuario (admin) | rol, estado, fecha de alta, reportes hechos y recibidos | Filtros de Usuarios, orden "suspendidas primero" |
| Tienda (admin) | estado, nº productos, productos sin actualizar > 15 días, valoración, reportes pendientes | Orden por reportes, Resumen "% desactualizados" |
| Reporte | tipo de objeto, motivo, nº de reportes del mismo objeto, antigüedad | Prioridad de la bandeja, "Requiere atención" |

### 3.6 Mapa del sitio (diagrama)

```mermaid
graph TD
    A[Inicio] --> B[Buscar / Resultados]
    B --> B1[Ficha de producto]
    B1 --> C1
    A --> C[Tiendas / Directorio]
    C --> C1[Perfil de tienda]
    C1 --> B1
    A --> D[Solicitudes públicas]
    D --> D1[Detalle de solicitud]
    D --> D2[Nueva solicitud]
    A --> E[Mi cuenta]
    E --> E1[Mis solicitudes]
    E1 --> D1
    E --> E2[Guardados]
    E --> E3[Perfil]
    A --> F[CercaPuno Negocios]
    F --> F1[Resumen]
    F --> F2[Mis productos]
    F2 --> F21[Nuevo / Editar producto]
    F --> F3[Solicitudes de compradores]
    F3 --> F31[Responder solicitud]
    F --> F4[Mis respuestas]
    F --> F5[Mi tienda]
    A --> I[CercaPuno Admin]
    I --> I1[Resumen]
    I --> I2[Reportes]
    I2 --> I21[Revisar y decidir]
    I --> I3[Usuarios]
    I3 --> I31[Detalle de usuario]
    I --> I4[Tiendas]
    I4 --> I41[Detalle de tienda]
    I --> I5[Contenido]
    I --> I6[Taxonomía]
    I --> I7[Bitácora]
    A --> G[Ingresar / Registrarse]
    A --> H[Cómo funciona · Ayuda · Términos]
```

### 3.7 Tabla de rutas (URL ↔ IA)

| Ruta | Página | Acceso |
|---|---|---|
| `/` | Inicio (buscador protagonista + categorías + CTA "Pedir un producto") | Público |
| `/buscar?q=&cat=&disp=&zona=&min=&max=&orden=` | Resultados con facetas (estado en la URL, compartible) | Público |
| `/producto/[id]` | Ficha de producto | Público |
| `/tiendas?rubro=&zona=` | Directorio de tiendas | Público |
| `/tiendas/[slug]` | Perfil de tienda + catálogo | Público |
| `/solicitudes` | Solicitudes abiertas | Público (lectura) |
| `/solicitudes/nueva` | Publicar solicitud | Consumidor autenticado |
| `/solicitudes/[id]` | Detalle + respuestas | Público / respuestas: dueño y autor |
| `/cuenta/solicitudes` | Mis solicitudes | Consumidor |
| `/cuenta/guardados` | Guardados | Consumidor |
| `/cuenta/perfil` | Perfil | Autenticado |
| `/negocios` | Resumen del panel | Comerciante |
| `/negocios/productos` | Mis productos | Comerciante |
| `/negocios/productos/nuevo` · `/negocios/productos/[id]` | Crear / editar | Comerciante |
| `/negocios/solicitudes` | Solicitudes de compradores (filtros) | Comerciante |
| `/negocios/solicitudes/[id]` | Responder | Comerciante |
| `/negocios/respuestas` | Mis respuestas | Comerciante |
| `/negocios/tienda` | Registrar / editar tienda | Comerciante |
| `/admin` | Resumen del panel de administración | Administrador |
| `/admin/reportes?estado=&tipo=` · `/admin/reportes/[tipo]/[id]` | Bandeja y revisión de reportes | Administrador |
| `/admin/usuarios?q=&rol=&estado=` · `/admin/usuarios/[id]` | Usuarios | Administrador |
| `/admin/tiendas?q=&rubro=&zona=&estado=` · `/admin/tiendas/[id]` | Tiendas | Administrador |
| `/admin/contenido/{productos,solicitudes,respuestas}?q=&estado=` | Moderación de contenido | Administrador |
| `/admin/taxonomia/{categorias,zonas}` | Vocabulario controlado | Administrador |
| `/admin/bitacora?accion=&objetivo=` | Bitácora | Administrador |
| `/ingresar` · `/registro` | Autenticación (elige rol: comprador o comerciante; nunca administrador) | Público |
| `/como-funciona` · `/ayuda` · `/terminos` · `/privacidad` | Institucionales | Público |

---

## 4. Diseño de la navegación

Para cada componente se definen las tres decisiones de Cardello: **prioridad de uso, colocación y patrón**.

| Componente | Prioridad de uso | Colocación | Patrón |
|---|---|---|---|
| **Buscador global** | Muy alta (tarea principal) | Header en todas las páginas públicas; hero en Inicio | Input con autocompletado (Combobox) + sugerencias recientes |
| **Navegación global** | Alta | Escritorio: header superior. Móvil: **barra inferior** de 4 pestañas | Tabs: Buscar · Tiendas · Pedir · Cuenta |
| **Navegación de utilidad** | Media | Header derecha | Ingresar / avatar con menú (Mi cuenta, Negocios, Salir) |
| **Navegación local (panel Negocios)** | Alta para comerciantes | Escritorio: riel izquierdo. Móvil: tabs superiores desplazables | Sidebar con 5 ítems (≤ 4 niveles, apto para L invertida) |
| **Migas de pan** | Media | Debajo del header en fichas y perfiles | `Inicio › Tiendas › Ferretería El Sol › Taladro…` |
| **Filtros / facetas** | Muy alta en resultados | Escritorio: columna izquierda. Móvil: botón "Filtros (n)" → **Sheet** inferior | Checkbox, radio, slider de precio, chips de filtros activos removibles |
| **Enlaces relacionados** | Media | Final de ficha y perfil | "Más de esta tienda", "Productos similares", "¿No es lo que buscas? Pídelo" |
| **Estado vacío como navegación** | Crítica (puente a flujo 2) | Resultados sin coincidencias | Ilustración + botón **"Publicar solicitud"** con el término precargado |
| **Pie de página** | Baja | Todas las páginas | Cómo funciona, Ayuda, Términos, Privacidad, "¿Tienes una tienda? Únete" |
| **Botón de acción flotante** | Alta en móvil | Ficha de producto (móvil) | Barra fija inferior: "Consultar por WhatsApp" + "Guardar" |
| **Navegación local (CercaPuno Admin)** | Alta para administradores | Escritorio: riel izquierdo. Móvil: pestañas desplazables | Mismo patrón que Negocios (consistencia), 7 ítems, insignia con nº de reportes pendientes; rótulo en color `lago` para distinguir el contexto |
| **Pestañas internas** | Media | Contenido, Taxonomía, Reportes | Productos · Solicitudes · Respuestas; Categorías · Zonas; Pendientes · Resueltos · Descartados |
| **"Reportar"** | Baja (no compite con la acción principal) | Ficha, perfil de tienda, solicitud, cada respuesta | Botón de texto discreto → diálogo con motivos cerrados |
| **Enlace "CercaPuno Admin"** | Media | Menú de la cuenta (solo administradores) | Ítem con ícono `ShieldCheck` |

**Puente entre flujos:** la clave de la propuesta de valor es que la búsqueda directa sin resultados lleve a la búsqueda inversa sin fricción (`/buscar?q=xyz` sin resultados → `/solicitudes/nueva?nombre=xyz`).

---

## 5. Modelo de datos (PostgreSQL)

### 5.1 Diagrama entidad-relación

```mermaid
erDiagram
    PERFILES ||--o| TIENDAS : "posee"
    PERFILES ||--o{ SOLICITUDES : "publica"
    PERFILES ||--o{ GUARDADOS : "guarda"
    TIENDAS ||--o{ PRODUCTOS : "ofrece"
    TIENDAS ||--o{ RESPUESTAS : "envía"
    SOLICITUDES ||--o{ RESPUESTAS : "recibe"
    PRODUCTOS ||--o{ GUARDADOS : "es guardado"
    PRODUCTOS |o--o{ RESPUESTAS : "vinculado"
    CATEGORIAS ||--o{ PRODUCTOS : "clasifica"
    CATEGORIAS ||--o{ SOLICITUDES : "clasifica"
    CATEGORIAS ||--o{ CATEGORIAS : "padre"
    ZONAS ||--o{ TIENDAS : "ubica"
    ZONAS ||--o{ SOLICITUDES : "interés"
```

### 5.2 Script DDL

```sql
-- Extensiones
create extension if not exists unaccent;
create extension if not exists pg_trgm;

-- Tipos
create type rol_usuario      as enum ('consumidor', 'comerciante');
create type disponibilidad   as enum ('disponible', 'por_confirmar', 'agotado');
create type estado_solicitud as enum ('abierta', 'cerrada', 'expirada');

-- Función inmutable para índices
create or replace function f_unaccent(text) returns text
language sql immutable as $$ select public.unaccent('public.unaccent', $1) $$;

-- Catálogos
create table zonas (
  id     smallserial primary key,
  nombre text not null unique,
  lat    numeric(9,6),
  lng    numeric(9,6)
);

create table categorias (
  id        smallserial primary key,
  nombre    text not null,
  slug      text not null unique,
  padre_id  smallint references categorias(id)
);

-- Perfiles (1:1 con auth.users de Supabase)
create table perfiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  nombre     text not null,
  rol        rol_usuario not null default 'consumidor',
  telefono   text,
  creado_en  timestamptz not null default now()
);

-- Tiendas
create table tiendas (
  id           uuid primary key default gen_random_uuid(),
  propietario  uuid not null unique references perfiles(id) on delete cascade,
  nombre       text not null,
  slug         text not null unique,
  rubro_id     smallint references categorias(id),
  zona_id      smallint references zonas(id),
  direccion    text,
  lat          numeric(9,6),
  lng          numeric(9,6),
  whatsapp     text not null check (whatsapp ~ '^51[0-9]{9}$'),
  horario      text,
  logo_url     text,
  descripcion  text,
  creado_en    timestamptz not null default now()
);

-- Productos
create table productos (
  id              uuid primary key default gen_random_uuid(),
  tienda_id       uuid not null references tiendas(id) on delete cascade,
  categoria_id    smallint not null references categorias(id),
  nombre          text not null,
  descripcion     text,
  precio          numeric(10,2) check (precio >= 0),
  foto_url        text,
  disponibilidad  disponibilidad not null default 'disponible',
  etiquetas       text[] default '{}',
  activo          boolean not null default true,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  busqueda        tsvector generated always as (
     setweight(to_tsvector('spanish', f_unaccent(coalesce(nombre,''))), 'A') ||
     setweight(to_tsvector('spanish', f_unaccent(coalesce(descripcion,''))), 'B')
  ) stored
);
create index productos_busqueda_idx on productos using gin (busqueda);
create index productos_trgm_idx     on productos using gin (f_unaccent(lower(nombre)) gin_trgm_ops);
create index productos_filtros_idx  on productos (categoria_id, disponibilidad, precio);

-- Solicitudes (búsqueda inversa)
create table solicitudes (
  id              uuid primary key default gen_random_uuid(),
  autor           uuid not null references perfiles(id) on delete cascade,
  nombre          text not null,
  caracteristicas text,
  foto_url        text,
  categoria_id    smallint references categorias(id),
  zona_id         smallint references zonas(id),
  estado          estado_solicitud not null default 'abierta',
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  expira_en       timestamptz not null default now() + interval '30 days'
);

-- Respuestas / cotizaciones
create table respuestas (
  id              uuid primary key default gen_random_uuid(),
  solicitud_id    uuid not null references solicitudes(id) on delete cascade,
  tienda_id       uuid not null references tiendas(id) on delete cascade,
  producto_id     uuid references productos(id) on delete set null,
  mensaje         text not null,
  precio          numeric(10,2),
  disponibilidad  disponibilidad not null default 'disponible',
  creado_en       timestamptz not null default now(),
  unique (solicitud_id, tienda_id)          -- una respuesta por tienda
);

-- Guardados
create table guardados (
  usuario     uuid references perfiles(id) on delete cascade,
  producto_id uuid references productos(id) on delete cascade,
  creado_en   timestamptz not null default now(),
  primary key (usuario, producto_id)
);

-- Trigger: marca temporal de actualización
create or replace function tocar_actualizado() returns trigger language plpgsql as $$
begin new.actualizado_en := now(); return new; end $$;
create trigger t_prod_upd before update on productos   for each row execute function tocar_actualizado();
create trigger t_sol_upd  before update on solicitudes for each row execute function tocar_actualizado();
```

### 5.3 Búsqueda con tolerancia tipográfica (RPC)

```sql
create or replace function buscar_productos(
  q text, p_categoria smallint default null, p_disp disponibilidad default null,
  p_zona smallint default null, p_min numeric default null, p_max numeric default null
) returns setof productos language sql stable as $$
  select p.* from productos p
  join tiendas t on t.id = p.tienda_id
  where p.activo
    and (q is null or q = ''
         or p.busqueda @@ websearch_to_tsquery('spanish', f_unaccent(q))
         or similarity(f_unaccent(lower(p.nombre)), f_unaccent(lower(q))) > 0.3)
    and (p_categoria is null or p.categoria_id = p_categoria)
    and (p_disp      is null or p.disponibilidad = p_disp)
    and (p_zona      is null or t.zona_id = p_zona)
    and (p_min       is null or p.precio >= p_min)
    and (p_max       is null or p.precio <= p_max)
  order by
    ts_rank(p.busqueda, websearch_to_tsquery('spanish', f_unaccent(coalesce(q,'')))) desc,
    similarity(f_unaccent(lower(p.nombre)), f_unaccent(lower(coalesce(q,'')))) desc,
    p.actualizado_en desc
  limit 50;
$$;
```

La **distancia** se calcula en cliente (geolocalización del navegador vs. `lat/lng` de la tienda, fórmula de Haversine); si el usuario no concede permiso, se filtra por **zona**.

### 5.4 Políticas RLS (criterio de aceptación de propiedad)

```sql
alter table perfiles    enable row level security;
alter table tiendas     enable row level security;
alter table productos   enable row level security;
alter table solicitudes enable row level security;
alter table respuestas  enable row level security;
alter table guardados   enable row level security;

-- Perfiles: cada uno ve/edita el suyo
create policy perfil_propio on perfiles for all
  using (id = auth.uid()) with check (id = auth.uid());

-- Tiendas: lectura pública, escritura solo del propietario
create policy tiendas_lectura on tiendas for select using (true);
create policy tiendas_escritura on tiendas for all
  using (propietario = auth.uid()) with check (propietario = auth.uid());

-- Productos: lectura pública de activos; escritura solo del dueño de la tienda
create policy productos_lectura on productos for select
  using (activo or exists (select 1 from tiendas t where t.id = tienda_id and t.propietario = auth.uid()));
create policy productos_escritura on productos for all
  using      (exists (select 1 from tiendas t where t.id = tienda_id and t.propietario = auth.uid()))
  with check (exists (select 1 from tiendas t where t.id = tienda_id and t.propietario = auth.uid()));

-- Solicitudes: lectura pública; CRUD solo del autor
create policy solicitudes_lectura on solicitudes for select using (true);
create policy solicitudes_escritura on solicitudes for all
  using (autor = auth.uid()) with check (autor = auth.uid());

-- Respuestas: las ve el autor de la solicitud y la tienda que respondió
create policy respuestas_lectura on respuestas for select using (
  exists (select 1 from solicitudes s where s.id = solicitud_id and s.autor = auth.uid())
  or exists (select 1 from tiendas t where t.id = tienda_id and t.propietario = auth.uid()));
create policy respuestas_insertar on respuestas for insert with check (
  exists (select 1 from tiendas t where t.id = tienda_id and t.propietario = auth.uid())
  and exists (select 1 from solicitudes s where s.id = solicitud_id and s.estado = 'abierta'));
create policy respuestas_editar on respuestas for update using (
  exists (select 1 from tiendas t where t.id = tienda_id and t.propietario = auth.uid()));

-- Guardados: privados
create policy guardados_propios on guardados for all
  using (usuario = auth.uid()) with check (usuario = auth.uid());
```

**Storage:** los archivos se suben a `bucket/{auth.uid()}/{archivo}` y la política de Storage valida que la primera carpeta coincida con `auth.uid()`.

### 5.5 Datos semilla

Script `seed.sql` con: 13 zonas, ~30 categorías, 8 tiendas ficticias de Puno, ~80 productos con los tres estados y fechas variadas, 10 solicitudes y 15 respuestas. Necesario para las pruebas de usabilidad.

---

## 6. Sistema de diseño y componentes web

### 6.1 Paleta "Altiplano" (tokens Tailwind v4)

Reemplaza a la paleta inicial (crema/bronce), que tenía pocos tonos. Se inspira en Puno: **piedra** (sillar y adobe seco), **lago** (azul profundo del Titicaca) y **adobe** (terracota de la tierra y los tejidos). Cada familia tiene escala 50–950; la definición completa está en `cercapuno/app/globals.css`.

| Familia | Uso | Tonos clave |
|---|---|---|
| `piedra` (neutros cálidos) | Fondo, superficies, bordes, texto | 50 `#faf7f2` fondo · 200 `#e7dfd3` bordes · 600 `#6b6255` texto secundario · 900 `#231f1b` texto |
| `lago` (primario) | Botón primario, enlaces, foco, ítem activo | 50 `#eef6f8` · 600 `#1f6680` enlaces · 700 `#1a5267` botón · 800 `#18455a` hover |
| `adobe` (acento) | "Pedir un producto", marca, avisos de llamada a la acción | 50 `#fcf3ee` · 600 `#b5461f` · 700 `#953a1c` |
| `exito` / `aviso` / `error` | Disponible / Por confirmar / Agotado | 700: `#2f6b3c` · `#8a5300` · `#a32b23` sobre fondos 50 |
| `whatsapp` | Botón de contacto | `#157a45` (verde oscurecido para contraste) |

Tipografías: **Fraunces** (títulos, calidez artesanal) e **Inter** (interfaz).

**Contrastes verificados (WCAG 2.2 AA, cálculo de luminancia relativa):**

| Combinación | Ratio | Uso |
|---|---|---|
| `piedra-900` sobre `piedra-50` | 15.3:1 | Texto principal ✔ |
| `piedra-600` sobre `piedra-50` | 5.6:1 | Texto secundario ✔ |
| `lago-600` sobre `piedra-50` | 6.0:1 | Enlaces ✔ |
| blanco sobre `lago-700` | 8.6:1 | Botón primario ✔ |
| `adobe-600` sobre blanco | 5.4:1 | Acento ✔ |
| `exito-700` / `aviso-700` / `error-700` sobre su fondo 50 | 5.7 / 5.7 / 6.1:1 | Insignias de estado ✔ |
| `whatsapp` sobre blanco | 5.4:1 | Botón WhatsApp ✔ |
| `piedra-500` sobre `piedra-50` | 3.9:1 | **Solo íconos**, nunca texto pequeño |

**Regla de accesibilidad:** los estados nunca se comunican solo con color — siempre **ícono + texto + color**.

### 6.2 Tipografía y espaciado

- Escala: 12 / 14 / 16 (base) / 18 / 20 / 24 / 30 / 36 px.
- Cuerpo mínimo 16 px en móvil (evita zoom automático en iOS en inputs).
- Grilla de 8 px; contenedor máx. 1200 px; breakpoints Tailwind `sm 640` · `md 768` · `lg 1024`.
- Áreas táctiles mínimas de **44 × 44 px**.

### 6.3 Inventario de componentes

Basados en **shadcn/ui (Radix)** por su accesibilidad nativa, personalizados con los tokens.

| Componente | Base | Dónde se usa | Notas IHC |
|---|---|---|---|
| `SearchBar` | Combobox (Command) | Header, Inicio | Autocompletado, búsquedas recientes, `role="search"`, atajo `/` |
| `FacetPanel` | Accordion + Checkbox + RadioGroup + Slider | Resultados, Solicitudes (negocios) | En móvil dentro de `Sheet`; contador de resultados en vivo |
| `ActiveFilterChips` | Badge + botón cerrar | Resultados | Visibilidad del estado del sistema; "Limpiar todo" |
| `ProductCard` | Card | Resultados, catálogo, guardados | Foto, nombre, precio, tienda, zona, `AvailabilityBadge`, "hace X" |
| `AvailabilityBadge` | Badge | Cards, ficha, respuestas | Ícono + texto + color |
| `FreshnessStamp` | `<time>` | Ficha, cards | "Actualizado hace 3 días"; aviso si > 15 días |
| `ProductDetail` | Layout | Ficha | Galería, precio destacado, características, CTA |
| `WhatsAppButton` | Button (anchor) | Ficha, perfil tienda, respuestas | Mensaje precargado: "Hola, vi *{producto}* en CercaPuno, ¿lo tienen disponible?" |
| `SaveButton` | Toggle | Ficha, cards | `aria-pressed`; toast "Guardado" con deshacer |
| `StoreCard` / `StoreHeader` | Card | Directorio, perfil | Rubro, zona, horario, nº productos |
| `MapView` | Leaflet | Perfil tienda, ficha | Alternativa textual de dirección siempre visible |
| `Breadcrumbs` | nav + ol | Ficha, perfil, panel | `aria-label="Migas de pan"` |
| `BottomTabBar` | nav | Móvil (≤ 640 px) | 4 ítems con ícono + etiqueta |
| `Sidebar` | nav | Panel Negocios (escritorio) | Ítem activo con `aria-current="page"` |
| `RequestForm` | Form + Input + Textarea + Select + `ImageUpload` | Nueva/editar solicitud | Validación inline, foto opcional, vista previa |
| `ImageUpload` | Input file + Dropzone | Productos, solicitudes, tienda | Compresión en cliente (≤ 1 MB), `accept="image/*" capture` |
| `RequestCard` | Card | Solicitudes, Mis solicitudes | Estado, nº respuestas, tiempo restante |
| `ResponseList` / `ResponseCard` | Card | Detalle solicitud | Comparar precio y disponibilidad; ordenar por precio |
| `ResponseDialog` | Dialog | Panel → responder | Vincular producto existente o texto libre |
| `ProductTable` | Table (escritorio) / lista de cards (móvil) | Mis productos | Filtro por estado, búsqueda local |
| `StockQuickToggle` | ToggleGroup / SegmentedControl | Mis productos | **1 toque** para cambiar estado; actualización optimista + toast con deshacer |
| `ProductForm` | Form | Crear/editar producto | Pasos claros, guardado con confirmación |
| `ConfirmDialog` | AlertDialog | Eliminar, cerrar solicitud | Prevención de errores |
| `EmptyState` | — | Resultados vacíos, listas vacías | Siempre con acción siguiente ("Publicar solicitud") |
| `Skeleton` | Skeleton | Cargas | Feedback de carga |
| `Toast` | Sonner | Acciones | Confirmación y deshacer |
| `StatCard` | Card | Resumen Negocios | Productos activos, agotados, solicitudes nuevas en mi rubro |

### 6.4 Heurísticas de Nielsen aplicadas

| Heurística | Aplicación concreta |
|---|---|
| 1. Visibilidad del estado | Badge de disponibilidad, "Actualizado hace X", chips de filtros activos, contador de respuestas |
| 2. Relación con el mundo real | Zonas y vocabulario local de Puno, WhatsApp como canal habitual |
| 3. Control y libertad | Deshacer en guardar y cambio de stock; editar/cerrar solicitud |
| 4. Consistencia y estándares | Vocabulario controlado (3.4), mismos componentes en todo el sitio |
| 5. Prevención de errores | Validación Zod, confirmación al eliminar, formato de WhatsApp validado |
| 6. Reconocer antes que recordar | Búsquedas recientes, sugerencias, categorías visibles en Inicio |
| 7. Flexibilidad y eficiencia | Stock rápido de 1 toque, atajo `/` para buscar, filtros en URL compartibles |
| 8. Diseño minimalista | Una acción principal por pantalla; paleta sobria cálida |
| 9. Recuperarse de errores | Mensajes en lenguaje claro: "No encontramos 'xyz'. ¿Quisiste decir…?" |
| 10. Ayuda y documentación | Página "Cómo funciona" y tooltips en el panel de negocios |

**En CercaPuno Admin:** (1) insignias Activa/Suspendida/Oculto con ícono + texto + color y contador de reportes en la navegación; (3) nada se borra: Restaurar/Reactivar siempre disponibles; (5) toda acción pide confirmación con **motivo obligatorio** y sugerencias de un toque, y "Eliminar" una categoría en uso se convierte en "Fusionar en…"; (7) filtros en la URL y "Requiere atención" con acceso directo; (9) mensajes de error en lenguaje claro ("Tiene contenido asociado: elige en cuál fusionarlo"); (10) quien es afectado recibe el motivo y un enlace a Ayuda › Reportes y moderación.

---

## 7. Trazabilidad

| HU | Pantalla(s) | Componentes clave | Tablas / RPC | Criterio de aceptación verificable |
|---|---|---|---|---|
| **HU-01** Buscar y filtrar | `/`, `/buscar` | SearchBar, FacetPanel, ActiveFilterChips, ProductCard | `productos`, `tiendas`, `buscar_productos()` | Buscar "camara" encuentra "Cámara"; filtros combinables; funciona en ≤ 640 px |
| **HU-02** Ficha y disponibilidad | `/producto/[id]` | ProductDetail, AvailabilityBadge, FreshnessStamp | `productos` | Muestra precio, características, estado y fecha de actualización siempre visible |
| **HU-03** Contactar o guardar | `/producto/[id]`, `/cuenta/guardados` | WhatsAppButton, MapView, SaveButton | `tiendas.whatsapp`, `guardados` | Enlace `wa.me` real abre WhatsApp; guardado persiste entre sesiones |
| **HU-04** Directorio de tiendas | `/tiendas`, `/tiendas/[slug]` | StoreCard, FacetPanel, StoreHeader, ProductCard | `tiendas`, `zonas`, `categorias` | Filtrar por rubro y zona; perfil muestra catálogo activo |
| **HU-05** Publicar solicitud | `/solicitudes/nueva` | RequestForm, ImageUpload, EmptyState (puente) | `solicitudes`, Storage | Publicar con foto opcional y verla en el perfil |
| **HU-06** Administrar solicitudes | `/cuenta/solicitudes`, `/solicitudes/[id]` | RequestCard, ResponseList, ConfirmDialog | `solicitudes`, `respuestas` | Editar, cerrar, eliminar; ver y comparar respuestas |
| **HU-07** Publicar y actualizar productos | `/negocios/productos/*`, `/negocios/tienda` | ProductTable, ProductForm, StockQuickToggle | `tiendas`, `productos` | Registrar tienda, crear/editar producto, marcar agotado en 1 toque |
| **HU-08** Responder solicitudes | `/negocios/solicitudes/*` | FacetPanel, RequestCard, ResponseDialog | `solicitudes`, `respuestas` | Filtrar por categoría/zona y responder una solicitud abierta |
| **HU-09** Historial de respuestas | `/negocios/respuestas` | Lista de ResponseCard con estado de la solicitud | `respuestas` | Ver todas las respuestas enviadas y el estado actual de cada solicitud |
| **HU-10** Moderar contenido | `/admin`, `/admin/reportes/*`, `/admin/contenido/*` | DialogoMotivo, InsigniaEstado, BotonModerar | `reportes`, `bitacora_admin`, `admin_moderar()` | Lo oculto desaparece del público y de la búsqueda; el dueño ve el aviso; se puede restaurar |
| **HU-11** Gestionar usuarios y tiendas | `/admin/usuarios/*`, `/admin/tiendas/*` | SelectorRol, BotonSuspenderUsuario | `perfiles`, `tiendas`, `admin_cambiar_rol()`, `admin_suspender_usuario()` | Una cuenta suspendida no ingresa ni publica; el admin no puede suspenderse a sí mismo |
| **HU-12** Mantener la taxonomía | `/admin/taxonomia/*` | EditorCategoria, EditorZona, EliminarOFusionar | `categorias`, `zonas`, `admin_eliminar_*()` | Una categoría nueva aparece en los filtros; una en uso se fusiona sin dejar huérfanos |
| **HU-13** Reportar contenido | Ficha, perfil de tienda, solicitud | BotonReportar | `reportes` | Un reporte pendiente por objeto, máx. 10 al día, nunca sobre lo propio; aviso al resolverse |
| **Transversal** Seguridad | — | — | Políticas RLS | Pruebas que intentan modificar recursos ajenos y fallan; nadie se registra como administrador |

---

## 8. Estructura del proyecto

```
CercaPunoV2/
├── PlanDesarrollo.md
└── cercapuno/
    ├── docker-compose.yml               # PostgreSQL 16 (puerto 5433)
    ├── db/
    │   ├── local/00_supabase_compat.sql # solo Docker: roles, auth.users, auth.uid()
    │   ├── migrations/0001_esquema.sql  # tablas, tipos, triggers
    │   ├── migrations/0002_rls.sql      # privilegios y políticas RLS
    │   ├── migrations/0003_busqueda.sql # buscar_productos(), sugerencias
    │   └── seed.sql                     # 13 zonas, 28 categorías, 8 tiendas, 55 productos
    ├── scripts/db.mjs                   # reset | migrate | seed
    ├── proxy.ts                         # comprobación optimista de acceso
    ├── app/
    │   ├── page.tsx                     # Inicio
    │   ├── buscar/  producto/[id]/  tiendas/  tiendas/[slug]/
    │   ├── solicitudes/  solicitudes/nueva/      # Fase 5 (marcadores)
    │   ├── cuenta/{guardados,solicitudes,perfil}/
    │   ├── negocios/                             # Fase 5 (marcador protegido)
    │   ├── ingresar/  registro/
    │   ├── como-funciona/ ayuda/ terminos/ privacidad/
    │   ├── acciones/{auth,cuenta}.ts             # Server Actions
    │   ├── api/sugerencias/route.ts
    │   ├── layout.tsx  globals.css  not-found.tsx
    ├── components/
    │   ├── ui/          # boton, campo, varios (Tarjeta, MigasDePan, EstadoVacio…), esqueletos
    │   ├── navegacion/  # encabezado, nav-global (barra inferior), menu-usuario, pie-pagina
    │   ├── busqueda/    # buscador (combobox), panel-filtros (+ hoja móvil), selector-orden
    │   ├── producto/    # tarjeta, insignia-disponibilidad, marca-frescura, boton-whatsapp, boton-guardar
    │   ├── tienda/      # tarjeta-tienda, mapa-tienda (Leaflet)
    │   └── auth/
    ├── lib/   # db (roles RLS), sesion, jwt, datos, busqueda, taxonomia, utils
    └── tests/
        ├── db/rls.test.ts               # Vitest: RLS y búsqueda (16 pruebas)
        └── e2e/flujo-busqueda.spec.ts   # Playwright: 9 flujos × escritorio y móvil
```

---

## 9. Fases y cronograma

Estimación para ~8 semanas (ajustable al calendario del curso).

> **Estado al 18/12/2026:** Fases 0 a 5 completadas. Las Fases 1 y 2 se hicieron en versión ligera y se profundizarán más adelante.

### Fase 0 — Preparación ✅
- [x] Proyecto Next.js 16 + Tailwind v4 + TypeScript.
- [x] PostgreSQL 16 en Docker (`docker-compose.yml`) y variables de entorno (`.env.local`, `.env.example`).
- [x] Paleta "Altiplano" en `globals.css` con contrastes verificados.

### Fase 1 — Arquitectura de la Información ✅ (versión ligera)
- [x] Inventario de contenido, agrupación por tareas, taxonomía y metadatos (sección 3).
- [x] Vocabulario controlado implementado en `lib/taxonomia.ts` (una sola fuente para toda la UI).
- [x] Mapa del sitio y tabla de rutas implementados tal cual.
- [ ] *Pendiente para más adelante:* card sorting y tree testing con usuarios de Puno.

### Fase 2 — Diseño de interacción y UI ✅ (versión ligera)
- [x] Decisiones de navegación (sección 4) aplicadas: buscador global, barra superior en escritorio, barra inferior de 4 pestañas en móvil, migas de pan, facetas, enlaces relacionados, pie de página.
- [x] Sistema de diseño directamente en código (sin prototipo aparte).
- [ ] *Pendiente para más adelante:* prueba rápida de guerrilla con 3 usuarios sobre la app.

### Fase 3 — Base de datos y backend ✅
- [x] Migraciones: esquema, índices (GIN tsvector + trigramas), triggers de `actualizado_en` y de creación de perfil.
- [x] Políticas RLS en las 8 tablas.
- [x] `buscar_productos()` con tolerancia tipográfica, filtros, distancia (Haversine) y orden; `sugerencias_busqueda()`.
- [x] Datos semilla.
- [x] 16 pruebas automáticas (`npm test`): propiedad de productos/tiendas/solicitudes, privacidad de respuestas y guardados, búsqueda "camara", "tornilo", "CHOMPAS".
- [ ] Políticas de Storage → se hacen junto con la subida de fotos (Fase 5).

### Fase 4 — Flujo 1: Búsqueda directa ✅
- [x] Layout global: encabezado con buscador (atajo `/`), navegación global, menú de cuenta, barra inferior móvil, pie de página, enlace "Saltar al contenido".
- [x] Inicio, resultados con facetas (panel lateral / hoja inferior en móvil), chips de filtros activos, orden, paginación (HU-01).
- [x] Ficha de producto con precio, estado, marca de frescura (aviso > 15 días), características, migas de pan (HU-02).
- [x] WhatsApp con mensaje precargado, mapa Leaflet + "Cómo llegar", guardar con deshacer (HU-03).
- [x] Directorio filtrable por rubro/zona y perfil de tienda con catálogo filtrable (HU-04).
- [x] Registro e ingreso con selección de rol; rutas protegidas (proxy + verificación en servidor).
- [x] Estado vacío como puente a "Pedir un producto"; rutas de la Fase 5 con marcador.
- [x] 18 pruebas E2E en 1280 px y 375 px (`npx playwright test`).

### Fase 5 — Flujo 2: Búsqueda inversa + Panel Negocios ✅
- [x] Nueva solicitud con foto opcional (comprimida en el navegador), precargada desde la búsqueda sin resultados (HU-05).
- [x] Mis solicitudes, detalle, editar, cerrar ("Ya lo encontré"), reabrir, eliminar; respuestas ordenadas por precio con WhatsApp (HU-06).
- [x] Registro de tienda, CRUD de productos, stock rápido de 1 toque con deshacer, "Sigue igual" para renovar la fecha, ocultar/mostrar (HU-07).
- [x] Solicitudes de compradores filtradas por rubro (por defecto), zona y "solo sin responder"; respuesta con precio, disponibilidad y producto vinculado (HU-08).
- [x] Mis respuestas con el estado actual de cada solicitud (HU-09).
- [x] Migración 0004: contador público de respuestas, bloqueo de respuestas a solicitudes vencidas, expiración a 30 días.
- [ ] Al desplegar: mover las fotos de `storage/uploads` a Supabase Storage.

### Fase 6 — PWA, accesibilidad y pulido (Semana 7)
- [ ] Manifest, íconos, service worker, página offline.
- [ ] Auditoría axe + Lighthouse (meta: Accesibilidad ≥ 95, Rendimiento ≥ 85 en móvil).
- [ ] Navegación completa por teclado y lector de pantalla (NVDA).
- [ ] Ampliar las pruebas E2E (Playwright) al flujo 2.

### Fase 7 — Evaluación de usabilidad y cierre (Semana 8)
- [ ] Prueba de usabilidad moderada (sección 10).
- [ ] Corrección de hallazgos críticos.
- [ ] Migrar BD a Supabase (sin aplicar `db/local/`), Auth y Storage; desplegar frontend; informe y presentación.

```mermaid
gantt
    dateFormat  YYYY-MM-DD
    title Cronograma CercaPuno
    section IA y Diseño
    Preparación              :a0, 2027-01-04, 5d
    Arquitectura de la Información :a1, 2027-01-06, 8d
    Diseño de navegación     :a2, after a1, 4d
    section Desarrollo
    BD + RLS + búsqueda      :b1, 2027-01-18, 6d
    Flujo 1 búsqueda directa :b2, after b1, 10d
    Flujo 2 + Negocios       :b3, after b2, 10d
    PWA y accesibilidad      :b4, after b3, 5d
    section Evaluación
    Pruebas de usabilidad    :c1, after b4, 5d
```

---

## 10. Evaluación de usabilidad (IHC)

### 10.1 Participantes
- 5 consumidores (estudiantes UNA, vecinos de distintas zonas) + 3 comerciantes reales de Puno.

### 10.2 Tareas de prueba

| # | Rol | Tarea | Métrica de éxito |
|---|---|---|---|
| T1 | Consumidor | "Busca un cargador tipo C disponible en el Centro por menos de S/ 40" | ≤ 60 s, sin ayuda |
| T2 | Consumidor | "Averigua cuándo se actualizó y escribe a la tienda" | Identifica fecha y abre WhatsApp |
| T3 | Consumidor | "Busca un repuesto que no existe y pide que te lo consigan" | Llega a la solicitud desde el estado vacío |
| T4 | Consumidor | "Revisa las respuestas a tu solicitud y ciérrala" | Completa sin errores |
| T5 | Comerciante | "Publica un producto con foto y luego márcalo como agotado" | ≤ 2 min |
| T6 | Comerciante | "Encuentra solicitudes de Ferretería y responde una" | Completa sin ayuda |
| T7 | Comerciante | "Revisa a qué solicitudes ya respondiste" | Encuentra "Mis respuestas" a la primera |
| T8 | Administrador | "Resuelve el reporte más reportado" | Llega desde el Resumen y oculta o descarta con motivo, ≤ 90 s |
| T9 | Administrador | "Suspende la tienda X y comprueba que ya no aparece" | Lo verifica con "Ver en el sitio" sin ayuda |
| T10 | Administrador | "La zona Y está duplicada: fúndela en Z" | Usa "Fusionar en…" sin errores |

### 10.3 Métricas
- Tasa de éxito por tarea, tiempo por tarea, número de errores.
- Cuestionario **SUS** (meta ≥ 75).
- Protocolo *pensar en voz alta* y registro de hallazgos clasificados por severidad (0–4 de Nielsen).

---

## 11. Definición de Terminado

- [ ] Si un producto no existe, el comprador publica una solicitud inversa con foto opcional y la ve en su perfil.
- [ ] Un comerciante autenticado registra su tienda, publica/edita al menos un producto, lo marca como agotado y responde a una solicitud activa.
- [ ] Ningún usuario puede modificar productos, tiendas o solicitudes de otro propietario (pruebas RLS automatizadas en verde).
- [ ] Interfaz funcional en ≤ 640 px y escritorio; la fecha de última actualización de cada producto siempre visible.
- [ ] Las 9 historias de usuario cubiertas según la tabla de trazabilidad.
- [ ] Accesibilidad WCAG 2.2 AA en las pantallas principales.
- [ ] Documento de IA y resultados de usabilidad entregados.

---

## 12. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Información de disponibilidad desactualizada | Pérdida de confianza | Etiqueta "según comercio", `FreshnessStamp`, aviso > 15 días, stock rápido de 1 toque |
| Pocos comercios registrados (arranque en frío) | Resultados vacíos | Datos semilla realistas; el estado vacío convierte la frustración en solicitud |
| Fotos pesadas en redes móviles lentas | Lentitud | Compresión en cliente, `next/image`, lazy loading |
| Abuso / spam en solicitudes | Ruido | Límite de solicitudes abiertas por usuario (ej. 5), expiración a 30 días |
| Mal uso del número de WhatsApp | Privacidad | Solo se publica el WhatsApp de la tienda, nunca el del consumidor |
| Tiempo limitado del curso | Alcance incompleto | Priorizar HU-01, 02, 05, 07 (núcleo de ambos flujos); el resto como incremento |

---

## 13. Entregables

1. **Documento de Arquitectura de la Información:** inventario, agrupación, taxonomía, metadatos, mapa del sitio.
2. **Aplicación web** desplegada (URL pública) + repositorio.
3. **Base de datos PostgreSQL** con migraciones, RLS y semilla.
4. **Informe de usabilidad** (tareas, métricas, SUS, hallazgos y mejoras).
5. Este **plan de desarrollo** actualizado con el estado final.
