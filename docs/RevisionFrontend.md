# CercaPuno: revisión del frontend (UI/UX, navegación y componentes)

Este documento complementa `RevisionFuncional.md` y describe **cómo se presenta** la plataforma: arquitectura de la información, navegación, sistema visual, patrones de interacción y componentes de interfaz. Cada tema está ordenado por **jerarquía**, del nivel que más afecta la experiencia al de detalle, y cada decisión se justifica con los objetivos de la plataforma (O1–O6, ver `RevisionFuncional.md` §1.3) y con los principios de IHC aplicados en el curso.

**Estado:** versión desplegada en https://cercapuno.vercel.app (20/12/2026). Next.js 16, React 19 y Tailwind CSS 4.

---

## 0. Restricciones de contexto que guían todo el diseño

Antes de cualquier decisión visual, el contexto de uso define lo que la interfaz debe soportar:

| Contexto | Consecuencia de diseño |
|---|---|
| Uso mayoritario **en el celular**, a menudo en la calle o antes de salir | *Mobile-first*: diseño probado a 375 px; acciones al alcance del pulgar; barra inferior |
| Datos móviles limitados | Imágenes optimizadas (`next/image`, WEBP), paginación de 24 y fotos comprimidas en el navegador antes de subirlas |
| Usuarios con **poca experiencia digital**, sobre todo comerciantes | Vocabulario cotidiano, una acción principal por pantalla y textos de ayuda junto a cada campo |
| WhatsApp como canal habitual | El contacto se resuelve **fuera** de la plataforma; no hay chat interno |
| Luz solar intensa del altiplano | Contraste alto (texto principal ≥ 15:1) y modo oscuro opcional |
| La foto del producto es la protagonista | Interfaz sobria: el color se usa solo cuando comunica algo |

---

## 1. Jerarquía del frontend

```mermaid
graph TD
  A["1 · Arquitectura de la información"] --> B["2 · Sistemas de navegación"]
  B --> C["3 · Identidad y sistema visual"]
  C --> D["4 · Patrones de interacción"]
  D --> E["5 · Componentes de interfaz"]
  E --> F["6 · Accesibilidad"]
  F --> G["7 · Rendimiento percibido"]
```

| Nivel | Tema | Por qué en este orden |
|:-:|---|---|
| 1 | Arquitectura de la información | Si el usuario no entiende *dónde está* ni *dónde encontrar algo*, ningún componente bonito lo salva |
| 2 | Navegación | Materializa la arquitectura: es como se recorre |
| 3 | Sistema visual | Da significado consistente (qué se pulsa, qué es un estado) |
| 4 | Patrones de interacción | Cómo responde la interfaz a cada acción |
| 5 | Componentes | Las piezas que implementan los niveles anteriores |
| 6 | Accesibilidad | Atraviesa todos los niveles; se verifica al final |
| 7 | Rendimiento percibido | Sensación de rapidez en redes lentas |

---

## 2. Nivel 1 · Arquitectura de la información

### 2.1 Organización por entornos (sistema de organización por audiencia)

| Entorno | Ruta | Audiencia | Color de orientación |
|---|---|---|---|
| Sitio | `/` | Visitante y comprador | Azul lago |
| CercaPuno Negocios | `/negocios` | Comerciante | Turquesa (`cielo`) |
| CercaPuno Admin | `/admin` | Administrador | Azul lago con chip «Admin» |

**Justificación.** Las tareas de cada audiencia casi no se cruzan: el comprador busca, el comerciante mantiene y el administrador modera. Separarlas reduce la carga cognitiva (ley de Hick) y evita que el comprador vea opciones que no le corresponden. Como una misma persona puede ser comprador y comerciante, la separación se hace por **perfil** y no por cuenta (ver §3.4).

### 2.2 Sitio del comprador: tres colecciones al mismo nivel

```
Inicio
├── Buscar (productos) ─── Ficha de producto ─── Comparar
├── Comercios ─────────── Página del comercio (/comercios/[slug], /c/[slug])
├── Pedidos ───────────── Detalle del pedido · Hacer un pedido (modal)
└── Mi cuenta
    ├── Guardados · Comercios que sigo · Mis pedidos · Notificaciones
    └── Cuenta y ajustes
Pie: Cómo funciona · Ayuda · Términos · Privacidad · Créditos
```

