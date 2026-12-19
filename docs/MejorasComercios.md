# Mejoras UI/UX del sistema de comercios (antes "tiendas")

**Fecha:** 19/12/2026
**Alcance:** directorio (`/tiendas`), perfil del comercio (`/tiendas/[slug]`), tarjeta de comercio y datos del comercio en el panel del negocio.
**Referencia:** `Downloads/CercaPuno-main`, revisada en ejecución (`127.0.0.1:4180/comercios` y `/comercio/1`) y en su código (`src/maps.tsx`, `src/catalog.tsx`).
**Decisiones ya tomadas:**
- Los negocios podrán **subir una imagen de su comercio**.
- En la interfaz, **"Tiendas" pasa a llamarse "Comercios"**.

---

## 1. Objetivos

| Quién | Objetivo | Qué debe resolver el sistema de comercios |
|---|---|---|
| Comprador | Encontrar **quién** tiene lo que busca. | Ver los comercios por rubro y por zona, y reconocerlos de un vistazo. |
| Comprador | Decidir **si vale la pena ir**. | Saber si está abierto, qué tan cerca está, si es confiable (valoraciones, frescura) y cuánto ofrece. |
| Comprador | **Contactar o llegar**. | WhatsApp, cómo llegar y horario, a un toque. |
| Comerciante | **Ser encontrado** con poco esfuerzo. | Perfil atractivo (foto), completo y fácil de mantener. |

Los principios de IHC que guían la lista son:
- Las **10 heurísticas de Nielsen** (H1–H10).
- **Gestalt** (similitud, proximidad, figura y fondo).
- Las leyes de **Hick**, **Fitts** y **Jakob**.
- **Reconocimiento antes que recuerdo**, **carga cognitiva** y **accesibilidad WCAG 2.2 AA**.

---

## 2. Diagnóstico actual

### 2.1 El directorio se ve igual que "Pedir un producto"

Comparé `/tiendas` con `/solicitudes` (capturas a 1440 px). Las dos páginas usan **la misma plantilla**:

| Elemento | Directorio de tiendas | Pedir un producto |
|---|---|---|
| Cabecera | Migas → H1 serif → párrafo | Migas → H1 serif → párrafo |
| Filtros | Caja blanca: buscador + 2 `<select>` + botón **Filtrar** | Caja blanca: buscador + 2 `<select>` + botón **Filtrar** |
| Tarjeta | Borde, ícono del rubro en un cuadro adobe, MAYÚSCULAS del rubro, título, descripción, metadatos con íconos | Borde, ícono de la categoría en un cuadro adobe, MAYÚSCULAS de la categoría, título, descripción, metadatos con íconos |
| Contador | "6 tiendas" | "4 solicitudes abiertas" |

**Por qué es un problema:**
- **Falta de diferenciación (Gestalt de similitud):** lo que se ve igual se interpreta como lo mismo. Un usuario que alterna entre secciones no distingue a primera vista si está viendo *comercios* o *pedidos de personas*, que son objetos muy distintos.
- **Visibilidad de dónde estoy (H1):** solo la pestaña subrayada del encabezado indica la sección.
- **Reconocimiento antes que recuerdo (H6):** sin foto, el comercio se reconoce solo leyendo su nombre. En la calle la gente reconoce un local por su fachada o su logo.
- **Correspondencia con el mundo real (H2):** un directorio de lugares físicos no tiene mapa ni distancia.

### 2.2 Otros problemas encontrados

