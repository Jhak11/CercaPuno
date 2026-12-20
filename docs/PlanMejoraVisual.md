# Plan de mejora visual: una interfaz más moderna, fluida y que explique lo que pasa

**Fecha:** 19/12/2026
**Alcance:** el sitio de compradores (`app/(sitio)`) y los paneles de Negocios y Admin.
**Base:** proyecto de referencia (`CercaPuno-main`, analizado en `docs/AnalisisComparativoUI.md`), las pautas de UI/UX entregadas y heurísticas de IHC.

> **Cómo leer este documento.** Las secciones 1 a 3 explican el porqué: principios, términos de IHC y diagnóstico. La sección 4 es el plan, ordenado de **P0** (los fundamentos, de los que depende todo) a **P3** (aplicación final y limpieza). Cada ítem indica qué se hace, en qué archivos y cómo se sabe que quedó bien.

---

## 1. Objetivo y principios

**Objetivo.** Que CercaPuno se vea moderno y "vivo" sin perder lo que ya funciona: la claridad, la accesibilidad y la velocidad. Además, que cada elemento comunique **cómo se usa** y **qué está pasando**.

**Principios.** Sirven para que el cambio sea integral y no parezca parchado.

1. **Todo sale del sistema.** Colores, bordes, sombras, movimientos, tipografía y espacios se definen una vez como *tokens* en `app/globals.css` y se aplican mediante los componentes base (`Boton`, `Campo`, tarjetas, chips). Ninguna vista define su propia sombra, transición o radio.
2. **Se conserva la identidad.** La paleta Altiplano (piedra, lago, adobe) y el patrón andino se quedan. De la referencia se toma la **jerarquía**, el **uso del espacio** y el **movimiento**, no su estética negra.
3. **El movimiento informa, no decora.** Cada animación responde a una acción (pasar el cursor, pulsar, cargar, aparecer) y dura unos 200 ms. Con `prefers-reduced-motion` se apaga.
4. **Accesibilidad como piso:** contraste AA, foco visible, objetivos táctiles de 44 px o más, y lo que se ve también tiene texto para lectores de pantalla.
5. **Cada entorno tiene su intensidad.** El sitio de compradores puede ser más expresivo. Los paneles de Negocios y Admin son entornos de trabajo: los mismos tokens con menos movimiento.

---

## 2. Glosario de IHC (los términos que se aplican)

| Término | Qué significa | Cómo se ve en CercaPuno |
|---|---|---|
| **Affordance (asequibilidad)** (Don Norman) | Las propiedades de un objeto que **sugieren cómo usarlo**. Un botón "invita" a ser pulsado y una tarjeta con relieve "invita" a ser abierta. | La tarjeta de un comercio debe *parecer* abrible: toda su superficie, incluida la foto, responde al clic. |
| **Significante** (Norman) | La **señal visible** que comunica esa posibilidad. Es lo que el usuario ve para saber *dónde* y *cómo* actuar. | "Ver comercio →" con la flecha que avanza al pasar el cursor, `cursor: pointer`, la tarjeta que se eleva, el subrayado de los enlaces, ↗ en lo que abre otra pestaña. |
| **Visibilidad del estado del sistema** (Nielsen, heurística 1) | El sistema mantiene informado al usuario de **qué está pasando**, con una respuesta en un tiempo razonable. | "Abierto ahora", la frescura del precio, "Actualizando…", la barra de carga al navegar, el progreso de lectura, la banda "Estás explorando como comprador". |
| **Retroalimentación (feedback)** | La **respuesta inmediata** a cada acción del usuario: confirma que se recibió y cuál fue el resultado. | Estado de hover y pulsado, botón "Guardando…", toast de éxito o error, cambio optimista del favorito o de "Lo sigues". |
| **Orientación ("¿dónde estoy?")** | Saber en qué parte del sistema se está y cómo volver. | Migas de pan, pestaña activa, chip del entorno (Negocios o Admin), progreso de lectura con "Volver arriba". |

> **Regla práctica.** Todo lo que se pueda hacer debe tener un **significante**. Toda acción debe tener **retroalimentación** en menos de 100 ms (visual) y, si tarda más de 1 s, un **estado visible** (cargando o progreso).

---

## 3. Diagnóstico actual

