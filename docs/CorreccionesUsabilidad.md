# Correcciones de usabilidad: ronda 1

Revisión de la app en funcionamiento, con los problemas que se detectaron al usarla. Cada problema se analiza con el principio de IHC o UI/UX que rompía, su causa, la solución y los archivos afectados. Se corrigieron los problemas reportados y luego se buscaron **casos similares** en el resto de la app, para que la solución sea integral y no un parche.

Decisiones de diseño tomadas en esta ronda:
- **Tema:** un solo control, en la cabecera.
- **"Cómo llegar":** una sola instancia por vista. La única excepción es la barra fija de móvil.

---

## 1. Problemas reportados

### 1.1 Contraste en "Disponible en comercios abiertos ahora" (inicio)
| | |
|---|---|
| **Principio** | Contraste y legibilidad (WCAG 1.4.3, AA 4,5:1). Visibilidad. |
| **Causa** | Al pasar al estilo de líneas, las tarjetas de producto perdieron su fondo. Sobre la banda azul noche (`lago-900`), el texto oscuro (`piedra-900`) quedaba casi invisible. |
| **Solución** | En un carrusel sobre fondo oscuro (`Carrusel oscuro`), cada tarjeta recupera **su propia superficie**: fondo blanco, radio y sombra. En modo oscuro, la superficie toma el gris oscuro del tema (`tema-reaplicar`) y el texto claro. Hay contraste AA en ambos modos. |
| **Archivos** | `components/ui/carrusel.tsx` |

### 1.2 No se podía deshacer una búsqueda (buscar "chompa" → volver a todos)
| | |
|---|---|
| **Principio** | Control y libertad del usuario (Nielsen 3): toda acción debe poder deshacerse. |
| **Causa** | El término buscado no aparecía entre los filtros aplicados. "Limpiar filtros" conservaba el término. La × del buscador solo borraba el texto del campo y no los resultados. |
| **Solución** | El término aparece como **chip quitable** («chompa» ×) junto a los demás filtros. El enlace dice "Ver todos los productos" o "Limpiar todo" y realmente lo hace. La × del buscador en `/buscar` y un segundo Escape **deshacen la búsqueda**. El estado vacío ofrece "Ver todos los productos". |
| **Archivos** | `app/(sitio)/buscar/page.tsx`, `components/busqueda/buscador.tsx` |

### 1.3 "Pedidos" sin migas de pan
| | |
|---|---|
| **Principio** | Orientación: "¿dónde estoy?". Consistencia con Buscar y Comercios, que sí las tenían. |
| **Causa** | Omisión: la página empezaba directamente con la banda. |
| **Solución** | Migas Inicio › Pedidos, igual que en las otras secciones del mismo nivel. |
| **Archivos** | `app/(sitio)/pedidos/page.tsx` |

### 1.4 Botón "Volver" en la misma línea que las migas
| | |
|---|---|
| **Principio** | Jerarquía visual y escaneo (ley de proximidad). Primero se lee dónde estoy y luego de dónde vengo. |
| **Causa** | "Volver" y las migas compartían una fila y competían entre sí. |
| **Solución** | `MigasDePan` pasa a dos filas: primero las migas y debajo "Volver". El cambio está en el componente, así que se aplica a **todas** las páginas que lo usan. |
| **Archivos** | `components/ui/varios.tsx` |

### 1.5 Modal "Hacer un pedido": el error quedaba fuera de la vista
| | |
|---|---|
| **Principio** | Retroalimentación (Nielsen 1), prevención de errores y ayuda para recuperarse de ellos (Nielsen 5 y 9). |
| **Causa** | El campo con error se resaltaba, pero arriba del modal. Quien pulsaba "Publicar pedido" abajo no veía nada y no sabía por qué no se publicaba. |
| **Solución** | Nuevo componente **`ErroresFormulario`**, que va junto al botón de envío. Hace tres cosas: (1) **valida antes de enviar** los campos obligatorios; (2) **lleva el foco y la vista** al primer campo con problema, incluso dentro de un modal desplazable; (3) muestra un **resumen junto al botón**, "Falta completar: Producto que necesitas", con enlaces a cada campo. Además, debajo de cada campo aparece el mensaje "Este dato es obligatorio." (no solo el color rojo). Después de una respuesta con error del servidor también se enfoca el primer error. |
| **Archivos** | `components/formularios/errores-formulario.tsx` (nuevo), `app/globals.css` |
| **Alcance** | Se aplicó a **todos** los formularios: pedido, ingresar, registro, perfil, producto, comercio, respuesta a pedido, categorías y zonas. |

