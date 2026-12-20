# Identidad visual de CercaPuno: «Titicaca»

**Blanco y negro como base. Los azules del lago como identidad.**

Este documento reemplaza la paleta "Altiplano" (terracota y adobe). Los tonos ladrillo y naranja se percibían pesados y competían con las fotos de los productos y con los colores de estado.

---

## 1. Evaluación

### 1.1 Tipo de página
CercaPuno es un **directorio y buscador** de productos en comercios locales. Sus vistas tienen mucha información: precios, disponibilidad, frescura, horarios, distancias y fotos de los productos.

- **Las fotos ya aportan el color.** Si la interfaz también es colorida, el producto deja de ser el protagonista.
- Una base **neutra (blanco y negro) con un único color de acción** reduce la carga visual y hace evidente la jerarquía: primero el producto, luego su estado y al final las acciones.
- Es el patrón de los directorios y comercios modernos: una superficie limpia, tipografía con personalidad y un color de marca que se usa con moderación.

### 1.2 Lugar: Puno y el lago Titicaca
La identidad se transmite con **lo que distingue a Puno**: el lago.

| Elemento del lugar | Cómo aparece en la interfaz |
|---|---|
| El azul profundo del Titicaca | `lago`: color de marca y de acción |
| El turquesa de las orillas y el cielo del altiplano | `cielo`: tintes, realces, entorno Negocios |
| El lago de noche | `tinta`: cabecera, pie y barra inferior |
| Lo andino | Por la **forma**, no por el color: rombos del patrón andino, foto del lago en la portada, pin de la marca |

No hace falta un color cálido para que la identidad sea local. El patrón andino y la fotografía del lago ya la sostienen.

### 1.3 Principios de IHC y UI/UX
- **Affordance y significantes (Norman).** Un **único azul significa "esto se pulsa"**: botones primarios, enlaces y foco. El negro (blanco en modo oscuro) marca la **acción fuerte secundaria**, por ejemplo "Hacer un pedido". Mantener constante la relación color↔acción facilita el aprendizaje (consistencia, heurística 4 de Nielsen).
- **Visibilidad del estado del sistema (Nielsen 1).** Verde, ámbar y rojo quedan **reservados** para disponibilidad (Disponible / Por confirmar / Agotado), avisos y errores, siempre acompañados de ícono y texto. Al quitar el naranja decorativo, el ámbar de "Por confirmar" ya no se confunde con la decoración.
- **Estética y diseño minimalista (Nielsen 8).** Hay menos colores, menos cajas y más filetes. El color se usa solo cuando comunica algo.
- **Contraste y accesibilidad (WCAG 2.2 AA).** El texto principal en negro sobre blanco o en blanco sobre negro supera 15:1. Los azules se eligieron por encima de 4,5:1 en **ambos** modos, como muestra la tabla de la sección 2.
- **Orientación.** Cada entorno se reconoce por su tono de azul: Negocios en turquesa y Admin en azul lago. Lo indican el chip, la franja superior, el menú lateral y la banda de bienvenida.

### 1.4 Objetivos de la página
| Objetivo | Decisión visual |
|---|---|
| Encontrar un producto | El buscador y el botón "Buscar" en azul lago son lo más saliente de la portada |
| Confiar en la información | Los estados (frescura y disponibilidad) son los únicos elementos en verde, ámbar o rojo |
| Contactar al comercio | "Escribir por WhatsApp" conserva su verde reconocible (la marca de WhatsApp) |
| Pedir lo que no se encuentra | "Hacer un pedido" usa el botón **negro**: visible sin ser estridente |

---

## 2. Paleta (definida para ambos modos)
Cada color tiene **el mismo nombre en los dos modos** y un valor distinto en cada uno. Los componentes no necesitan reglas especiales para el modo oscuro. Están definidos en `app/globals.css`: modo claro en `@theme` y modo oscuro en `:root[data-tema="oscuro"]`.

| Token | Papel | Claro | Oscuro |
|---|---|---|---|
| `piedra-50` | Fondo de página | `#f7f8f9` | `#0a0c0e` |
| `white` | Superficie | `#ffffff` | `#121518` |
| `piedra-600` | Texto secundario | `#555c64` (6,7:1) | `#9ca3ab` (7,4:1) |
| `piedra-900` | Texto principal | `#111417` (18:1) | `#eff1f3` (16:1) |
| `lago-600` | Enlaces | `#115d94` (7,0:1) | `#79b3e0` (7,6:1) |
| `lago-700` | Botón primario | `#0c4c7c` (9,1:1 con texto blanco) | `#95c5ea` (con texto oscuro) |
| `cielo-600` | Realces, entorno Negocios | `#0e7689` (5,3:1) | `#62c0d2` |
| `piedra-950` | Botón "acción fuerte" | `#07080a` (negro) | `#fafbfc` (blanco) |
| `tinta` | Cabecera, pie y barra inferior (pizarra azulada, no negro puro: menos fatiga) | `#1b222b` | `#1b222b` |
| `exito` / `aviso` / `error` | Solo estados | verde / ámbar / rojo | versiones claras |

**Reglas de uso**
1. **Un solo color de acción.** Todo lo pulsable es azul lago, salvo la acción fuerte en negro, WhatsApp en verde y lo destructivo en rojo.
2. **Los colores de estado no decoran.** Verde, ámbar y rojo solo aparecen en estados, siempre con ícono y texto.
3. **La tinta enmarca.** Cabecera, pie y barra inferior van en `tinta` y separan el marco del contenido. Las bandas destacadas, como el CTA de pedidos, también pueden usarla.
4. **`cielo` es un tinte, no una acción.** Sirve para fondos suaves, insignias de "pedido" y el entorno Negocios.
5. **Las zonas sobre foto o sobre banda de color** usan `.tema-original` para conservar el texto blanco en ambos modos.

---

## 3. Tipografía
| Uso | Familia | Por qué |
|---|---|---|
| Títulos (display, h1–h3) | **Bricolage Grotesque** | Sans moderna con carácter. Da identidad sin el tono clásico de una serif. Sus ejes de óptica y ancho funcionan bien en tamaños grandes |
| Texto e interfaz | **Inter** | Legible en tamaños pequeños, con números tabulares para los precios |

Se respeta el máximo de dos familias. Los interlineados son de 1,55 en el cuerpo y de alrededor de 1,1 en los títulos. El tracking negativo es leve (−0,025 em en display), porque Bricolage ya es compacta.

---

## 4. Aplicación
- **Portada:**
  - foto del lago con un degradado azul noche;
  - "antes de salir" en `cielo-300`;
  - buscador blanco con el botón azul.
- **CTA "¿No encuentras lo que necesitas?":** banda **negra** con el patrón andino y un botón blanco.
- **Banda "Abre tu comercio":** tinte `cielo-50`.
- **Paneles:**
  - Negocios: chip, franja y menú en `cielo` (turquesa), con una banda de bienvenida de turquesa a azul lago;
  - Admin: en `lago`, con una banda de azul lago a azul noche.
- **Logo:** pin blanco sobre azul lago con el trazo en turquesa.
- **Favoritos:** el corazón pasa a azul lago, porque es una acción del usuario y no un estado.

## 5. Verificación
- No queda ningún uso de `adobe-*` en el código (`grep`).
- Las capturas en claro y oscuro (inicio, comercio, buscar, Negocios, Admin y móvil a 390 px) no muestran naranja ni ladrillo.
- No hay desborde horizontal.