| Pauta | Estado actual | Brecha |
|---|---|---|
| **Bordes sutiles, sombras suaves** | Bordes `piedra-200` sólidos. `--shadow-elevada` (`0 8px 24px / 0.12`) se usa en 25 sitios y en el hover de las tarjetas, donde se ve pesada. | Falta un token de borde translúcido (`rgba(0,0,0,.08)`) y una sombra de elevación más difusa. |
| **Microinteracciones (~0,2 s)** | `transition` suelto en 28 sitios. Los botones solo cambian de color (`transition-colors`). Ningún elemento se eleva ni responde al pulsarlo. | Faltan tokens de duración y curva, una utilidad común y el estado `active`. |
| **Dos familias tipográficas** | Fraunces (títulos) e Inter (texto). ✔ | Ninguna. |
| **Contraste de tamaños** | Escala moderada (H1 de unos 48 px). Los tamaños se ponen a mano por vista. | Hace falta una escala formal (display, h1–h3, cuerpo, apoyo, meta). |
| **Interlineado** | Párrafos con el valor por defecto (1,5). `leading-tight`/`snug` puestos a mano en algunos títulos. | Tokens: cuerpo 1,55 y títulos grandes 1,1–1,15, con tracking negativo leve. |
| **Espacio para respirar** | Tarjetas con `p-3.5`, rejillas con `gap-3`, secciones del inicio con `space-y-14`. Se siente apretado en las rejillas de productos. | Escala de espaciado por nivel (sección, bloque, tarjeta). |
| **Ritmo y cuadrícula** | Todo va en columnas iguales dentro de un contenedor. Las categorías son 9 tarjetas idénticas. | Asimetría con intención (bento, carrusel que sale del contenedor) sobre un eje de 12 columnas. |
| **Centro frente a pantalla completa** | `contenedor` = `max-w-6xl` (1152 px) en todo. El hero solo usa el ancho completo como fondo. En 1920 px quedan unos 380 px vacíos a cada lado. | Un contenedor ancho para rejillas con imágenes y secciones a sangre en los momentos clave. |
| **Indicador de progreso de lectura** | No existe. Tampoco hay "Volver arriba". | Componente nuevo en el inicio. |
| **Significante para entrar a un comercio** | **Error:** en `tarjeta-tienda.tsx` el enlace usa `after:inset-0`, pero su ancestro posicionado es el cuerpo de la tarjeta. Por eso la **foto no es clicable**. Tampoco hay un "Ver comercio". | Tarjeta enlazable unificada, con significante explícito. |
| **Estado del sistema al navegar** | Los enlaces con precarga son instantáneos. Los que no la tienen no dan ninguna señal. | Barra de progreso de navegación global. |
| **Estados de envío** | `LoaderCircle` + `pendiente` repetidos a mano en unos 29 archivos, con textos y tamaños distintos. | Un único patrón: `Boton` con el prop `cargando` y `BotonEnvio`. |

---

## 4. Plan por prioridad

### P0 · Fundamentos del sistema (todo lo demás depende de esto)

#### P0.1 Superficies, bordes y sombras
- **Qué:**
  - Tokens nuevos en `@theme`:
    - `--color-borde: rgb(35 31 27 / 0.08)`, para delimitar tarjetas, paneles y divisores;
    - `--color-borde-fuerte: rgb(35 31 27 / 0.14)`, para hover e inputs.
  - `--shadow-tarjeta` casi plana: `0 1px 2px rgb(35 31 27 / 0.04)`.
  - `--shadow-elevada` difusa: `0 12px 32px -12px rgb(35 31 27 / 0.18)`.
  - `--shadow-flotante` para menús, modales y el botón flotante: `0 20px 48px -16px rgb(35 31 27 / 0.25)`.
  - **Regla:** *el borde delimita y la sombra indica elevación.* Una tarjeta en reposo no lleva sombra visible; solo se eleva al pasar el cursor o cuando flota (menú, modal).
- **Archivos:** `app/globals.css`, más el reemplazo de `border-piedra-200` en las superficies por `border-borde`.
- **Aceptación:** ninguna superficie en reposo tiene una sombra más oscura que 0,06. Las tarjetas se distinguen del fondo por el borde de 1 px.

#### P0.2 Movimiento
- **Qué:**
  - tokens `--ease-salida: cubic-bezier(.2,.8,.2,1)`, `--duracion-rapida: 150ms` y `--duracion: 200ms`;
  - `@utility interactivo`: transición de color, fondo, borde, sombra, opacidad y transform, en 200 ms con la curva de salida;
  - `@utility levantar`: al pasar el cursor, `translateY(-2px)` y `--shadow-elevada`; al pulsar, vuelve a 0;
  - `@utility pulsable`: `active:scale(.98)`;
  - bloque global `@media (prefers-reduced-motion: reduce)` que anula transform y animaciones y deja solo el cambio de color.
- **Archivos:** `app/globals.css`.
- **Aceptación:** grep de `transition` fuera de las utilidades = 0 en componentes nuevos. Con movimiento reducido no se mueve nada.

