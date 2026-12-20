# Propuestas para la sección «Perfil» (comprador y comerciante)

Este documento es solo una propuesta: todavía no se implementa nada. Se aplica **arquitectura de la información (IA) antes que navegación** (Cardello, NN/g; `InfoAi.txt`). Primero se hace inventario, auditoría, agrupación, taxonomía y metadatos. Después se propone la estructura, la presentación y la lista priorizada.

**Alcance.** Es la página de datos y ajustes de la cuenta en los tres entornos:

| Entorno | Ruta | Quién la ve |
|---|---|---|
| Sitio (perfil de comprador) | `/cuenta/perfil` | Consumidores, y comerciantes o administradores en su perfil de comprador |
| CercaPuno Negocios | `/negocios/perfil` | Comerciantes |
| CercaPuno Admin | `/admin/perfil` | Administradores |

Complementa `PropuestasPerfilUsuario.md`, que trata toda la sección «Mi cuenta» del comprador: guardados, pedidos y alertas. Cuando una propuesta ya está allí, se indica con su número.

---

## 1. Arquitectura de la información

### 1.1 Inventario de contenido (lo que hay hoy)

Los tres entornos usan el **mismo componente** (`components/cuenta/perfil-cuenta.tsx`), con pequeñas variaciones:

| Contenido | Comprador | Negocios | Admin |
|---|:-:|:-:|:-:|
| Título y descripción | «Mi cuenta» + pestaña «Perfil» | «Mi perfil»: *«Tus datos de cuenta y cómo te contactamos»* | Solo «Mi perfil» (sin antetítulo ni descripción) |
| Nombre (editable) | ✅ | ✅ | ✅ |
| Celular opcional: *«Solo lo ves tú. No se muestra a los comercios»* | ✅ | ✅ (mismo texto) | ✅ (mismo texto) |
| Rol y fecha de creación (texto) | ✅ («Perfil de comprador») | ✅ | ✅ |
| «Tus perfiles» con botón de cambio | Solo comerciantes y administradores | — | — |
| Avisos `solo-comerciantes` / `solo-administradores` | ✅ | — | — |
| Botón «Cerrar sesión» | ✅ | ✅ | ✅ |
| Correo de la cuenta | ❌ | ❌ | ❌ |
| Cambiar contraseña / recuperarla | ❌ | ❌ | ❌ |
| Preferencias (notificaciones, zona, tema) | ❌ | ❌ | ❌ |
| Plan y comercios de la cuenta | — | ❌ (el plan solo aparece como barra de cupo en «Mi comercio» y «Mis productos») | — |
| Privacidad: descargar o eliminar datos | ❌ | ❌ | ❌ |

### 1.2 Auditoría (problemas encontrados)

| # | Problema | Heurística afectada |
|---|---|---|
| A1 | **No se puede cambiar ni recuperar la contraseña.** Olvidarla equivale a perder la cuenta: pedidos, guardados, comercio. | Control y libertad (3), recuperarse de errores (9) |
| A2 | **No se muestra el correo** con el que se ingresa. | Visibilidad del estado (1) |
| A3 | **«Perfil» significa tres cosas distintas:** (1) esta página de datos, (2) el perfil de comprador o de Negocios del cambio estilo TikTok, (3) el «perfil público» del comercio («Ver mi perfil público»). | Consistencia (4), lenguaje del usuario (2) |
| A4 | **Los datos de la cuenta son compartidos, pero la página no lo dice.** En el perfil de comprador se lee «Perfil de comprador · creada el…». Si Luis cambia su nombre ahí, también cambia en Negocios, y no lo sabe. | Visibilidad (1), prevención de errores (5) |
| A5 | **Texto del celular equivocado en los paneles:** a un comerciante se le dice «No se muestra a los comercios». Además, el celular no tiene ningún uso, y en Negocios ya existe el «WhatsApp del comercio»: dos teléfonos sin explicar la diferencia. | Lenguaje del usuario (2), minimización de datos |
| A6 | **«Notificaciones» (sitio) y «Avisos» (paneles)** nombran lo mismo. | Consistencia (4) |
| A7 | **El aviso `solo-comerciantes` dice «crea una cuenta de comerciante»**, lo que contradice el modelo de una cuenta con dos perfiles. | Consistencia (4) |
| A8 | **Una sola sección plana:** datos personales, cambio de perfil y cerrar sesión con el mismo peso. Al añadir seguridad, preferencias y privacidad no habría dónde ponerlos. | Diseño minimalista (8), reconocer antes que recordar (6) |
| A9 | **«Cerrar sesión» como botón de la página,** al mismo nivel que «Guardar cambios». Ya está en el menú de cuenta. | Diseño minimalista (8) |
| A10 | **Admin sin antetítulo ni descripción**, distinto de Negocios. | Consistencia (4) |
| A11 | **El comerciante no ve su plan ni sus comercios a nivel de cuenta.** El selector de comercio y el cupo están dispersos por el panel. | Visibilidad (1) |