| Problema | Dónde | Principio afectado |
|---|---|---|
| "Abierto ahora · cierra a las 20:00" se parte en dos columnas en la tarjeta (se lee "Abierto / ahora · cierra a las / 20:00"). | `components/tienda/tarjeta-tienda.tsx` | Legibilidad, proximidad |
| Los filtros solo se aplican al pulsar **Filtrar**, pero los chips de rubro se aplican al instante: dos comportamientos para lo mismo. | `app/tiendas/page.tsx` | Consistencia (H4) |
| El rubro aparece dos veces: en el `<select>` y en los chips. | `app/tiendas/page.tsx` | Carga cognitiva, ley de Hick |
| El orden es fijo ("más productos primero") y no hay orden por cercanía ni por "abierto". | `lib/datos.ts` (`listarTiendas`) | Control del usuario (H3) |
| El perfil tiene buena información (abierto ahora, WhatsApp, "Cómo llegar", mapa, horario por día, catálogo, valoraciones), pero **sin identidad visual**: un ícono genérico en lugar de la imagen del local. | `app/tiendas/[slug]/page.tsx` | Estética y diseño minimalista (H8), confianza |
| El perfil no tiene un "Compartir" explícito, aunque el comerciante querría difundir su enlace. | `app/tiendas/[slug]/page.tsx` | Eficiencia (H7) |
| El comerciante no sabe qué tan completo está su perfil ni cómo lo ve el público. | Panel `/negocios/tienda` | Ayuda y retroalimentación (H1, H10) |
| La BD ya tiene `tiendas.logo_url`, pero **no se usa en ningún lado**. | `db/migrations/0001_esquema.sql:83` | Oportunidad: no hace falta crear esa columna |

---

## 3. Comparación con la referencia

| Área | Referencia (`/comercios`, `/comercio/:id`) | Nuestro | Lectura |
|---|---|---|---|
| Título del directorio | Kicker "DIRECTORIO LOCAL" + **"Comercios cerca de ti"** + botón con la zona elegida. | "Directorio de tiendas" + párrafo. | El de la referencia está orientado a la tarea (cerca de mí) y a lo geográfico. |
| Distribución | **Lista a la izquierda y mapa a la derecha**, con marcadores numerados que coinciden con la lista. En móvil, botón Lista/Mapa. | Rejilla de tarjetas, sin mapa. | La referencia se ajusta al modelo mental de "lugares". |
| Tarjeta | **Foto del local**, "1. Nombre", rubros, dirección, "13 publicaciones · 10 disponibles", **km**, "Ver comercio ↗". | Ícono, rubro, nombre, descripción, zona, n.º de productos, valoración, abierto ahora y corazón. | Nosotros mostramos más estado (abierto, valoración). La referencia es más reconocible y muestra cantidad disponible y distancia. |
| Filtros | 3 `<select>` instantáneos: categoría, disponibilidad y radio en km. | Buscador + 2 `<select>` + casilla + botón Filtrar + chips. | La referencia es más simple. A nosotros nos falta el radio y nos sobra el botón. |
| Orden | Por distancia aproximada (y lo dice). | Por número de productos (no lo dice). | La referencia informa el criterio (H1). |
| Perfil: cabecera | **Foto de portada a todo el ancho**, nombre grande, corazón, descripción, rubros, dirección, horario, "Actualizado · 0.89 km". | Tarjeta blanca con ícono, nombre, descripción, abierto ahora, productos, valoraciones, frescura. | Falta la portada. Nuestros datos de estado son mejores. |
| Perfil: acciones | WhatsApp, **Compartir perfil**, corazón. | "Escribir a la tienda", "Agregar a Mis tiendas", "Cómo llegar", Reportar. | Solo nos falta Compartir. "Cómo llegar" ya lo tenemos. |
| Perfil: extras | Galería de fotos del local, **promoción**, **colecciones**. | Horario semanal con el día de hoy resaltado, valoraciones con distribución y "otros comercios de la zona". | Ellos tienen más contenido de marca; nosotros, más información útil para decidir. |
| Perfil: mapa | Mapa grande al lado de los datos. | Mapa con dirección, referencia y "Cómo llegar" dentro de la cabecera. | Equivalente. |
| Comerciante | Sube fotos del local, una promoción y colecciones (por plan). | Sube nombre, rubro, zona, dirección, WhatsApp, horario y ubicación. **Sin fotos.** | Falta la imagen, ya decidida. |

---

## 4. Lista de mejoras priorizada

Formato: **problema → propuesta**, más el principio de IHC, el objetivo que atiende, los archivos y el esfuerzo.
Esfuerzo: **S** (horas), **M** (1–2 días), **L** (más de 3 días).

