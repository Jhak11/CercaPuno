# Análisis comparativo de UI: CercaPuno (nuestro) vs. CercaPuno-main (referencia)

**Fecha:** 19/12/2026
**Proyecto analizado:** `C:\Users\ASUS 40-60\Downloads\CercaPuno-main` (en adelante, *referencia*)
**Proyecto propio:** `cercapuno/` (Next.js 16, en adelante, *nuestro*)

> **Cómo se hizo:** revisé el código de la referencia (`src/*.tsx`, `src/*.css`) y su captura oficial (`docs/inicio.jpg`). No se pudo ejecutar porque necesita su propia instancia de MySQL. De nuestro proyecto capturé el inicio, la búsqueda y la ficha de producto en local (build de producción, puerto 3100). Lo que se dice de la referencia sale de su código: puede haber diferencias menores con lo que se ve en pantalla.

---

## 1. Resumen ejecutivo

Las dos páginas resuelven el mismo problema (encontrar en Puno quién tiene un producto), pero con enfoques distintos:

| | Referencia | Nuestro |
|---|---|---|
| **Idea central** | *Comparar*: un producto lo venden varias tiendas y se comparan sus ofertas. | *Ubicar y consultar*: cada tienda publica sus productos. Si no está, se **pide** (búsqueda inversa). |
| **Estética** | Editorial y "premium": negro y arena, fotos grandes a sangre, tipografía grotesca muy grande. | Cálida y local: crema, azul lago y adobe, tipografía serif (Fraunces), iconos y patrón andino. |
| **Fortaleza de UI** | Impacto visual, jerarquía fuerte, comparación de precios entre tiendas. | Estados del sistema (disponible, frescura, abierto ahora), accesibilidad, flujo móvil y velocidad de navegación. |
| **Debilidad de UI** | Navegación lenta (recarga la página entera en cada clic) y formularios de filtros densos. | Inicio con poco peso visual (categorías chicas, hero con un corte raro) y tarjetas cargadas. |

**Conclusión:** nuestra página tiene la mejor *base funcional y técnica*. La referencia tiene la mejor *presentación visual* y una pieza de producto valiosa: la **comparación de ofertas**. Conviene tomar de la referencia **la jerarquía visual y algunos patrones de exploración**, no su arquitectura.

---

## 2. Diferencias por área

### 2.1 Identidad visual

| Aspecto | Referencia | Nuestro |
|---|---|---|
| Paleta | `--ink #101010`, `--paper #f5f2eb`, `--sand #c8a77d`. Encabezado y pie **negros**. | Crema `piedra`, azul `lago-700`, naranja `adobe`. Encabezado claro. |
| Tipografía | **Bricolage Grotesque** (titulares de hasta 104 px, `letter-spacing: -0.047em`) + Inter. | **Fraunces** (serif) + Inter. |
| Escala | Muy contrastada: H1 con `clamp(42px, 5.55vw, 104px)`. | Moderada: H1 cerca de 48–56 px. |
| Imágenes | Fotografía editorial en el hero, en las categorías y en los banners. | Una foto de Puno en el hero. Las categorías usan iconos. |
| Movimiento | Zoom suave de la imagen al pasar el cursor (`scale(1.045)`), animación de entrada del hero, encabezado que se compacta al hacer scroll. | Transiciones de color. Casi sin movimiento. |
| Accesibilidad | Foco visible de 3 px, `prefers-reduced-motion`, enlace "Ir al contenido". | Igual o mejor: foco, "Saltar al contenido", `aria-live` y roles ARIA en el buscador. |

**Lectura:** la referencia transmite "marca". La nuestra transmite "servicio local confiable". La identidad propia (lago, adobe, patrón andino) es un **acierto que hay que conservar**. Lo que falta es *contraste de escala* y *fotografía*.

### 2.2 Encabezado y navegación

| Referencia | Nuestro |
|---|---|
| Menú: Explorar · Categorías · Mapa de comercios · Cómo funciona · **Para negocios ↗**. | Buscador en el encabezado · Buscar · Tiendas · Pedir un producto · Ingresar / Crear cuenta. |
| **Selector de ubicación** ("Puno, Perú ▾"): elige una zona (Centro, UNA, Puerto, Bellavista) o el GPS para calcular distancias en toda la app. | La ubicación se pide solo en la búsqueda o en el mapa ("Cerca de mí"). |
| Encabezado que se **compacta** al bajar (de 78 a 64 px). Aparece un botón de lupa que lleva al buscador. | Encabezado fijo de altura constante. El buscador siempre está visible (mejor para la tarea principal). |
| En móvil: menú hamburguesa. | En móvil: **barra inferior de pestañas**, más rápida con el pulgar (mejor). |
| Cada enlace recarga la página entera (`location.assign`, `onpopstate → reload`). | Navegación del lado del cliente con precarga (mejor). |