### 1.3 Agrupación (de qué depende cada dato)

La pregunta que ordena todo es **«¿esto es de la cuenta o de un perfil?»**. Así se resuelven A3, A4 y A8:

| Grupo | Ámbito | Contenido |
|---|---|---|
| **Tu cuenta** | Compartido por los dos perfiles | Nombre, celular, correo, contraseña, sesiones |
| **Notificaciones** | Propio de cada perfil (ya están separadas) | Qué avisos recibir y cómo |
| **Preferencias** | Propio de cada perfil | Comprador: zona de referencia y visualización. Negocios: alertas de pedidos por rubro, respuesta rápida |
| **Perfiles** | Cuenta | Comprador ⇄ Negocios/Admin; «Abrir mi comercio» para consumidores |
| **Plan y comercios** | Solo Negocios | Plan actual, comercios de la cuenta, límites |
| **Privacidad y datos** | Cuenta | Descargar mis datos, borrar historial, eliminar la cuenta |
| **Sesión** | Cuenta | Cerrar sesión, cerrar en todos los dispositivos |

### 1.4 Taxonomía (vocabulario controlado)

| Término | Significa | Se deja de usar para… |
|---|---|---|
| **Cuenta** | El acceso (correo, contraseña) y los datos de la persona | — |
| **Perfil** | Solo la identidad con la que se usa CercaPuno: *perfil de comprador*, *perfil de Negocios* | La página de datos (pasa a «Cuenta y ajustes») y la página pública del comercio |
| **Página del comercio** | Lo que ven los compradores en `/comercios/[slug]` | «Perfil público» → «Ver la página de mi comercio» |
| **Notificaciones** | Avisos dentro de CercaPuno, en todos los entornos | «Avisos» en los paneles (se renombra) |
| **Celular de contacto** | Teléfono personal, privado | — |
| **WhatsApp del comercio** | Teléfono público del comercio | — |

Resultado: la página se llama **«Cuenta y ajustes»** en los tres entornos. En el menú de cuenta, «Mi perfil» pasa a «Cuenta y ajustes».

### 1.5 Metadatos útiles (información descriptiva)

Son datos que ayudan a decidir sin abrir cada sección:
- **Seguridad:** «Contraseña cambiada hace 3 meses», «1 sesión abierta».
- **Completitud** (solo si aporta valor): «Falta tu celular para alertas por WhatsApp».
- **Ámbito:** una etiqueta pequeña en cada grupo, «Compartido con tus dos perfiles» o «Solo perfil de comprador».
- **Última edición** de los datos personales.

---

## 2. Estructura propuesta

```mermaid
graph TD
  A[Cuenta y ajustes] --> B[Cabecera: inicial, nombre, correo, perfiles]
  A --> C[Tu cuenta · compartido]
  C --> C1[Datos personales]
  C --> C2[Inicio de sesión y seguridad]
  A --> D[Este perfil · propio]
  D --> D1[Notificaciones]
  D --> D2[Preferencias]
  A --> E[Perfiles]
  A --> F[Plan y comercios · solo Negocios]
  A --> G[Privacidad y datos]
  A --> H[Cerrar sesión]
```

Orden por **frecuencia y riesgo**: lo que se consulta más va arriba, lo irreversible va al final y aislado.