### P1 Imprescindibles (dan identidad y resuelven el parecido con Solicitudes)

#### 1. Renombrar "Tiendas" a "Comercios"
- **Problema:** "tienda" sugiere solo venta de productos y deja fuera servicios (imprentas, talleres, alquiler de trajes), que sí existen en el catálogo. La palabra tampoco coincide con la del resto del ecosistema (CercaPuno Negocios).
- **Propuesta:**
  - Cambiar los textos de la interfaz: navegación de escritorio y barra inferior ("Comercios"), H1 "Comercios de Puno", migas, metadatos `title`, "Agregar a Mis comercios", "Escribir al comercio", "Otros comercios de la zona", pie de página, estados vacíos y avisos.
  - Rutas públicas `/tiendas` → **`/comercios`** y `/tiendas/[slug]` → `/comercios/[slug]`, con **redirección 308** en `next.config.ts` (`redirects()`) para no romper enlaces compartidos.
  - La BD y el código interno pueden seguir diciendo `tiendas`: no hace falta migrar el esquema.
- **IHC:** H2 (el lenguaje del usuario) y H4 (consistencia en todas las pantallas).
- **Objetivo:** ser encontrado. Una palabra más inclusiva para los negocios.
- **Archivos:**
  - Mover `app/tiendas/` → `app/comercios/`.
  - `next.config.ts`, `components/navegacion/nav-global.tsx`, `components/navegacion/pie-pagina.tsx`.
  - `components/tienda/*` (textos), `app/page.tsx` (sección "Tiendas en CercaPuno").
  - Enlaces `href="/tiendas…"`, que se buscan con `grep`.
- **Esfuerzo:** S–M.

#### 2. Imagen del comercio: portada y logo
- **Problema:** sin imagen, el comercio no se reconoce y el perfil no transmite confianza.
- **Propuesta:**
  - En el formulario del comercio, agregar **"Foto del local"** (portada, horizontal) y **"Logo"** (cuadrado, opcional), reutilizando `SubirImagen` (`components/formularios/controles.tsx`, prop `nombre`) y `guardarImagen` (`lib/imagenes.ts`, nueva carpeta `comercios` en `CARPETAS`).
  - Guardar el logo en **`logo_url`**, que ya existe. Para la portada, una migración **`0013_portada_comercio.sql`** con `portada_url text`.
  - Sin imagen: portada con el patrón andino y el ícono del rubro (como ahora), para que el aspecto no se rompa.
  - Ayuda contextual: "Una foto de la fachada o del mostrador ayuda a que te reconozcan al llegar."
- **IHC:** H6 (reconocimiento), estética (H8), confianza y credibilidad. Gestalt de figura y fondo (el logo sobre la portada).
- **Objetivo:** reconocer y decidir (comprador); ser encontrado (comerciante).
- **Archivos:**
  - `components/negocios/formulario-tienda.tsx`, `app/acciones/negocios.ts` (`guardarTiendaAccion`).
  - `lib/datos-negocios.ts` (`guardarTienda`, `miTienda`).
  - `lib/datos.ts` (`TiendaResumen`, `TiendaDetalle`, `listarTiendas`, `obtenerTienda`).
  - `lib/imagenes.ts`, `db/migrations/0013_…`.
  - Seed: fotos de ejemplo con créditos en `/creditos`.
- **Esfuerzo:** M.

#### 3. Nuevo aspecto del directorio (distinto de Solicitudes)
- **Problema:** es la misma plantilla que Pedir un producto (ver 2.1).
- **Propuesta:**
  - **Cabecera propia:** kicker "DIRECTORIO LOCAL", H1 "Comercios de Puno" o "Comercios cerca de ti", el contador "N comercios · M abiertos ahora" como dato destacado, y un fondo con el patrón andino suave, como en la portada del inicio.
  - **Tarjeta vertical con foto:**
    - Portada 16:9 arriba, con un degradado inferior para que el texto blanco cumpla AA.
    - Logo circular superpuesto en el borde.
    - Encima de la foto: el estado "● Abierto · cierra 20:00" en una pastilla.
    - Debajo: nombre, rubro y zona, "N productos · M disponibles" y estrellas.
    - El corazón de "Mis comercios" en la esquina de la foto.
  - Arreglar el corte de "Abierto ahora · cierra a las…": que quede en una sola línea con `whitespace-nowrap`, o resumido ("Abierto · cierra 20:00").
  - **Solicitudes conserva su lista de texto.** Así cada sección tiene su forma: comercio = lugar con foto; solicitud = pedido de texto.
