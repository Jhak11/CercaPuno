# Propuestas para el rol comerciante (CercaPuno Negocios)

Este documento es solo la propuesta: todavía no se implementa nada. Las funcionalidades están ordenadas por **prioridad**, que combina el impacto con el esfuerzo. Las que salen del objetivo original de CercaPuno ("encontrar en comercios de Puno lo que necesitas antes de salir de casa") están marcadas como **[Fuera del alcance original]**.

## 0. Punto de partida (lo que ya existe)

| Área | Hoy | Límite actual |
|---|---|---|
| Comercio | Un comercio por cuenta: datos, horario, mapa, logo, portada y aviso con vencimiento | `tiendas.propietario` es **único**: no se puede tener una segunda sucursal |
| Productos | Alta y edición, hasta 4 fotos, disponibilidad (disponible / por confirmar / agotado), etiquetas | Sin variantes (talla, color) ni carga masiva. El precio es un solo valor |
| Ofertas | Solo texto libre en el aviso del comercio (p. ej. "10 % en chompas") | No aparece en el producto, no se puede filtrar y no vence por producto |
| Pedidos | Ver pedidos del rubro, responder "lo tengo" o "puedo conseguirlo" | Sin plantillas de respuesta ni alertas configurables |
| Resumen | Productos, agotados, por confirmar, sin actualizar en más de 15 días, respuestas y seguidores | **Sin datos de visitas**: los contactos por WhatsApp solo se guardan en el navegador del comprador (`lib/contactos.ts`) |
| Valoraciones | El comprador califica al comercio | El comerciante no puede responder |

## 1. Cómo se priorizó

- **Impacto (1–5):** cuánto ayuda a vender o a que el comprador confíe y vuelva, y a cuántos comerciantes les sirve.
- **Esfuerzo:** S (≤ 1 día), M (2–4 días), L (1 semana o más, con cambios en la base de datos).
- **Prioridad:** P1 = hacer primero (alto impacto y esfuerzo S o M). P2 = después. P3 = cuando haya tiempo o si el proyecto crece.

## 2. Resumen ordenado

| # | Funcionalidad | Impacto | Esfuerzo | Prioridad |
|---|---|:-:|:-:|:-:|
| 1 | Estadísticas del comercio (visitas, clics en WhatsApp y en "Cómo llegar", búsquedas) | 5 | M | **P1** |
| 2 | Ofertas y descuentos por producto, con vigencia | 5 | M | **P1** |
| 3 | "Sigue igual": confirmar la disponibilidad con un toque, también en lote | 4 | S | **P1** |
| 4 | Responder valoraciones | 4 | S | **P1** |
| 5 | Plantillas de respuesta y alertas de pedidos | 4 | S–M | **P1** |
| 6 | Aviso a seguidores al publicar una oferta o un producto nuevo (mejora del existente) | 4 | S | **P1** |
| 7 | Varios comercios por cuenta (sucursales) | 3 | L | P2 |
| 8 | Variantes de producto (tallas, colores, presentaciones) | 4 | L | P2 |
| 9 | Duplicar producto y carga masiva por planilla (CSV) | 3 | M | P2 |
| 10 | Horarios especiales: feriados, vacaciones, "cerrado temporalmente" | 3 | S | P2 |
| 11 | QR y enlace para compartir el comercio | 3 | S | P2 |
| 12 | Insignias de confianza (responde rápido, catálogo al día, verificado) | 3 | M | P2 |
| 13 | Medios de pago y entrega (Yape/Plin, delivery, recojo) | 3 | S | P2 |
| 14 | Apartar un producto ("guárdamelo hasta las 6 p. m.") **[Fuera del alcance original]** | 3 | L | P3 |
| 15 | Colaboradores: empleados con permisos | 2 | L | P3 |
| 16 | Reporte mensual descargable (PDF) | 2 | M | P3 |
| 17 | Mensajería dentro de CercaPuno **[Fuera del alcance original]** | 2 | L | P3 |
| 18 | Productos destacados pagados **[Fuera del alcance original]** | 2 | M | P3 |

---

## 3. Detalle de cada propuesta