#### P0.3 Tipografía: escala e interlineado
- **Qué:**

  | Token | Uso | Tamaño | Interlineado | Tracking |
  |---|---|---|---|---|
  | `display` | Hero del inicio | `clamp(2.5rem, 5vw, 4.5rem)` | 1,05 | −0,03 em |
  | `h1` | Título de página | `clamp(1.875rem, 3vw, 2.5rem)` | 1,1 | −0,02 em |
  | `h2` | Título de sección | 1,5–1,75 rem | 1,15 | −0,01 em |
  | `h3` | Título de tarjeta (Inter, semibold) | 1–1,125 rem | 1,3 | 0 |
  | `cuerpo` | Párrafos | 1 rem | **1,55** | 0 |
  | `apoyo` | Descripciones, metadatos | 0,875 rem | 1,5 | 0 |
  | `meta` | Etiquetas en versalitas (categoría, zona) | 0,75 rem | 1,4 | 0,06 em |
  | `precio` | Precios | 1,25 rem, bold, `tabular-nums` | 1,1 | −0,01 em |

  - Se mantienen dos familias: **Fraunces** para display, h1 y h2 (personalidad) e **Inter** para todo lo demás (legibilidad).
  - Los textos de lectura se limitan a unos 65 caracteres por línea (`max-w-prose`).
- **Archivos:** `app/globals.css` (`@theme` y la capa `base` de `h1`–`h3` y `p`).
- **Aceptación:** H1, H2 y texto se diferencian claramente al primer vistazo. Ningún párrafo baja de 1,5 de interlineado ni ningún título grande pasa de 1,2.

#### P0.4 Espaciado y ritmo

| Nivel | Antes | Después |
|---|---|---|
| Entre secciones del inicio | `space-y-14` | `py-16 sm:py-20 lg:py-24` por sección (con fondo propio cuando es a sangre) |
| Vistas de tarea (buscar, cuenta, paneles) | `py-6` | `py-8` |
| Encabezado de sección → contenido | variable | `mb-6` fijo; título + subtítulo + acción alineados a la misma línea base |
| Relleno de tarjeta | `p-3.5` | `p-4` (compacta) o `p-5` (destacada) |
| Separación en rejillas | `gap-3` | `gap-4 sm:gap-5 lg:gap-6` |
| Entre elementos dentro de una tarjeta | `gap-1.5` | `gap-2`; el precio separado del nombre |

- **Archivos:** `app/globals.css` (utilidades `seccion` y `encabezado-seccion`) y un componente `EncabezadoSeccion` en `components/ui/varios.tsx`.
- **Aceptación:** todas las secciones usan `EncabezadoSeccion`. No hay `space-y-*` ni `mt-*` arbitrarios entre secciones.

#### P0.5 Contenedores: el centro para leer, la pantalla completa para impactar
- **Qué:**
  - `contenedor` (sin cambios, `max-w-6xl`): textos, formularios, fichas y paneles;
  - `contenedor-ancho` nuevo (`max-w-[88rem]`, 1408 px): rejillas con imágenes (Buscar, Comercios, Pedidos y las vitrinas del inicio);
  - `a-sangre`: secciones a todo el ancho con fondo propio (hero, franjas de color, galerías y carruseles). El contenido de dentro se alinea con `contenedor` o `contenedor-ancho`;
  - eje común de **12 columnas** (`grid-cols-12`) para alinear bloques asimétricos.
- **Archivos:** `app/globals.css`.
- **Aceptación:** en 1920 px las rejillas de imágenes usan unos 1400 px. Los textos largos nunca pasan de unos 70 caracteres por línea.

#### P0.6 Componentes base con los nuevos tokens
- **`Boton`** (`components/ui/boton.tsx`):
  - `interactivo` + `pulsable`;
  - primario y acento con un leve brillo al pasar el cursor (`hover:brightness-110` o el tono siguiente) y una sombra mínima;
  - el secundario con `border-borde-fuerte`;
  - **prop `cargando`**: spinner, `aria-busy`, texto de progreso y deshabilitado sin perder el ancho.
- **`Campo` y `AreaTexto`** (`components/ui/campo.tsx`, `components/formularios/controles.tsx`): borde `borde-fuerte`, foco con anillo de 3 px `lago-600/30` + borde `lago-600`, transición del borde.
- **Chips** de filtros: un solo estilo para activo, inactivo, hover y foco (`components/ui/chip.tsx`, nuevo, sacado de `filtros-comercios.tsx` y `filtros-pedidos.tsx`).
- **`Esqueleto`**: brillo suave (*shimmer*) en vez del parpadeo, que se apaga con movimiento reducido.
- **`EstadoVacio`**: más aire, ícono en círculo, acción principal destacada.
- **Aceptación:** los botones de todas las vistas responden igual al pasar el cursor, al pulsar, al enfocar y al cargar.

---

### P1 · Affordance, significantes y retroalimentación

