# Análisis de "Pedir un producto" (búsqueda inversa)

**Fecha:** 19/12/2026
**Alcance:** `/solicitudes`, `/solicitudes/nueva`, `/solicitudes/[id]`, `/cuenta/solicitudes` y `/negocios/solicitudes`, más la privacidad de solicitudes y respuestas.
**Preguntas que responde:**
1. La página se llama "Pedir un producto", pero mezcla pedir y ver los pedidos de otros. ¿Está bien?
2. ¿Hace falta que una persona vea los pedidos de otras? ¿Con qué objetivo?
3. ¿Son correctos el anonimato y la privacidad de las respuestas? ¿Deberían ser opcionales?

---

## 1. Respuestas cortas

| Pregunta | Respuesta | Recomendación |
|---|---|---|
| ¿Una página, dos funciones? | **Revisado (decisión del 19/12/2026):** la vista principal sigue siendo la **lista pública de pedidos**, al mismo nivel que Buscar (productos) y Comercios (comercios). El problema no era la lista sino el **nombre de acción** ("Pedir") y que el formulario compitiera con ella. | Pestaña con nombre de colección, **"Pedidos"**. El formulario pasa a ser un **acceso directo** ("Hacer un pedido") que se abre encima de la lista. "Mis pedidos" vive solo en la cuenta. Un solo término en la interfaz: **pedido**. Ver sección 5.1. |
| ¿Ver pedidos ajenos? | **Solo sirve si trae información para comprar.** Saber que alguien ya pidió una guitarra no ayuda si no veo nada de lo que le respondieron: tendría que publicar otra solicitud y el comercio respondería dos veces. | Cada solicitud muestra un **resumen público de sus respuestas** (qué comercio respondió, si lo tiene y el producto de su catálogo). Con eso, **"Yo también lo busco (+1)"** sí resuelve: veo quién lo tiene y le escribo directo. |
| ¿Anonimato y privacidad? | **La base es correcta:** el comprador es anónimo y el contacto lo inicia él. Las respuestas pasan a tener **dos capas**: un resumen público y un detalle privado. Hay **dos fugas** que corregir (metadatos de la foto y la columna `autor` legible en la BD) y falta un aviso sobre datos personales. | Resumen público **siempre visible**, sin opción para ocultarlo: si existiera, casi todos lo ocultarían para no compartir productos escasos. El mensaje y el precio cotizado siguen privados, salvo que el **comercio** decida mostrar su precio. El nombre del autor nunca se muestra. |

---

## 2. Objetivo de la búsqueda inversa y actores

CercaPuno busca que la persona sepa **qué comercio de Puno tiene lo que necesita antes de salir de casa**. La búsqueda inversa cubre el caso en que el catálogo no lo tiene: *"no lo encontré, que los comercios me encuentren a mí"*.

| Actor | Qué quiere | Qué necesita de esta función |
|---|---|---|
| **Comprador que no encontró algo** | Publicar rápido y recibir precios. | Un formulario claro, saber qué pasará después y ver sus respuestas. |
| **Comercio** | Detectar demanda que puede atender y vender. | Una lista filtrada por su rubro y zona, y responder con precio. |
| **Visitante curioso** | Entender si la función sirve. | Prueba social: "N pedidos respondidos esta semana". |

La **lista completa y filtrable** de pedidos es una herramienta del **comercio**, no del comprador. El sistema ya lo sabe: `/negocios/solicitudes` muestra al comerciante las solicitudes de su rubro y excluye las que ya respondió.

---

## 3. Diagnóstico: una página, dos tareas

### Qué pasa hoy

- La pestaña **"Pedir"** (navegación, `components/navegacion/enlaces.ts`) lleva a `/solicitudes`.
- `/solicitudes` (`app/solicitudes/page.tsx`) muestra, en este orden:
  1. H1 "Pedir un producto" y botón "Nueva solicitud".
  2. Una caja de filtros: "¿Qué buscan las personas?", categoría, zona y "Filtrar".
  3. "4 solicitudes abiertas" y las tarjetas de **pedidos de otras personas**.