### P1 · 1. Estadísticas del comercio ("¿quién visita mi página?")
- **Problema.** El comerciante no sabe si CercaPuno le sirve. Sin ese dato deja de actualizar el catálogo, y un catálogo desactualizado rompe la promesa principal de la app.
- **Propuesta.** Una sección **"Estadísticas"** en el panel, con los últimos 7 y 30 días:
  - visitas al perfil y a cada producto;
  - clics en **WhatsApp** y en **Cómo llegar**, que son la señal más cercana a una venta;
  - **búsquedas en las que apareció** y búsquedas de su rubro **sin resultados** ("12 personas buscaron *chalina de alpaca* y nadie la tenía"), que le indican qué conviene ofrecer;
  - evolución de los seguidores;
  - los 5 productos más vistos y los 5 con visitas pero sin clics. Estos últimos sugieren revisar el precio o la foto.
- **"Quién" visita, sin vigilar a nadie.** Se muestra en **agregado**, nunca la identidad: "60 % desde celular", "la mayoría entre 6 y 9 p. m.", "35 % ya te seguía". Así se respeta la Ley 29733 de Protección de Datos Personales del Perú y la confianza del comprador. No se guardan IP ni el nombre de quien visita.
- **Cambios técnicos.** Una tabla `eventos_tienda (tienda_id, producto_id, tipo, dia, conteo)` agregada **por día**, sin filas por persona. Se registra desde el servidor al mostrar la página y con `navigator.sendBeacon` en los clics. Se le aplica RLS para que solo la lea el dueño.
- **Principios.** Visibilidad del estado del sistema, que el comerciante vea su efecto. Los datos van en lenguaje claro y con una acción sugerida al lado de cada cifra, no en gráficos sin explicación.
- **Métrica de éxito.** Más comerciantes con el catálogo actualizado en los últimos 15 días.

### P1 · 2. Ofertas y descuentos por producto
- **Problema.** Hoy una promoción es un texto suelto en el aviso. No se ve en el producto, no se puede buscar y no vence sola.
- **Propuesta.**
  - En el formulario del producto, la opción **"Poner en oferta"**: precio de oferta o porcentaje, con fecha de fin y fecha de inicio opcional.
  - La tarjeta y la ficha muestran el **precio anterior tachado**, el precio nuevo y una insignia "−20 %" con texto, no solo color. Muestran también "hasta el 24 dic".
  - Un filtro **"En oferta"** en Buscar y una fila "Ofertas cerca de ti" en el inicio.
  - **Ofertas de comercio** ("10 % en toda la sección textil"): se aplican a una categoría o a etiquetas y reemplazan el aviso de texto libre en ese uso.
  - Al vencer, la oferta se retira sola. El comercio nunca muestra un precio vencido.
- **Reglas anti engaño.** El precio anterior debe haber estado publicado al menos 7 días, para evitar el "precio inflado y luego rebajado". También debe ser mayor que el precio de oferta. Las ofertas siguen sujetas al reporte "precio engañoso", que ya existe.
- **Cambios técnicos.** Una tabla `ofertas (producto_id | tienda_id + categoria_id, tipo, valor, desde, hasta)` y una vista o función `precio_vigente(producto)`. El orden por precio y los filtros usan el precio vigente.
- **Métrica de éxito.** Clics en WhatsApp en productos en oferta frente al resto.

### P1 · 3. "Sigue igual": confirmar la disponibilidad con un toque
- **Problema.** El resumen ya avisa "sin actualizar en más de 15 días", pero actualizar obliga a abrir cada producto.
- **Propuesta.**
  - Botón **"Sigue igual"** en cada fila de "Mis productos", que solo renueva la fecha de actualización.
  - **Selección múltiple**: marcar varios productos y luego "Sigue igual", "Agotado" o "Por confirmar".
  - Recordatorio semanal opcional: "Tienes 8 productos sin confirmar. ¿Siguen igual?", con un enlace directo a la lista filtrada.
- **Principios.** Eficiencia de uso y acelerador para expertos, sin quitar el camino normal.
- **Cambios técnicos.** Una acción de servidor en lote. No hace falta cambiar el esquema.

### P1 · 4. Responder valoraciones
- **Propuesta.** El comerciante puede **responder una vez** a cada valoración, y puede editar la respuesta. La respuesta se muestra debajo, con la etiqueta "Respuesta del comercio". Recibe un aviso cuando llega una valoración nueva. Este aviso ya existe y se conserva.
- **Por qué.** Una mala nota respondida con amabilidad genera más confianza que una sin responder, y da al comerciante una voz justa.
- **Cambios técnicos.** Columnas `respuesta` y `respondida_en` en `valoraciones`. La respuesta también se puede reportar.