#### P1.1 Tarjeta enlazable unificada (corrige "no puedo entrar al comercio desde la foto")
- **Qué:** un componente `TarjetaEnlace` (`components/ui/tarjeta-enlace.tsx`) que resuelve el patrón una sola vez:
  - **Toda la superficie es clicable, foto incluida.** El `article` es el ancestro posicionado y el enlace principal lo cubre con `after:inset-0`.
  - **Significante explícito** al pie: "Ver comercio", "Ver producto" o "Ver pedido", con una flecha → que avanza 4 px al pasar el cursor por la tarjeta.
  - **Retroalimentación:** al pasar el cursor, la tarjeta se eleva (`levantar`), el borde pasa a `borde-fuerte`, la imagen hace zoom a 1,04 y el nombre toma el color `lago-700`. Al pulsar, `scale(.99)`.
  - **Foco de teclado:** anillo en toda la tarjeta (`focus-within`), un solo tabulador por tarjeta.
  - **Acciones internas** (favorito, comparar, seguir) por encima del enlace (`relative z-10`), con su propio hover, pulsado y toast. No abren la tarjeta.
- **Se aplica a:**
  - `components/tienda/tarjeta-tienda.tsx`: corregir el ancestro `relative` del cuerpo, que hoy rompe el clic en la foto;
  - `components/producto/tarjeta-producto.tsx`, `components/solicitud/tarjeta-solicitud.tsx`;
  - las tarjetas de categoría del inicio y las respuestas del resumen público.
- **Aceptación:**
  - clic en la foto, en el nombre o en "Ver comercio" lleva al comercio;
  - clic en ♥ o en "Comparar" no navega;
  - Tab recorre una vez por tarjeta y luego sus acciones;
  - el hover se ve igual en todas las tarjetas.

#### P1.2 Enlaces y destinos
- **Qué:**
  - Los enlaces de texto llevan un subrayado que aparece desde la izquierda al pasar el cursor (`background-size`) y que siempre se ve al enfocar.
  - Todo `target="_blank"` muestra ↗ y un texto para lectores ("se abre en otra pestaña") mediante un componente `EnlaceExterno`.
  - Los enlaces "Ver todos" de las secciones llevan flecha →.
- **Archivos:** `app/globals.css` (utilidad `enlace`), `components/ui/enlace-externo.tsx`.
- **Aceptación:** el usuario distingue sin dudar un enlace del texto normal y sabe antes de hacer clic si abrirá otra pestaña.

#### P1.3 Barra de progreso de navegación (visibilidad del estado del sistema)
- **Qué:** una línea fina en el borde superior (`components/navegacion/progreso-navegacion.tsx`):
  - avanza mientras se carga la siguiente página;
  - toma el color del entorno: lago en el sitio, adobe en Negocios, lago oscuro en Admin;
  - se activa con `useLinkStatus` en los enlaces principales y con las transiciones del router en filtros y formularios;
  - **aparece con un retraso de 150 ms**: si la navegación es instantánea (precarga), no parpadea.
- **Archivos:** el nuevo componente, más `app/(sitio)/layout.tsx`, `app/negocios/layout.tsx` y `app/admin/layout.tsx`.
- **Aceptación:** con la red limitada (3G en DevTools), todo clic que tarda más de 150 ms muestra progreso. En navegaciones instantáneas no se ve nada.

#### P1.4 Indicador de progreso de lectura en el inicio (retroalimentación y orientación)
- **Qué:** `components/ui/progreso-lectura.tsx`, solo en el inicio:
  - **Barra de progreso** de 3 px bajo la cabecera fija. Su ancho es el porcentaje recorrido de la página.
  - **Botón flotante circular** que aparece cuando el hero sale de la pantalla:
    - lleva un anillo SVG con el progreso y una flecha ↑ en el centro;
    - su `aria-label` es dinámico ("Volver arriba, has recorrido el 45 %");
    - al pulsarlo sube con scroll suave (instantáneo si hay movimiento reducido) y devuelve el foco al buscador del hero.
  - **Índice de secciones** opcional en escritorio: al pasar el cursor por el botón se despliega Categorías · Recientes · Económicos · Comercios · Cómo funciona, con la sección actual resaltada.
  - En móvil el botón queda por encima de la barra inferior y sin tapar la del contenido.
  - Se calcula con `requestAnimationFrame` y un scroll pasivo, sin `setState` en cada píxel.
- **Archivos:** el nuevo componente y `app/(sitio)/page.tsx`.
- **Aceptación:**
  - el porcentaje coincide con la posición;
  - el botón no aparece en el hero;
  - "Volver arriba" funciona con mouse, teclado y lector de pantalla;
  - no baja el rendimiento del scroll (60 fps).

#### P1.5 Estados de envío uniformes
- **Qué:**
  - `Boton` con el prop `cargando` (ver P0.6);
  - `BotonEnvio` (`components/ui/boton-envio.tsx`), que lee `useFormStatus` y muestra "Guardando…", "Publicando…" o "Enviando…" según el prop;
  - reemplaza los unos 29 usos manuales de `LoaderCircle` + `pendiente`;
  - toasts con un solo tono: éxito ✓ verde, error ✕ rojo con una acción para reintentar, información neutra; 4 s; con ícono.