### 2.3 Inicio

| Sección | Referencia | Nuestro |
|---|---|---|
| Hero | Foto a pantalla completa, texto centrado y blanco, buscador de pastilla. Debajo, **"Prueba con: Cable HDMI · Audífonos · Cuaderno"**. | Texto a la izquierda y foto del lago a la derecha, con un degradado que deja un **corte vertical visible** (el cielo azul choca con el fondo crema). Debajo, "¿No lo encuentras? Pídelo…". |
| Categorías | Rejilla **bento** con fotos (2 tarjetas grandes y 2 chicas), subcategorías como enlaces encima de la foto y el resto de categorías como texto. | 9 tarjetas iguales con un icono pequeño. Se ven ordenadas pero planas, y todas pesan lo mismo. |
| Vitrinas | Varias filas temáticas: **Destacados**, **Por S/ 10 o menos**, **Explora tecnología**, **Actualizados recientemente**. Se cargan al acercarse con el scroll. | Una sola: "Actualizados recientemente" (8 productos). |
| Zona | Bloque "**De la búsqueda al mostrador**": las 3 tiendas más cercanas a tu zona, con km y botón al mapa. | "Tiendas en CercaPuno": 6 tarjetas con zona, número de productos y **abierto ahora** (más útil). |
| Cómo funciona | 3 pasos con un número grande ("01", "02", "03"). | 3 pasos con icono en tarjeta (equivalente). |
| Negocios | Banner fotográfico a todo el ancho que lleva a planes y FAQ. | Franja punteada "¿Tienes una tienda en Puno?". Poco visible. |
| Exclusivo nuestro | — | **Banner de búsqueda inversa** (Pedir un producto), color adobe. Es la propuesta diferencial y está bien destacada. |

### 2.4 Búsqueda y resultados

| Referencia | Nuestro |
|---|---|
| Filtros en un **formulario con botón "Aplicar filtros"**: Categoría, Subcategoría, **Tipo de producto**, **atributos técnicos** (p. ej., RAM, capacidad), precio mín./máx., disponibilidad, marca, comercio y radio en km. | Filtros que **se aplican al instante** (radios y casillas): disponibilidad, abierto ahora, categoría, ubicación, precio. Es más directo, pero la columna es larga. |
| "¿Quisiste decir…?" con corrección ortográfica. | Tolerancia a errores de tipeo en la BD, sin aviso explícito de corrección. |
| Si la búsqueda trae **un solo producto**, muestra a la derecha la lista de **ofertas en Puno**, con precio, estado y km por tienda. | No aplica (el producto es de una sola tienda). |
| Sin resultados: sugiere buscar una palabra más corta y ofrece un formulario mínimo "Solicitar producto". | Estado vacío completo: lleva a "Pedir este producto" y da un consejo de redacción (mejor). |
| Paginación "Página X de Y" con flechas. | Paginación numerada, con enlaces que se pueden compartir (mejor). |
| Vista mapa en una página aparte (`/comercios`). | **Lista ⇄ Mapa** en la misma búsqueda, con lista sincronizada (mejor). |

### 2.5 Tarjeta de producto

| Referencia | Nuestro |
|---|---|
| Foto cuadrada **sin texto encima**, con un corazón arriba a la derecha. Debajo: categoría · marca, nombre, "**Desde** S/ X", "N comercios · Comparar →" y el estado. | Foto con **dos superposiciones** (pastilla "Disponible" arriba y botón "Comparar" abajo). Debajo: categoría en mayúsculas, nombre, precio, tienda, zona y "ayer". |
| Limpia y con jerarquía clara (precio grande, `tabular-nums`). | Más informativa, pero **visualmente cargada**. "Comparar" tapa la foto y compite con el clic de la tarjeta. |

### 2.6 Ficha de producto

| Referencia | Nuestro |
|---|---|
| **Galería** con miniaturas y **ampliar** la foto (modal). | Una sola foto. Queda **mucho espacio vacío** bajo la imagen en escritorio. |
| Marca y modelo, **rango de precios** entre comercios ("S/ 25 – S/ 32"), cuántas tiendas tienen disponibilidad declarada y cuántas están por confirmar, y el último cambio. | Precio único, frescura ("Actualizado ayer"), aviso de que hay que confirmar, y CTA principal **Consultar por WhatsApp** (más directo). |
| **"Compara comercios"**: tabla ordenable (precio, distancia, disponibilidad, actualización), selección de 2 o más para comparar, **ver en mapa**, mensaje de WhatsApp prellenado y "Reportar oferta" por tienda. | Tarjeta "Lo vende" (tienda, abierto ahora, valoración) + mapa de la tienda + "Más de la tienda" + "En otras tiendas". |
| Ficha técnica (atributos por familia de producto). | Descripción libre + etiquetas. |
| Regla visible: "Tras N h sin actualizar, la disponibilidad pasa a **Por confirmar**". | Marca de frescura en cada producto (equivalente, pero sin regla explícita). |