- Desde un pedido ajeno (`/solicitudes/[id]`), el comprador ve el pedido y el número de respuestas, la nota "Las respuestas solo las ve quien publicó" y el botón **"Yo también lo busco"**. Ese botón **abre el formulario para crear otra solicitud igual**, no suma interés a la existente.

### Por qué es un problema (IHC)

| Problema | Principio |
|---|---|
| La etiqueta dice "Pedir", pero el contenido es "ver pedidos ajenos". El usuario llega a hacer algo y se encuentra navegando. | **H2** Correspondencia con el mundo real (la palabra describe otra cosa) y **H4** Consistencia: las demás pestañas (Buscar, Comercios) sí llevan a lo que dicen. |
| La acción principal (pedir) compite con una lista, filtros y contadores. | **Ley de Hick** (más opciones, más tiempo para decidir) y **H8** Diseño minimalista. |
| Los filtros "¿Qué buscan las personas?" y categoría/zona son del modelo mental del **comercio** ("¿qué demanda hay?"), no del comprador ("necesito algo"). | **Modelo mental / audiencia equivocada.** |
| "Yo también lo busco" duplica solicitudes: el comercio ve 3 pedidos iguales y la demanda real no se agrega. | **H5** Prevención de errores y eficiencia para ambos lados. |
| El comprador no ve, en la misma página, en qué van **sus** pedidos (están en `/cuenta/solicitudes`). | **H1** Visibilidad del estado del sistema. |

---

## 4. ¿Debe un comprador ver los pedidos de otros?

### Valor real para el comprador
1. **Evitar duplicados:** si alguien ya pidió "cargador Lenovo slim tip", sumarse es más rápido que escribir otra solicitud.
2. **Prueba social y confianza:** ver que otros piden y **reciben respuestas** convence de que vale la pena publicar.
3. **Inspiración y descubrimiento:** "¿esto también se pide aquí?". Es un valor menor.

### Costos
- **Ruido:** el tablón empuja al comprador a mirar en vez de pedir.
- **Exposición:** las necesidades de otros (medicinas, repuestos de casa, trajes para un niño de 8 años) quedan a la vista de cualquier visitante, aunque sean anónimas.
- **Confusión de tarea:** no se sabe si la página es "mía" o "de todos".

### El caso de la guitarra

1. Busco "guitarra acústica" en el catálogo y no aparece.
2. Antes de pedirla, el sistema me avisa: **"Ya hay una solicitud parecida (hace 2 días · 3 respuestas)"**.
3. Si las respuestas fueran 100 % privadas, solo vería "3 respuestas": no sabría a quién escribir. Publicaría otra solicitud igual y los tres comercios tendrían que responder otra vez.
4. Con un **resumen público** veo: *Música Altiplano · lo tiene · Centro*, *Bazar Titicaca · por confirmar*. Toco el comercio y le escribo por WhatsApp. Su número ya es público en su perfil.

**Ver pedidos ajenos solo tiene sentido si las respuestas dejan algo útil para los demás.** Sin eso, el "+1" y el aviso de duplicados no sirven.

### Conclusión
- **Para el comercio:** el tablón completo es esencial. Debe estar en su panel (`/negocios/solicitudes`), filtrado por su rubro y zona. Ya existe. Con el resumen público, **una respuesta le llega a todos los que buscan lo mismo**: más clientes por el mismo esfuerzo.
- **Para el comprador:** con el resumen público, la lista de pedidos **sí** le sirve: es un catálogo de "lo que se busca en Puno y quién lo tiene". Por eso se mantiene como vista principal (sección 5.1).
- **Para la plataforma:** las solicitudes respondidas se vuelven **conocimiento reutilizable** ("¿quién tiene guitarras en Puno?") y prueba social de que la función funciona.
- **Para el visitante:** basta un **indicador agregado**, por ejemplo: "32 pedidos esta semana · 70 % recibió al menos una respuesta".

---

## 5. Propuesta de rediseño