- **Archivos:** `components/ui/boton.tsx`, `components/ui/boton-envio.tsx`, el `Toaster` de `app/layout.tsx` y los formularios de `components/formularios`, `components/negocios`, `components/solicitud` y `app/(sitio)/cuenta`.
- **Aceptación:** todos los formularios muestran el mismo estado de envío y ningún botón se puede pulsar dos veces.

#### P1.6 Estados del sistema visibles en listas y acciones
- **Qué:**
  - **Filtros** (Buscar, Comercios, Pedidos): mientras se actualiza, la lista se atenúa (`opacity-60`, sin bloquear el scroll) y aparece "Actualizando…" junto al conteo. Al terminar, el conteo se anima brevemente.
  - **Insignias de conteo** (campana, pestañas): aparecen con un pequeño "pop" (`scale` 0,8 → 1).
  - **Favorito, comparar y "Lo sigo"**: cambio optimista inmediato, el ícono late (`scale` 1,15 → 1), toast con "Deshacer" cuando aplica.
  - **Disponibilidad y frescura**: se mantienen con ícono + texto + color, nunca solo color.
- **Archivos:**
  - `components/busqueda/*`, `components/tienda/filtros-comercios.tsx`, `components/solicitud/filtros-pedidos.tsx`;
  - `components/notificaciones/*`;
  - `components/comparador/boton-comparar.tsx`, `components/tienda/boton-mis-tiendas.tsx`, `components/solicitud/interaccion-pedido.tsx`.
- **Aceptación:** cada acción tiene respuesta visible en menos de 100 ms. Cada espera de más de 1 s tiene un estado visible.

---

### P2 · Composición, ritmo y uso de pantalla

#### P2.1 Inicio (`app/(sitio)/page.tsx`)

| Sección | Cambio | Pauta |
|---|---|---|
| **Hero** | A sangre, con foto de Puno y un degradado que garantiza el contraste. Título `display`, buscador grande centrado y "Prueba con: Chompa de alpaca · Terma · Audífonos". Se elimina el corte vertical actual entre la foto y el fondo. | Impacto a pantalla completa |
| **Categorías** | **Bento asimétrico** sobre 12 columnas: 2 tarjetas grandes con foto (las más buscadas, 6 + 6 columnas en la primera fila) y el resto compactas con ícono (4 por fila). Toda la tarjeta es enlazable. | Romper la rigidez con intención, con cuadrícula |
| **Recientes / Económicos** | Carrusel horizontal con `scroll-snap`, alineado a la izquierda con el contenedor, que **sale por la derecha** hasta el borde de la pantalla. Flechas en escritorio y deslizamiento en móvil. Indicador "1–4 de 12". | Asimetría y dinamismo |
| **Comercios abiertos ahora** | Franja a sangre con fondo `lago-900` y tarjetas claras. El "abierto ahora" se destaca como estado. | Fondo de color distinto |
| **Cómo funciona** | Tres pasos con números grandes en Fraunces ("01 · 02 · 03"), alternando texto e ilustración en escritorio. | Ritmo |
| **¿Tienes un comercio?** | Banda a sangre `adobe-50` con foto, propuesta y CTA. | Momento estratégico |
| **General** | Más aire (P0.4), revelado al entrar (P2.5) y progreso de lectura (P1.4). | Respirar, retroalimentación |

- **Aceptación:** en 1440 y 1920 px el inicio usa el ancho en el hero, las franjas y los carruseles, y los textos siguen centrados. En 360 px nada se desborda.

#### P2.2 Buscar, Comercios y Pedidos
- **Qué:**
  - `contenedor-ancho`; rejilla de productos de 2 / 3 / 4 / **5** columnas (sm / md / lg / 2xl) y de comercios hasta 4;
  - barra de filtros y orden *sticky* bajo la cabecera, con fondo translúcido (`bg-piedra-50/85 backdrop-blur`) y borde inferior sutil;
  - las cabeceras de Comercios y Pedidos (ya con identidad propia) pasan a sangre.
- **Archivos:** `app/(sitio)/buscar/page.tsx`, `app/(sitio)/comercios/page.tsx`, `app/(sitio)/pedidos/page.tsx`, `components/producto/tarjeta-producto.tsx` (`RejillaProductos`).
- **Aceptación:** en 1920 px se ven 5 productos por fila con su foto grande, y los filtros siguen a mano al bajar.

#### P2.3 Ficha de producto
- **Qué:**
  - galería más ancha (7 de 12 columnas) con miniaturas y zoom al pasar el cursor;
  - el bloque de precio, disponibilidad y "Consultar por WhatsApp" fijo (*sticky*) en la columna derecha en escritorio, y barra inferior fija en móvil;
  - "Otros comercios que lo tienen" como carrusel.