### 2.7 Tienda y cuenta

| Referencia | Nuestro |
|---|---|
| **Foto de portada** de la tienda, galería, **promociones**, **colecciones** del comercio y "Compartir perfil" (copia el enlace). | Datos completos, horario por turnos, **abierto ahora**, **valoraciones con distribución**, mapa y catálogo con búsqueda. |
| **Favoritos sin cuenta** (en el navegador) que se fusionan al iniciar sesión. | Guardar exige iniciar sesión (con aviso y opción de ingresar). |
| PWA instalable con página **sin conexión**. | No es instalable. |
| Landing de negocios con **planes y preguntas frecuentes**. | Panel de negocios completo, pero la landing para captar comerciantes es menos vistosa. |

---

## 3. Qué hace mejor cada uno

**Lo que la referencia hace mejor (vale imitarlo):**
1. Hero con impacto: una imagen, un mensaje corto y un buscador protagonista.
2. Categorías con fotografía y jerarquía (bento) en lugar de iconos iguales.
3. Varias vitrinas temáticas que invitan a explorar ("Por S/ 10 o menos").
4. Atajos de búsqueda ("Prueba con…") que dan ejemplos y bajan la carga cognitiva.
5. Tarjetas limpias: nada encima de la foto, precio dominante.
6. Galería y zoom de fotos en la ficha.
7. Selector de zona global para estimar distancias sin dar el GPS.
8. Detalles de movimiento sutiles (hover con zoom, encabezado que se compacta).

**Lo que nosotros hacemos mejor (no hay que perderlo):**
1. **Búsqueda inversa** (Pedir un producto): es la propuesta única.
2. Estados visibles: disponibilidad, frescura, **abierto ahora** y valoraciones.
3. Barra inferior móvil y CTA fijo de WhatsApp en la ficha.
4. Lista ⇄ Mapa sincronizados en la misma búsqueda.
5. Filtros instantáneos y URLs que se pueden compartir.
6. Navegación rápida (precarga y caché), sin recargar la página.
7. Estado vacío que convierte un "no hay" en una solicitud.

---

## 4. Propuestas de mejora (priorizadas)

Impacto: ★★★ alto · ★★ medio · ★ bajo. Esfuerzo: S (horas) · M (1–2 días) · L (más de 3 días).

### Prioridad 1 (cambios visuales rápidos y de alto impacto)

| # | Mejora | Impacto | Esfuerzo | Dónde |
|---|---|---|---|---|
| 1 | **Arreglar el hero.** Eliminar el corte vertical de la foto: usar la foto a todo el ancho con una capa oscura o crema encima (como la referencia), o recortarla dentro de una tarjeta redondeada. Agrandar el H1 (`clamp(40px, 5vw, 80px)`). | ★★★ | S | `app/page.tsx` |
| 2 | **Atajos "Prueba con:"** bajo el buscador del hero (3–4 búsquedas populares como enlaces a `/buscar?q=`). Mantener "¿No lo encuentras? Pídelo". | ★★ | S | `app/page.tsx` |
| 3 | **Limpiar la tarjeta de producto.** Sacar "Comparar" de encima de la foto y llevarlo a un icono discreto junto al precio, o mostrarlo solo al pasar el cursor en escritorio. Dejar sobre la foto como mucho la pastilla de disponibilidad. Precio con `tabular-nums` y algo más grande. Zoom suave de la foto al pasar el cursor. | ★★★ | S | `components/producto/tarjeta-producto.tsx` |
| 4 | **Rellenar la columna izquierda de la ficha** en escritorio: mover "Características" bajo la foto, o hacer la foto `sticky`. Así se elimina el hueco blanco. | ★★ | S | `app/producto/[id]/page.tsx` |

### Prioridad 2 (exploración y descubrimiento)

