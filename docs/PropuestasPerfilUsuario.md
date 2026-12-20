# Propuestas para el perfil del usuario (Mi cuenta)

Este documento es solo una propuesta: todavía no se implementa nada. Las mejoras y funcionalidades nuevas están ordenadas por **prioridad**, que combina el impacto con el esfuerzo. Todas se miden contra el objetivo de CercaPuno: **"encontrar en comercios de Puno lo que necesitas antes de salir de casa"** (búsqueda directa + búsqueda inversa). Las que se salen de ese objetivo llevan la marca **[Fuera del alcance original]**.

---

## 0. Punto de partida (lo que ya existe)

| Área | Hoy | Límite actual |
|---|---|---|
| Entrada a `/cuenta` | Redirige directo a "Productos guardados" | No hay una vista de resumen: el usuario no ve de un vistazo qué cambió (respuestas nuevas, productos que volvieron a estar disponibles) |
| Navegación local | 5 pestañas: Productos guardados, Comercios que sigo, Mis pedidos, Notificaciones, Perfil | En móvil (375 px) las pestañas se desplazan y "Perfil" queda fuera de la vista. Mezcla **actividad** (guardados, pedidos) con **ajustes** (perfil) |
| Perfil | Nombre y celular opcional ("Solo lo ves tú") + rol y fecha de creación + Cerrar sesión | No muestra el correo. No se puede cambiar contraseña ni correo. El celular **no tiene uso**: el usuario no sabe para qué lo da |
| Rol | Se elige al registrarse (consumidor o comerciante) | Un consumidor que abre un comercio debe **crear otra cuenta**. Solo un administrador puede cambiar el rol (`admin_cambiar_rol`) |
| Ubicación | `/buscar` acepta `lat`, `lng`, `radio` y `zona` en la URL | No se recuerda la zona del usuario: hay que elegirla en cada búsqueda |
| Guardados | Rejilla con la disponibilidad actual | Sin aviso cuando un producto guardado vuelve a estar disponible o baja de precio |
| Pedidos | Abiertos / Cerrados o vencidos, con insignia de respuestas nuevas | Un pedido vencido no se puede **renovar**: hay que escribirlo otra vez |
| Notificaciones | Campana, página e insignias | No se pueden configurar: todos los tipos llegan siempre |
| Datos locales | Búsquedas recientes, comparador y comercios contactados viven en `localStorage` | Se pierden al cambiar de celular o de navegador; la sugerencia de valorar un comercio depende de ese dato local |
| Privacidad | Página `/privacidad` describe los datos guardados | No hay forma de **descargar** ni **eliminar** la cuenta desde la interfaz (derecho de cancelación, Ley 29733 de Protección de Datos Personales) |

---

## 1. Cómo se priorizó

- **Impacto (1–5):** cuánto ayuda al usuario a encontrar el producto antes de salir, a confiar en la plataforma o a volver a usarla.
- **Esfuerzo:** S (≤ 1 día), M (2–4 días), L (1 semana o más, con cambios en la base de datos).
- **Prioridad:** P1 = hacer primero (alto impacto, esfuerzo S o M). P2 = después. P3 = cuando haya tiempo o si el proyecto crece.
- **Tipo:** 🔧 mejora de lo que ya existe · ✨ funcionalidad nueva.

---

## 2. Resumen ordenado