**Justificación.** Las tres colecciones responden a las tres preguntas del comprador: *¿qué hay?* (Buscar), *¿quién lo vende?* (Comercios) y *¿y si no está?* (Pedidos). Se nombran como **colecciones** (sustantivos) y no como acciones: antes la pestaña se llamaba «Pedir» y mezclaba el formulario con la lista, lo que confundía la tarea. Ahora la acción («Hacer un pedido») es un acceso directo que se abre encima de la lista.

### 2.3 Paneles: navegación agrupada por tarea

| Negocios | Admin |
|---|---|
| **Inicio:** Resumen, Estadísticas | **Atender:** Resumen, Reportes |
| **Catálogo:** Mis productos, Ofertas | **Personas y contenido:** Usuarios, Comercios, Contenido |
| **Compradores:** Pedidos, Mis respuestas, Valoraciones | **Sistema:** Taxonomía, Bitácora |
| **Comercio:** Mi comercio, Compartir | |

**Justificación.** Agrupar por **objeto de trabajo** (catálogo, compradores, comercio) y no por tipo de pantalla permite que el comerciante encuentre la función por lo que quiere hacer. Cada ítem lleva una **descripción de una línea** («Publica y actualiza el stock») porque los comerciantes con poca experiencia digital no siempre deducen la función por el nombre.

### 2.4 Vocabulario controlado

| Término elegido | Se evitó | Razón |
|---|---|---|
| **Comercio** | Tienda | En Puno "tienda" evoca la bodega; "comercio" incluye talleres, farmacias y servicios |
| **Pedido** | Solicitud, Pedir | Un solo término en toda la interfaz (antes convivían tres) |
| **Guardar** (producto) / **Seguir** (comercio) | Favoritos para ambos | Cada objeto tiene su verbo: se distingue qué se guarda y qué avisa |
| **Disponible según el comercio** | En stock | No se promete stock real: se dice quién lo afirma (O2) |
| **Cuenta y ajustes** | Mi perfil | "Perfil" ya significa *perfil de comprador / de Negocios* |
| **Notificaciones** | Avisos | Un término por concepto: "aviso" queda para el aviso del comercio |

La taxonomía (categorías de 2 niveles y zonas de Puno) es un vocabulario controlado administrado desde Admin; los elementos en uso se **fusionan** y no se borran.

### 2.5 Etiquetado de ámbito en «Cuenta y ajustes»

Las secciones se ordenan por ámbito: **Tu cuenta** (compartido entre perfiles) → **Este perfil** → **Perfiles** → **Privacidad** → **Cerrar sesión**. Una etiqueta indica el ámbito de cada sección.

**Justificación.** La duda principal del usuario con dos perfiles es "¿esto cambia en los dos?". Ordenar de lo general a lo específico, y dejar lo irreversible al final, responde esa pregunta antes de que se haga.

---

## 3. Nivel 2 · Sistemas de navegación

### 3.1 Navegación global del sitio

| Elemento | Escritorio | Móvil | Justificación |
|---|---|---|---|
| Encabezado | Logo, buscador central, Buscar · Comercios · Pedidos, campana y menú de cuenta | Logo y campana; el buscador ocupa su propia fila | Buscar es la tarea principal: siempre a un toque |
| **Barra inferior** | — | Buscar · Comercios · Pedidos · Cuenta con ícono + texto | Ley de Fitts: los destinos frecuentes quedan al alcance del pulgar. Con texto, porque los íconos solos son ambiguos |
| Encabezado fijo | La altura se publica como `--alto-cabecera` | Igual | Los elementos fijos (filtros) se colocan justo debajo, sin saltos |
| Pie de página | Explorar, Para comercios, Ayuda | Igual | Navegación suplementaria; lo poco usado no ocupa el encabezado |

### 3.2 Navegación de los paneles

| Elemento | Detalle | Justificación |
|---|---|---|
| Riel lateral (escritorio) | Grupos con título, ícono + nombre + descripción e insignias de pendientes | El comerciante ve a la vez dónde está y qué requiere atención |
| Menú en hoja (móvil) | El mismo riel en una hoja deslizable | Consistencia entre tamaños |
| Franja superior y chip «Negocios» / «Admin» | Color del entorno | Orientación: "estoy en el panel, no en el sitio" |
| Selector de comercio | Si la cuenta tiene más de uno | Cambiar de sucursal sin salir de la sección |
| Pie del riel | «Cambiar a perfil de comprador», «Centro de ayuda» del panel | La ayuda **no saca del entorno** (antes llevaba al sitio del comprador) |