| Grupo | Comprador | Negocios | Admin |
|---|:-:|:-:|:-:|
| Cabecera de la cuenta | ✅ | ✅ | ✅ |
| Datos personales | ✅ | ✅ | ✅ |
| Inicio de sesión y seguridad | ✅ | ✅ | ✅ |
| Notificaciones (de este perfil) | ✅ | ✅ | ✅ |
| Preferencias | Zona, visualización | Alertas de pedidos, respuesta rápida | Visualización |
| Perfiles | Cambiar a Negocios/Admin, o «Abrir mi comercio» | Cambiar a comprador | Cambiar a comprador |
| Plan y comercios | — | ✅ | — |
| Privacidad y datos | ✅ | ✅ (avisa qué pasa con el comercio) | Solo descargar |
| Cerrar sesión | ✅ | ✅ | ✅ |

---

## 3. Presentación

**Escritorio:** dos columnas. A la izquierda, un **índice fijo** de los grupos, con el mismo patrón que los filtros de `/buscar` y `nav-secciones.tsx` del comercio. A la derecha, los grupos como secciones separadas por filetes, no por cajas.

```
┌───────────────────────────────────────────────────────────────────────┐
│  (L)  Luis Quispe · luis@correo.pe                                    │
│       Perfil de comprador · también tienes TecnoPuno Accesorios ⇄     │
├──────────────────┬────────────────────────────────────────────────────┤
│ Tu cuenta        │ Datos personales          Compartido con 2 perfiles │
│  · Datos         │ Nombre [Luis Quispe      ]  Celular [9__ ___ ___]   │
│  · Seguridad     │ Para qué usamos tu celular: alertas, si las activas │
│ Este perfil      │                                   [Guardar cambios] │
│  · Notificaciones│ ────────────────────────────────────────────────── │
│  · Preferencias  │ Inicio de sesión y seguridad                        │
│ Perfiles         │ Correo     luis@correo.pe                           │
│ Privacidad       │ Contraseña ••••••••  cambiada hace 3 meses [Cambiar]│
│ Cerrar sesión    │ ────────────────────────────────────────────────── │
│                  │ …                                                   │
└──────────────────┴────────────────────────────────────────────────────┘
```

**Móvil (≤ 640 px):** la misma página con un **índice desplegable** fijo arriba («Ir a: Seguridad ▾»), o una lista al estilo de los Ajustes del celular: cada grupo es una fila con resumen («Seguridad · contraseña cambiada hace 3 meses ›») que abre su sección. Se recomienda la **lista**: es el patrón que más conocen los usuarios en el celular y cada pantalla tiene una sola acción principal.

**Reglas visuales** (de `IdentidadVisual.md`):
- Un solo botón primario `lago-700` por grupo («Guardar cambios», «Cambiar contraseña»).
- La cabecera usa la inicial sobre `cielo-100` en el perfil de comprador, y sobre `cielo-600` (Negocios) o `lago-700` (Admin) en los paneles: el color del entorno orienta.
- La etiqueta de ámbito («Compartido con tus 2 perfiles») va en `piedra-600`, con ícono de enlace. No usa colores de estado.
- «Eliminar mi cuenta» va en rojo `error`, solo, al final de «Privacidad y datos», con confirmación.
- Los colores verde, ámbar y rojo se reservan para estados. «Contraseña débil» va con ícono y texto, nunca solo con color.
- Áreas táctiles ≥ 44 px y contraste WCAG 2.2 AA en claro y oscuro.

---

## 4. Lista priorizada

- **Impacto (1–5):** cuánto mejora la confianza, el control o la orientación, y a cuántos usuarios llega.
- **Esfuerzo:** S (≤ 1 día), M (2–4 días), L (1 semana o más, con cambios en la base de datos).
- **Prioridad:** P1 = primero, P2 = después, P3 = si hay tiempo.
- **Para:** C = comprador, N = Negocios, A = Admin.