| # | Mejora | Impacto | Esfuerzo | Dónde |
|---|---|---|---|---|
| 5 | **Categorías en bento con foto.** 2 categorías grandes (p. ej., Tecnología y Moda y textiles) + 4 medianas con foto y degradado, y el resto como pastillas de texto. Reusar las fotos de producto del seed o agregar fotos libres en `public/` (registrarlas en `/creditos`). | ★★★ | M | `app/page.tsx`, `components/ui/icono-categoria.tsx` |
| 6 | **Más vitrinas en el inicio:** "Por S/ 10 o menos" y "Disponible ahora en tiendas abiertas" (usa `abierto=1`). Ya existen los filtros en `buscarProductos`: solo hacen falta nuevas llamadas con `cacheLife`. | ★★ | S | `app/page.tsx`, `lib/datos.ts` |
| 7 | **Bloque "Cerca de ti".** Encima de "Tiendas en CercaPuno", mostrar las 3 tiendas más cercanas a una zona elegida, con km, abierto ahora y botón "Ver en el mapa". | ★★ | M | `app/page.tsx` |
| 8 | **Banner para negocios** con foto, en lugar de la franja punteada, con un CTA claro: "Publica gratis tu catálogo". | ★ | S | `app/page.tsx` |

### Prioridad 3 (funciones que mejoran la decisión de compra)

| # | Mejora | Impacto | Esfuerzo | Notas |
|---|---|---|---|---|
| 9 | **Galería de fotos con zoom** en la ficha (hasta 4 fotos + modal accesible con Radix Dialog, que ya está instalado). | ★★ | M | Requiere tabla `producto_fotos` y cambios en el formulario del comerciante. |
| 10 | **"Compara este producto en otras tiendas".** En la ficha, convertir "En otras tiendas" en una **tabla compacta** (tienda · precio · disponibilidad · abierto ahora · actualizado), ordenable por precio. Nuestro comparador ya existe, y esto lo acerca al punto fuerte de la referencia **sin cambiar el modelo de datos** (se basa en productos similares por categoría y nombre). | ★★★ | M | `app/producto/[id]/page.tsx`, `lib/datos.ts` (`productosSimilares`) |
| 11 | **Selector de zona global** en el encabezado (Centro, Ciudad Universitaria, Bellavista… desde la tabla `zonas`), guardado en una cookie o en `localStorage`, para mostrar "a X km" en tarjetas y fichas sin pedir el GPS. | ★★ | M | `components/navegacion/encabezado.tsx`, `lib/busqueda.ts` |
| 12 | **Mostrar la corrección de la búsqueda:** "Mostrando resultados para *tornillo* (buscaste *tornilo*)". | ★ | S | `app/buscar/page.tsx` |
| 13 | **Guardar sin cuenta** (en el navegador) y fusionar al iniciar sesión, como hace la referencia. Baja la fricción del botón Guardar. | ★ | M | `components/producto/boton-guardar.tsx`, `app/acciones/auth.ts` |

### Prioridad 4 (pulido)

| # | Mejora | Impacto | Esfuerzo |
|---|---|---|---|
| 14 | Escala tipográfica más contrastada en todas las páginas (H1 y H2 más grandes y con `letter-spacing` negativo en Fraunces). | ★★ | S |
| 15 | Encabezado que se compacta al hacer scroll (de 64 a 56 px). | ★ | S |
| 16 | Animación de entrada sutil del hero, respetando `prefers-reduced-motion`. | ★ | S |
| 17 | Filtros más cortos en la búsqueda: agrupar Categoría en un desplegable con subcategorías y colapsar las secciones menos usadas. | ★★ | M |
| 18 | PWA mínima (manifest + página sin conexión) para instalar la app en el celular. | ★ | M |

---

## 5. Qué **no** conviene copiar

- **Recarga completa en cada navegación** (`location.assign`): haría la app más lenta. Acabamos de optimizar justo esto.
- **Formulario de filtros con botón "Aplicar"**: obliga a un paso extra. Los filtros instantáneos son mejores para una búsqueda simple.
- **Encabezado negro y paleta monocroma:** borraría la identidad local (lago, adobe, patrón andino), que es un valor diferencial frente a un marketplace genérico.
- **Menú hamburguesa en móvil:** nuestra barra inferior es más usable.
- **Modelo de "ofertas por producto"**: exigiría rehacer la base de datos (catálogo maestro de productos con variantes). La mejora #10 consigue gran parte del beneficio sin ese costo.

---

## 6. Hoja de ruta sugerida

1. **Sprint 1 (1–2 días):** #1, #2, #3, #4, #14. Mejora visible inmediata del inicio, las tarjetas y la ficha.
2. **Sprint 2 (2–3 días):** #5, #6, #8, #12. Más exploración en el inicio.
3. **Sprint 3 (3–5 días):** #10, #11, #7. Comparación y distancias, lo que más ayuda a decidir.
4. **Después:** #9, #13, #15–#18.

Para validar cada sprint conviene volver a capturar el inicio, la búsqueda y la ficha (escritorio a 1440 px y móvil a 360 px) y compararlas con las de este análisis. Si es posible, hacer además una prueba rápida con 3–5 usuarios: "encuentra un cargador tipo C y escribe a la tienda", midiendo el tiempo y los clics.