### 5.1 Arquitectura de vistas (decisión revisada)

**Por qué se mantiene la lista pública como vista principal.** Las tres pestañas del mismo nivel muestran **colecciones públicas**:

| Pestaña | Colección pública | Acción principal |
|---|---|---|
| Buscar | Productos | Buscar o filtrar |
| Comercios | Comercios | Filtrar o ver en el mapa |
| **Pedidos** | Pedidos de la comunidad, con el resumen de quién respondió | **Hacer un pedido** (acceso directo) |

- **H4 Consistencia y ley de Jakob:** el usuario aprende un patrón (pestaña = lista que se explora) y lo reutiliza en las tres.
- Mi objeción anterior ("ver pedidos ajenos aporta poco") partía de respuestas 100 % privadas. Con el **resumen público** (5.3), la lista tiene valor propio para compradores y comercios.
- Lo que sí cambia es el **nombre**: la pestaña "Pedir" es un verbo y promete una acción, pero muestra una lista (H2). Pasa a **"Pedidos"**, un sustantivo como "Comercios". La acción queda en el acceso directo.

**Vistas resultantes**

| Vista | Ruta propuesta | Contenido |
|---|---|---|
| **Pedidos** (pestaña) | `/pedidos` | Cabecera propia (no la plantilla de Comercios ni la anterior): "Lo que se busca en Puno", con cifras como "12 abiertos · 70 % con respuesta". Debajo, el acceso directo **"Hacer un pedido"**, filtros instantáneos (categoría con chips, zona, "con respuestas", "sin respuestas") y tarjetas de pedido con el resumen ("2 comercios lo tienen") y "Yo también lo busco (+1)". |
| **Hacer un pedido** | `/pedidos/nuevo` | Formulario corto. Desde la lista se abre **encima**, como panel lateral en escritorio o como hoja inferior en móvil, sin perder la lista. Si se entra por enlace directo o al volver del inicio de sesión, se ve como página completa. En Next.js: *intercepting routes* (`app/pedidos/@modal/(.)nuevo`). Antes de publicar muestra los **pedidos parecidos** ("Ya alguien lo pidió: súmate"). |
| **Ficha del pedido** | `/pedidos/[id]` | El pedido y el resumen público de respuestas. El autor ve además los mensajes y precios privados, y sus acciones (editar, cerrar). Los demás ven "+1". |
| **Mis pedidos** | `/cuenta/pedidos` | **Solo en la cuenta**: es información personal. En la lista pública, los pedidos propios llevan la insignia "Tuyo", sin una sección aparte. |
| Pedidos para responder | `/negocios/pedidos` | Panel del comercio: la misma colección filtrada por su rubro, excluye los ya respondidos y muestra "N interesados". |

**Dónde aparece el acceso directo "Hacer un pedido"**
- En `/pedidos`: botón principal en la cabecera y, en móvil, un **botón flotante** sobre la barra de pestañas, al alcance del pulgar (ley de Fitts).
- En **Buscar sin resultados**: "No encontramos *guitarra*. Alguien ya la pidió: 2 comercios la tienen" (si existe) o "Hazlo tu pedido", con el nombre ya escrito.
- En el estado vacío de Comercios (ya existe, hoy apunta a `/solicitudes/nueva`).
- En el inicio, en la sección de búsqueda inversa.

**Terminología: un solo término, "pedido"**

| Opción | A favor | En contra |
|---|---|---|
| **Pedido** (recomendada) | Palabra cotidiana en Puno ("hacer un pedido"). Es corta, entra en la barra inferior del móvil y es coherente con el verbo "pedir" que ya usamos en la portada y el pie de página. | En comercio electrónico "mis pedidos" suele significar compras. Se mitiga con el subtítulo "Pide lo que no encontraste y los comercios te responden" y porque CercaPuno no vende. |
| Solicitud | Precisa, sin la confusión con compras. | Formal y burocrática, larga para la pestaña. Obliga a mezclar el verbo "pedir" con el sustantivo "solicitud", que es justo la inconsistencia actual. |