- **IHC:** Gestalt de similitud (se diferencia lo distinto), jerarquía visual, H8, legibilidad.
- **Objetivo:** reconocer y decidir de un vistazo.
- **Archivos:** `app/tiendas/page.tsx` (→ `app/comercios/page.tsx`), `components/tienda/tarjeta-tienda.tsx`, `components/tienda/estado-apertura.tsx` (variante compacta), `components/ui/esqueletos.tsx`.
- **Esfuerzo:** M.

#### 4. Filtros instantáneos y una sola forma de elegir el rubro
- **Problema:** se mezclan los filtros con botón "Filtrar" y los chips instantáneos, y el rubro aparece dos veces.
- **Propuesta:**
  - Quitar el `<select>` de rubro y dejar **solo los chips, con ícono** (los mismos `IconoCategoria`), desplazables en móvil.
  - Zona como `<select>` con **etiqueta visible**, y "Abierto ahora" como chip o interruptor. Todo se aplica **al cambiar** (navegación con `router.replace` y `scroll: false`), como en `/buscar`.
  - Buscador por nombre con *debounce*.
  - Botón "Limpiar filtros" visible solo si hay filtros activos.
  - Contador con `aria-live="polite"` (ya existe).
- **IHC:** H4 (consistencia con `/buscar`), ley de Hick (menos opciones repetidas), H3 (control y salida fácil), H1 (estado visible).
- **Objetivo:** encontrar más rápido.
- **Archivos:** `app/tiendas/page.tsx` y un componente cliente nuevo `components/tienda/filtros-comercios.tsx`.
- **Esfuerzo:** S–M.

### P2 Importantes (geografía y decisión)

#### 5. Vista Lista ⇄ Mapa del directorio
- **Problema:** un directorio de locales físicos sin mapa no se corresponde con el mundo real.
- **Propuesta:**
  - Interruptor **Lista | Mapa** (`?vista=mapa`), igual al de `/buscar`.
  - En escritorio: lista a la izquierda y mapa a la derecha, con **marcadores numerados que coinciden con la lista**, al pasar el cursor se resaltan los dos, y al hacer clic se muestra una ficha flotante con la foto, "abierto" y "Ver comercio".
  - En móvil: mapa a todo el ancho y una ficha deslizable.
  - Reutilizar el patrón de `components/busqueda/mapa-resultados.tsx` y `mapa-resultados-leaflet.tsx`, incluida la precarga de Leaflet.
  - Los comercios sin coordenadas van en una lista aparte, como ya se hace en la búsqueda.
- **IHC:** H2 (correspondencia con el mundo real), ley de Jakob (patrón conocido de los mapas de locales) y consistencia interna con `/buscar`.
- **Objetivo:** decidir cuál conviene por ubicación.
- **Archivos:** `app/comercios/page.tsx`, un nuevo `components/tienda/mapa-comercios.tsx`, `lib/datos.ts` (`listarTiendas` con `lat`/`lng`).
- **Esfuerzo:** M–L.

#### 6. Distancia y orden "Más cerca"
- **Problema:** no se sabe qué tan lejos está cada comercio ni se puede ordenar por cercanía.
- **Propuesta:**
  - Botón **"Usar mi ubicación"**, o elegir una zona como punto de referencia (ya existe la tabla `zonas` con coordenadas).
  - Mostrar "a 450 m · 6 min a pie" (ya existen `distanciaKm` y `tiempoAPie` en `lib/mapa.ts`).
  - Selector **Ordenar por:** Más cerca · Abiertos primero · Más productos · Mejor valorados. Indicar el criterio activo ("Ordenados por cercanía").