- **Archivos:** `app/(sitio)/producto/[id]/page.tsx`.

#### P2.4 Perfil de comercio
- **Qué:**
  - portada **a sangre** (ancho completo, de 280 a 360 px de alto) con el logo superpuesto sobre el eje del contenido;
  - la barra de acciones y la navegación por secciones (ya existentes) con los tokens nuevos;
  - el catálogo en `contenedor-ancho`.
- **Archivos:** `app/(sitio)/comercios/[slug]/page.tsx`, `components/tienda/portada-comercio.tsx`.

#### P2.5 Revelado al entrar
- **Qué:**
  - un componente `Revelar` (`components/ui/revelar.tsx`) con IntersectionObserver que se activa **una sola vez**;
  - las secciones y tarjetas aparecen con opacidad 0 → 1 y un desplazamiento de 8 px → 0 en 300 ms, escalonadas cada 40 ms (como máximo 6 elementos);
  - lo que ya está en pantalla al cargar se ve de inmediato, sin animación;
  - sin efecto con movimiento reducido.
- **Uso:** solo en el sitio de compradores (inicio, comercios, ficha). No en paneles ni formularios.
- **Aceptación:** sin saltos de diseño (CLS = 0). El contenido nunca queda invisible si falla JS (se renderiza visible y solo se anima si el observador está disponible).

---

### P3 · Aplicación integral y paneles

#### P3.1 Checklist por vista (para que nada quede parchado)
Cada vista se revisa contra la misma lista:
- tokens de borde, sombra y tipografía;
- espaciado P0.4;
- tarjeta enlazable P1.1;
- estados P1.5 y P1.6;
- alineación a la cuadrícula;
- foco y movimiento reducido.

| Vista | Ruta |
|---|---|
| Inicio | `app/(sitio)/page.tsx` |
| Buscar | `app/(sitio)/buscar` |
| Producto | `app/(sitio)/producto/[id]` |
| Comparar | `app/(sitio)/comparar` |
| Comercios | `app/(sitio)/comercios` |
| Comercio | `app/(sitio)/comercios/[slug]` |
| Pedidos, pedido y nuevo pedido (modal) | `app/(sitio)/pedidos/**` |
| Cuenta | `app/(sitio)/cuenta/**` |
| Ingresar y registro | `app/(sitio)/ingresar`, `app/(sitio)/registro` |
| Ayuda e informativas | `app/(sitio)/ayuda`, `como-funciona`, `terminos`, `privacidad`, `creditos` |
| Negocios | `app/negocios/**` |
| Admin | `app/admin/**` |

#### P3.2 Paneles (Negocios y Admin)
- **Qué:**
  - los mismos tokens, bordes, botones y estados;
  - movimiento mínimo: sin revelados ni carruseles, solo hover, pulsado y carga;
  - las filas de listas y tablas responden al cursor (fondo `piedra-50`) y las acciones quedan visibles, no escondidas en el hover;
  - las métricas del resumen con la escala `display` reducida y las tarjetas con `borde`.
- **Aceptación:** el panel se siente parte del mismo producto, pero más sobrio que el sitio.

#### P3.3 Limpieza
- Con grep se quitan los `shadow-*`, `border-piedra-200`, `transition` y `leading-*` sueltos que hayan quedado fuera del sistema.
- Se crea `docs/diseno.md` con la tabla de tokens (`globals.css` ya lo cita, pero el archivo no existe).

---

## 5. Criterios de calidad y verificación

- **Accesibilidad:** contraste AA en texto e íconos funcionales; foco visible en toda tarjeta, botón y enlace; objetivos de 44 px o más; navegación completa con teclado; anuncios `aria-live` en conteos y estados.
- **Movimiento reducido:** con `prefers-reduced-motion: reduce` no hay transform, zoom, revelados ni scroll suave.
- **Responsive:** sin desbordes horizontales a 360, 768, 1440 y 1920 px.
- **Rendimiento:**
  - el LCP del hero no empeora (imagen con `priority` y tamaños correctos);
  - CLS = 0;
  - el scroll a 60 fps con el progreso de lectura activo.
- **Coherencia:** capturas antes y después de las vistas de P3.1, y grep sin estilos fuera del sistema.
- **Prueba con usuarios (5 segundos y tareas):**
  - "Entra al comercio Textiles Wari desde el directorio": se acepta si funciona haciendo clic en la foto.
  - "¿Cuánto falta para terminar el inicio? Vuelve arriba."
  - "Filtra por zona y di si la lista ya se actualizó."

---

## 6. Orden de implementación sugerido (lotes revisables)