### P1 · 5. Plantillas de respuesta y alertas de pedidos
- **Propuesta.**
  - **Plantillas** guardadas ("Lo tengo en tienda, pásate antes de las 8 p. m.") que se insertan en la respuesta con un toque.
  - **Alertas por palabra o categoría**: "avísame cuando pidan *chompa* o *Textiles*".
  - En la respuesta, **adjuntar un producto del catálogo** en vez de escribirlo. El comprador ve la tarjeta del producto con su foto y su precio.
- **Cambios técnicos.** Tabla `plantillas_respuesta`; tabla `alertas_pedidos (tienda_id, termino | categoria_id)` conectada al disparador de pedidos nuevos; columna opcional `producto_id` en `respuestas`.

### P1 · 6. Aviso a seguidores (mejora de lo que ya existe)
- **Hoy.** Los seguidores reciben un aviso cuando hay un producto nuevo o cuando un producto vuelve a tener stock.
- **Propuesta.** Avisar también cuando hay una **oferta nueva** (depende de la propuesta 2) y agrupar los avisos: un solo "Textiles Wari publicó 3 novedades", no tres avisos separados. Antes de publicar, el comerciante ve "Se avisará a 14 seguidores".
- **Límite.** Como máximo un aviso por comercio al día, para no molestar al comprador ni provocar que deje de seguirlo.

### P2 · 7. Varios comercios por cuenta (sucursales)
- **Propuesta.**
  - Una cuenta puede tener **varios comercios** (p. ej. "Textiles Wari, Centro" y "Textiles Wari, Mercado Bellavista").
  - Un **selector de comercio** en la cabecera del panel recuerda el último usado. Cada comercio tiene su propio catálogo, horario, mapa y seguidores.
  - La opción **"Copiar productos de otro comercio"** evita cargar todo dos veces.
- **Por qué no es P1.** Pocos comerciantes de Puno lo necesitarán al inicio, y el cambio es profundo: hoy casi todas las consultas del panel buscan "la tienda del propietario".
- **Cambios técnicos.**
  - Quitar `unique` de `tiendas.propietario`.
  - Guardar el comercio activo en la sesión.
  - Revisar las RLS (`es_mi_tienda` ya recibe el id del comercio, lo que ayuda) y todas las funciones que asumen un solo comercio.
  - Límite inicial de 3 por cuenta, ampliable por el administrador.
- **Riesgo.** Confusión sobre el comercio en el que se está editando. Para evitarlo, el nombre del comercio activo queda siempre visible en la cabecera y en cada confirmación ("Guardado en *Textiles Wari, Centro*").

### P2 · 8. Variantes de producto
- **Propuesta.** Tallas, colores o presentaciones (p. ej. "1 L / 4 L"), cada una con su propia disponibilidad y, si hace falta, su propio precio. La ficha muestra los chips "S · M · L · XL" y tacha los agotados.
- **Por qué importa.** Evita publicar el mismo producto 4 veces, que llena la búsqueda de duplicados, y responde a la pregunta más frecuente por WhatsApp: "¿tiene en M?".
- **Cambios técnicos.** Tabla `variantes_producto`. La disponibilidad del producto pasa a derivarse de la de sus variantes.

### P2 · 9. Duplicar producto y carga masiva
- **Propuesta.**
  - **"Duplicar"** en cada producto, para crear uno parecido cambiando solo lo necesario.
  - **Carga masiva por planilla** (CSV o Excel): primero una vista previa con los errores marcados por fila, luego "Publicar 48 productos".
- **Por qué.** El catálogo inicial es la barrera más grande para un comercio nuevo.

### P2 · 10. Horarios especiales y cierre temporal
- **Propuesta.**
  - Fechas con un horario distinto (feriados, fiestas de la Candelaria).
  - **"Cerrado temporalmente hasta…"**, que oculta el estado "Abierto" y muestra el motivo, sin ocultar el catálogo.
- **Por qué.** Hoy un comercio cerrado por vacaciones aparece "abierto" según su horario normal, y eso le hace perder la confianza del comprador.

### P2 · 11. QR y enlace para compartir
- **Propuesta.** Un **QR del comercio** listo para imprimir y pegar en el mostrador ("Mira nuestro catálogo y síguenos"), el enlace corto del comercio y un botón "Compartir en WhatsApp" con un mensaje listo.
- **Por qué.** Lleva al comprador de la tienda física a CercaPuno y aumenta los seguidores.