Reglas:
- **Pedido / pedidos** en toda la interfaz: pestaña "Pedidos", "Hacer un pedido", "Mis pedidos", "Pedidos para responder", avisos ("Respondieron a tu pedido"), migas, títulos y pie de página.
- La **respuesta** de un comercio se sigue llamando "respuesta".
- **Rutas:** `/solicitudes` → `/pedidos`, con redirección 308 como se hizo con `/tiendas` → `/comercios`. También `/cuenta/solicitudes` → `/cuenta/pedidos` y `/negocios/solicitudes` → `/negocios/pedidos`.
- **Código y BD** siguen diciendo `solicitudes`: no hace falta migrar el esquema. En este documento, "solicitud" se refiere al modelo interno.

### 5.2 "Yo también lo busco" que suma, no duplica

- Nueva tabla `interesados_solicitud (solicitud_id, usuario_id)`: un toque suma un interesado y avisa a esa persona cuando haya respuestas nuevas.
- El comercio ve **"3 personas buscan esto"** y prioriza mejor.
- En el formulario, mientras se escribe el nombre: **"Ya hay una solicitud parecida: súmate"**, con sugerencias tipo autocompletado que reutilizan la búsqueda sin tildes (`f_unaccent`).
- Al sumarse, el interesado ve el **resumen público** de las respuestas (5.3) y recibe aviso de las nuevas, igual que el autor.

### 5.3 Respuestas en dos capas: resumen público y detalle privado

| Dato de la respuesta | Quién lo ve | Por qué |
|---|---|---|
| **Comercio** que respondió (enlace a su perfil) | Todos | Su perfil y su WhatsApp ya son públicos. Es lo que necesita otro comprador para contactarlo. |
| **Disponibilidad** declarada (lo tiene / por confirmar / no lo tiene) | Todos | Es la información que decide si vale la pena escribir. |
| **Producto vinculado** de su catálogo ("Ver producto") | Todos | Ese producto y su precio ya son públicos en el catálogo: no se filtra nada nuevo. |
| Zona del comercio y cuándo respondió | Todos | Ayuda a decidir (cerca, reciente). |
| **Precio cotizado** | Autor y comercio. Todos solo si el comercio marca **"Mostrar mi precio a quienes buscan lo mismo"** | Un precio puede ser una oferta para una persona. Si es público por obligación, aparecen el anclaje y la presión de precios entre comercios. Lo decide quien lo dio. |
| **Mensaje libre** | Autor y comercio | Puede incluir condiciones o datos dirigidos al autor. |
| Nombre o número del autor | Nadie | Sigue anónimo (sección 6). |

Detalles del diseño:
- **Sin opción para ocultar el resumen.** Si el autor pudiera elegir, casi todos lo ocultarían: hay incentivo para no "regalar" un producto escaso a otros compradores. La función solo crea valor colectivo si el resumen es la regla. Es una decisión explícita de diseño a favor de la comunidad: al autor le aporta poco (ya ve el detalle completo), pero a otros compradores, a los comercios y a la plataforma les aporta mucho.
- **Transparencia hacia el comercio (consentimiento informado).** En el formulario de respuesta: *"Tu comercio y si lo tienes serán visibles para otras personas que buscan lo mismo. El mensaje y el precio solo los ve quien pidió."*, con la casilla para mostrar el precio.
- **Transparencia hacia el autor.** En el formulario de solicitud: *"Las respuestas se muestran resumidas a otras personas que buscan lo mismo. Tu nombre no aparece."*
- **Respuestas ocultas por moderación o de comercios suspendidos** no salen en el resumen. Se reutiliza el criterio de `contar_respuestas` (`oculto_en is null and tienda_visible(...)`).
- **Calidad:** el autor y los interesados pueden marcar una respuesta como **"No lo tenía"** después de escribir. Esto baja su orden y alimenta la moderación, así se evita que un comercio responda "lo tengo" solo para aparecer.
- **Vigencia:** el resumen muestra "respondió hace X días" y, tras 30 días o si la solicitud se cerró, la nota *"Información de hace un tiempo: confirma antes de ir"*.
- Técnica: una función `security definer` `resumen_respuestas(solicitud)` que devuelve solo las columnas públicas, con el precio solo si `precio_publico`. Es el mismo patrón que `contar_respuestas` en `db/migrations/0011_administracion.sql`. Se suman la columna `respuestas.precio_publico boolean not null default false` y la tabla `interesados_solicitud`.