### 3.3 Navegación local y contextual

| Elemento | Dónde | Justificación |
|---|---|---|
| Migas de pan | Ficha de producto, comercio, pedido y paneles | Ubicación y salida rápida al nivel superior |
| Pestañas de «Mi cuenta» | Guardados · Sigo · Mis pedidos · Notificaciones · Cuenta y ajustes | Lo frecuente primero; ajustes al final |
| Índice de «Cuenta y ajustes» | Fijo en escritorio, horizontal en móvil | Página larga con 6 secciones: saltar directo |
| Navegación por secciones del comercio | Catálogo · Horario · Ubicación · Reseñas | Página extensa, recorrido rápido |
| Enlaces entre módulos | Estado vacío → Hacer un pedido; Resumen → lista filtrada; notificación → detalle | Cada pantalla ofrece la **siguiente acción lógica** |

### 3.4 Cambio de perfil (comprador ⇄ Negocios)

| Momento | Elemento | Justificación |
|---|---|---|
| Antes | «Tus perfiles» en el menú de cuenta: perfil activo marcado y el otro como opción | Modelo mental conocido (TikTok, Instagram): una cuenta con varios perfiles |
| Durante | Pantalla de transición a pantalla completa ("Cambiando a tu perfil de comprador"), de 650 ms; se omite con *reduced motion* | El cambio de contexto **se ve**: no es una navegación cualquiera (heurística 1) |
| Después | Aviso de llegada durante 8 s y **banda persistente** en el perfil de comprador con «Volver a Negocios» | Saber en todo momento en qué perfil se está y cómo volver (heurística 3) |

### 3.5 Estado de la navegación en la URL

Filtros, orden, vista, página, pestañas y comparación viven en la URL.

**Justificación.** "Atrás" y "Adelante" funcionan como se espera, el enlace se comparte por WhatsApp con el mismo resultado y recargar no pierde el trabajo (O1 + heurística 3).

---

## 4. Nivel 3 · Identidad y sistema visual («Titicaca»)

### 4.1 Principio rector

> **Blanco y negro como base; los azules del lago como identidad. El color solo aparece cuando comunica algo.**

**Justificación.** En un catálogo, las fotos de los productos ya aportan color. Una interfaz colorida compite con ellas y diluye el significado del color (heurística 8, diseño minimalista).

### 4.2 Paleta con roles fijos

| Token | Rol (único) | Ejemplo | Justificación |
|---|---|---|---|
| `lago` (`#1c71ad`; botón `lago-700`) | **Único color de acción**: botones primarios, enlaces y foco | «Buscar», «Guardar cambios» | Affordance (Norman): un solo azul significa "esto se pulsa" |
| `piedra-950` (negro) | Acción fuerte secundaria («acento») | «Hacer un pedido» | Destaca sin competir con la acción principal |
| `cielo` (turquesa) | Tintes, realces y entorno Negocios | Franja y chip de Negocios | Orientación por entorno |
| `tinta` (`#1b222b`) | Cabecera, pie y barra inferior en ambos modos | Encabezado | Marco estable que no cambia con el tema |
| `piedra` (grises) | Fondos, bordes y texto | Tarjetas | Neutro para que destaque el contenido |
| `exito` · `aviso` · `error` | **Reservados para estados**, siempre con ícono + texto | Disponible · Por confirmar · Agotado | Si se usaran como decoración, perderían su significado (heurística 1) |
| `whatsapp` (`#157a45`) | Solo el botón de contacto | «Escribir por WhatsApp» | Reconocimiento inmediato del canal |

**Modo oscuro.** Los mismos nombres de token con un segundo juego de valores. Se aplica antes de pintar (script en `<head>`) para evitar el destello blanco.

### 4.3 Tipografía

| Uso | Familia | Escala | Justificación |
|---|---|---|---|
| Títulos | **Bricolage Grotesque** | `display`, `titulo` y `seccion` con `clamp()` | Carácter propio y moderno, distinto de una app genérica |
| Interfaz y lectura | **Inter** | Base de 15–16 px; `meta` de 12 px en versalitas | Diseñada para pantalla y muy legible en tamaños pequeños |

Máximo dos familias. Los tamaños fluidos (`clamp`) evitan saltos entre móvil y escritorio.

### 4.4 Forma, espacio y elevación