### P2 · 12. Insignias de confianza
- **Propuesta.** Insignias que se ganan, no que se compran:
  - **Responde rápido**: responde los pedidos en menos de 2 h de media.
  - **Catálogo al día**: más del 90 % de los productos confirmados en los últimos 15 días.
  - **Verificado**: el administrador comprobó la dirección del comercio.

  El comerciante ve qué le falta para ganar cada una.
- **Depende de** las estadísticas (1) y de "Sigue igual" (3).

### P2 · 13. Medios de pago y entrega
- **Propuesta.** Casillas en "Mi comercio" para Yape, Plin, tarjeta, efectivo, delivery (con zonas) y recojo en tienda. Se muestran como íconos con texto en el perfil y en "Lo vende", y se pueden usar como filtros en la búsqueda de comercios.

### P3 · 14. Apartar un producto **[Fuera del alcance original]**
- **Propuesta.** El comprador pide "apártamelo hasta las 6 p. m."; el comerciante acepta o rechaza, y el producto aparece como "apartado" para los demás.
- **Por qué P3.** Requiere compromisos de ambas partes, avisos y vencimientos. Acerca la app a un sistema de reservas, que va más allá de "encontrar antes de salir".

### P3 · 15. Colaboradores
- **Propuesta.** Invitar a un empleado por correo con permisos limitados, por ejemplo "solo stock y pedidos". Útil cuando el dueño no atiende el celular del negocio.

### P3 · 16. Reporte mensual descargable
- **Propuesta.** Un PDF con las estadísticas del mes, los productos más vistos, las valoraciones y los pedidos respondidos. Sirve para el comerciante y para demostrar el impacto del proyecto. Depende de la propuesta 1.

### P3 · 17. Mensajería dentro de CercaPuno **[Fuera del alcance original]**
- **Por qué P3.** WhatsApp ya cumple esta función y es lo que el comprador de Puno usa. Duplicarlo añade carga de moderación sin una ganancia clara.

### P3 · 18. Productos destacados pagados **[Fuera del alcance original]**
- **Riesgo.** Puede restar confianza al buscador si lo pagado se confunde con lo más cercano o disponible. Si se hiciera, debería ir siempre marcado como "Patrocinado" y fuera de los primeros resultados de búsqueda.

---

## 4. Hoja de ruta sugerida

| Iteración | Contenido | Por qué en este orden |
|---|---|---|
| 1 | 3 "Sigue igual" · 4 Responder valoraciones · 11 QR | Esfuerzo S, sin cambios grandes en la base de datos. Dan resultados visibles enseguida |
| 2 | 1 Estadísticas | Es la base para las insignias y el reporte, y la que más motiva al comerciante |
| 3 | 2 Ofertas · 6 Avisos a seguidores | Las ofertas necesitan avisos para tener efecto |
| 4 | 5 Plantillas y alertas · 10 Horarios especiales · 13 Pagos y entrega | Mejoras de uso diario |
| 5 | 7 Varios comercios · 8 Variantes · 9 Carga masiva | Cambios de esquema grandes: mejor juntos y con migraciones probadas en Docker antes de Supabase |
| Luego | 12, 14–18 | Según lo que digan las pruebas de usabilidad con comerciantes |

## 5. Dependencias entre propuestas
- Ofertas (2) → Avisos a seguidores (6), filtro "En oferta" y fila del inicio.
- Estadísticas (1) → Insignias (12) y Reporte (16).
- "Sigue igual" (3) → Insignia "Catálogo al día" (12).
- Varios comercios (7) afecta a todas las demás: si se hará, conviene hacerla **antes** que las propuestas 8 y 9, para no reescribirlas.

## 6. Preguntas para decidir antes de implementar
1. ¿Las ofertas son solo por producto, o también por categoría o por todo el comercio?
2. ¿Se mostrará al comerciante la cifra de "búsquedas sin resultados" de su rubro? Es muy útil, pero revela lo que buscan otros compradores, aunque sea en agregado.
3. ¿Cuántos comercios por cuenta como máximo? Se propone 3.
4. ¿Las insignias las calcula el sistema solo, o el administrador puede retirarlas?

---

## 7. Implementado (ronda P1: estadísticas, ofertas y reseñas)

Se implementaron **P1.1**, **P1.2** y **P1.4**. En P1.4 se amplió la propuesta: además de que el comercio responda, los compradores pueden **comentar** al valorar. Las migraciones son `0016_valoracion_reportable.sql` y `0017_negocios_estadisticas_ofertas_resenas.sql`. Los datos de demostración, solo para la base local, están en `db/seed-p1-demo.sql`.

### P1.1 · Estadísticas (`/negocios/estadisticas`)