### 5.4 Panel del comercio

`/negocios/solicitudes` queda como **el tablón**: filtros por rubro, zona y texto, "N interesados", "sin respuestas aún" destacado y una acción rápida para responder. Mantener el acceso desde el panel, no desde la pestaña pública "Pedir".

### 5.5 Navegación

- Pestaña **"Pedidos"** → `/pedidos` (la lista pública). La pestaña "Cuenta" lleva a "Mis pedidos".
- Los enlaces antiguos `/solicitudes/...` redirigen a `/pedidos/...` para no romper avisos ni enlaces compartidos.

---

## 6. Anonimato y privacidad

### 6.1 Qué hay hoy (verificado en el código)

| Aspecto | Estado | Dónde |
|---|---|---|
| Nombre del autor | **Oculto.** `perfiles` solo la lee su dueño. | `db/migrations/0002_rls.sql` (`perfiles_propio_select`) |
| Quién inicia el contacto | **El comprador**, por WhatsApp desde la respuesta. El comercio nunca recibe su número. | `app/solicitudes/[id]/page.tsx` (`RespuestasAutor`) |
| Respuestas | **Privadas** hoy: solo las ven el autor, el comercio que respondió y el admin. La propuesta (5.3) agrega un resumen público sin mensaje ni precio. | `0011_administracion.sql` (`respuestas_lectura`) |
| Conteo de respuestas | **Público**, sin ocultas ni de comercios suspendidos. | `contar_respuestas` en `0011` |
| Comercios entre sí | Un comercio **no** ve las respuestas ni los precios de otros. | misma política |
| Autor en la interfaz pública | El `uuid` del autor solo se usa en el servidor (`Reportar` con `dueno` es un componente de servidor y no llega al navegador). | `components/moderacion/reportar.tsx` |

**Evaluación:** es **privacidad por diseño** y aplica **minimización de datos**, coherente con la Ley 29733 (Protección de Datos Personales, Perú). El comprador decide cuándo y a quién revelar su número. Es lo correcto para una plataforma local donde la gente se conoce.

### 6.2 Fugas y huecos encontrados

1. **Metadatos de la foto (EXIF/GPS).**
   - `comprimir()` (`components/formularios/controles.tsx`) vuelve a dibujar la imagen en un canvas, lo que elimina los metadatos.
   - Pero **si el resultado no es más liviano, sube el archivo original** (`if (!blob || blob.size >= archivo.size) return archivo;`), con su EXIF. El servidor (`lib/imagenes.ts`) tampoco lo limpia.
   - Una foto pequeña tomada en casa podría publicar **la ubicación GPS** del autor.
   - **Corregir:** usar siempre la versión re-codificada para fotos JPEG, o limpiar los metadatos en el servidor (por ejemplo, con `sharp`).
2. **`autor` legible a nivel de base de datos.**
   - La política `solicitudes_lectura` deja leer **todas las columnas**, incluida `autor`, a cualquier rol.
   - La app no lo expone, pero si la API de datos de Supabase está activa, alguien con la clave pública podría listar los `autor` y **vincular** todas las solicitudes de una misma persona.
   - **Corregir:** `revoke select (autor) on solicitudes from anon, authenticated` y resolver la autoría con una función `es_mi_solicitud(id)`, o exponer una vista sin `autor`.
3. **Datos personales en el texto.**
   - Nada impide escribir "llamar al 951…" o una dirección en el detalle, y ese texto es público.
   - **Corregir:** ayuda en el formulario ("No escribas tu teléfono ni tu dirección: los comercios te responden aquí") y detección simple de números de 9 dígitos con un aviso antes de publicar (H5, prevención de errores).