### 1.6 "Cómo llegar" repetido en la ficha del comercio
| | |
|---|---|
| **Principio** | Economía visual / "única fuente de verdad visual". Estética minimalista (Nielsen 8). |
| **Causa** | El botón aparecía en la barra de acciones del encabezado y otra vez junto al mapa. |
| **Solución** | Queda **uno solo, sobre el mapa**. Es un botón primario flotante con sombra, porque ahí es donde se busca la ubicación. Se quitó el de la barra de acciones. |
| **Excepción** | En la barra fija de **móvil** se mantiene. En móvil el mapa queda lejos y la acción principal debe estar al alcance del pulgar (decisión del usuario). |
| **Archivos** | `app/(sitio)/comercios/[slug]/page.tsx`, `components/tienda/mapa-tienda.tsx` |

### 1.7 Buscador del catálogo desalineado
| | |
|---|---|
| **Principio** | Alineación y rejilla (Gestalt: continuidad). Consistencia de tamaños. |
| **Causa** | El título, el buscador y los filtros compartían una fila con `flex-wrap`. Al envolver, cada pieza quedaba a una altura distinta. |
| **Solución** | El título va en su propia fila. Debajo hay una **barra de herramientas entre filetes**: buscar a la izquierda y los filtros de disponibilidad a la derecha, **todos de 40 px de alto** y centrados en el mismo eje. En móvil se apilan a todo el ancho. |
| **Archivos** | `app/(sitio)/comercios/[slug]/page.tsx` |

### 1.8 El "?" de "Por confirmar" no funcionaba
| | |
|---|---|
| **Principio** | Affordance y significantes (Norman): un **significante falso** promete una acción que no existe. |
| **Causa** | La insignia usaba el ícono `CircleHelp` ("?"), que parece un botón, pero solo tenía un `title`. Eso no funciona en táctil ni con teclado. |
| **Solución** | (1) En las insignias, el ícono pasa a `CircleDashed` (círculo punteado: "pendiente"), que no promete una acción. (2) Donde explicar sí aporta (detalle de pedido y comparador) hay un **toggletip real**: un botón "?" con `aria-expanded` que abre la explicación y se cierra con Escape, con un clic fuera o al pulsarlo de nuevo. La ficha de producto ya mostraba la explicación como texto visible. |
| **Archivos** | `components/producto/insignia-disponibilidad.tsx`, `components/producto/ayuda-disponibilidad.tsx` (nuevo), `components/solicitud/detalle-pedido.tsx`, `app/(sitio)/comparar/page.tsx` |

### 1.9 Selector de tema repetido en cuatro lugares
| | |
|---|---|
| **Principio** | Economía visual y consistencia: un control, un lugar. |
| **Causa** | Estaba en la cabecera, en el menú de perfil, en el pie de página y en el riel del panel. |
| **Solución** | Queda **solo el botón sol/luna de la cabecera**, ahora visible también en móvil. Mientras el usuario no elija, se sigue el tema del sistema. Se eliminó el componente `SelectorTema`, que ya no se usa. |
| **Archivos** | `components/ui/tema.tsx`, `components/navegacion/{encabezado,encabezado-panel,pie-pagina,menu-usuario,menu-panel}.tsx`, `components/panel/riel-panel.tsx` |

### 1.10 Botón "Índice" del inicio visible en computadora
| | |
|---|---|
| **Principio** | Diseño adaptativo y economía visual: en escritorio, el botón "Índice" repetía una función que ya existe al pasar el cursor. |
| **Solución** | Se quita **solo el botón** "Índice" en escritorio. La función se mantiene: el índice aparece al **pasar el cursor** sobre "Volver arriba" (y sobre el propio panel, con un retardo de cierre de 220 ms) o al **llegar con el teclado** (Tab). Se cierra con Escape, al salir el cursor o al salir el foco. En celular, donde no hay hover, el botón "Índice" se queda. |
| **Corrección** | La primera versión ocultó también el panel en escritorio y con eso se perdía la función. Corregido. |
| **Archivos** | `components/ui/progreso-lectura.tsx` |