| Lote | Contenido | Por qué en este orden |
|---|---|---|
| **1** | P0.1 a P0.6 (tokens y componentes base) | Cambia el aspecto de todo a la vez y de forma coherente. Lo demás se construye encima. |
| **2** | P1.1 a P1.4 (tarjeta enlazable, enlaces, barra de navegación, progreso de lectura) | Lo pedido explícitamente: significantes, estado del sistema y orientación. |
| **3** | P1.5 y P1.6 (estados de envío y de listas) | Unifica la retroalimentación en todos los formularios y listas. |
| **4** | P2.1 (inicio) | La vista con más impacto visual, ya con la base lista. |
| **5** | P2.2 a P2.5 (vistas con imágenes y revelado) | Extiende el uso de pantalla y el ritmo al resto del sitio. |
| **6** | P3 (checklist, paneles y limpieza) | Cierra el cambio integral y elimina lo que quede parchado. |

Al terminar cada lote: `tsc`, `eslint`, build, capturas en 360 y 1440 px, y revisión con el usuario antes del siguiente.

---

## 7. Avance de la implementación

| Lote | Estado | Qué quedó hecho |
|---|---|---|
| 1 · P0 | ✅ | Tokens de borde translúcido (`border-borde`, `border-borde-fuerte`), sombras difusas (`tarjeta`, `elevada`, `flotante`), movimiento (`--ease-salida`, `--duracion`), utilidades `interactivo`, `levantar`, `pulsable`, `enlace`, `seccion`; escala tipográfica (`text-display`, `text-titulo`, `text-seccion`, `text-meta`) e interlineado 1,55 / 1,12; `contenedor-ancho` como eje común (cabecera, pie, inicio y rejillas); `Boton` con `cargando`; esqueleto con brillo; `EstadoVacio` y `TituloSeccion` renovados. Los 106 `border-piedra-200` y las ~30 transiciones sueltas pasaron al sistema. |
| 2 · P1.1–P1.4 | ✅ | `TarjetaEnlace` (foto clicable, "Ver comercio / producto / pedido →", elevación, foco) en comercio, producto, pedido y categorías; ↗ y texto "se abre en otra pestaña" en los enlaces externos; `ProgresoNavegacion` en el sitio y los paneles; `ProgresoLectura` en el inicio (barra + botón con anillo y porcentaje + índice de secciones). |
| 3 · P1.5–P1.6 | ✅ | Formularios con `cargando`; lista atenuada mientras filtran Comercios y Pedidos; latido del favorito y "pop" al comparar; toasts unificados (borde de color por tipo, ícono, 4 s, botón de cerrar, acción "Deshacer"). |
| 4 · P2.1 | ✅ | Inicio: portada a sangre, categorías en bento 7 + 5 + fila compacta (todas con foto o patrón con ícono), vitrinas en carrusel, franja "abiertos ahora", pasos numerados, banda de negocios, revelado al entrar. |
| 5 · P2.2–P2.5 | ✅ | Buscar, Comercios y Pedidos en `contenedor-ancho`; ficha de producto en 7 + 5 columnas con la caja de compra fija; portada del comercio a sangre con el logo superpuesto. |
| 6 · P3 | ✅ | Escala de títulos en todas las vistas (`text-titulo`, `text-seccion`), bordes de controles con `border-borde-fuerte`, filas de los paneles con respuesta al cursor y flecha, sin `shadow-sm` sueltos. |

### Correcciones posteriores (revisión del usuario)

- **Índice del indicador de lectura:** ya no aparece al pasar por la zona vacía; se abre al pasar el cursor por los botones (escritorio) o con el botón "Índice" (celular) y se cierra al salir, al tocar fuera, con Escape o al elegir una sección.
- **Sugerencias del buscador del inicio:** quedan por encima de "Prueba con…" y de las categorías superpuestas.
- **Imágenes de categorías:** el administrador las elige en Admin → Taxonomía → Categorías (migración `0015_imagen_categoria.sql`). Sin foto se usa el patrón andino con el ícono, con el mismo diseño.
- **Botón "Volver":** junto a las migas de pan en las vistas de detalle; regresa a la página anterior tal como estaba y, si se entró directo, va al nivel superior.

### Paneles Negocios y Admin (P3.2, aplicado)