4. **Zona + detalle muy específico.** Puede permitir inferir a la persona en barrios pequeños. El riesgo es bajo; basta la ayuda del punto 3 y poder elegir "Cualquier zona de Puno".

### 6.3 ¿Deberían ser opcionales?

Reglas:
- **Datos de las personas** (nombre, número): privados por defecto. Se abren solo si el usuario lo elige (opt-in), con explicación clara y de forma reversible.
- **Información sobre productos y comercios** (quién lo tiene): pública por defecto, porque crea valor para todos y no identifica a nadie.

| Opción | ¿Ofrecerla? | Por qué |
|---|---|---|
| **Compartir mi WhatsApp con los comercios que respondan** | **Sí, opt-in, apagada por defecto.** | Acelera el contacto para quien lo prefiere. Solo lo ve el comercio que respondió, nunca es público. Se puede desactivar. |
| **Ocultar el resumen público** de mis respuestas | **No.** | Casi todos lo activarían para no compartir productos escasos y se perdería el valor colectivo. Al autor no le cuesta privacidad: su nombre nunca aparece. |
| **"Solo comercios"**: no aparecer en el bloque "Lo que otros buscan" de la portada | **No, como opción general.** | Mismo incentivo a ocultar. Si se quiere proteger lo sensible, que sea una regla de la plataforma (por ejemplo, la categoría *Salud* no sale en el bloque destacado), no una casilla. |
| **Mostrar mi nombre** en la solicitud | **No.** | No aporta a la tarea y expone a la persona. El comercio responde igual. |
| **Respuestas completas públicas** (mensaje y precio) | **No.** | El precio y el mensaje son del comercio hacia una persona. Publicarlos por obligación traería anclaje y guerra de precios y bajaría la participación. |
| **Resumen público** (comercio, si lo tiene, producto vinculado) | **Sí, siempre.** | Ver 5.3. |
| **Precio público** | **Sí, opt-in del comercio** en cada respuesta. | Quien da el precio decide si lo comparte. Un comercio con buen precio tiene incentivo para mostrarlo. |
| **Compartir un resumen** de mis respuestas con un amigo | **Sí, como acción del autor.** | Enlace de solo lectura o texto para WhatsApp generado por el autor. Lo decide quien tiene derecho a ver las respuestas. |

---

## 7. Mejoras priorizadas

Esfuerzo: **S** (horas), **M** (1–2 días), **L** (más de 3 días).