| # | Propuesta | Tipo | Impacto | Esfuerzo | Prioridad |
|---|---|:-:|:-:|:-:|:-:|
| 1 | Corregir textos y dar propósito al celular | 🔧 | 3 | S | **P1** |
| 2 | Resumen de "Mi cuenta" (qué cambió desde tu última visita) | 🔧 | 5 | M | **P1** |
| 3 | Reorganizar la navegación local: "Mi actividad" y "Ajustes" | 🔧 | 4 | S | **P1** |
| 4 | Zona y ubicación de referencia guardadas en el perfil | ✨ | 5 | M | **P1** |
| 5 | "Avísame cuando esté disponible" y alertas de precio en guardados | ✨ | 5 | M | **P1** |
| 6 | Renovar un pedido vencido con un toque | 🔧 | 4 | S | **P1** |
| 7 | Seguridad de la cuenta: ver correo y cambiar contraseña | ✨ | 4 | S–M | **P1** |
| 8 | "Tengo un comercio": pasar de consumidor a comerciante sin otra cuenta | ✨ | 4 | M | **P1** |
| 9 | Eliminar la cuenta y descargar mis datos | ✨ | 4 | M | **P1** |
| 10 | Preferencias de notificaciones por tipo | ✨ | 3 | M | P2 |
| 11 | Sincronizar con la cuenta: búsquedas recientes, comercios contactados y comparador | 🔧 | 3 | M | P2 |
| 12 | "Mis valoraciones": ver, editar y quitar lo que califiqué | ✨ | 3 | S | P2 |
| 13 | Filtros y orden en guardados y comercios que sigo | 🔧 | 3 | S | P2 |
| 14 | Vistos recientemente | ✨ | 3 | S–M | P2 |
| 15 | Búsquedas guardadas con alerta ("avísame si alguien publica…") | ✨ | 4 | L | P2 |
| 16 | Estado de mis reportes | ✨ | 2 | S | P3 |
| 17 | Listas de guardados ("Útiles del colegio", "Regalo") | ✨ | 2 | M | P3 |
| 18 | Preferencias de visualización guardadas (tema, tamaño de texto, menos movimiento) | 🔧 | 2 | S | P3 |
| 19 | Foto de perfil opcional | ✨ | 1 | M | P3 |
| 20 | Sesiones abiertas y "cerrar sesión en todos los dispositivos" | ✨ | 2 | M | P3 |
| 21 | Historial de compras / pagos **[Fuera del alcance original]** | ✨ | 1 | L | P3 |

---

## 3. Detalle de cada propuesta

### P1 · 1. Corregir textos y dar propósito al celular 🔧
**Problema.**
- En "Mis pedidos" dice *"cierral pedido"* (debe ser *"cierra el pedido"*).
- El celular dice *"Solo lo ves tú. No se muestra a los comercios"*, pero no se usa en ningún flujo. Pedir un dato sin uso va contra la minimización de datos y genera desconfianza.