- Radio de tarjeta de 16 px; botones con 44 px de alto como mínimo.
- **Menos cajas, más filetes:** las listas internas se separan con un borde superior y no con tarjetas anidadas, para reducir el ruido visual.
- Dos sombras: `tarjeta` (reposo) y `elevada` (al pasar el cursor), para la jerarquía de profundidad.

### 4.5 Marca

El logo es la **silueta del departamento de Puno con el lago Titicaca** en azul (`IconoMarca`, SVG en línea, y `app/icon.svg` como ícono de la pestaña).

**Justificación.** Comunica el alcance geográfico (comercios de Puno) mejor que un pin genérico. El relleno claro con contorno oscuro se lee sobre la cabecera oscura y sobre fondos claros, y el SVG se simplificó para verse nítido desde 16 px.

---

## 5. Nivel 4 · Patrones de interacción

### 5.1 Búsqueda y filtrado

| Patrón | Detalle | Justificación |
|---|---|---|
| Combobox con sugerencias | Productos, comercios y categorías; búsquedas recientes; flechas y Enter | Reconocer antes que recordar (heurística 6) |
| Filtros en panel lateral o en hoja | Panel lateral fijo en escritorio; hoja inferior en móvil con «Ver resultados» | El mismo panel en ambos tamaños; en móvil no tapa la lista mientras se recorre |
| **Filtros fijos al desplazarse** | Columna con su propio scroll y encabezado «Filtros (N) · Limpiar» | Ajustar sin perder la posición en la lista (inspirado en Mercari) |
| Chips de filtros aplicados | Cada filtro se quita con un toque, incluido el término | Control y libertad (heurística 3) |
| Grupos plegables | Categoría, zona, distancia y precio | Ley de Hick: mostrar primero lo más usado |

### 5.2 Retroalimentación inmediata (interfaz optimista)

| Acción | Respuesta | Justificación |
|---|---|---|
| Cambiar el stock | Cambia al instante (`useOptimistic`) y muestra un toast con **Deshacer** | O5: segundos por producto. Deshacer en lugar de confirmar evita fricción en una acción reversible |
| Guardar o seguir | Cambio inmediato con deshacer | Lo mismo |
| Formularios | Botón «Guardando…» deshabilitado y mensaje de resultado en `aria-live` | Visibilidad del estado; evita el doble envío |
| Interruptores de notificaciones | Se guardan solos | No hace falta un botón «Guardar» para una preferencia binaria |

### 5.3 Prevención y recuperación de errores

| Situación | Patrón | Justificación |
|---|---|---|
| Eliminar un producto | Diálogo que **sugiere marcar «Agotado»** | Ofrece la alternativa reversible (heurística 5) |
| Eliminar la cuenta | Contraseña + escribir ELIMINAR; avisa qué comercios se borran | Fricción proporcional a la gravedad |
| Errores de formulario | Por campo, en lenguaje claro, con `aria-invalid` | Saber qué corregir y dónde (heurística 9) |
| Contenido moderado | Aviso con el motivo y enlace a la ayuda del panel | Entender qué pasó y cómo resolverlo |
| Contacto por WhatsApp | Vista previa editable del mensaje | Evita enviar algo que no se quería |
| 0 resultados | Estado vacío con salida: hacer un pedido o sumarse a uno parecido | El "no hay" nunca es un final (O3) |

### 5.4 Información de confianza siempre visible

- **Insignia de disponibilidad** con ícono, texto y color, y ayuda «?» que explica quién lo declara.
- **Marca de frescura** ("Actualizado hace X"), que cambia a aviso pasados 15 días.
- **Estado de apertura** ("Abierto · cierra a las 19:30").

**Justificación.** Son los tres datos que deciden si vale la pena salir de casa (O2). Se muestran en la tarjeta, sin tener que abrir la ficha.

### 5.5 Diálogos y superposiciones

| Patrón | Uso | Justificación |
|---|---|---|
| Modal con ruta interceptada | «Hacer un pedido» sobre la lista | Se mantiene el contexto; con recarga o enlace directo abre como página |
| Hoja inferior (móvil) | Filtros, menú del panel | Al alcance del pulgar |
| Diálogo de confirmación | Solo para acciones destructivas | Si todo pide confirmación, la gente deja de leer |
| Toasts | Resultado + Deshacer | No bloquean |

### 5.6 Movimiento

Transiciones cortas de 150–300 ms (`animar-entrada`), revelado suave de secciones y pantalla de cambio de perfil. **Todo se desactiva con `prefers-reduced-motion`.**