| # | Propuesta | Para | Resuelve | Impacto | Esfuerzo | Prioridad |
|---|---|:-:|:-:|:-:|:-:|:-:|
| 1 | Cambiar contraseña | C N A | A1 | 5 | S | **P1** |
| 2 | Cabecera de la cuenta con correo y perfiles | C N A | A2, A4 | 4 | S | **P1** |
| 3 | Reorganizar la página en grupos con índice («Cuenta y ajustes») | C N A | A8, A9 | 5 | M | **P1** |
| 4 | Vocabulario controlado: Cuenta / Perfil / Página del comercio / Notificaciones | C N A | A3, A6 | 4 | S | **P1** |
| 5 | Marcar qué es compartido y qué es de este perfil | C N A | A4 | 4 | S | **P1** |
| 6 | Corregir textos según el entorno (celular, aviso `solo-comerciantes`, cabecera de Admin) | C N A | A5, A7, A10 | 3 | S | **P1** |
| 7 | «¿Olvidaste tu contraseña?» (recuperación por correo) | C N A | A1 | 5 | M | **P1** |
| 8 | Privacidad y datos: descargar, eliminar la cuenta | C N A | — | 4 | M | **P1** |
| 9 | Preferencias de notificaciones por perfil | C N A | — | 4 | M | P2 |
| 10 | «Abrir mi comercio» desde el perfil de comprador | C | A7 | 4 | M | P2 |
| 11 | Plan y comercios de la cuenta | N | A11 | 3 | S | P2 |
| 12 | Zona de referencia del comprador | C | — | 4 | M | P2 |
| 13 | Preferencias del comercio: alertas de pedidos por rubro y respuesta rápida | N | — | 3 | M | P2 |
| 14 | Sesiones abiertas y «cerrar sesión en todos los dispositivos» | C N A | A9 | 3 | M | P2 |
| 15 | Cambiar el correo con verificación | C N A | — | 2 | M | P3 |
| 16 | Preferencias de visualización guardadas en la cuenta | C N A | — | 2 | S | P3 |
| 17 | Verificar el celular (código por SMS o WhatsApp) | C N | A5 | 2 | L | P3 |
| 18 | Actividad de la cuenta (inicios de sesión, cambios de contraseña) | C N A | — | 2 | M | P3 |
| 19 | Foto de perfil opcional | C | — | 1 | M | P3 |

---

## 5. Detalle de cada propuesta

### P1 · 1. Cambiar contraseña
- En «Inicio de sesión y seguridad»: botón secundario *Cambiar contraseña* que abre un diálogo con *Contraseña actual*, *Nueva contraseña* (con «Mostrar» e indicador de fortaleza: ícono + texto) y *Confirmar*.
- Validación igual que en el registro: 8 a 72 caracteres. La nueva debe ser distinta de la actual.
- Al terminar: mensaje *«Contraseña actualizada»* (`aria-live`) y la línea pasa a «Cambiada hoy».
- **Técnica:** server action con `bcrypt.compare` de la actual y `bcrypt.hash` de la nueva sobre `auth.users`, como ya hace `ingresar`. Se guarda la fecha de cambio (columna nueva `password_cambiada_en`) para el metadato. En Supabase se reemplaza por `auth.updateUser`.
- **Por qué primero:** es lo único que falta para que la cuenta sea autónoma. Esfuerzo bajo.

### P1 · 2. Cabecera de la cuenta
- Inicial con el color del entorno, nombre, **correo** y una línea de perfiles: *«Perfil de comprador · también tienes TecnoPuno Accesorios ⇄»*, donde el nombre abre el cambio de perfil con su pantalla de transición.
- Para consumidores: *«Cuenta de comprador»*, y si se implementa la #10, el enlace «¿Tienes un comercio?».
- Orienta en un vistazo: quién soy, con qué correo entro y en qué perfil estoy.