**Qué se cuenta.** Visitas al perfil y a cada producto, y clics en «Cómo llegar». *(Corrección posterior: se quitaron los clics en WhatsApp y el % desde el celular; ver la sección 8).*

**Cómo se registra.**
- El navegador envía un `sendBeacon` a `/api/eventos`.
- La ruta descarta bots y valida los datos.
- La función `registrar_evento` suma en la tabla `eventos_tienda`, agregada por día, hora (hora de Lima), dispositivo y si la persona ya era seguidora.

**Qué no se cuenta.**
- No se guarda quién es cada persona.
- Las visitas del propio dueño no suman.
- Una persona suma una sola visita por pestaña y un solo clic cada 30 minutos.

**Qué muestra.**
- Periodo de 7 o 30 días, comparado con el periodo anterior. La variación se muestra con flecha y texto, nunca solo con color.
- Gráfico de visitas por día con detalle al pasar el cursor o enfocar, y la tabla con las cifras exactas.
- «Quién te visita»: % desde celular, la franja de 3 horas con más visitas y el % que ya lo seguía.
- Seguidores: total y nuevos en el periodo.
- Los 5 productos más vistos.
- Los productos «vistos, pero nadie te escribió» (3 visitas o más y ningún WhatsApp).
- «Qué puedes hacer ahora»: hasta 3 sugerencias en lenguaje simple, cada una con su enlace.
- Una nota de privacidad.

**En el Resumen** se muestra una línea con las visitas y los contactos de la semana.

**Se excluyó, por decisión del usuario,** «búsquedas en las que apareció» y «búsquedas sin resultados».

### P1.2 · Ofertas (`/negocios/ofertas` y la página de cada producto)

**Tipos de oferta.**
- **De un producto:** por porcentaje o con precio fijo, desde la sección «Oferta» de la página del producto. Antes de guardar, una vista previa muestra lo que verá el comprador. Hay una sola oferta por producto.
- **Campañas:** un porcentaje para todo el comercio o para una categoría, con nombre («Fin de año»). Se permiten hasta 5 campañas vigentes o programadas.

**Fechas.** Cada oferta tiene «desde» y «hasta», con un máximo de 60 días. **Se retira sola al vencer**: la vigencia se calcula al consultar, en `oferta_vigente`, sin tareas programadas. Estados: Vigente / Programada / Vencida, con ícono y texto. Se puede terminar una oferta antes de tiempo o borrar del historial una vencida.

**Si a un producto le alcanzan varias ofertas,** se aplica el mayor descuento.

**Regla de precio justo (anti engaño).**
- El descuento solo se aplica sobre un precio que **no subió en los últimos 7 días** (columna `precio_subio_en`, mantenida por un trigger).
- Si se sube el precio, la oferta se pausa una semana. Al intentar crear la oferta se avisa la fecha desde la que se podrá.
- Un precio de oferta tiene que ser menor que el precio actual.

**Dónde lo ve el comprador.**
- Precio nuevo, precio anterior tachado (con «Antes» para lectores de pantalla) e insignia «−20 %» en color cielo.
- Aparece en las tarjetas, la ficha («Oferta hasta el…»), el mapa, Comparar y Guardados.
- Filtro «Solo productos en oferta» y orden «Mayor descuento» en Buscar.
- Fila «Ofertas en Puno» en el inicio, que se oculta si no hay ofertas.
- Las campañas vigentes aparecen en el perfil del comercio.
- El mensaje de WhatsApp cita el precio de oferta.

### P1.4 · Reseñas y respuestas (`/negocios/valoraciones` y el perfil del comercio)

**El comprador.**
- Después de dar estrellas puede escribir un comentario opcional de 3 a 500 caracteres. Puede editarlo o quitarlo.
- Se publica como «Nombre I.» (nombre e inicial del apellido).

**El comercio.**
- Recibe una notificación con cada comentario.
- Responde desde el panel: pestañas «Sin responder» / «Todas», consejos para responder, y opción de editar o quitar la respuesta.
- La respuesta es pública y se muestra bajo el comentario, con borde cielo.
- El comprador recibe un aviso con la primera respuesta.
- En el Resumen se muestra cuántas reseñas esperan respuesta.

**Seguridad.** Por permisos de columna, el comprador no puede escribir `respuesta` y el comercio no puede cambiar las estrellas.

**Moderación.**
- Cualquier reseña se puede **reportar**: el tipo de objetivo `valoracion` es nuevo.
- La administración puede **ocultar el comentario**. Las estrellas se conservan, porque son la opinión.
- El autor ve que su comentario fue ocultado y por qué.