### 1.11 Ficha de producto: foto completa y fija (patrón Mercari)
| | |
|---|---|
| **Principio** | Reconocimiento antes que recuerdo (Nielsen 6): la foto, que es lo que se evalúa, queda siempre a la vista mientras se leen el precio, la disponibilidad y el comercio. Una sola fuente de verdad visual. |
| **Causa** | La foto se recortaba (`object-cover`) y, al bajar, desaparecía. Lo fijo era la caja de compra. Además, Características y Ubicación estaban **duplicadas**, una copia para escritorio y otra para móvil. |
| **Solución** | En escritorio, la galería (7 columnas) es `sticky` y solo se desplaza la columna de información (5 columnas): compra → "Lo vende" → características → ubicación. Al terminar la información termina la fila y la foto **se suelta sola**. La página sigue con "Más de [comercio]" y "En otros comercios", sin JavaScript. La foto se ve **completa** (`object-contain`, sin zoom al pasar el cursor) en un marco 4:3 con un tope de alto de pantalla, así que entra entera al cargar. Características y Ubicación quedan en **una sola copia**. En móvil el orden es foto → compra → comercio → características → ubicación, con la barra fija de WhatsApp. |
| **Archivos** | `app/(sitio)/producto/[id]/page.tsx`, `components/producto/galeria-producto.tsx` |

### 1.12 Ficha de producto: comercio y ubicación separados por Características
| | |
|---|---|
| **Principio** | Proximidad (Gestalt): lo que trata del mismo tema va junto. "Lo vende" y "Ubicación del comercio" hablan del comercio; Características habla del producto. |
| **Solución** | Nuevo orden de la columna de información: compra → **Características** → "Lo vende" → Ubicación (mapa con "Cómo llegar"). Lo que describe al producto queda junto a su precio, y quién lo vende y dónde está quedan juntos. El orden es el mismo en móvil. |
| **Archivos** | `app/(sitio)/producto/[id]/page.tsx` |

### 1.13 Botón "Seguir" en "Lo vende" y términos "Guardados" / "Mis comercios"
| | |
|---|---|
| **Principio** | Coincidencia con el mundo real (Nielsen 2) y consistencia. "Mis comercios" se podía leer como "los comercios que tengo", sobre todo para un comerciante, y se confundía con "Guardados": los dos usaban el mismo verbo ("guardar") y un ícono parecido (♡ y marcador). |
| **Solución** | Se nombra el **objeto** y la **acción**, y cada concepto tiene su verbo y su ícono. **Guardar** es para productos (marcador): la sección pasa a llamarse **"Productos guardados"**. **Seguir** es para comercios (persona con +/✓): **"Comercios que sigo"**, con los botones "Seguir" / "Siguiendo" y los avisos "Ahora sigues a…" / "Dejaste de seguir a…". El panel de Negocios ya hablaba de "seguidores", así que ahora el comprador y el comerciante usan la misma palabra. Cada sección explica en una línea qué contiene y remite a la otra. En la tarjeta "Lo vende" de la ficha, el corazón solo-ícono pasa a ser el botón con texto **"Seguir"**. |
| **Archivos** | `components/tienda/boton-mis-tiendas.tsx`, `components/producto/boton-guardar.tsx`, `app/(sitio)/cuenta/nav-cuenta.tsx`, `app/(sitio)/cuenta/comercios/page.tsx`, `app/(sitio)/cuenta/guardados/page.tsx`, `components/navegacion/menu-usuario.tsx`, `components/notificaciones/icono-notificacion.tsx`, `app/negocios/page.tsx`, `app/(sitio)/producto/[id]/page.tsx` |
| **Nota** | La ruta `/cuenta/comercios` no cambia, así que los enlaces que ya existen siguen funcionando. |

### 1.14 Cabecera y pie: negro menos fatigante
| | |
|---|---|
| **Principio** | Legibilidad y confort visual. El blanco sobre negro puro (≈20:1) produce halo y fatiga, sobre todo con texto pequeño. Un contraste muy alto no siempre es mejor. |
| **Solución** | `tinta` pasa de `#050607` a **`#1b222b`**, una pizarra con un matiz del azul del lago. El texto se suaviza a `#e6e9ed`, con un contraste de ≈13:1 que sigue muy por encima de AA. Dentro de la zona, los fondos internos (buscador, hover, chips) se **elevan** un paso por encima de la tinta en vez de hundirse, y el borde sube a 12 % para que se siga viendo. Afecta a la cabecera, al pie, a la barra inferior de móvil, a la cabecera de los paneles y a la banda del inicio que usa `bg-tinta`. |
| **Archivos** | `app/globals.css`, `docs/IdentidadVisual.md` |

---

## 2. Problemas similares encontrados en la revisión

