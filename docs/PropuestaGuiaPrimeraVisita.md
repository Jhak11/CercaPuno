# Propuesta: guía para la primera visita (onboarding)

> Documento de propuesta. No describe código implementado: plantea qué elementos guiarían a una persona la primera vez que entra a CercaPuno, por qué (principios de IHC) y cómo se medirían.

---

## 1. Problema

CercaPuno mezcla ideas que no todo visitante conoce de antemano:

| Concepto propio de la plataforma | Duda típica de quien llega por primera vez |
|---|---|
| Buscar **productos** en comercios del barrio, no comprar en línea | "¿Dónde está el carrito? ¿Cómo pago?" |
| Contacto por **WhatsApp** con el comercio | "¿La compra pasa por aquí o por WhatsApp?" |
| Estados **Disponible / Por confirmar / Agotado** y la marca "Actualizado hace…" | "¿Puedo confiar en que lo tienen?" |
| **Pedidos** (búsqueda inversa: pides y los comercios responden) | "¿Qué pasa si no encuentro lo que busco?" |
| **Distancia** y "Cómo llegar" (usa la ubicación) | "¿Por qué me pide mi ubicación?" |
| **Guardar**, **Mis tiendas** y **Comparar** | "¿Para qué sirve cada corazón o ícono?" |
| Para comerciantes: publicar, **control de stock**, «Sigue igual» | "¿Qué hago primero? ¿Cada cuánto actualizo?" |

Sin guía, el usuario aprende probando, y quien no entiende el modelo (no se compra aquí, se consulta y se va a la tienda) puede salir en el primer minuto.

**Objetivo:** que en menos de un minuto un comprador entienda *qué es*, *cómo busca* y *cómo contacta*, y que un comerciante llegue a su **primer producto publicado**. Todo sin bloquear a quien ya sabe qué hacer.

---

## 2. Principios de IHC que guían la propuesta