**Propuesta.**
- Corregir el texto.
- Decidir el uso del celular: **(a)** se usa solo si el usuario activa alertas por WhatsApp/SMS en el futuro (ver #10) y la ayuda lo dice: *"Lo usaremos solo para avisarte si lo activas en Notificaciones"*; o **(b)** quitarlo del formulario hasta que tenga un uso.

**Por qué (IHC).** Nielsen 2 (lenguaje del usuario) y transparencia: cada campo debe explicar para qué sirve.

---

### P1 · 2. Resumen de "Mi cuenta" 🔧
**Problema.** `/cuenta` redirige a Guardados. El usuario tiene que abrir cada pestaña para saber si pasó algo.

**Propuesta.** Una página de inicio de la cuenta con **tarjetas de estado**, solo las que tengan contenido:
- **Pedidos con respuestas nuevas** → "2 comercios respondieron a *Cargador Lenovo 65 W*" + botón "Ver respuestas".
- **Guardados que cambiaron** → "Volvió a estar disponible", "Bajó de S/ 45 a S/ 39", "Se agotó".
- **Comercios que sigo abiertos ahora** (máx. 3, con "Ver todos").
- **Pedidos por vencer** (menos de 24 h) → acceso a renovar (#6).
- Si todo está vacío: un estado vacío con la acción principal *Buscar productos* (botón `lago-700`) y la secundaria *Hacer un pedido* (botón negro `piedra-950`), igual que en la portada.

**Estilo.** Filetes `border-borde`, sin cajas de color. Los cambios de disponibilidad usan **los mismos colores de estado** (verde/ámbar/rojo) **siempre con ícono + texto**, nunca como decoración. Una sola acción primaria por tarjeta.

**Por qué (IHC).** Nielsen 1 (visibilidad del estado del sistema) y reconocer antes que recordar (Nielsen 6). Responde directo a HU-06 y HU-03 ("retomarlo más adelante").

---

### P1 · 3. Reorganizar la navegación local 🔧
**Problema.** Cinco pestañas de igual peso que mezclan actividad y ajustes; en móvil "Perfil" queda oculto al final del desplazamiento. "Notificaciones" duplica la campana del encabezado.

**Propuesta.**
- Pestañas de **actividad**: Resumen · Mis pedidos · Productos guardados · Comercios que sigo.
- **Ajustes** en un acceso aparte (ícono de engranaje a la derecha de las pestañas en escritorio; última fila del menú de usuario en móvil), con subsecciones: *Datos personales · Zona · Notificaciones · Seguridad · Privacidad*.
- "Notificaciones" (la lista) se mantiene accesible desde la campana y desde el Resumen; deja de ser pestaña.
- "Mis pedidos" pasa al segundo lugar: es el flujo diferencial de CercaPuno (búsqueda inversa).

**Por qué (IHC).** Arquitectura de la información antes que navegación (Cardello, NN/g): agrupar por la tarea del usuario. Ley de Hick: menos opciones de igual peso.

---

### P1 · 4. Zona y ubicación de referencia en el perfil ✨
**Problema.** La plataforma promete "cerca de ti", pero no recuerda dónde está el usuario. Cada búsqueda empieza sin zona y "Más cerca" no está disponible si no se comparte la ubicación.

**Propuesta.**
- En Ajustes → *Mi zona*: elegir **zona** (de la taxonomía existente) y, opcional, marcar un **punto en el mapa** (Leaflet, ya usado) o "Usar mi ubicación actual".
- Al buscar, la zona se aplica como **filtro sugerido** (chip quitable "Cerca de: Barrio Bellavista ✕"), y el orden "Más cerca" queda disponible por defecto.
- Al crear un pedido, la zona de interés se **prellena**.
- Guardar solo zona o coordenadas redondeadas (≈ 100 m) y explicarlo: *"No mostramos tu ubicación a nadie. Solo la usamos para ordenar resultados."*

**Datos.** Columnas `zona_id` y `lat`/`lng` opcionales en `perfiles` (RLS: solo el propio, ya existe).

**Por qué (IHC).** Prevención de errores y eficiencia (Nielsen 5 y 7): valores por defecto razonables. Cumple HU-01 ("cerca de mi zona antes de salir").

---

### P1 · 5. "Avísame cuando esté disponible" y alertas de precio ✨
**Problema.** Guardar un producto agotado no sirve de mucho: el usuario debe volver a revisar a mano.

**Propuesta.**
- En la ficha de un producto **Agotado** o **Por confirmar**: botón secundario *"Avísame cuando esté disponible"* (ícono campana, color `lago`, no de estado).
- Los productos guardados generan una notificación cuando: vuelven a **Disponible**, **bajan de precio** o el comercio **confirma** la disponibilidad.
- En la tarjeta de guardados, una línea pequeña *"Cambió desde que lo guardaste: S/ 45 → S/ 39"*.

**Datos.** Nuevos tipos de notificación (`producto_disponible`, `precio_bajo`) en el trigger de `productos` (patrón ya usado en `0005_notificaciones_limite.sql`).

**Por qué.** Es el centro del objetivo: evitar el viaje inútil. Complementa "Sigue igual" del comerciante (PropuestasComerciante #3).

---

### P1 · 6. Renovar un pedido vencido 🔧
**Problema.** Cuando un pedido vence (`expira_en`) sin encontrar el producto, el usuario debe escribirlo de nuevo.

**Propuesta.**
- En la tarjeta de un pedido vencido: botón *"Volver a publicar"* que lo reabre con un nuevo plazo; opción de editar antes.
- 24 h antes de vencer: notificación *"Tu pedido vence mañana. ¿Lo extiendes?"*.
- Al cerrar un pedido, preguntar brevemente *"¿Lo encontraste?"* (Sí, en CercaPuno / Sí, en otro lugar / No). Mide si la búsqueda inversa funciona: dato clave para validar el MVP.

**Por qué (IHC).** Control y libertad del usuario (Nielsen 3); reduce trabajo repetido. Refuerza HU-05 y HU-06.

---

### P1 · 7. Seguridad: ver correo y cambiar contraseña ✨
**Problema.** El perfil no muestra con qué correo se ingresa, y no existe "Cambiar contraseña" ni "Olvidé mi contraseña".

**Propuesta.**
- Ajustes → *Seguridad*: correo visible (solo lectura en el MVP), **cambiar contraseña** (pide la actual + la nueva con indicador de fortaleza y "Mostrar").
- En `/ingresar`: enlace *"¿Olvidaste tu contraseña?"* (queda listo al migrar a Supabase Auth, que ya trae el flujo de recuperación por correo).

**Por qué.** Sin recuperación, olvidar la contraseña equivale a perder la cuenta (pedidos, guardados, seguidos).

---

### P1 · 8. "Tengo un comercio": pasar a comerciante ✨
**Problema.** Hoy el aviso dice *"Si tienes un comercio, crea una cuenta de comerciante"*. El usuario pierde su historial y gestiona dos correos. Además, un comerciante también compra.

**Propuesta.**
- En Perfil, para consumidores: banda con tinte `cielo-50` (mismo estilo que "Abre tu comercio" en la portada): *"¿Tienes un comercio en Puno? Publica tus productos y responde pedidos."* → botón *"Abrir mi comercio"*.
- El flujo pide confirmar, cambia el rol a `comerciante` y lleva a `/negocios` con el formulario de tienda (componente `sin-tienda.tsx`).
- Queda registrado en la bitácora (como `cambiar_rol` de admin) para la moderación.
- Cambiar el aviso `solo-comerciantes` para que ofrezca este flujo en vez de "crea otra cuenta".

**Por qué.** Aumenta la oferta de comercios (lado más difícil de captar) aprovechando usuarios que ya confían en la plataforma. Se apoya en el **modo comprador** que ya existe para comerciantes.

---

### P1 · 9. Eliminar la cuenta y descargar mis datos ✨
**Problema.** No hay forma de ejercer los derechos de acceso y cancelación desde la interfaz.

**Propuesta.**
- Ajustes → *Privacidad*:
  - **Descargar mis datos** (JSON o CSV: perfil, pedidos, guardados, seguidos, valoraciones).
  - **Eliminar mi cuenta**: diálogo de confirmación (componente `confirmar.tsx`) que explica qué se borra y qué se anonimiza (las valoraciones quedan como "Usuario eliminado"); se pide escribir *ELIMINAR* o la contraseña. Botón en rojo `error`, aislado al final de la página.
- El borrado ya tiene soporte en la BD (`on delete cascade` desde `auth.users`).
- Enlazar ambas acciones desde `/privacidad`.

**Por qué.** Cumplimiento de la Ley 29733 (Perú) y confianza. Nielsen 5: confirmar las acciones irreversibles.

---

### P2 · 10. Preferencias de notificaciones ✨
- Interruptores por tipo: *Respuestas a mis pedidos* (recomendado, activado), *Productos guardados que cambian*, *Novedades de comercios que sigo*, *Pedido por vencer*.
- Opción "Resumen diario" para las novedades de comercios seguidos (evita saturar).
- Canal opcional futuro: correo o WhatsApp (aquí cobra sentido el celular del #1).
- **Por qué.** Al sumar #5 y #6 aumentará el volumen de avisos; sin control el usuario termina ignorando la campana.

### P2 · 11. Sincronizar datos locales con la cuenta 🔧
- Hoy en `localStorage`: búsquedas recientes (`buscador.tsx`), comparador (`comparador.ts`) y comercios contactados (`contactos.ts`).
- Con sesión, guardarlos en la BD y fusionarlos al ingresar; sin sesión, seguir como ahora.
- La sugerencia "¿Cómo te fue con este comercio?" funcionaría aunque el usuario cambie de celular.
- Agregar en Ajustes → Privacidad un botón *"Borrar mi historial de búsquedas"*.

### P2 · 12. "Mis valoraciones" ✨
- Lista de comercios que califiqué, con estrellas, fecha, y la respuesta del comercio (si se implementa PropuestasComerciante #4).
- Editar o quitar desde ahí (ya existen `valorarTienda` y `quitarValoracion`).
- Puede vivir dentro de "Comercios que sigo" como segunda sección, para no sumar pestañas.

### P2 · 13. Filtros y orden en guardados y comercios que sigo 🔧
- Guardados: chips *Disponible / Abierto ahora / Con oferta* y orden *Recientes · Precio · Más cerca* (usa la zona del #4).
- Acción para **quitar los agotados** de una vez.
- Comercios que sigo: ya ordena abiertos primero; agregar filtro por rubro y "Dejar de seguir" sin entrar al comercio.

### P2 · 14. Vistos recientemente ✨
- Fila "Viste hace poco" en el Resumen y en la portada (máx. 8 productos, carrusel existente `carrusel.tsx`).
- Botón "Borrar" visible. Sin sesión, solo local.

### P2 · 15. Búsquedas guardadas con alerta ✨
- Cuando una búsqueda no da resultados, además de "Hacer un pedido": *"Avísame si algún comercio lo publica"*.
- Al publicarse un producto que coincide (usa el `tsvector` de búsqueda existente) → notificación.
- Es una búsqueda inversa **pasiva**, complementaria al pedido: para quien no quiere publicar nada.
- Esfuerzo L: requiere emparejar productos nuevos con búsquedas guardadas.

### P3 · 16. Estado de mis reportes ✨
- Lista breve de lo que reporté (producto, comercio, valoración) con su estado: *En revisión / Resuelto*.
- Transparencia en la moderación; reduce reportes duplicados.

### P3 · 17. Listas de guardados ✨
- Agrupar guardados por propósito ("Útiles del colegio", "Repuestos de la moto") y compartir la lista por WhatsApp.
- Útil solo cuando un usuario guarda muchos productos; esperar a ver datos de uso.

### P3 · 18. Preferencias de visualización guardadas 🔧
- El tema claro/oscuro hoy se guarda en el navegador. Con sesión, guardarlo en el perfil.
- Agregar *Texto más grande* y respetar/forzar *Reducir movimiento* (el sitio usa `revelar.tsx` y barra de progreso).
- Accesibilidad para usuarios mayores, frecuentes en el comercio local.

### P3 · 19. Foto de perfil opcional ✨
- Hoy se usa la inicial sobre `cielo-100`: es suficiente y protege la privacidad.
- Solo tendría valor si el nombre del comprador se mostrara a los comercios (p. ej. en pedidos). Si se hace, mantener la inicial como valor por defecto.

### P3 · 20. Sesiones abiertas ✨
- Ver dispositivos con sesión activa y "Cerrar sesión en todos". Más simple tras migrar a Supabase Auth.

### P3 · 21. Historial de compras / pagos **[Fuera del alcance original]**
- El MVP deja fuera pagos y *delivery* (SCAMPER). No se recomienda; lo más cercano dentro del alcance es la pregunta *"¿Lo encontraste?"* del #6.

---

## 4. Reglas de estilo que deben respetar todas las propuestas

Tomadas de `IdentidadVisual.md` y `CorreccionesUsabilidad.md`:

1. **Un solo color de acción:** lo pulsable en `lago` (botón primario `lago-700`); la acción fuerte secundaria en negro `piedra-950`; WhatsApp en verde; lo destructivo (eliminar cuenta) en rojo `error`.
2. **Los colores de estado no decoran:** verde/ámbar/rojo solo para disponibilidad, avisos y errores, **siempre con ícono + texto**.
3. **`cielo` es un tinte:** para bandas suaves (p. ej. "Abrir mi comercio") y el entorno Negocios, no para botones.
4. **Filetes antes que cajas;** una acción principal por pantalla; tipografía Bricolage Grotesque (títulos) e Inter (interfaz).
5. **Nombrar el objeto y la acción:** "Productos guardados" (guardar) ≠ "Comercios que sigo" (seguir); los nuevos textos siguen esa regla.
6. **Accesibilidad:** áreas táctiles ≥ 44 px, contraste WCAG 2.2 AA en claro y oscuro, probado a 375 px y 1280 px, mensajes con `aria-live`.
7. **Privacidad visible:** cada dato nuevo que se pida (zona, ubicación, celular) dice en la ayuda para qué se usa y quién lo ve.

---

## 5. Hoja de ruta sugerida

| Etapa | Propuestas | Resultado |
|---|---|---|
| 1. Ajustes rápidos | #1, #3, #6 | Cuenta más clara y pedidos reutilizables, sin cambios grandes en la BD |
| 2. Cerca de ti | #4, #2, #5 | La cuenta "sabe" dónde está el usuario y le avisa de lo que le importa |
| 3. Confianza y control | #7, #8, #9, #10 | Seguridad, cumplimiento legal y paso natural a comerciante |
| 4. Continuidad | #11 – #15 | Experiencia igual en cualquier dispositivo y búsqueda inversa pasiva |
| 5. Pulido | #16 – #20 | Según datos de uso |

## 6. Cómo validar (evaluación IHC)

- **Prueba de tareas (5 usuarios, móvil):** "¿Te respondió algún comercio?", "Haz que te avisen cuando vuelva el producto agotado", "Cambia tu contraseña", "Vuelve a publicar tu pedido vencido". Medir éxito, tiempo y errores antes y después.
- **Tree testing** de la nueva navegación (#3): ¿dónde buscarías tu zona? ¿y tus valoraciones?
- **Métrica del MVP:** porcentaje de pedidos cerrados con *"Lo encontré en CercaPuno"* (#6) y de alertas de disponibilidad que terminan en un clic a WhatsApp (#5).