| Pieza | Qué cambia |
|---|---|
| `components/panel/panel.tsx` | `TituloPanel` (antetítulo de ubicación + título + acciones), `BandaPanel` (bienvenida con el color del entorno y patrón andino), `Metrica` (número que sube al aparecer, tono semántico, barra y flecha al pasar el cursor, entrada escalonada), `SeccionPanel`, `FilaPanel` (barra de acento y chevron que avanza), `VacioPanel`, `AnilloProgreso` (se llena al cargar), `EsqueletoResumen` (misma forma que la vista final). |
| `components/panel/riel-panel.tsx` | Riel común a ambos paneles: tarjeta fija agrupada (Catálogo/Compradores/Comercio; Atender/Personas y contenido/Sistema) con barra de acento del entorno en la sección activa; en móvil, pastillas desplazables con la activa rellena. Las insignias de conteo aparecen con `animar-pop`. |
| Resúmenes | Negocios: banda adobe con estado de apertura, seguidores, pedidos por responder y acciones rápidas; perfil completo con anillo y pasos-tarjeta. Admin: banda lago con el estado "qué requiere atención" y el anillo "catálogo al día". |
| Vistas de trabajo | Todas usan `TituloPanel`; listas con sombra mínima, filas que responden al cursor y enlaces con subrayado animado; filtros de disponibilidad con conteo; control de stock con pulsado e ícono que "salta" al cambiar; cupo con barra que crece; pestañas de admin como control segmentado. |
| Estado del sistema | Los filtros (GET) navegan en cliente con `next/form` y activan la barra de progreso de navegación; sin carga si los filtros no cambian. |
| Ejes | Paneles y su cabecera en `contenedor-ancho`; riel de 240 px. |

## 8. Estilo de líneas y modo oscuro

**Menos tarjetas, más filetes.**
- Las tarjetas de producto y de comercio ya no tienen caja: la foto lleva su propio redondeo y el texto se separa con un filete. El significante "Ver … →" se mantiene.
- Pedidos, listas de los paneles, secciones de detalle y formularios se separan con líneas (`border-y` / `divide-y`) en lugar de cajas con fondo y sombra.
- Los indicadores de los paneles forman una rejilla de filetes de 1 px.
- El menú lateral de los paneles queda separado por una línea vertical.
- Las pestañas de Admin se marcan subrayadas.
- Se conservan como superficies solo los elementos flotantes (menús, modales, bandeja del comparador), los avisos de color y la banda de bienvenida.

**Modo oscuro** (`components/ui/tema.tsx` y el final de `app/globals.css`).
- Se activa con `data-tema="oscuro"` en `<html>`. Un script en `<head>` aplica la preferencia guardada, o la del sistema, antes de pintar, así que no hay destello.
- Hay un botón sol/luna en las cabeceras y un selector Claro / Oscuro / Sistema en el menú de cuenta y en el pie de página. La preferencia se sincroniza entre pestañas.
- Se remapean las variables:
  - los neutros se invierten;
  - los acentos se aclaran para leerse sobre fondo oscuro;
  - `white` pasa a ser la superficie, por eso los botones son acento claro con texto oscuro.
- Las zonas siempre oscuras (portada con foto, bandas, mosaicos de categoría) llevan `.tema-original`; el buscador de la portada lleva `.tema-reaplicar`.
- Los velos de foto y de los modales usan negro real.
- Las fotos bajan un poco de brillo y el mapa usa teselas nocturnas.

## 9. Identidad "Titicaca" (paleta para ambos modos)

La paleta se define una sola vez con los mismos nombres y dos juegos de valores: claro en `@theme` y oscuro en el bloque `:root[data-tema="oscuro"]`.

| Token | Papel | Claro | Oscuro |
|---|---|---|---|
| `lago` | Identidad, acción, enlaces | Azul profundo del Titicaca (700 `#0c4c7c`) | Azul claro (700 `#95c5ea`, texto oscuro encima) |
| `piedra` | Neutros: bruma fría del lago | Fondo `#f5f7f9`, texto `#121820` | Fondo `#0d1318`, texto `#eef2f6` |
| `adobe` | Acento cálido: atardecer sobre el lago | `#c24f17` | `#f28f5d` |
| `tinta` | Cabecera, pie y navegación inferior | `#060a0e` | `#060a0e` |

- **Contraste entre secciones.** La cabecera, el pie y la barra inferior móvil usan `.zona-tinta`: el negro del lago de noche con la paleta oscura, en ambos modos. Así separan el marco del contenido. En modo oscuro, la tinta es más profunda que el fondo del contenido.
- **Contraste de texto (AA).** piedra-600, lago-600 y adobe-600 sobre la superficie superan 6:1 en los dos modos.
- **Paneles.** La barra lateral ocupa toda la altura, pegada al borde izquierdo. Tiene:
  - el título del entorno;
  - la descripción de cada sección y sus pendientes;
  - al pie: explorar como comprador, ayuda y el selector de tema.

  El contenido usa el resto del ancho.

> **Actualización:** la paleta de la sección 9 quedó reemplazada por la identidad «Titicaca»: blanco y negro con los azules del lago, sin tonos ladrillo ni naranja, y títulos en Bricolage Grotesque. Ver `docs/IdentidadVisual.md`.

> **Correcciones de usabilidad (ronda 1):** el deshacer de las búsquedas, las migas, los errores de formulario visibles, la economía visual (un solo "Cómo llegar" y un solo control de tema), los significantes falsos y el contraste del carrusel están en `docs/CorreccionesUsabilidad.md`.