1. **Paradoja del usuario activo (Carroll y Rosson).** La gente no lee manuales: quiere actuar enseguida. → Nada de recorridos largos al inicio. La ayuda aparece **cuando se necesita**, en el lugar donde se necesita.
2. **Revelación progresiva.** Primero lo esencial (buscar → ver → contactar). Los conceptos secundarios (comparar, pedidos, Mis tiendas) se explican la primera vez que el usuario se los encuentra.
3. **Reconocer antes que recordar (Nielsen #6).** Las pistas van junto al elemento, no en una pantalla aparte que luego hay que recordar.
4. **Control y libertad (Nielsen #3).** Toda guía se puede **omitir**, **cerrar con Esc** y **volver a ver** desde Ayuda.
5. **Estética minimalista (Nielsen #8).** Una sola pista visible a la vez, con un máximo de unas 20 palabras.
6. **Ayuda y documentación (Nielsen #10).** Ayuda breve y orientada a la tarea, que siempre enlaza a "Cómo funciona" y a las preguntas frecuentes que ya existen.
7. **Aprender haciendo / instrucción minimalista.** La mejor guía es una **primera tarea real con éxito** (encontrar un producto, publicar uno), no una explicación.
8. **Coherencia (Nielsen #4).** Las pistas usan el mismo vocabulario que la interfaz (`lib/taxonomia.ts`): "Disponible según comercio", "Por confirmar", "Pedido".
9. **Accesibilidad (WCAG 2.2).** Foco gestionado, anuncios con `aria-live`, contraste AA, respeto de `prefers-reduced-motion` y nada que dependa solo del color o del cursor.

**Lo que se descarta a propósito:** el carrusel de bienvenida de 4–5 pantallas antes de usar la app. Retrasa la tarea, la mayoría lo salta y lo que se ve ahí no se recuerda.

---

## 3. Sistema propuesto: 6 elementos en capas

```
Capa 1 · Entender      → [E1] Franja de bienvenida (1 vez, inicio)
Capa 2 · Hacer         → [E2] Búsqueda sugerida  ·  [E3] Pistas contextuales (justo a tiempo)
Capa 3 · Profundizar   → [E4] Estados vacíos que enseñan · [E5] Lista "Primeros pasos" (comerciante)
Siempre disponible     → [E6] Centro de ayuda / "Ver guía otra vez"
```

### E1. Franja de bienvenida (comprador y visitante)

- **Dónde:** en el inicio, entre el buscador principal y "Explora por categoría". **No es un modal**: no tapa el buscador.
- **Contenido:** tres pasos con ícono, una línea por paso y el vocabulario de la plataforma.

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ¿Primera vez en CercaPuno?                                          [×]  │
│                                                                          │
│ 🔍 Busca          📍 Compara cerca        💬 Consulta y ve                │
│ Escribe lo que    Mira precio, si lo      Escribe al comercio por        │
│ necesitas.        tienen y a qué          WhatsApp y confirma antes      │
│                   distancia está.         de ir. Aquí no se paga.        │
│                                                                          │
│ [Probar con "cargador"]   Ver cómo funciona →                            │
└──────────────────────────────────────────────────────────────────────────┘
```

- **Reglas:** se muestra hasta que la persona la cierra (×), hace su primera búsqueda o abre un producto (en ese momento ya entendió). Ocupa como máximo unos 160 px de alto en móvil.
- **Por qué:** crea el **modelo mental correcto** (consultar e ir, no comprar en línea) en el primer vistazo, sin interrumpir.

### E2. Búsqueda sugerida (primera tarea con éxito)

- En el buscador vacío de la primera visita, mostrar **3 chips de ejemplo** con búsquedas que siempre dan resultados (p. ej. "foco LED", "cargador", "guantes de lana"), elegidas entre productos con stock.
- El botón "Probar con…" de E1 hace lo mismo.
- **Por qué:** el usuario llega a una página de resultados llena en **un toque**. Una primera búsqueda sin resultados es el peor arranque posible.

### E3. Pistas contextuales "justo a tiempo"

Pequeñas burbujas (popover anclado) que aparecen **una sola vez**, la primera vez que el usuario llega a cada lugar. Nunca hay más de una a la vez y se cierran con "Entendido", con × o con Esc.

| # | Disparador (primera vez que…) | Ancla | Texto propuesto |
|---|---|---|---|
| P1 | ve una página de resultados | Check verde de la primera tarjeta | "✓ = el comercio dice que lo tiene. La fecha indica cuándo lo actualizó." |
| P2 | ve un producto "Por confirmar" | La píldora | "El comercio no lo actualiza hace más de 15 días. Pregúntale antes de ir." |
| P3 | abre la ficha de un producto | Botón de WhatsApp | "Consulta aquí: el mensaje ya va escrito con el producto y el precio." |
| P4 | abre los filtros o el mapa | Control "Cerca de mí" | "Usamos tu ubicación solo para calcular distancias. No la guardamos." |
| P5 | toca Comparar por primera vez | Barra del comparador | "Agrega hasta 4 productos y míralos lado a lado." |
| P6 | una búsqueda no da resultados | Botón "Hacer un pedido" | "Pídelo y los comercios que lo tengan te responden." |

- **Comportamiento:** aparece unos 600 ms después de que la vista se estabiliza (para no sumarse a la carga). Si el usuario está escribiendo o desplazándose, espera. **Máximo 2 pistas por sesión**, para no volverse molesto.
- **Por qué:** es revelación progresiva pura. Cada concepto se explica en el momento en que tiene sentido y junto al elemento (reconocer antes que recordar).

### E4. Estados vacíos que enseñan

Los espacios vacíos de la primera visita son la mejor oportunidad para guiar, porque el usuario **ya está mirando ese lugar**. Proponemos que cada uno diga *qué es*, *para qué sirve* y *cuál es la acción siguiente*:

| Pantalla vacía | Mensaje y acción |
|---|---|
| **Guardados** | "Toca ♡ en un producto para tenerlo a mano y revisar si cambió su precio." → [Buscar productos] |
| **Mis tiendas** | "Sigue a tus comercios de confianza para enterarte de sus ofertas y novedades." → [Ver comercios] |
| **Comparar** | "Elige hasta 4 productos con «Comparar» y míralos lado a lado." (con una mini ilustración de la tarjeta) |
| **Mis pedidos** | "¿No lo encuentras? Describe lo que buscas y los comercios te responden con precio." → [Hacer un pedido] |
| **Búsqueda sin resultados** | Sugerir otra forma de escribirlo, quitar filtros y la pista P6. |

- **Por qué:** cumple la heurística 10 sin documentación aparte y no añade ningún componente nuevo a las pantallas que ya tienen contenido.

### E5. Lista "Primeros pasos" del comerciante

Al entrar por primera vez al panel (`/negocios`), una tarjeta fija arriba del Resumen con **progreso visible**:

```
┌─ Primeros pasos · 2 de 5 ─────────────────────────── ▓▓▓▓░░░░░░ ─┐
│ ✓ Crea tu comercio                                              │
│ ✓ Agrega tu ubicación en el mapa                                │
│ ○ Publica tu primer producto            [Publicar producto]     │
│ ○ Registra tu horario de atención                               │
│ ○ Comparte tu catálogo por WhatsApp                             │
│                                             Ocultar esta lista  │
└─────────────────────────────────────────────────────────────────┘
```

- Los pasos se **marcan solos** según datos reales (hay producto, hay horario, hay coordenadas). No se piden confirmaciones manuales.
- Al completar los 5 pasos: un mensaje breve de logro ("¡Tu comercio está listo! Los compradores ya pueden encontrarte") y la tarjeta desaparece.
- **Pistas del comerciante** (mismo sistema que E3):
  - En el primer producto publicado, sobre el control de stock: "Un toque cambia Disponible ↔ Agotado. Si pasan 15 días sin revisarlo, el comprador lo verá «Por confirmar»."
  - La primera vez que aparece «Sigue igual»: "¿No cambió nada? Tócalo y el producto vuelve a «Disponible»."
- **Por qué:** el *efecto de progreso dotado* (empezar con pasos ya marcados) y el efecto Zeigarnik (las tareas incompletas se recuerdan) motivan a terminar. Que los pasos se marquen solos evita trabajo extra y errores.

### E6. Volver a ver la guía

- En la página **Ayuda / Preguntas frecuentes** y en el menú de cuenta: "Ver guía de primeros pasos". Reinicia E1 y E3, y en comerciantes muestra otra vez E5 si la habían ocultado.
- En el pie de cada pista E3: un enlace "Más ayuda" a la pregunta frecuente relacionada.
- **Por qué:** control y libertad. Quien cerró la guía demasiado pronto puede recuperarla.

---

## 4. Recorrido de la primera visita (comprador)

```
Llega al inicio
  └─ ve E1 (bienvenida en 3 pasos)  ──[Probar con "cargador"]──┐
  └─ o escribe su propia búsqueda ─────────────────────────────┤
                                                               ▼
                                     Resultados  →  P1 (✓ y fecha)
                                                               │
                                     Abre un producto → P3 (WhatsApp)
                                                               │
                                     Consulta por WhatsApp  ✔ primera tarea completada
                                                               │
                          (más adelante, solo si los usa) P2 · P4 · P5 · P6 · E4
```

Para quien ya sabe qué hacer, el costo es cero: escribe en el buscador, E1 desaparece y solo verá, como mucho, dos burbujas que se cierran con un toque.

---

## 5. Reglas de diseño e interacción

| Regla | Detalle |
|---|---|
| Una pista a la vez | Hay una cola central: si se cumplen dos disparadores, sale la de mayor prioridad y la otra espera a otra vista. |
| Tope por sesión | Como máximo 2 pistas E3 por sesión. |
| Nunca bloquear | Sin fondos oscuros ni modales. El usuario puede seguir usando la página con la pista abierta. |
| Cierre | "Entendido", × y Esc. Al cerrar, el foco vuelve al elemento ancla. |
| Teclado y lector de pantalla | La pista se anuncia con `aria-live="polite"` y se relaciona con el ancla mediante `aria-describedby`. No roba el foco al aparecer. |
| Movimiento | Aparición con fundido de 150 ms. Con `prefers-reduced-motion`, sin animación. |
| Móvil | La pista se ancla arriba o abajo del elemento sin tapar la barra de acción fija ni la de pestañas. Área táctil mínima de 44 px. |
| Tono | Segunda persona, frases cortas y verbos de acción. Se explica el *para qué*, no el *cómo funciona por dentro*. |
| Identidad visual | Fondo `lago-900` con texto blanco (contraste AA) y la tipografía de la plataforma. Nada de mascotas ni globos con exceso de color. |

---

## 6. Persistencia (qué se recuerda y dónde)

| Usuario | Dónde se guarda | Qué se guarda |
|---|---|---|
| Visitante sin cuenta | `localStorage` (`cercapuno.guia`) | `{ bienvenida: "cerrada" \| "completada", pistas: ["P1","P3"], version: 1 }` |
| Con cuenta | Columna `guia jsonb` en `perfiles`, sincronizada al iniciar sesión (se une con lo que haya en `localStorage`) | Lo mismo, más el estado de E5 en comerciantes |

- **Versión de la guía:** si en el futuro cambia un concepto (como pasó con «Por confirmar»), se sube `version` y **solo** se vuelve a mostrar la pista afectada, no toda la guía.
- No se guarda ningún dato personal. Solo qué pistas se vieron.

---

## 7. Medición (cómo saber si funciona)

Se pueden reutilizar los eventos de analítica que ya registra la plataforma (`registrar_evento`) añadiendo algunos tipos:

| Indicador | Cálculo | Meta orientativa |
|---|---|---|
| Activación del comprador | % de visitas nuevas que abren al menos un producto en la primera sesión | +20 % frente a la línea base |
| Primera consulta | % de visitas nuevas que tocan WhatsApp en la primera sesión | +10 % |
| Tiempo hasta el primer resultado | Segundos desde la llegada hasta ver resultados | < 30 s (mediana) |
| Omisión de la guía | % que cierra E1 sin interactuar | Alto es normal. Si supera el 80 %, revisar el texto. |
| Activación del comerciante | % de comercios nuevos con al menos 1 producto publicado en 24 h | +25 % |
| Molestia | % que cierra pistas en menos de 1 s, repetidamente | < 15 % |

**Validación cualitativa (curso de IHC):** prueba de usabilidad con 5 participantes nuevos (3 compradores y 2 comerciantes) con pensamiento en voz alta. Tareas: "Encuentra un cargador cerca y consulta si lo tienen", "¿Qué significa *Por confirmar*?" y "Publica tu primer producto". Comparar la versión **con guía** y **sin guía** (tasa de éxito, tiempo y errores) y aplicar el cuestionario SUS al final.

---

## 8. Plan de implementación sugerido (por etapas)

| Etapa | Alcance | Esfuerzo |
|---|---|---|
| 1 | E1 (franja de bienvenida) + E2 (búsquedas sugeridas) + persistencia en `localStorage` | Bajo |
| 2 | E4 (revisar los textos de los estados vacíos que ya existen) | Bajo |
| 3 | E5 (Primeros pasos del comerciante, calculados a partir de los datos) | Medio |
| 4 | E3 (componente `PistaGuia` + cola central + 6 pistas) | Medio |
| 5 | E6 (volver a ver la guía), sincronización con la cuenta y eventos de medición | Bajo-medio |

Las etapas 1 y 2 entregan la mayor parte del valor (modelo mental y primera tarea con éxito) con muy poco código. Las demás se pueden decidir después de la prueba de usabilidad.

---

## 9. Resumen

La propuesta reemplaza el típico "tour" por un **sistema de guía ligero y en capas**: una bienvenida que explica el modelo en tres pasos, una primera búsqueda que siempre funciona, pistas breves que aparecen solo cuando un concepto se vuelve relevante, estados vacíos que enseñan, una lista de progreso para comerciantes y la posibilidad de volver a ver la guía. Todo se puede omitir, es accesible y se puede medir, en línea con la paradoja del usuario activo, la revelación progresiva y las heurísticas de Nielsen.