| Problema | Principio | Solución | Archivos |
|---|---|---|---|
| Los buscadores de **Comercios** y **Pedidos** dependían de la × nativa del navegador, poco visible y distinta según el navegador y el tema. | Control y libertad; consistencia | Botón × propio que borra y **restablece la lista**, igual que en Buscar. | `components/tienda/filtros-comercios.tsx`, `components/solicitud/filtros-pedidos.tsx` |
| Las páginas de **Mi cuenta** no tenían migas. | Orientación; consistencia | Migas Inicio › Mi cuenta › sección, calculadas a partir de la ruta. | `app/(sitio)/cuenta/nav-cuenta.tsx`, `app/(sitio)/cuenta/layout.tsx` |
| Los **formularios** del panel, de la cuenta y de la autenticación tenían el mismo problema de errores fuera de la vista que el modal. | Retroalimentación; recuperación de errores | Se aplicó `ErroresFormulario` en todos (ver 1.5). | 7 formularios |
| El "?" se usaba como ícono de "Por confirmar" en el **resumen de Negocios** y en el **control de stock**. | Significante falso; consistencia | El mismo ícono `CircleDashed` en toda la app. | `app/negocios/page.tsx`, `components/negocios/control-stock.tsx` |
| En **zonas (admin)**, el ícono "sin coordenadas" solo se explicaba con `title`. | Accesibilidad (no depender del hover) | El ícono pasa a decorativo, porque el texto visible "sin coordenadas" ya lo dice. | `app/admin/taxonomia/zonas/page.tsx` |
| Con el botón de tema visible en móvil, la **cabecera del panel se desbordaba** 20 px a 390 px. | Diseño adaptativo | Por debajo de 420 px se muestra el logo sin la palabra "CercaPuno". El chip del entorno ("Negocios" o "Admin") sigue orientando. | `components/navegacion/encabezado-panel.tsx` |
| Se revisó la **ficha de producto** en busca de repeticiones. | Economía visual | Sin cambios: WhatsApp y Guardar se muestran una sola vez por tamaño de pantalla (escritorio o barra fija en móvil) y "Cómo llegar" aparece solo en el mapa. | — |
| Se revisaron las demás **bandas oscuras**: portada, cabecera de Comercios y Pedidos, banda de pedido. | Contraste | Sin cambios: contienen texto claro y botones con superficie propia. Solo el carrusel tenía tarjetas sin superficie. | — |

## 3. Reglas que quedan para el futuro
1. **Toda acción de filtrar o buscar se deshace con un clic**: chip ×, "Ver todos" o "Limpiar todo".
2. **Un elemento, un lugar.** Si se repite, que sea por un cambio de tamaño de pantalla (escritorio frente a barra fija de móvil) y nunca en la misma vista.
3. **Los errores se muestran donde está la mirada**: junto al botón de envío, con foco en el campo y un mensaje de texto, no solo color.
4. **Un ícono "?" siempre es un botón** que explica algo. Los estados usan íconos que no sugieren una acción.
5. **Un contenido sobre una banda de color lleva su propia superficie** si su texto es oscuro.
6. **Las migas van en todas las páginas de segundo nivel o más**, y "Volver" va debajo de ellas.

## 4. Verificación
- `npx tsc --noEmit` y `npx eslint app components lib proxy.ts` sin errores. `npm run build` correcto.
- Pruebas automáticas con Playwright sobre el build de producción:

| Prueba | Resultado |
|---|---|
| `/buscar?q=chompa` → quitar el chip «chompa» | Lleva a `/buscar` y muestra "Todos los productos" |
| × del buscador en resultados | Lleva a `/buscar` sin término |
| Migas en `/pedidos` y `/cuenta/guardados` | "Inicio › Pedidos" y "Inicio › Mi cuenta › Productos guardados" |
| Ficha del comercio (escritorio) | 1 solo "Cómo llegar" visible |
| Modal de pedido enviado vacío | Foco en "Producto que necesitas" y resumen "Falta completar: Producto que necesitas" |
| Ingresar enviado vacío | Mensaje bajo cada campo y resumen junto al botón |
| Toggletip "Por confirmar" | `aria-expanded` pasa a true y vuelve a false con Escape |
| Controles de tema visibles | 1, en escritorio y en móvil |
| "Índice" | Botón oculto a 1440 px; el índice se abre al pasar el cursor sobre "Volver arriba" y al llegar con Tab, y se cierra al salir. A 390 px el botón está visible y abre el índice al tocarlo |
| Ficha de producto (1440×900) | La foto entra entera al cargar (bottom 762 < 900, `object-fit: contain`). Tras 600 px de scroll, la foto sigue en top 88 (fija) y el título pasa de 252 a −348. Al llegar a los productos relacionados, la foto ya subió (se soltó). 1 sola copia de Características y del mapa. Igual en modo oscuro |
| Desborde a 390 px | Ninguno en inicio, buscar, comercio, pedidos y panel de Negocios |

- Capturas revisadas: la banda "abiertos" en modo claro y oscuro, la barra del catálogo, el mapa con "Cómo llegar", el modal con error, el toggletip y el panel en móvil.