### P1 · 3. Reorganizar la página en grupos
- Se aplica la estructura de la sección 2, con un índice fijo en escritorio y una lista de ajustes en móvil.
- Una sola acción primaria por grupo. «Cerrar sesión» pasa al último grupo, como enlace de texto: ya está en el menú de cuenta.
- En el sitio, la pestaña «Perfil» de «Mi cuenta» se renombra *Cuenta y ajustes*, con ícono de engranaje, y pasa al final, separada de las pestañas de actividad (ver #3 de `PropuestasPerfilUsuario.md`).
- **Técnica:** el componente compartido `PerfilCuenta` recibe `entorno: "sitio" | "negocios" | "admin"` en lugar de `enPanel`, y cada grupo es un componente propio. Así los tres entornos comparten la estructura sin duplicar código.

### P1 · 4. Vocabulario controlado
- Aplicar la tabla 1.4:
  - «Mi perfil» → *Cuenta y ajustes*.
  - «Avisos» → *Notificaciones* en los paneles.
  - «Ver mi perfil público» → *Ver la página de mi comercio*.
- La palabra *perfil* queda solo para *perfil de comprador* y *perfil de Negocios*, el mismo término del selector «Tus perfiles» y de la pantalla de transición.
- Revisar con `grep` los textos de `nav-negocios.tsx`, `menu-panel.tsx`, `menu-usuario.tsx`, `app/negocios/page.tsx` y `components/ayuda/preguntas.tsx`.

### P1 · 5. Compartido vs. propio de este perfil
- Etiqueta en cada grupo, *Compartido con tus 2 perfiles* o *Solo en tu perfil de comprador*, visible únicamente para quien tiene dos perfiles.
- Al guardar el nombre: *«Guardado. Se verá igual en tu perfil de Negocios.»*
- Evita la sorpresa de A4 sin separar datos que deben seguir siendo uno solo: el nombre de la persona es uno.

### P1 · 6. Textos según el entorno
- **Celular:**
  - Comprador: *«Privado. Lo usaremos solo para alertas, si las activas.»*
  - Negocios: *«Tu celular personal, privado. El que ven los compradores es el WhatsApp del comercio, en Mi comercio.»* con enlace.
  - Si el celular sigue sin uso, quitarlo hasta implementar la #9 (alertas).
- **Aviso `solo-comerciantes`:** *«CercaPuno Negocios es para comerciantes. ¿Tienes un comercio? Ábrelo con tu misma cuenta.»* con enlace a la #10, en lugar de «crea una cuenta».
- **Admin:** `TituloPanel` con antetítulo «CercaPuno Admin» y descripción, como en Negocios.

### P1 · 7. Recuperar la contraseña
- Enlace *«¿Olvidaste tu contraseña?»* en `/ingresar` → se pide el correo → se envía un enlace de un solo uso, que vence en 30 minutos, a una página para crear la nueva contraseña.
- El mensaje es siempre el mismo, exista o no el correo: *«Si hay una cuenta con ese correo, te enviamos un enlace.»* Así no se revela qué correos están registrados.
- **Dependencia:** necesita envío de correo. En local se puede mostrar el enlace en la consola del servidor. Con Supabase Auth el flujo ya viene hecho (`resetPasswordForEmail`), así que conviene implementarlo junto con la migración.

### P1 · 8. Privacidad y datos
- *Descargar mis datos* (JSON): cuenta, pedidos, guardados, seguidos, valoraciones y, en Negocios, comercio y productos.
- *Eliminar mi cuenta*:
  - El diálogo de confirmación pide la contraseña y explica qué se borra y qué se anonimiza: las valoraciones quedan como «Usuario eliminado».
  - En Negocios avisa además que **el comercio y sus productos dejan de mostrarse**, y ofrece primero *Pasar a cuenta de comprador*, que conserva la cuenta y cierra el comercio.
- Ley 29733 de Protección de Datos Personales (Perú), derecho de cancelación. Coincide con la #9 de `PropuestasPerfilUsuario.md`.

### P2 · 9. Preferencias de notificaciones por perfil
- Ya están separadas por perfil. Falta que el usuario elija:
  - Comprador: *Respuestas a mis pedidos*, *Novedades de comercios que sigo*, *Respuestas a mis reseñas*.
  - Negocios: *Pedidos nuevos de mi rubro* (todos, solo de mi zona o ninguno), *Valoraciones nuevas*.
- Los avisos de moderación no se pueden desactivar: se explica por qué.
- **Técnica:** tabla `preferencias_notificacion (usuario_id, perfil, tipo, activa)` consultada por los triggers de `notificaciones`.

### P2 · 10. «Abrir mi comercio» desde el perfil de comprador
- En «Perfiles», para consumidores: banda con tinte `cielo-50` → confirmar → la cuenta pasa a tener también el perfil de Negocios y se abre el formulario de comercio.
- Queda en la bitácora. Detalle en la #8 de `PropuestasPerfilUsuario.md`.

### P2 · 11. Plan y comercios de la cuenta (Negocios)
- Plan actual («Básico»), comercios usados de los permitidos y productos por comercio, con el componente `cupo-plan.tsx` que ya existe.
- Lista de los comercios de la cuenta con acceso directo a cada uno y *Agregar comercio* si el plan lo permite. Hoy esto solo está en el selector del encabezado.

### P2 · 12. Zona de referencia (comprador)
- *Mi zona* (taxonomía de zonas) y, opcional, un punto en el mapa con precisión reducida.
- Se usa para prellenar filtros y pedidos. Detalle en la #4 de `PropuestasPerfilUsuario.md`.

### P2 · 13. Preferencias del comercio (Negocios)
- *Alertas de pedidos*: rubros adicionales al principal y zonas de interés.
- *Respuesta rápida*: plantillas de mensaje para responder pedidos (#5 de `PropuestasComerciante.md`).
- Son preferencias **del perfil de Negocios**, no del comercio público. Por eso van aquí y no en «Mi comercio».

### P2 · 14. Sesiones abiertas
- Lista de dispositivos con sesión (navegador, fecha) y *Cerrar sesión en todos los demás*.
- Hoy la sesión es un JWT en cookie. Haría falta guardar un identificador de sesión o una versión de la cuenta para invalidar tokens. Se simplifica con Supabase Auth.
- Cambiar la contraseña (#1) debería ofrecer cerrar las demás sesiones.

### P3 · 15. Cambiar el correo
- Exige confirmar desde el correo nuevo. Hasta entonces se mantiene el anterior.

### P3 · 16. Preferencias de visualización
- Tema claro u oscuro, *Texto más grande* y *Reducir movimiento*, guardados en la cuenta y no solo en el navegador.

### P3 · 17. Verificar el celular
- Solo si el celular pasa a usarse para alertas (#9). Requiere un proveedor de SMS o WhatsApp.

### P3 · 18. Actividad de la cuenta
- Últimos inicios de sesión y cambios sensibles (contraseña, correo, perfiles), como en la bitácora del admin pero de la propia cuenta.

### P3 · 19. Foto de perfil
- Opcional. La inicial ya identifica y protege la privacidad. Solo tiene sentido si el nombre del comprador llega a mostrarse a los comercios.

---

## 6. Hoja de ruta sugerida

| Etapa | Propuestas | Resultado |
|---|---|---|
| 1. Orden y lenguaje | #4, #6, #5, #2 | Vocabulario coherente; se entiende qué es compartido. Solo cambian textos y la cabecera |
| 2. Seguridad | #1, #3 | Página reorganizada con «Inicio de sesión y seguridad» y cambio de contraseña |
| 3. Con Supabase Auth | #7, #14, #15 | Recuperación, sesiones y cambio de correo con el flujo estándar |
| 4. Control del usuario | #8, #9, #12, #13 | Privacidad, notificaciones y preferencias por perfil |
| 5. Negocios y crecimiento | #10, #11 | Paso a comerciante y vista del plan |
| 6. Pulido | #16 – #19 | Según datos de uso |

## 7. Cómo validar (evaluación IHC)

- **Card sorting cerrado** con 5 compradores y 3 comerciantes: repartir 15 tarjetas (nombre, celular, contraseña, zona, notificaciones de pedidos, plan, eliminar cuenta…) entre los grupos de la sección 1.3. Confirmar que «compartido» y «de este perfil» coinciden con su modelo mental.
- **Tree testing** de la estructura: *«¿Dónde cambias tu contraseña?»*, *«¿Dónde dejas de recibir avisos de pedidos de tu rubro?»*, *«¿Dónde ves cuántos comercios te permite tu plan?»*.
- **Prueba de tareas en móvil:** cambiar la contraseña, cambiar de perfil desde «Cuenta y ajustes» y explicar con sus palabras si el nombre cambia en los dos perfiles (mide la #5).
- **Revisión de vocabulario:** pedir a 3 usuarios que expliquen «perfil», «cuenta» y «página del comercio» antes y después de la #4.