**Justificación.** El movimiento solo **explica** (de dónde viene algo, que algo cambió); no decora.

---

## 6. Nivel 5 · Componentes de interfaz

Ordenados de base a compuestos. Todos viven en `components/` y se reutilizan en los tres entornos.

### 6.1 Primitivos (`components/ui`)

| Componente | Función | Decisión clave |
|---|---|---|
| `Boton` / `clasesBoton` | 6 variantes: primario, acento, secundario, fantasma, whatsapp, peligro; 4 tamaños | Las variantes codifican el **rol**, no el gusto: una sola primaria por pantalla. Tamaño `md` = 44 px |
| `Campo` | Etiqueta, ayuda, error y contador | `<label>` asociado y `aria-describedby` siempre |
| `Confirmar` | Diálogo de confirmación (Radix) | Foco atrapado y cierre con Esc |
| `HojaModal` | Hoja inferior o modal | Un solo patrón de superposición |
| `Tarjeta`, `TarjetaEnlace`, `SignificanteTarjeta` | Contenedores | Toda la tarjeta es clicable con un solo enlace (sin enlaces anidados) y un significante (flecha) indica que se pulsa |
| `EstadoVacio` | Ícono, mensaje y acción | Cada vacío ofrece una salida |
| `Esqueleto`, `RejillaEsqueleto` | Carga | Misma forma que el contenido final: sin saltos de diseño |
| `MigasDePan`, `Paginacion`, `TituloSeccion` | Navegación | Consistencia de ubicación |
| `Tiempo` | Fecha relativa ("hace 3 días") con fecha exacta en `title` | Lectura rápida y precisión a demanda |
| `Carrusel`, `Revelar`, `ProgresoLectura` | Presentación | Carrusel navegable con teclado |
| `AvisoUrl` | Mensajes que llegan por parámetro (`?ok=`) | Retroalimentación tras redirigir |
| `BotonTema` | Claro / oscuro / sistema | Preferencia del usuario sin destello |
| `IconoMarca`, `IconoCategoria` | Identidad e íconos de rubro | Íconos de Lucide, coherentes en grosor |

### 6.2 Componentes de dominio

| Grupo | Componentes | Decisión clave |
|---|---|---|
| Producto | `TarjetaProducto`, `RejillaProductos`, `InsigniaDisponibilidad`, `MarcaFrescura`, `PrecioProducto`, `InsigniaOferta`, `GaleriaProducto`, `BotonGuardar`, `BotonWhatsApp`, `AyudaDisponibilidad` | La tarjeta lleva lo necesario para decidir: foto, precio, disponibilidad, frescura y comercio con estado de apertura |
| Comercio | `TarjetaTienda`, `PortadaComercio`, `LogoComercio`, `EstadoApertura`, `HorarioSemanal`, `MapaTienda`, `MapaComercios`, `FiltrosComercios`, `NavSecciones`, `CompartirComercio`, `InterruptorAviso` | Sin logo se muestra la inicial sobre el color del rubro, así ninguna tarjeta queda vacía |
| Pedidos | `TarjetaSolicitud`, `InsigniaEstadoSolicitud`, `FormularioSolicitud`, `FormularioRespuesta`, `ResumenPublico`, `RespuestasAutor`, `BotonInteres`, `BotonNoTenia`, `FiltrosPedidos` | El resumen público y el detalle privado tienen componentes distintos: la privacidad se ve en la estructura |
| Búsqueda | `Buscador`, `PanelFiltros`, chips, `SelectorOrden`, `SelectorVista` | Selectores compactos en móvil para caber en una fila |
| Comparador | `BandejaComparador`, `BotonComparar`, `CopiarEnlace` | Bandeja flotante persistente en el navegador |
| Valoraciones | `Estrellas`, `SelectorEstrellas`, `CalificarTienda`, `ListaResenas`, `SugerenciaValoracion` | El selector de estrellas es un `radiogroup` accesible por teclado |
| Navegación | `Encabezado`, `EncabezadoPanel`, `NavGlobal`, `RielPanel`, `MenuUsuario`, `MenuPanel`, `CabeceraFija`, `BandaModoCliente`, `CambioPerfil` | Un componente por sistema de navegación |
| Cuenta | `PerfilCuenta`, `IndiceAjustes`, `CambiarContrasena`, `InterruptoresAvisos`, `AbrirMiComercio`, `EliminarCuenta` | Un mismo componente sirve a los tres entornos (`entorno`), con textos y destinos propios |
| Ayuda | `Preguntas`, `ContactoSoporte` | Preguntas por rol en un solo módulo |

