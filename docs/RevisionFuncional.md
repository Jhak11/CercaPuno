# CercaPuno: revisión funcional por módulos

Este documento revisa **todas las funcionalidades** de CercaPuno en su versión desplegada (https://cercapuno.vercel.app, 20/12/2026). Están agrupadas por módulo y ordenadas por **jerarquía**: primero lo que resuelve directamente el problema y después lo que lo sostiene. Cada decisión se justifica con los objetivos de la plataforma y con el problema planteado.

La parte visual (UI/UX, navegación y componentes) está en `RevisionFrontend.md`.

---

## 1. Punto de partida

### 1.1 Problema

En Puno, la información sobre **qué comercio tiene un artículo específico** está dispersa entre redes sociales, buscadores y consultas presenciales. El comprador recorre tiendas sin certeza de disponibilidad, precio ni ubicación. A la vez, el comercio pequeño no tiene presencia digital ni forma de saber qué buscan los compradores.

### 1.2 Propuesta de valor

> Encuentra en los comercios de Puno lo que necesitas **antes de salir de casa**. Y si no está, **pídelo**.

Dos flujos principales:
- **Búsqueda directa:** buscar un producto publicado, filtrarlo y contactar al comercio.
- **Búsqueda inversa:** cuando el producto no aparece, publicar un *pedido* para que los comercios respondan.

### 1.3 Objetivos (criterio de todas las decisiones)

| # | Objetivo | Pregunta con la que se evalúa cada función |
|---|---|---|
| **O1** | Reducir el tiempo para saber dónde hay un producto | ¿Acorta el camino entre "lo necesito" y "sé dónde está"? |
| **O2** | Dar confianza sobre la información mostrada | ¿Ayuda a decidir si vale la pena salir de casa? |
| **O3** | Resolver la búsqueda cuando no hay resultados | ¿Evita el callejón sin salida del "0 resultados"? |
| **O4** | Facilitar el contacto por el canal habitual | ¿Lleva a WhatsApp o a la ubicación con un toque? |
| **O5** | Que el comerciante mantenga su catálogo con poco esfuerzo | ¿Cuesta menos de un minuto mantener la información al día? |
| **O6** | Proteger los datos de cada usuario | ¿Puede alguien ver o modificar lo que no le pertenece? |

**Fuera de alcance (decisión SCAMPER):** pagos en línea, delivery, chat interno y sincronización automática de inventarios. Cada uno multiplicaba la complejidad sin atacar el problema central, que es **saber dónde hay algo**, no comprarlo en línea.

### 1.4 Actores y entornos

| Actor | Entorno | Qué necesita |
|---|---|---|
| Visitante (sin cuenta) | Sitio | Buscar y contactar **sin registrarse** |
| Comprador | Sitio + «Mi cuenta» | Guardar, seguir comercios y hacer pedidos |
| Comerciante | **CercaPuno Negocios** (+ perfil de comprador) | Publicar, mantener el stock y responder pedidos |
| Administrador | **CercaPuno Admin** (+ perfil de comprador) | Moderar y mantener la taxonomía |

---

## 2. Jerarquía de módulos

El orden refleja **cuánto aporta cada módulo a resolver el problema**. Los niveles inferiores existen para que los superiores funcionen.

```mermaid
graph TD
  N1["Nivel 1 · Núcleo: búsqueda directa"] --> N2["Nivel 2 · Búsqueda inversa: pedidos"]
  N2 --> N3["Nivel 3 · Directorio de comercios"]
  N3 --> N4["Nivel 4 · CercaPuno Negocios (oferta)"]
  N4 --> N5["Nivel 5 · Cuenta del comprador"]
  N5 --> N6["Nivel 6 · Transversales: perfiles, notificaciones, cuenta y seguridad"]
  N6 --> N7["Nivel 7 · CercaPuno Admin y moderación"]
  N7 --> N8["Nivel 8 · Ayuda e información"]
```

| Nivel | Módulo | Objetivos | Por qué está en este nivel |
|:-:|---|---|---|
| 1 | Búsqueda directa (buscar, resultados, ficha, contacto) | O1, O2, O4 | Es la promesa principal: si falla, la plataforma no sirve |
| 2 | Búsqueda inversa (pedidos) | O3 | Resuelve el caso que el catálogo no cubre; es lo que diferencia a CercaPuno de un directorio |
| 3 | Directorio de comercios | O1, O2, O4 | Responde *quién* vende, no solo *qué*; da confianza |
| 4 | CercaPuno Negocios | O5, O2 | Sin comercios que publiquen y mantengan su catálogo no hay qué buscar |
| 5 | Cuenta del comprador | O1, O3 | Retomar (guardados, seguidos) y seguir los propios pedidos |
| 6 | Transversales | O6, O2 | Separación de perfiles, avisos, seguridad y privacidad |
| 7 | CercaPuno Admin | O2, O6 | Mantiene la calidad y la seguridad del contenido |
| 8 | Ayuda e información | — | Apoya a todos los módulos (heurística 10) |

---

## 3. Nivel 1 · Búsqueda directa (núcleo)

### 3.1 Buscador

| Función | Detalle | Justificación |
|---|---|---|
| Buscador global en el encabezado | Siempre visible. En móvil ocupa su propia fila | **O1.** Buscar es la tarea principal: no debe estar a más de un toque |
| Tolerancia tipográfica | Sin tildes (`f_unaccent`), trigramas para errores de escritura y `tsvector` para relevancia | **O1.** "cargador lenobo" debe encontrar "Cargador Lenovo". Escribir en el celular, rápido y con errores, es lo normal |
| Sugerencias mientras se escribe | Productos, comercios y categorías (combobox accesible) | **O1** y reconocer antes que recordar (heurística 6) |
| Búsquedas recientes y atajo `/` | Las 5 últimas en el navegador; `/` enfoca el buscador | Eficiencia para quien vuelve (heurística 7) |

### 3.2 Resultados (`/buscar`)

| Función | Detalle | Justificación |
|---|---|---|
| Filtros facetados | Disponibilidad, horario («Abierto ahora»), ofertas, categoría (2 niveles), zona, distancia (1, 2 o 5 km desde la ubicación) y precio | **O1 + O2.** El usuario no busca "un producto" sino "uno que esté disponible, abierto y cerca" |
| Ordenar | Relevancia, recientes, precio ↑↓, más cerca y mayor descuento | Cada orden responde a una pregunta distinta: el mejor, el más fresco, el más barato, el más cercano |
| Estado en la URL | Todos los filtros viajan en la URL | Compartible por WhatsApp; "Atrás" funciona (control y libertad, heurística 3) |
| Chips de filtros aplicados | Cada filtro, **incluido el término buscado**, se quita con un toque, más «Limpiar todo» | Deshacer una búsqueda sin volver a empezar (heurística 3) |
| Vista Lista ⇄ Mapa | Mapa con hasta 300 resultados | Responde "¿qué tan lejos queda?" |
| Filtros fijos al recorrer | Columna fija en escritorio; barra Filtros · Orden · Vista fija en móvil | Ajustar la búsqueda sin volver arriba (patrón de Mercari) |
| Paginación de 24 | Paginación clásica | Rendimiento en datos móviles y posición recuperable |
| **Estado vacío = puente a la búsqueda inversa** | «Pedir este producto a los comercios», con el nombre ya escrito, y «Alguien ya pidió algo parecido» | **O3.** El "0 resultados" deja de ser un final. Mostrar pedidos parecidos evita duplicar uno que ya tiene respuestas |

### 3.3 Ficha de producto

| Función | Detalle | Justificación |
|---|---|---|
| Disponibilidad en 3 estados | *Disponible según el comercio*, *Por confirmar* y *Agotado*, con ayuda «?» | **O2.** No se promete stock real (no hay sincronización): se dice **quién lo afirma** |
| Frescura siempre visible | "Actualizado hace X" y aviso pasados 15 días | **O2.** Una información vieja es la principal causa del viaje inútil |
| Precio y oferta | Precio, precio anterior tachado y porcentaje; la oferta vence sola | Decisión de compra; el vencimiento evita ofertas "eternas" que destruyen confianza |
| Galería | Hasta 4 fotos, foto completa (no recortada) | Reconocer el artículo exacto (talla, modelo) |
| Comercio y ubicación | Nombre, estado de apertura, mapa y «Cómo llegar» | **O4.** La siguiente pregunta tras "¿lo tienen?" es "¿dónde y cuándo?" |
| Contacto por WhatsApp | Mensaje prellenado con el producto, vista previa editable antes de abrir WhatsApp | **O4.** Es el canal que ya usan comprador y comercio. La vista previa evita enviar algo que no se quería |
| Guardar y comparar | Guardar con deshacer; comparar hasta 4 productos | Retomar y decidir entre opciones |
| Similares y reportar | Productos parecidos; reportar contenido incorrecto | Alternativas si no convence; calidad colectiva |

### 3.4 Comparador (`/comparar`)

| Función | Detalle | Justificación |
|---|---|---|
| Tabla lado a lado | Hasta 4 productos: precio (el más barato resaltado), diferencia, disponibilidad, comercio, valoración y horario | **O1 + O2.** El comprador de un artículo específico suele dudar entre 2 o 3 comercios |
| Bandeja flotante y enlace compartible | Se arma mientras se busca; `/comparar?ids=…` | Consultar con otra persona por WhatsApp antes de ir |

### 3.5 Valoraciones de comercios

| Función | Detalle | Justificación |
|---|---|---|
| 1 a 5 estrellas y reseña opcional | Editable; el comercio puede responder | **O2.** La confianza es la segunda barrera después de la disponibilidad |
| Sugerencia al volver de WhatsApp | No bloquea y no se repite en 30 días | Pedir la opinión justo después del contacto, sin molestar |

---

## 4. Nivel 2 · Búsqueda inversa: pedidos

| Función | Detalle | Justificación |
|---|---|---|
| **Lista pública «Pedidos»** | Al mismo nivel que Buscar y Comercios; filtros por rubro y zona | El problema era el nombre de acción ("Pedir") y que el formulario compitiera con la lista. Un solo término en toda la interfaz: **pedido** |
| Hacer un pedido | Modal sobre la lista (ruta interceptada): nombre, características, categoría, zona y foto opcional, comprimida en el navegador a 1280 px | **O3.** Publicar en menos de un minuto, desde el celular, sin salir de donde se está |
| «Ya hay un pedido parecido: súmate» | Sugerencias mientras se escribe el nombre | Evita duplicados que obligan a los comercios a responder dos veces |
| **«Yo también lo busco» (+1)** | Suma interesados y avisa de respuestas nuevas | El comercio ve cuántas personas buscan algo y prioriza; el comprador recibe la misma información sin publicar |
| **Respuestas en dos capas** | **Público:** comercio, disponibilidad, producto vinculado, zona y fecha. **Privado:** mensaje y precio, salvo que el comercio decida mostrar su precio | El resumen público convierte cada pedido en información para todos. El precio queda privado porque puede ser una oferta para una persona |
| Sin opción para ocultar el resumen | Decisión explícita a favor de la comunidad | Si fuera opcional, casi todos lo ocultarían y la función perdería su valor colectivo |
| «No lo tenía» | El autor o un interesado marca una respuesta falsa | Calidad: baja el orden de esa respuesta y alimenta la moderación |
| Gestión del autor | Editar, cerrar («Ya lo encontré»), reabrir (30 días más) y eliminar con confirmación | Control y libertad. Un pedido cerrado deja de molestar a los comercios |
| Vencimiento automático | Los pedidos vencen; nota "Información de hace un tiempo" | **O2.** Un pedido de hace meses ya no es demanda real |
| Anonimato del autor | El nombre nunca se muestra; el contacto lo inicia el comprador | **O6.** El comprador no queda expuesto a mensajes no deseados |

---

## 5. Nivel 3 · Directorio de comercios

| Función | Detalle | Justificación |
|---|---|---|
| Directorio (`/comercios`) | Tarjetas con portada y logo, rubro, zona, valoración y «Abierto ahora»; filtros instantáneos; vista Lista ⇄ Mapa; orden «Más cerca» | **O1 + O2.** A veces el comprador no busca un producto sino "una ferretería abierta cerca" |
| Página del comercio | Portada, catálogo con buscador propio y paginación, horario semanal, mapa, WhatsApp, reseñas, aviso del comercio y otros comercios de la zona | Concentra todo lo necesario para decidir ir: qué tiene, cuándo abre, dónde queda y qué opinan |
| «Abierto ahora» | "Abierto · cierra a las 19:30" / "Cerrado · abre mañana a las 8:00" en tarjetas, ficha, comparador y filtros | **O2.** Llegar a un local cerrado es el otro viaje inútil |
| Seguir comercio | Avisos de novedades por comercio | Fideliza sin pedir datos personales |
| Enlace corto y QR (`/c/[slug]`) | Para el mostrador y las redes del comercio | Lleva clientes reales del local físico a la plataforma |
| Vocabulario «Comercios» | Antes «Tiendas» | En Puno "tienda" evoca la bodega; "comercio" incluye talleres, farmacias y servicios |

---

## 6. Nivel 4 · CercaPuno Negocios (el lado de la oferta)

Sin catálogo no hay búsqueda. Cada función se mide con **O5**: mantener la información debe costar menos que no hacerlo.

| Grupo | Función | Detalle | Justificación |
|---|---|---|---|
| Inicio | Resumen | Publicados, agotados, por confirmar, sin actualizar (+15 días), respuestas y seguidores, cada uno enlazado a su lista filtrada; pedidos pendientes del rubro | Mostrar primero **lo que requiere acción**, no métricas decorativas |
| | Estadísticas | Visitas al comercio y a productos, clics en WhatsApp y en «Cómo llegar», seguidores; variación frente al periodo anterior | Responde "¿me sirve estar aquí?", la pregunta que decide si el comercio sigue publicando |
| Catálogo | Mis productos | Stock en un toque (control segmentado optimista con «Deshacer»), «Sigue igual» para renovar la fecha, ocultar o mostrar, filtros | **O5 + O2.** Actualizar debe tomar segundos. «Sigue igual» renueva la frescura sin editar nada |
| | Publicar o editar | Hasta 4 fotos, categoría preseleccionada según el rubro, palabras clave | Menos campos que decidir. Las palabras clave alimentan la búsqueda tolerante |
| | Eliminar con alternativa | La confirmación sugiere marcar «Agotado» | Conserva el historial y las referencias en pedidos |
| | Ofertas | Por producto (porcentaje o precio) o campañas del comercio o de una categoría; **vencen solas** | Promoción sin mantenimiento; visibles en la ficha, en Buscar («En oferta») y en el inicio |
| | Plan «Básico» | Hasta 2 comercios por cuenta y 20 productos por comercio; barra de cupo visible | Mantener un catálogo **selectivo** (artículos específicos, no inventarios completos) y dejar abierta la puerta a otros planes |
| Compradores | Pedidos del rubro | Filtrados por rubro y zona, «solo sin responder», número de interesados | Demanda real que el comercio puede atender: captar clientes nuevos |
| | Responder | «Lo tengo» o «Puedo conseguirlo», precio, mensaje, producto vinculado y la opción de mostrar el precio; actualizar o retirar | Consentimiento informado sobre lo que verán otros compradores |
| | Mis respuestas | Historial con el estado de cada pedido | Seguimiento de cotizaciones (HU-09) |
| | Valoraciones | Reseñas recibidas y respuesta pública | La respuesta amable genera más confianza que una nota perfecta |
| Comercio | Mi comercio | Datos, foto del local y logo, WhatsApp, zona, ubicación por GPS o centro de zona, horario semanal (2 turnos por día), aviso con vencimiento | Página completa con poco esfuerzo; el aviso cubre "cerrado por inventario" sin otra herramienta |
| | Varios comercios | Selector de comercio en el encabezado (sucursales) | Un mismo dueño con dos locales no necesita dos cuentas |
| | Compartir | QR descargable y enlace corto | Ver nivel 3 |
| Moderación | Avisos de moderación | Motivo visible en el panel y en el contenido oculto, con enlace a la ayuda del panel | Recuperarse del error (heurística 9): saber qué pasó y qué hacer |

---

## 7. Nivel 5 · Cuenta del comprador («Mi cuenta»)

| Función | Detalle | Justificación |
|---|---|---|
| Productos guardados | Lista con la disponibilidad actual | Retomar más tarde (HU-03) y revisar si cambió antes de ir |
| Comercios que sigo | Abiertos primero; avisos de novedades | Nombrar el objeto y la acción: **guardar** un producto ≠ **seguir** un comercio (antes se confundían) |
| Mis pedidos | Abiertos / cerrados o vencidos, con insignia de respuestas nuevas | Seguir la búsqueda inversa (HU-06) |
| Notificaciones | Lista completa más la campana del encabezado | Ver nivel 6 |
| Cuenta y ajustes | Ver nivel 6 | Ajustes al final de las pestañas: se usan poco |

---

## 8. Nivel 6 · Módulos transversales

### 8.1 Perfiles y entornos (una cuenta, dos perfiles)

| Función | Detalle | Justificación |
|---|---|---|
| Tres entornos separados | Sitio (comprador), Negocios y Admin, cada uno con su encabezado, navegación y color | Cada rol tiene tareas distintas. Mezclarlas en una interfaz confunde (consistencia, heurística 4) |
| **Perfiles al estilo TikTok** | Un comerciante o administrador tiene también un **perfil de comprador**; selector «Tus perfiles» en el menú de cuenta | En Puno un comerciante también compra. Bloquear entornos obligaría a tener dos correos y a perder el historial |
| Cambio explícito | Pantalla de transición ("Cambiando a tu perfil de comprador"), aviso al llegar y banda persistente en el perfil de comprador | El cambio nunca es silencioso (visibilidad del estado, heurística 1) |
| Vista del comprador sin funciones del comercio | En el sitio, un comerciante solo ve funciones de comprador; «Responder como comercio» cambia de perfil | Separación real de interfaces |
| Vista previa desde el panel | `?vista=previa` en otra pestaña | Ver "como lo ven los demás" sin cambiar de perfil |
| Abrir mi comercio | Un comprador pasa a comerciante con la misma cuenta | Hace crecer la oferta aprovechando usuarios que ya confían; queda en la bitácora |

### 8.2 Notificaciones

| Función | Detalle | Justificación |
|---|---|---|
| Campana con no leídas, lista completa e insignias | En la navegación local | Visibilidad del estado sin entrar a cada sección |
| **Separadas por perfil** | Comprador: respuestas, novedades, respuestas a reseñas. Negocios: pedidos del rubro, pedidos cerrados, valoraciones. Moderación: en ambos | Cada perfil ve lo suyo; «marcar todas como leídas» solo afecta al perfil actual |
| Preferencias por tipo | Interruptores en «Cuenta y ajustes»; un trigger en la BD descarta lo silenciado | El usuario controla el ruido. Moderación no se apaga, porque explica qué pasó y qué hacer |
| Se marcan al abrir | Abrir el pedido marca como leídos sus avisos | Menos trabajo manual |

### 8.3 Cuenta, seguridad y privacidad («Cuenta y ajustes»)

| Función | Detalle | Justificación |
|---|---|---|
| Organización por ámbito | *Tu cuenta* (compartido) → *Este perfil* → *Perfiles* → *Privacidad* → *Cerrar sesión* | Arquitectura de la información: la pregunta "¿es de la cuenta o del perfil?" ordena todo. Lo irreversible va al final |
| Cabecera de la cuenta | Nombre, **correo** y perfil actual, con cambio de perfil | Quién soy, con qué entro y dónde estoy, de un vistazo |
| Datos personales | Nombre y celular; aviso de que se comparten entre perfiles | Evita la sorpresa de cambiar algo "en los dos" sin saberlo |
| Cambiar contraseña | Verifica la actual; registra la fecha del cambio | Cuenta autónoma (control y libertad) |
| Recuperar contraseña | Enlace de un solo uso (30 min, solo se guarda su hash); la respuesta es la misma exista o no el correo | Olvidarla ya no equivale a perder la cuenta; no revela qué correos existen (O6) |
| Descargar mis datos | JSON con cuenta, pedidos, guardados, seguidos, valoraciones y comercios | Derecho de acceso (Ley 29733) |
| Eliminar mi cuenta | Pide contraseña y escribir ELIMINAR; advierte si se borran comercios; registro en la bitácora | Derecho de cancelación (Ley 29733) con prevención de errores (heurística 5) |

### 8.4 Seguridad de los datos (O6)

| Medida | Justificación |
|---|---|
| Row Level Security en todas las tablas; cada transacción adopta el rol `anon`, `authenticated` o `service_role` | La autorización vive en la base de datos: aunque la interfaz falle, nadie modifica lo ajeno |
| Sesión propia (JWT en cookie httpOnly) verificada en cada página y acción del servidor; el proxy solo hace una comprobación optimista | No se confía en el cliente |
| Rol, suspensión y ocultamiento protegidos por trigger; solo las funciones de administración (o «Abrir mi comercio») los cambian | Nadie se asciende a sí mismo por la API |
| Imágenes: solo JPEG/PNG/WEBP de hasta 4 MB, nombre generado por el servidor, sin *path traversal*; metadatos de la foto eliminados | Privacidad (la ubicación del EXIF) y seguridad |
| Funciones de cuenta (contraseña, recuperación, borrado) solo para `service_role` | El navegador nunca toca `auth.users` |

---

## 9. Nivel 7 · CercaPuno Admin y moderación

| Grupo | Función | Detalle | Justificación |
|---|---|---|---|
| Atender | Resumen | Reportes pendientes, usuarios por rol, comercios suspendidos o vacíos, % de productos sin actualizar, pedidos sin respuesta; «Requiere atención» | **O2** a escala: la salud del catálogo es la salud de la plataforma |
| | Reportes | Agrupados por objeto, lo más reportado y lo más antiguo primero; ocultar o descartar avisa a quienes reportaron | Atender por impacto. El aviso cierra el ciclo de quien reportó |
| Personas y contenido | Usuarios | Búsqueda, rol, suspender o reactivar; nunca a sí mismo ni dejando la plataforma sin administradores | Prevención de errores graves |
| | Comercios y contenido | Suspender comercios; ocultar o restaurar productos, pedidos y valoraciones (**nunca borrar**) | Reversible y con motivo: el dueño puede corregir y recuperarse |
| Sistema | Taxonomía | Categorías (2 niveles) y zonas de Puno; **fusionar** en lugar de borrar lo que está en uso | Vocabulario controlado sin romper productos ni pedidos existentes |
| | Bitácora | Quién, qué, sobre qué, motivo y cuándo; incluye las acciones del propio usuario (abrir comercio, eliminar cuenta) | Transparencia y rendición de cuentas |
| Comunidad | Reportar | Botón discreto en producto, comercio, pedido, respuesta y reseña, con motivos cerrados | La comunidad detecta lo que el equipo no ve |

---

## 10. Nivel 8 · Ayuda e información

| Función | Detalle | Justificación |
|---|---|---|
| Cómo funciona | Los dos flujos explicados | Modelo mental antes de usar (heurística 10) |
| Centro de ayuda **por entorno** | Sitio: preguntas del comprador. Negocios y Admin: preguntas del rol **dentro de su panel**. Moderación en todos | Pedir ayuda no debe sacar al usuario de su entorno (antes llevaba al sitio del comprador) |
| Términos, privacidad y créditos | Qué datos se guardan y para qué; créditos de las imágenes | Transparencia y cumplimiento |

---

## 11. Trazabilidad: historias de usuario → módulos

| HU | Historia | Módulo | Estado |
|---|---|---|:-:|
| HU-01 | Buscar y filtrar por categoría, disponibilidad, distancia y precio | Nivel 1 · Resultados | ✅ |
| HU-02 | Ver precio, características, disponibilidad y fecha de actualización | Nivel 1 · Ficha | ✅ |
| HU-03 | Contactar por WhatsApp, ver ubicación o guardar | Nivel 1 · Ficha + Nivel 5 | ✅ |
| HU-04 | Explorar comercios por rubro o zona y ver su catálogo | Nivel 3 | ✅ |
| HU-05 | Publicar un pedido con imagen, categoría y zona | Nivel 2 | ✅ |
| HU-06 | Consultar, editar o eliminar mis pedidos y ver respuestas | Nivel 2 + Nivel 5 | ✅ |
| HU-07 | Publicar productos y marcarlos como agotados | Nivel 4 · Catálogo | ✅ |
| HU-08 | Explorar pedidos del rubro y responderlos | Nivel 4 · Compradores | ✅ |
| HU-09 | Historial de respuestas | Nivel 4 · Mis respuestas | ✅ |

**Criterios de aceptación del MVP:** pedido con foto visible en el perfil ✅, CRUD del comerciante con agotado y respuesta ✅, RLS que impide modificar lo ajeno (pruebas automáticas en `tests/db`) ✅, interfaz funcional en ≤ 640 px y en escritorio, con la fecha de actualización siempre visible ✅.

---

## 12. Funciones que se agregaron más allá del MVP, y por qué

| Función | Problema que resuelve |
|---|---|
| Ofertas con vencimiento | Los comercios ya publicaban promociones en redes; traerlas aquí con fecha de fin evita información vieja |
| Estadísticas | Sin evidencia de visitas, el comercio deja de actualizar y el catálogo envejece (amenaza a O2) |
| Varios comercios por cuenta | Dueños con sucursales |
| Perfiles comprador ⇄ Negocios | El comerciante también compra; evitar dos cuentas |
| «Yo también lo busco» y resumen público | Un pedido aislado ayudaba a una persona; con el resumen ayuda a todos los que buscan lo mismo |
| Recuperación, descarga y eliminación de cuenta | Autonomía y cumplimiento legal |

## 13. Limitaciones conocidas y siguiente paso

| Limitación | Impacto | Siguiente paso |
|---|---|---|
| Sin envío de correo (la recuperación muestra el enlace solo en desarrollo) | En producción falta el canal para enviar el enlace | Migrar a Supabase Auth (`resetPasswordForEmail`) |
| La disponibilidad la declara el comercio | Puede estar desactualizada | Ya mitigado con frescura, «Sigue igual», «No lo tenía» y alertas en el Resumen |
| Zona de referencia del comprador no guardada | Hay que elegir la zona en cada búsqueda | P2.12 de `PropuestasSeccionPerfil.md` |
| Sesiones abiertas no listables | No se puede cerrar sesión en otros dispositivos | Con Supabase Auth |