- **IHC:** H1 (informar el criterio), H3 (control), H6. Ley de Fitts: el botón de ubicación es grande y está al alcance del pulgar en móvil.
- **Objetivo:** decidir si vale la pena ir.
- **Archivos:** `lib/datos.ts` (`listarTiendas`: parámetros de orden y punto), `app/comercios/page.tsx`.
- **Esfuerzo:** M.

#### 7. Rediseño del perfil del comercio
- **Problema:** la información es completa, pero la cabecera es genérica y las secciones se descubren solo bajando por la página.
- **Propuesta:**
  - **Portada** a todo el ancho del contenedor (21:9 en escritorio y 16:9 en móvil), con el **logo** superpuesto y el nombre debajo.
  - En el primer pantallazo: rubro, zona, **abierto ahora**, estrellas y "Catálogo actualizado hace…".
  - **Barra de acciones** en este orden de prioridad:
    1. **Escribir por WhatsApp** (primaria).
    2. **Cómo llegar** (secundaria; hoy está escondida dentro de la tarjeta del mapa).
    3. **Compartir** (Web Share API, o copiar el enlace con un aviso).
    4. Corazón de "Mis comercios".
    En móvil, una **barra fija inferior** con WhatsApp y Cómo llegar, como en la ficha de producto.
  - **Navegación por anclas** pegada bajo el encabezado: Catálogo · Horario · Valoraciones · Ubicación, con la sección actual resaltada.
  - Mantener el horario semanal con "hoy" resaltado y las valoraciones, que la referencia no tiene.
- **IHC:** H1 (estado y lugar), H7 (atajos), H4 (consistencia con la ficha de producto), ley de Fitts (acciones principales grandes y al alcance).
- **Objetivo:** contactar o llegar con un toque.
- **Archivos:** `app/tiendas/[slug]/page.tsx` (→ `app/comercios/[slug]/page.tsx`), un nuevo `components/tienda/acciones-comercio.tsx` (compartir), `components/tienda/mapa-tienda.tsx`.
- **Esfuerzo:** M.

### P3 Valor agregado

#### 8. Galería del local
- **Problema:** una sola foto no muestra el interior, el mostrador ni la variedad.
- **Propuesta:** hasta **3 fotos extra del local**, con el mismo patrón ya implementado en productos: columna `fotos_extra` y componente `GaleriaProducto`, con zoom accesible.
- **IHC:** H6 (reconocimiento al llegar) y confianza.
- **Objetivo:** reconocer y decidir.
- **Archivos:** migración `fotos_local text[]`, `components/producto/galeria-producto.tsx` (reutilizar), formulario del comercio.
- **Esfuerzo:** S–M.

#### 9. Aviso o promoción del comercio
- **Problema:** no hay forma de comunicar novedades ("Llegó la campaña escolar", "10 % en chompas esta semana").
- **Propuesta:**
  - Campo **"Aviso corto"** (máximo 120 caracteres, con fecha de vencimiento opcional) que se muestra como una cinta en el perfil y como una pastilla en la tarjeta del directorio.
  - Moderado como el resto del contenido: se puede reportar.
- **IHC:** H1 (novedades visibles), sin saturar (una sola línea).
- **Objetivo:** ser encontrado y fidelizar.
- **Archivos:** migración `aviso`, `aviso_hasta`; formulario del comercio; tarjeta y perfil.
- **Esfuerzo:** S–M.

#### 10. Panel del comerciante: perfil completo y vista previa
- **Problema:** el comerciante no sabe qué le falta para verse bien ni cómo ve su perfil el público.
- **Propuesta:**
  - Indicador **"Tu perfil está al 70 %"** con la lista de lo que falta: foto del local, logo, horario por días, ubicación en el mapa, descripción, al menos 5 productos con foto. Cada pendiente enlaza a su campo.
  - Botón **"Ver mi perfil público"** (abre `/comercios/[slug]`).
- **IHC:** H1 y H10 (ayuda y retroalimentación), H5 (prevención de errores: perfiles incompletos) y motivación por progreso.
- **Objetivo:** ser encontrado con poco esfuerzo.
- **Archivos:** `app/negocios/page.tsx`, `app/negocios/tienda/page.tsx`, `lib/datos-negocios.ts`.
- **Esfuerzo:** S–M.