### 6.3 Por qué componentes compartidos

Un mismo `PerfilCuenta`, `Preguntas` o `TarjetaProducto` en todos los entornos garantiza la **consistencia** (heurística 4): el usuario que aprende algo en un lugar lo reconoce en otro, y un cambio se aplica una sola vez.

---

## 7. Nivel 6 · Accesibilidad (WCAG 2.2 AA)

| Criterio | Aplicación |
|---|---|
| Contraste | Texto principal ≥ 15:1; `piedra-600`, `lago-600` y `cielo-600` > 5:1 en ambos modos; botón primario > 7:1 |
| No depender del color | Todo estado lleva ícono + texto + color |
| Teclado | Foco visible en todos los controles; «Saltar al contenido»; combobox, radiogroup y menús con flechas y Esc; atajo `/` |
| Semántica | Un `h1` por página, regiones `nav`, `main` y `aside`, `aria-current` en la navegación |
| Formularios | Etiquetas asociadas, `aria-invalid`, `aria-describedby` y errores por campo |
| Regiones vivas | Conteo de resultados, toasts y resultados de formularios en `aria-live` |
| Objetivos táctiles | ≥ 44 × 44 px |
| Movimiento | `prefers-reduced-motion` respetado en todas las animaciones |
| Imágenes | `alt` descriptivo en productos; vacío en las decorativas (logo junto al nombre) |

---

## 8. Nivel 7 · Rendimiento percibido

| Técnica | Efecto |
|---|---|
| Prerenderizado parcial (PPR) y `cacheLife` en catálogo, categorías y zonas | La estructura llega al instante y los datos se transmiten después |
| Esqueletos con la forma final | Sin saltos de diseño (CLS) |
| Interfaz optimista | La acción se percibe inmediata aunque la red tarde |
| Prefetch de enlaces | Navegación casi instantánea |
| Compresión de fotos en el navegador (1280 px, JPEG) | Subidas rápidas con datos móviles |
| Mapas cargados solo al pedirlos (vista Mapa) | No se descarga Leaflet si no se usa |

---

## 9. Correspondencia con las heurísticas de Nielsen

| Heurística | Dónde se ve en el frontend |
|---|---|
| 1. Visibilidad del estado | Disponibilidad, frescura, apertura, «Guardando…», pantalla de cambio de perfil, banda del perfil de comprador, insignias |
| 2. Mundo real | Zonas de Puno, «Ya lo encontré», WhatsApp, vocabulario «comercio» y «pedido» |
| 3. Control y libertad | Deshacer, chips quitables, reabrir pedidos, volver al otro perfil, estado en la URL |
| 4. Consistencia | Un color de acción, componentes compartidos, vocabulario controlado |
| 5. Prevención de errores | «Marcar agotado» en lugar de borrar, vista previa de WhatsApp, confirmación para eliminar la cuenta |
| 6. Reconocer antes que recordar | Sugerencias, búsquedas recientes, «pedido parecido: súmate» |
| 7. Flexibilidad y eficiencia | Atajo `/`, stock en un toque, «Sigue igual», filtros fijos |
| 8. Minimalismo | Paleta sobria, filetes en lugar de cajas, una acción primaria |
| 9. Recuperarse de errores | Errores por campo, estado vacío con salida, avisos de moderación con motivo |
| 10. Ayuda | Centro de ayuda por entorno, ayudas «?» y descripciones en el riel |

**Leyes complementarias.** *Fitts:* barra inferior y botones de 44 px. *Hick:* tres colecciones globales y filtros plegables. *Jakob:* el patrón de perfiles se parece al de las redes que ya conoce el usuario, y los filtros al de los marketplaces.

---

## 10. Pendientes del frontend

| Pendiente | Motivo |
|---|---|
| P1·6 «Textos según el entorno» (`PropuestasSeccionPerfil.md`) | Excluido de la última iteración por decisión del equipo |
| Guardar la zona de referencia del comprador | Evitaría elegir la zona en cada búsqueda |
| Actualizar `IdentidadVisual.md` §4 (logo) e `InformeTecnico.md` §11 (paleta y tipografía antiguas) | Siguen describiendo el pin y la paleta «Altiplano» anterior |