| # | Prioridad | Mejora | Principio IHC / privacidad | Archivos | Esfuerzo |
|---|---|---|---|---|---|
| 1 | P1 | Reestructurar la pestaña: **"Pedidos"** como lista pública con cabecera propia y filtros instantáneos; **"Hacer un pedido"** como acceso directo (panel u hoja con *intercepting routes*, botón flotante en móvil); "Mis pedidos" solo en la cuenta; término único "pedido" y rutas `/pedidos` con redirecciones. | H2, H4, ley de Jakob, Fitts | `app/solicitudes/` → `app/pedidos/` (más `@modal/(.)nuevo`), `app/cuenta/solicitudes` → `app/cuenta/pedidos`, `app/negocios/solicitudes` → `app/negocios/pedidos`, `next.config.ts`, `components/navegacion/enlaces.ts`, textos | M–L |
| 2 | P1 | Limpiar siempre los metadatos de la foto (re-codificar o limpiar en el servidor). | Privacidad por diseño | `components/formularios/controles.tsx` (`comprimir`), `lib/imagenes.ts` | S |
| 3 | P1 | Retirar `autor` de la lectura pública (revocar la columna y usar una función de autoría). | Minimización de datos | migración nueva, `lib/datos-solicitudes.ts`, `app/solicitudes/[id]/page.tsx` | S–M |
| 4 | P1 | Aviso y detección de teléfono o dirección en el texto antes de publicar. | H5 Prevención de errores | `components/solicitud/formulario-solicitud.tsx`, `app/acciones/solicitudes.ts` | S |
| 5 | P1 | **Resumen público de respuestas** en cada solicitud (comercio, disponibilidad, producto vinculado, zona, fecha), con textos de transparencia para autor y comercio. | H1 Visibilidad, eficiencia colectiva, consentimiento informado | migración (`resumen_respuestas`), `lib/datos-solicitudes.ts`, `app/solicitudes/[id]/page.tsx`, `components/solicitud/formulario-respuesta.tsx`, `components/solicitud/formulario-solicitud.tsx` | M |
| 6 | P1 | En **Buscar sin resultados**, mostrar los pedidos parecidos con su resumen ("2 comercios la tienen") o el acceso directo con el nombre ya escrito. | H6 Reconocimiento, flujo de la tarea | `app/buscar/page.tsx`, `lib/datos-solicitudes.ts` | S–M |
| 7 | P2 | "Yo también lo busco (+1)" que suma interesados, con aviso de respuestas nuevas. | Eficiencia, H5 | migración `interesados_solicitud`, `app/solicitudes/[id]/page.tsx`, `lib/datos-solicitudes.ts`, notificaciones | M |
| 8 | P2 | Sugerencias de solicitudes parecidas al escribir el nombre, mostrando su resumen ("3 respuestas · 2 lo tienen"). | H6 Reconocimiento, H5 | `components/solicitud/formulario-solicitud.tsx`, acción de sugerencias | M |
| 9 | P2 | Casilla del comercio "Mostrar mi precio a quienes buscan lo mismo". | Control de quien da el dato | migración (`respuestas.precio_publico`), `components/solicitud/formulario-respuesta.tsx` | S |
| 10 | P2 | Opt-in "Compartir mi WhatsApp con quienes respondan". | Control del usuario (H3), consentimiento | migración (preferencia en la solicitud), formulario, vista del comercio | M |
| 11 | P2 | Insignia "Tuyo" en los pedidos propios de la lista y "N interesados" en la tarjeta y en el panel del comercio. | H1 Visibilidad, prueba social | `components/solicitud/tarjeta-solicitud.tsx`, `app/negocios/solicitudes/page.tsx` | S |
| 12 | P3 | "No lo tenía": el autor o un interesado marca una respuesta incorrecta, que baja de orden y alimenta la moderación. | H9 Recuperación, confianza | migración, `app/solicitudes/[id]/page.tsx`, panel de admin | M |
| 13 | P3 | Indicador "pedidos respondidos esta semana" y nota de vigencia en resúmenes antiguos. | H1, confianza | `lib/datos-solicitudes.ts`, `app/solicitudes/page.tsx` | S |

---

## 8. Cómo validarlo con usuarios

1. **Prueba de 5 segundos** con la página actual y con la nueva: "¿Qué hay en esta página y qué puedes hacer aquí?". Éxito si mencionan las dos cosas: "ver lo que otros buscan y quién lo tiene" y "hacer mi propio pedido" (el acceso directo se ve).
2. **Tareas** (3–5 personas):
   - T1: "No encontraste un repuesto para tu licuadora. Pídelo."
   - T2: "Revisa si alguien ya respondió a tu pedido."
   - T3 (comerciante): "Encuentra pedidos de tu rubro y responde uno."
   - T4: "Quieres una guitarra y alguien ya la pidió. ¿Puedes conseguirla sin publicar otra solicitud?" Éxito si escribe a un comercio desde el resumen público.

   Medir éxito, tiempo y errores.
3. **Percepción de privacidad:** "¿Quién crees que ve tu pedido? ¿Y las respuestas? ¿Y tu número?". Lo que respondan debe coincidir con el diseño: el pedido y el resumen son públicos, el mensaje y el precio son privados y el nombre nunca aparece (secciones 5.3 y 6). Si no coincide, reforzar los textos.
   - Al comerciante: "¿Te parece bien que otros compradores vean que respondiste y si lo tienes?".
4. **SUS** breve al final.