### P4 Pulido y accesibilidad

| # | Mejora | IHC / WCAG | Archivos | Esfuerzo |
|---|---|---|---|---|
| 11 | Esqueletos con la forma de la tarjeta nueva (foto + texto) para que la carga no "salte". | H1, estabilidad visual (CLS) | `components/ui/esqueletos.tsx` | S |
| 12 | Estado vacío del directorio con salida útil: "No hay comercios con estos filtros · Quitar filtros · **Pedir el producto a todos los comercios**". | H9 (recuperarse), objetivo de búsqueda inversa | `app/comercios/page.tsx` | S |
| 13 | Texto alternativo en la portada ("Fachada de {nombre}") y `alt=""` en el logo, porque es decorativo junto al nombre. | WCAG 1.1.1 | tarjeta y perfil | S |
| 14 | Contraste AA del texto sobre la foto (degradado o capa sólida bajo el texto). | WCAG 1.4.3 | tarjeta y perfil | S |
| 15 | Objetivos táctiles de 44 px o más en chips, corazón y botones del mapa. | WCAG 2.5.8, Fitts | varios | S |
| 16 | Hover y entrada sutiles en las tarjetas (zoom de la foto), respetando `prefers-reduced-motion`. | H8 | `app/globals.css` | S |
| 17 | "Mis comercios" sin cuenta (en el navegador), fusionado al iniciar sesión. | Menos fricción (H7) | `components/tienda/boton-mis-tiendas.tsx` | M |

---

## 5. Qué **no** copiar de la referencia

- **Recarga de la página en cada filtro o navegación:** la nuestra navega sin recargar y con precarga.
- **`<select>` sin etiqueta visible** (solo `aria-label`): se pierde contexto al elegir. Conviene mantener etiquetas visibles o chips.
- **Lista numerada "1., 2., 3."** como orden fijo: solo tiene sentido si el orden es por distancia y se indica; si el usuario cambia el orden, la numeración confunde.
- **Aspecto monocromo y encabezado negro:** perderíamos la identidad local (lago, adobe, patrón andino).
- **Funciones limitadas por planes de pago** (promociones y colecciones solo en Pro): en un piloto académico agregan complejidad sin beneficio.

---

## 6. Hoja de ruta

| Sprint | Mejoras | Resultado visible |
|---|---|---|
| 1 (2–3 días) | #1 Renombrar · #2 Imagen del comercio · #3 Nuevo directorio · #4 Filtros instantáneos | El directorio ya no se parece a Solicitudes; los comercios tienen cara propia. |
| 2 (2–3 días) | #6 Distancia y orden · #7 Perfil rediseñado · #11–#15 | Decidir y contactar es más rápido; accesibilidad revisada. |
| 3 (3–4 días) | #5 Lista ⇄ Mapa · #10 Perfil completo % | Exploración geográfica y comerciantes guiados. |
| Después | #8 Galería del local · #9 Aviso · #16–#17 | Contenido de marca y menos fricción. |

## 7. Cómo validar (evaluación IHC)

1. **Prueba con usuarios (3–5 personas, pensando en voz alta).** Tareas:
   - T1: "Encuentra un comercio de repuestos que esté abierto ahora y escríbele."
   - T2: "¿Cuál es la librería más cercana a la Plaza de Armas?"
   - T3 (comerciante): "Sube la foto de tu local y revisa cómo se ve tu perfil."

   Medir **éxito, tiempo, clics y errores**, antes y después del sprint 1.
2. **SUS** (System Usability Scale) al final de cada sesión: objetivo de 75 o más.
3. **Evaluación heurística** (2 evaluadores) con la tabla H1–H10 sobre el directorio y el perfil nuevos.
4. **Pruebas técnicas:**
   - Capturas de antes y después a 1440 px y 360 px.
   - Sin desbordes horizontales.
   - Revisión de contraste (AA) y navegación con teclado: chips, mapa y anclas.