### Para publicar en producción

Primero se aplican `0016` y `0017` en Supabase (`node scripts/db.mjs migrate` con `DATABASE_ADMIN_URL` de producción) y después se despliega. **No** se ejecuta `seed-p1-demo.sql` en producción.

---

## 8. Correcciones y ronda P2 (varios comercios, QR y planes)

### Correcciones en Estadísticas
- **Se quitó «% desde el celular»** de «Quién te visita». Quedan las horas con más visitas y el % que ya seguía al comercio.
- **Se quitaron los clics en WhatsApp.** Abrir WhatsApp no asegura que la persona escribió, y el mensaje ocurre fuera de CercaPuno, así que la cifra podía engañar. Ya no se registran: `/api/eventos` rechaza el tipo `whatsapp`.
  - También salieron las secciones que dependían de esa cifra: «Te escribieron por WhatsApp» y «Vistos, pero nadie te escribió».
  - «Contactos» pasó a ser «pidieron cómo llegar», tanto en el gráfico como en el Resumen.
  - La nota de privacidad lo explica.
- **Panel de Valoraciones:** el resumen (promedio, valoraciones, con comentario, sin responder) es ahora una rejilla de 4 columnas que no salta de línea.

### Plan «Básico» y límites (migración `0018_planes_varios_comercios.sql`)
Los límites protegen la base de datos y dejan preparada una futura oferta de planes o suscripciones.
- La tabla **`planes`** contiene `basico`: **2 comercios por cuenta** y **20 productos por comercio**.
- La tabla **`suscripciones`** asigna un plan a cada cuenta. Sin fila, la cuenta tiene el plan Básico. El usuario no puede escribirla, así que no puede subirse de plan.
- `plan_de(usuario)` devuelve los límites de la cuenta. Los triggers `limitar_comercios` y `limitar_productos_publicados` los imponen en la base de datos, con los errores `LIMITE_COMERCIOS` y `LIMITE_PRODUCTOS`.
- **Ahora los productos ocultos también cuentan** (antes solo contaban los publicados).
- En la interfaz se ve el componente `CupoPlan`: una barra de uso («12 de 20 productos · cuentan también los ocultos»), el nombre del plan y «Próximamente, planes con más capacidad». Aparece en Mis productos, en Mi comercio y en Agregar comercio. Al llegar al límite, el botón se desactiva y el mensaje explica qué hacer.

### P2.7 · Varios comercios por cuenta
- Se quitó la restricción `unique` de `tiendas.propietario`.
- **Comercio activo:** se guarda en la cookie `cp_comercio`. Todo el panel trabaja sobre el comercio activo (`miTienda`, `misProductos`, `misRespuestas`, ofertas, estadísticas y valoraciones). Si la cookie no apunta a un comercio propio, se usa el más antiguo.
- **Selector en la cabecera del panel**, siempre visible para no editar el comercio equivocado. Lista los comercios con su número de productos, marca el activo y ofrece «Agregar comercio (1 de 2 en tu plan Básico)». Al cambiar de comercio, se vuelve a la misma sección.
- **Agregar comercio** está en `/negocios/tienda/nuevo` y usa el mismo formulario. Al guardar, ese comercio pasa a ser el activo y se pasa a publicar su primer producto.
- Las confirmaciones nombran el comercio: «Guardado en «Textiles Wari»».
- En el sitio público, los botones Seguir y Valorar se ocultan en cualquiera de los comercios propios.
- **Administración:** suspender una cuenta suspende todos sus comercios. La lista de usuarios muestra el primero.
- **Pendiente:** «Copiar productos de otro comercio». Las notificaciones (reseñas, pedidos) llevan al panel del comercio activo.

### P2.11 · QR y enlace para compartir (`/negocios/compartir`)
- **Cartel para imprimir:** nombre del comercio, QR, «Mira nuestro catálogo y síguenos» y el enlace. Al imprimir solo sale el cartel, también desde el modo oscuro.
- **Descargar QR** en PNG de 1024 px.
- **Enlace corto `/c/<slug>`:** redirige al perfil. El QR agrega `?ref=qr`.
- **Copiar enlace** y **Compartir en WhatsApp**, que abre WhatsApp con un mensaje listo y deja elegir a quién enviarlo.
- Consejos de ubicación del cartel.
- Generado con la librería `qrcode`, en el servidor: sin servicios externos.
