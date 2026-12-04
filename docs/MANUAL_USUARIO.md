# Manual de usuario — Atención al Paciente

Guía paso a paso de cada pantalla de la consola del Centro Médico San Bernardino. Está escrita para
el personal de las áreas que la usa a diario, sobre todo en tableta.

> **Qué es y qué no es.** La consola sirve para atender mejor al paciente: registrar sus
> requerimientos, pasarlos entre áreas, responderle por WhatsApp y medir cómo se atiende. **No** es
> un sistema clínico: no guarda diagnósticos ni historias médicas, y **no** gestiona citas.

## Contenido

1. [Antes de empezar](#1-antes-de-empezar)
2. [Casos](#2-casos)
3. [Detalle de un caso](#3-detalle-de-un-caso)
4. [Tareas de un caso](#4-tareas-de-un-caso)
5. [Pacientes](#5-pacientes)
6. [Conversaciones (WhatsApp)](#6-conversaciones-whatsapp)
   - [Directorio de consultorios](#6b-directorio-de-consultorios)
   - [Encuesta en la tableta](#6c-encuesta-en-la-tableta)
7. [Notificaciones](#7-notificaciones)
8. [Paneles](#8-paneles)
9. [Informes](#9-informes)
10. [Usuarios](#10-usuarios-solo-administradores)
11. [Mi cuenta](#11-mi-cuenta)
12. [Problemas frecuentes](#12-problemas-frecuentes)
13. [Glosario](#13-glosario)

---

## 1. Antes de empezar

### 1.1 Los cuatro conceptos

| Concepto | Qué es |
|---|---|
| **Paciente** | La persona atendida. Se registra una sola vez, con nombre, apellido, cédula, teléfono y correo. |
| **Caso** | Un requerimiento del paciente que una o varias áreas deben resolver. Ejemplo: «Resultados retrasados». Puede nacer en la sala o desde un chat. |
| **Conversación** | El chat de WhatsApp con el paciente. Un caso y una conversación son cosas distintas: un caso puede tener chat o no, y cerrar uno no cierra el otro. |
| **Tarea** | Un contacto con el paciente que alguien debe hacer: **Llamar**, **WhatsApp** o **Correo**. Se asigna a una persona, de cualquier área. |

### 1.2 Cada persona usa su cuenta

Cada persona tiene su propia cuenta y todo lo que hace queda registrado **a su nombre**: quién creó
un caso, quién cambió su etapa, quién completó una tarea. Por eso:

- **No comparta su cuenta** ni su contraseña, aunque la tableta sea del área.
- **Cierre sesión al terminar.** Si deja la sesión abierta, lo que haga la siguiente persona quedará a su nombre.
- Su nombre aparece siempre abajo en el menú lateral, para saber con qué cuenta se está trabajando.

### 1.3 Entrar y salir

1. Abra la dirección de la consola en el navegador.
2. Escriba su **correo** y su **contraseña**.
3. Pulse **Entrar**. Llegará a la pantalla **Casos**.
4. Para salir, pulse el icono de salida (abajo en el menú lateral) o **Salir**.

**Primera vez.** Su cuenta la crea un administrador. Le llegará un correo «Active su cuenta de
Atención al Paciente»: pulse **Crear mi contraseña**, escríbala dos veces y pulse **Crear contraseña y
entrar**. El enlace vence en 72 horas y solo sirve una vez; si venció, pida otro al administrador.

**¿Olvidó su contraseña?**

1. En la pantalla de entrada, pulse **¿Olvidó su contraseña?**.
2. Escriba su correo y pulse **Enviar enlace**.
3. Abra el correo «Restablezca su contraseña» y pulse el botón. El enlace vence en una hora.
4. Escriba la nueva contraseña dos veces y pulse **Guardar y entrar**.

Por seguridad, la pantalla dice lo mismo exista o no la cuenta. Si no le llega, revise el correo no
deseado o pida ayuda a un administrador. Al cambiar la contraseña se cierran sus demás sesiones.

### 1.4 Roles: qué puede hacer cada persona

Hay tres roles. Los **empleados** (rol *Agente*) trabajan los casos de todas las áreas; los
**supervisores** además miden; los **administradores** además configuran.

| Puede… | Agente | Supervisor | Administrador |
|---|:-:|:-:|:-:|
| Crear casos y gestionarlos (etapas, asignar, transferir, editar, notas) | ✓ | ✓ | ✓ |
| Ver la historia de los casos, incluido el chat del que nacieron | ✓ | ✓ | ✓ |
| Asignar tareas a cualquier persona, completarlas y cancelarlas | ✓ | ✓ | ✓ |
| Registrar, buscar y editar pacientes | ✓ | ✓ | ✓ |
| Hacerle la encuesta al paciente en la tableta (**Encuesta**) | ✓ | ✓ | ✓ |
| Atender los chats de WhatsApp de su área | ✓ | ✓ | ✓ |
| Ver todos los chats, incluidos los del bot | | ✓ | ✓ |
| Ver **Paneles** e **Informes** | | ✓ | ✓ |
| Simular mensajes de prueba (fuera de producción) | | ✓ | ✓ |
| Crear y gestionar cuentas (**Usuarios**) | | | ✓ |
| Configurar áreas, motivos, preguntas del bot y horarios | | | ✓ |

Cada persona puede ver lo que su rol le permite en **Mi cuenta**, bajo «Qué puede hacer». Si una
pantalla no está en su menú, no tiene permiso para usarla; si entra por un enlace, verá un aviso.

### 1.5 El menú lateral

Está a la izquierda (en el teléfono, abajo). Cada sección es un icono con su nombre.

| Sección | Para qué sirve | Quién la ve |
|---|---|---|
| **Casos** | Gestionar requerimientos entre áreas y ver la sala | Todos |
| **Conversaciones** | Atender los chats de WhatsApp | Todos |
| **Pacientes** | Registrar y buscar pacientes | Todos |
| **Encuesta** | Que el paciente responda la encuesta en la tableta, al terminar su atención | Todos |
| **Directorio** | Encontrar dónde queda el consultorio de cada médico | Todos |
| **Paneles** | Ver indicadores | Supervisor y administrador |
| **Informes** | Descargar tablas en CSV | Supervisor y administrador |
| **Usuarios** | Crear y gestionar cuentas | Administrador |

Los **globos** sobre los iconos son avisos rápidos:

- En **Casos**: cuántos casos están por atender (*Registrado*). Se pone **rojo** si alguno está fuera de la meta.
- En **Conversaciones**: cuántos chats están en cola. Se pone **rojo** si alguno es urgente.

En la parte baja del menú está su **nombre**. Al pulsarlo se abre [Mi cuenta](#11-mi-cuenta).

### 1.6 Consejos para la tableta

- Todos los botones están pensados para el dedo: son grandes y hacen un solo trabajo.
- Los filtros son «píldoras»: pulse una para activarla (queda en negro).
- Las listas se actualizan solas cada pocos segundos. No hace falta recargar la página.

---

## 2. Casos

Es la pantalla principal: aquí se ve y se gestiona todo lo que está pendiente entre áreas.

### 2.1 Qué se ve, de arriba abajo

1. **Encabezado.** El título, la **campana** de [notificaciones](#7-notificaciones) y el botón **Nuevo caso**.
2. **Mis tareas pendientes.** Solo aparece si usted tiene tareas asignadas. Cada una dice qué hacer y a quién (*«Llamar a María Pérez»*). Al tocarla se abre su caso.
3. **Sala ahora.** La situación en tiempo real (ver [2.2](#22-la-sala-ahora)).
4. **Tarjetas por área.** Una por cada área, con cuántos casos tiene por atender, en atención y en espera. El número rojo indica casos fuera de la meta.
5. **Filtros** y **buscador**.
6. **Tabla de casos.**

### 2.2 La sala ahora

Es la tarjeta negra. Muestra, en este momento:

| Dato | Qué significa |
|---|---|
| **Registrado** | Casos creados que nadie ha empezado a atender |
| **En atención** | Casos que alguien está atendiendo |
| **En espera** | Casos detenidos (por ejemplo, esperando un resultado) |
| **Resuelto** | Casos solucionados que falta cerrar |
| **Fuera de meta** | Casos *Registrados* que llevan más tiempo esperando que la meta (15 minutos) |
| **Espera más larga** | Cuánto lleva el caso *Registrado* más antiguo sin atenderse |

Arriba a la derecha hay un resumen del día: casos creados, cerrados, tiempo mediano hasta la primera
atención y tiempo mediano de resolución.

**Tocar una etapa** (por ejemplo *Registrado*) filtra la tabla de abajo a esos casos. Vuelva a tocarla para quitar el filtro.
**Tocar una tarjeta de área** filtra por esa área; vuelva a tocarla para quitarlo.

### 2.3 Filtrar y buscar casos

1. Elija una etapa en las píldoras: **Abiertos** (todo lo que no está cerrado), **Registrado**, **En atención**, **En espera**, **Resuelto** o **Cerrados**.
2. Pulse **Mis casos** para ver solo los que usted tiene a cargo.
3. Elija un área en **Todas las áreas**.
4. Escriba en el buscador: puede buscar por **asunto**, por **nombre del paciente**, por **cédula** o por el **número del caso** (por ejemplo `#14`).

La tabla muestra las primeras 50 coincidencias; si hay más, use los filtros o el buscador para acotar.

### 2.4 Leer la tabla

| Columna | Qué dice |
|---|---|
| **Caso** | El asunto y su número |
| **Paciente** | Nombre y cédula |
| **Área y responsable** | El área que lo tiene y quién lo atiende (*Sin asignar* si nadie) |
| **Etapa** | Su etapa; **Urgente** en rojo si tiene prioridad alta |
| **En etapa** | Cuánto lleva en esa etapa. En un caso *Registrado* el color avisa: verde (va bien), ámbar (se acerca a la meta), rojo (pasó la meta) |

Los casos urgentes salen primero. Toque cualquier fila para abrir el caso.

### 2.5 Crear un caso nuevo

1. Pulse **Nuevo caso**.
2. En **Paciente**, escriba el nombre, la cédula o el teléfono. Toque al paciente en la lista.
3. Si el paciente **no está registrado**, pulse **Registrar paciente nuevo**, complete sus cinco datos (ver [Pacientes](#5-pacientes)) y siga. Se registrará junto con el caso.
4. Escriba el **Asunto** (mínimo 3 letras). Es obligatorio.
5. Elija el **Área responsable**. Viene sugerida su propia área.
6. Opcional: una **Descripción** y la **Prioridad** (*Normal* o *Urgente*).
7. Pulse **Crear caso**. Se abre el caso recién creado, en etapa **Registrado**.

> También puede crear un caso desde la ficha de un paciente (botón **Nuevo caso**) o desde un chat
> (ver [6.9](#69-crear-un-caso-desde-un-chat)).

---

## 3. Detalle de un caso

Se abre al tocar un caso en cualquier lista.

### 3.1 Qué se ve

- **Arriba:** número, asunto y los botones **Tomar caso**, **Asignar**, **Transferir** y **Editar**.
- **Datos clave:** paciente, área, responsable, cuándo se abrió y el origen (*Presencial* o *WhatsApp*).
- **La barra de etapas.** Muestra por dónde va el caso. La etapa actual está en negro, las anteriores con una marca ✓. *En espera* se muestra apagada si el caso nunca pasó por ahí. A su derecha están los botones para avanzar.
- **Pestañas:** **Detalles**, **Notas** y **Actividad**.
- **A la derecha:** el paciente (toque para abrir su ficha), las **Tareas** y, si el caso nació de un chat, la tarjeta **Conversación** (ver [3.7](#37-la-conversación-del-caso)).

### 3.2 Las etapas

Un caso recorre estas etapas:

> **Registrado** → **En atención** → *(En espera)* → **Resuelto** → **Cerrado**

| Etapa | Cuándo |
|---|---|
| **Registrado** | El caso se creó y nadie lo ha empezado |
| **En atención** | Alguien lo está atendiendo |
| **En espera** | Está detenido: se espera al paciente, un resultado u otra persona. Es opcional |
| **Resuelto** | El requerimiento quedó solucionado |
| **Cerrado** | Se cerró con su motivo. Es el final |

### 3.3 Cambiar de etapa

Los botones a la derecha de la barra cambian según la etapa. Solo aparecen los pasos permitidos:

| Está en… | Botones |
|---|---|
| Registrado | **Iniciar atención** |
| En atención | **Marcar como resuelto**, **Poner en espera** |
| En espera | **Reanudar atención** |
| Resuelto | **Cerrar caso**, **Volver a atención** |
| Cerrado | **Reabrir caso** |

**Paso a paso para atender un caso:**

1. Abra el caso y pulse **Iniciar atención**. Si nadie lo tenía a cargo, usted queda como responsable.
2. Si debe esperar algo, pulse **Poner en espera** y luego **Reanudar atención** cuando pueda seguir.
3. Al terminar, pulse **Marcar como resuelto**.
4. Pulse **Cerrar caso**, elija el **Motivo de contacto** (es obligatorio: alimenta los indicadores) y confirme.

**Para cerrar** el caso no debe tener **tareas pendientes**: complételas o cancélelas antes (ver [4](#4-tareas-de-un-caso)).
Un caso *Resuelto* sí puede tener tareas pendientes.

> Cambiar la etapa **no** le envía mensajes al paciente ni cierra su chat. La única excepción es la
> **encuesta de satisfacción**, que sale sola al marcar el caso como resuelto (ver [3.8](#38-la-encuesta-de-satisfacción)).

### 3.4 Tomar, asignar y transferir

- **Tomar caso:** usted queda como responsable. Solo aparece si el caso no es suyo.
- **Asignar:** ponga el caso a cargo de **otra persona**, de cualquier área.
  1. Pulse **Asignar**.
  2. Elija a la persona en **Asignar a** (están agrupadas por área).
  3. Pulse **Asignar**. La persona recibe una [notificación](#7-notificaciones).
- **Transferir:** pase el caso a **otra área**.
  1. Pulse **Transferir** y elija el **Área**.
  2. El caso vuelve a **Registrado** y **sin responsable** en la nueva área, que debe tomarlo.
  3. No se puede transferir un caso *Resuelto* o *Cerrado*.

Cada área responde por el tiempo que el caso pasó con ella.

### 3.5 Editar

Pulse **Editar** para cambiar el asunto, la descripción o la prioridad. Un caso cerrado no se edita: reábralo primero.

### 3.6 Notas y actividad

- **Notas.** Para dejar comentarios al equipo. Escriba en el recuadro y pulse el botón de enviar. La más reciente sale primero y cada una lleva su autor y su hora. Son internas: el paciente no las ve.
- **Actividad.** El historial completo: creación, cambios de etapa, asignaciones, transferencias, tareas y notas, cada uno con quién lo hizo y cuándo.

> Escriba las notas con criterio: son datos de salud del paciente y las ve todo el personal que tenga acceso a la consola.

### 3.7 La conversación del caso

Si el caso nació de un chat de WhatsApp, a la derecha aparece la tarjeta **Conversación**:

- **Ver conversación:** abre el chat completo en **solo lectura**, aunque sea de otra área. Forma parte de la historia del caso.
- **Abrir chat:** solo aparece si el chat es de su área o está a su nombre. Lleva a Conversaciones, donde se puede responder.

---

### 3.8 La encuesta de satisfacción

Al pulsar **Marcar como resuelto**, el paciente recibe una encuesta corta (1 minuto) para contar cómo
fue su atención. Le llega de dos formas, para que sea fácil responder:

- **Por WhatsApp**, al teléfono de su ficha, con el enlace a la encuesta.
- **Por correo**, al correo de su ficha, con un botón y un **código QR** para abrirla desde el teléfono.

Qué debe saber:

- Sale **una sola vez por caso**: si lo reabre y lo vuelve a resolver, no se repite.
- Un paciente recibe **como máximo una encuesta cada 7 días**, sumando casos y chats. Si ya recibió
  una, este caso no envía otra.
- El enlace es personal, sirve una sola vez y vence a los 7 días.
- En **Detalles**, la fila **Encuesta** dice si se envió y por dónde, y cuando el paciente responde
  muestra su recomendación (NPS) y su satisfacción (CSAT). En **Actividad** queda registrado el envío
  y la respuesta.
- Revise que el **teléfono y el correo** de la ficha estén bien escritos: ahí llega la encuesta.

---

## 4. Tareas de un caso

Una tarea es un contacto con el paciente que alguien debe hacer. Sirve para dar seguimiento personalizado
y para pedirle algo a otra persona, aunque sea de otra área.

> Una tarea es un **recordatorio**. Completarla **no envía nada** al paciente: la persona hace la
> llamada, escribe el WhatsApp o envía el correo por su cuenta y luego la marca como hecha.

### 4.1 Crear una tarea

1. Abra el caso. A la derecha, en la tarjeta **Tareas**, pulse **Nueva**.
2. Elija el tipo: **Llamar**, **WhatsApp** o **Correo**.
3. En **Asignar a**, elija a la persona (puede ser usted).
4. Opcional: la **Prioridad** (*Urgente* la destaca) y las **Indicaciones**, por ejemplo *«Confirmar que recibió los resultados»*.
5. Pulse **Crear tarea**. La persona recibe una [notificación](#7-notificaciones).

No se pueden crear tareas en un caso cerrado.

### 4.2 Hacer una tarea

1. Entre por **Mis tareas pendientes** (en Casos) o por la notificación. Se abre el caso.
2. En la tarjeta **Tareas** verá la suya, marcada **Para usted**, con sus indicaciones.
3. Use el acceso directo para contactar al paciente:
   - **Llamar:** el teléfono del paciente. En un teléfono o tableta, al tocarlo se inicia la llamada.
   - **Correo:** su correo. Al tocarlo se abre su programa de correo.
   - **WhatsApp:** abre el chat si el caso nació de una conversación y usted puede verla; si no, muestra el número.
4. Cuando termine, pulse **Completar**.
5. Si ya no hace falta, pulse **Cancelar** y confirme con **Sí, cancelar**.

Las tareas terminadas quedan debajo como constancia: *«Completada por Ana · 12:08 p. m.»*. Cualquier persona
puede completar o cancelar una tarea; queda registrado quién lo hizo.

---

## 5. Pacientes

Aquí se registran y se buscan los pacientes. Todas las áreas ven a todos los pacientes.

### 5.1 Registrar un paciente

1. Pulse **Nuevo paciente**.
2. Complete los **cinco datos**; todos son obligatorios. Los campos vacíos se marcan en rojo al guardar.

| Dato | Cómo escribirlo |
|---|---|
| **Nombre** y **Apellido** | Como figuran en su documento |
| **Cédula de identidad** | `V-12345678`. Puede llevar puntos o guiones; el sistema los normaliza. **No puede repetirse** |
| **Teléfono** | `4141234567`, sin el 0 inicial ni `+58`. También se acepta `0414-1234567` y `+58 414 123 4567`. Un número extranjero se escribe con su código de país (`+57 300 123 4567`) |
| **Correo** | `nombre@dominio.com` |

3. Pulse **Guardar**. Se abre la ficha del paciente.

Si la cédula ya existe, el sistema avisa *«Ya existe un paciente con esa cédula»*: búsquelo en vez de crearlo de nuevo.

### 5.2 Buscar un paciente

Escriba en el buscador de la pantalla **Pacientes**: nombre, apellido, cédula, teléfono o correo. Puede
escribir varias palabras (*«maría pérez»*). Toque una fila para abrir la ficha.

### 5.3 La ficha del paciente

- **Datos:** cédula, teléfono, correo y cuándo se registró.
- **Editar:** corrija cualquier dato. Se aplican las mismas reglas.
- **Nuevo caso:** crea un caso para este paciente.
- **Casos:** todos sus casos, con su etapa. Toque uno para abrirlo.
- **Historial de la ficha:** quién la registró, quién la editó (y qué campos, sin mostrar los valores) y cuándo se vinculó a su WhatsApp.

---

## 6. Conversaciones (WhatsApp)

Aquí se atienden los chats con los pacientes. Primero responde un **bot**; cuando hace falta una persona,
el chat pasa a la **cola** de un área.

### 6.1 Cómo llega un chat

1. El paciente escribe al WhatsApp del centro.
2. El **bot** lo saluda y le muestra un menú numerado con las áreas y las **Preguntas frecuentes**.
3. El paciente elige un número. Según lo que elija, el bot responde con la información o **lo deriva a un agente** del área.
4. El chat queda **En cola** hasta que un agente lo acepte.
5. Si el mensaje parece una **urgencia**, el chat se marca **Urgente**, el paciente recibe el mensaje de Emergencia y el chat pasa a la cola con prioridad.

El bot nunca da diagnósticos ni recomienda medicamentos: solo informa con textos fijos y deriva.

### 6.2 La pantalla

- **Izquierda:** la lista de chats, con filtros: **Abiertas**, **Cola**, **Mías**, **En espera** y **Cerradas**. Los supervisores ven también **Bot**.
- **Centro:** el chat seleccionado.
- **Derecha:** el detalle del caso (en pantallas pequeñas, se abre con el botón **Detalle**).

Cada chat de la lista muestra el nombre, el último mensaje, su estado y, si está en cola, un reloj con el
tiempo de espera. El reloj se pone ámbar y luego rojo cuando se acerca a la meta del área.

### 6.3 Aceptar un chat

1. En **Cola**, toque un chat.
2. Pulse **Aceptar**. Queda **Abierta** y a su nombre.

Los supervisores pueden además **Intervenir** un chat que aún atiende el bot.

### 6.4 Responder al paciente

1. Con el chat aceptado, escriba en el recuadro **Responder**.
2. Pulse el botón de enviar, o **Ctrl + Enter**.

**Importante:** WhatsApp solo permite responder libremente durante **24 horas** desde el último mensaje del
paciente. Pasado ese tiempo, la consola avisa y solo se pueden enviar plantillas aprobadas.

### 6.5 Notas internas

Cambie a la pestaña **Nota interna** (candado) para dejar un comentario visible **solo para el equipo**.
Nunca se envía al paciente. Se distinguen por su fondo amarillo.

### 6.6 El copiloto (ayuda de redacción)

Junto al recuadro de respuesta hay dos botones de ayuda:

- **Sugerir:** propone una respuesta según la conversación.
- **Mejorar:** corrige y pule el texto que usted ya escribió.

En el detalle del caso, **Resumir** genera un resumen de la conversación para ponerse al día rápido.

> Las propuestas **nunca se envían solas**: revíselas y edítelas antes de enviar. Antes de pedirlas, los
> datos del paciente se anonimizan.

### 6.7 Acciones sobre el chat (panel derecho)

| Botón | Qué hace |
|---|---|
| **En espera** | Pausa el chat mientras espera al paciente. Cuando el paciente responde, se reanuda solo |
| **Reanudar** | Lo vuelve a abrir manualmente |
| **Transferir** | Lo pasa a la cola de otra área y deja de estar a su nombre |
| **Cerrar** | Termina el chat (ver 6.8) |
| **Reabrir** | Reabre un chat cerrado |

### 6.8 Cerrar un chat

1. Pulse **Cerrar**.
2. Elija el **Motivo de contacto**. Es obligatorio. Puede usar **Sugerir** para que el copiloto lo proponga.
3. Deje marcada **Enviar encuesta de satisfacción** si corresponde. El paciente recibe en el mismo chat un enlace a la encuesta (1 minuto). En el chat usted verá «[Encuesta] Se envió al paciente su enlace personal…»: el enlace no se muestra porque es personal.
4. Pulse **Cerrar caso**.

La encuesta **no se envía** si el chat fue una urgencia, o si el paciente ya recibió una en los últimos 7 días
(por un chat o por un caso). El diálogo lo avisa de antemano. Cuando el paciente responde, el chat muestra
su NPS y su CSAT junto al estado.

En el detalle del chat, **Acepta mensajes proactivos** registra el consentimiento del paciente para recibir
mensajes que no son respuesta a algo que él escribió. Márquelo **solo si el paciente lo autorizó expresamente**.

### 6.9 Crear un caso desde un chat

1. Con el chat abierto, pulse **Crear caso** (arriba, junto al nombre del paciente).
2. El sistema busca al paciente por su número de WhatsApp. Si ya está registrado, aparece elegido.
3. Si **no** está registrado, pulse **Registrar paciente nuevo**. El nombre y el teléfono vienen rellenos con los datos del chat: complete **la cédula** y **el correo** (pídaselos al paciente) y corrija el nombre si hace falta.
4. Escriba el **Asunto**, elija el **Área** (viene la del chat) y pulse **Crear caso**.

El caso queda vinculado al chat: lo verá en el panel **Casos** del chat, y el caso tendrá un botón **Abrir chat**.

### 6.10 El botón «Simular»

Solo existe en pruebas, no en producción. Permite inyectar un mensaje de un paciente ficticio para ver
cómo reacciona la consola. Lo ven supervisores y administradores.

---

## 6b. Directorio de consultorios

Sirve para responder rápido «¿dónde queda el consultorio del doctor…?». Los datos vienen de la web
del centro.

### Buscar

1. Pulse **Directorio** en el menú.
2. Escriba en el buscador: el **nombre** del médico, una **especialidad** («cardio») o un
   **consultorio** («anexo b 5»). No hace falta escribir tildes ni mayúsculas.
3. Si hace falta, filtre por **edificio** (Anexo A, Anexo B…) o por **especialidad**.

Cada ficha muestra en grande **el edificio, el piso y el consultorio**, y debajo el horario, si
atiende con **previa cita**, los teléfonos (tóquelos para llamar) y los correos.

- **«Revisar datos»:** la web trae esa ficha incompleta o escrita de forma poco clara. Pulse **Ver la
  ficha original** para leer el texto tal como está en la web.
- **En la web:** abre la ficha en el sitio del centro.

### Actualizar (solo administradores)

1. Pulse **Actualizar** y luego **Traer desde la web**. Debe hacerlo desde una conexión en Venezuela:
   la web del centro no responde desde el exterior.
2. Revise la **vista previa**: médicos nuevos, con cambios, sin cambios, los que ya no están en la web
   y las fichas para revisar.
3. Pulse **Aplicar cambios**.

Si **Traer desde la web** no funciona, use el **plan B** que aparece en la misma ventana: copie el
script, péguelo en la consola del navegador (F12) estando en la web del centro, y luego suba el
archivo «directorio.json» con **Importar archivo**.

Si la descarga trae muchos menos médicos que los actuales, la consola no retira a nadie y pide
repetirla: probablemente se cortó.

---

## 6c. Encuesta en la tableta

Sirve para que el paciente responda la encuesta de satisfacción **ahí mismo**, donde lo atendieron,
en la tableta del personal. Así responden muchos más pacientes que por un enlace.

### Hacerle la encuesta a un paciente

1. En el menú, pulse **Encuesta**.
2. **¿A quién atendió?** Busque al paciente por nombre, cédula o teléfono y tóquelo.
   Si no está registrado, pulse **Registrar paciente nuevo**: se abre una ventana con nombre,
   apellido, cédula, teléfono y correo (todos obligatorios). Pulse **Guardar** y el paciente queda
   elegido, sin salir de la encuesta.
3. **Encuesta de servicio:** entréguele la tableta al paciente. Es la misma encuesta que llega por
   enlace: responde las preguntas (1 minuto) y pulsa **Enviar**.
4. Listo: la respuesta queda registrada al instante y la pantalla se limpia para el próximo paciente.

Qué debe saber:

- Si pulsa **Enviar** sin haber elegido al paciente, la pantalla sube al paso 1 y se lo pide. Las
  respuestas no se pierden.
- Si el paciente **ya respondió una encuesta en los últimos 7 días**, aparece un aviso amarillo.
  Hágale otra solo si es por una atención distinta.
- La encuesta queda a nombre de usted y con **su área**.
- Cuando el paciente responde en la tableta, **no** se le envía otra por WhatsApp ni por correo en
  los 7 días siguientes, aunque se resuelva su caso.

---

## 7. Notificaciones

Avisan cuando alguien le **asigna una tarea** o un **caso**.

### 7.1 La campana

Está en el encabezado de cada pantalla, a la izquierda del botón de acción (por ejemplo, antes de
**Nuevo caso**). Si hay algo sin leer, aparece un **círculo rojo** sobre la campana.

Cuando llega una notificación nueva, además aparece un mensaje breve abajo a la derecha, aunque tenga el
panel cerrado. La campana se actualiza sola, sin recargar.

### 7.2 Usar el panel

1. Pulse la **campana**. Se abre un panel sobre la misma pantalla.
2. Las notificaciones sin leer van en **negrita**, con un punto. Cada una dice qué le asignaron, quién y cuándo, por ejemplo: *«Ana le asignó llamar a María Pérez · Caso #14»*.
3. **Toque una** para abrir el caso. Queda marcada como leída.
4. Pulse **Marcar todas como leídas** para limpiar el aviso.
5. Cierre el panel tocando fuera de él, con **Esc** o desplazando la página.

### 7.3 Qué debe saber

- No se le avisa de lo que usted mismo se asigna.
- El panel muestra las **30 más recientes**.
- Las notificaciones son **privadas**: nadie más puede verlas ni marcarlas.
- Si una tarea sigue pendiente, la seguirá viendo en **Mis tareas pendientes** de la pantalla Casos aunque ya haya leído el aviso.
- No hay aviso por sonido ni por correo: la persona se entera con la consola abierta.

---

## 8. Paneles

*Solo supervisores y administradores.* Muestran cómo va la atención.

### 8.1 Elegir qué ver

1. Arriba, elija **Casos**, **WhatsApp** o **Satisfacción**. Se miden distinto y por eso van separados.
2. Elija el período: **Hoy**, **7 días**, **30 días**, **Este mes** o **Mes anterior**.
3. Opcional: filtre por **área**.

El período y el área quedan en la dirección de la página: puede copiarla y compartirla.

### 8.2 Panel de Casos

| Indicador | Qué mide |
|---|---|
| **Tiempo hasta atender** | Desde que el caso entra a un área hasta que alguien inicia la atención (mediana y percentil 90) |
| **Meta cumplida** | Porcentaje de casos atendidos dentro de la meta (15 minutos), igual para todas las áreas |
| **Tiempo en atención** | Cuánto estuvo el caso en la etapa *En atención* |
| **Resolución** | Desde que se crea hasta que se resuelve, sin contar las esperas |
| **Casos creados / cerrados** | Cuántos hubo en el período, y cuántos son urgentes |
| **En espera** | Cuánto estuvieron detenidos los casos que pasaron por esa etapa |
| **Transferidos** | Porcentaje de casos que cambiaron de área, y cuántos se reabrieron |

Más abajo:

- **Motivos de cierre:** por qué se cerraron los casos.
- **Por área:** cada área responde solo por el tiempo que el caso estuvo con ella.
- **Por persona:** qué hizo cada quien con su cuenta: casos atendidos, tiempo en atención, resueltos, transferidos y cerrados.

### 8.3 Panel de WhatsApp

Arriba, la franja **Ahora** muestra el estado en tiempo real: casos en cola, urgentes, la espera más larga,
chats en el bot, abiertos y agentes conectados.

| Indicador | Qué mide |
|---|---|
| **Tiempo de 1ª respuesta** | Cuánto tarda un agente en responder al paciente por primera vez |
| **SLA cumplido** | Porcentaje de chats respondidos dentro de la meta del área |
| **CSAT** | Satisfacción del paciente, de 1 a 5, y cuántos quedaron satisfechos (4 o 5) |
| **NPS** | Qué tan probable es que el paciente recomiende al centro (de −100 a 100) |
| **Resolución** | Cuánto tarda en resolverse un chat y qué porcentaje se resuelve |
| **Resueltos al 1er contacto** | Chats resueltos sin transferencias ni reaperturas |
| **Abandono** | Chats en los que el paciente nunca recibió respuesta humana |
| **Resueltas por el bot** | Chats que el bot resolvió sin pasar a una persona |

También hay gráficos de mensajes por hora y CSAT por día, y tablas por área y por agente.

### 8.4 Panel de Satisfacción

Muestra lo que respondieron los pacientes en la encuesta: por enlace (casos resueltos y chats) y en
la tableta (módulo **Encuesta**). Con **Todo**, **Casos**, **Chats** o **Tableta** se elige cuáles mirar.

| Indicador | Qué mide |
|---|---|
| **NPS (recomendación)** | Qué tan probable es que el paciente nos recomiende: % de promotores (9–10) menos % de detractores (0–6). Va de −100 a 100; desde 30 es bueno |
| **CSAT (satisfacción)** | Satisfacción general, de 1 a 5, y cuántos quedaron satisfechos (4 o 5) |
| **CES (facilidad)** | Qué tan fácil le resultó resolver lo que necesitaba, de 1 a 5 |
| **Respondieron** | Cuántas de las encuestas enviadas se respondieron |

Debajo:

- **Recomendación (NPS):** la barra de detractores, pasivos y promotores.
- **Satisfacción por día.**
- **Atención por departamento:** cuántos pacientes marcaron cada departamento como de buena (verde) o
  mala (rojo) atención, y el porcentaje positivo. Sirve para saber dónde mejorar.
- **Cómo fue la atención:** el porcentaje que respondió «Siempre» o «Sí» en cada pregunta (trato, claridad,
  tiempos de espera y pasos siguientes).
- **Casos y chats:** los resultados de cada uno por separado.
- **Comentarios de los pacientes:** lo que escribieron, con enlace al caso o al chat. Es información
  sensible: compártala solo dentro del centro.

### 8.5 Cómo leer los tiempos

- Los tiempos del panel se miden en **minutos hábiles**: solo cuentan las horas de atención del área, sin feriados. Por eso un caso que entra por la noche empieza a contar al abrir.
- La tarjeta **Sala ahora** de la pantalla Casos usa **minutos de reloj**, porque quien espera en la sala espera igual fuera de horario. Por eso sus cifras pueden diferir de las del panel.
- Un valor **«—»** significa que todavía no hay datos suficientes para calcularlo.
- Las definiciones exactas de cada fórmula están en [METRICAS.md](METRICAS.md).

---

## 9. Informes

*Solo supervisores y administradores.* Aquí se descarga el informe del período para compartirlo,
por ejemplo en una reunión de gestión.

### 9.1 El informe en PDF

1. Elija **Casos**, **WhatsApp** o **Satisfacción** (no cambia el PDF, que incluye todo).
2. Elija el período: **Hoy**, **7 días**, **30 días**, **Este mes** o **Mes anterior**. Para el informe mensual, use **Mes anterior**.
3. Si quiere, elija un **área**.
4. Pulse **Informe PDF**. Se descarga un archivo con el período en el nombre.

El informe trae, en lenguaje sencillo:

- **Resumen:** los ocho indicadores principales (NPS, CSAT, CES, encuestas respondidas, casos y chats atendidos a tiempo y sus tiempos), cada uno con su variación frente al período anterior de la misma duración.
- **Lo más importante:** las conclusiones ordenadas por urgencia. **Verde** va bien, **ámbar** conviene vigilarlo, **rojo** requiere atención y **gris** es un dato informativo.
- **Satisfacción del paciente:** el NPS con su barra de detractores, pasivos y promotores, el CSAT y el CES, la satisfacción por día, los departamentos mejor y peor valorados y cómo fue la atención en cada pregunta.
- **Casos entre áreas:** los casos atendidos a tiempo por área, con la meta marcada, una tabla por área y los motivos más frecuentes.
- **Atención por WhatsApp:** los tiempos, el abandono y los mensajes por hora, para saber cuándo reforzar el personal.
- **Cómo leer este informe:** un glosario breve.

Los criterios de color (por ejemplo, un NPS desde 30 es bueno) están en [METRICAS.md](METRICAS.md).

### 9.2 Tablas para Excel

Debajo del encabezado están las tablas detalladas. En cada una pulse **CSV** para descargarla: se
abre directamente en Excel, en español.

| Vista | Tablas |
|---|---|
| **Casos** | Por área, por persona y motivos de cierre |
| **WhatsApp** | Por área, por agente, por hora y motivos de contacto |
| **Satisfacción** | Por departamento, por área y los comentarios de los pacientes |

---

## 10. Usuarios (solo administradores)

Aquí se crean y se gestionan las cuentas. **Cada persona debe tener la suya.**

### 10.1 Crear un usuario

1. Pulse **Nuevo usuario**.
2. Escriba el **Nombre y apellido** y el **Correo** (será su usuario; no se puede cambiar después).
3. Elija su **Área** o deje **Sin área (todas)**.
4. Elija el **Rol**: *Agente*, *Supervisor* o *Administrador*.
5. Pulse **Crear y enviar invitación**.

La persona recibe un correo para crear **su propia** contraseña: nadie más la conoce, tampoco usted.
Mientras no la cree, la lista la muestra como **Invitación pendiente**.

- **Si no le llegó o venció:** pulse **Reenviar** en su fila. El enlace anterior deja de servir.
- **Si el correo no pudo salir,** la consola lo avisa y ofrece **Reintentar**. La cuenta queda creada igual.
- **En pruebas** (sin servidor de correo) aparece «Modo pruebas» con el enlace para copiarlo y entregarlo a mano. En producción esto no ocurre.

### 10.2 Editar, restablecer o desactivar

- **Editar:** toque la fila. Puede cambiar nombre, área y rol.
- **Restablecer la contraseña:** dentro de la edición, pulse **Enviar enlace**. La persona recibe un correo para crear una nueva; usted no la conoce.
- **Desactivar:** pulse **Desactivar** en su fila. La persona ya no podrá entrar, pero lo que hizo se conserva con su nombre. **Activar** la restituye.

No puede cambiarse su propio rol ni desactivar su propia cuenta, para que el centro no se quede sin administrador.

La columna **Última actividad** muestra cuándo estuvo conectada cada persona.

---

## 11. Mi cuenta

1. Pulse su **nombre** (abajo en el menú lateral).
2. Verá sus datos: nombre, correo, rol y área.
3. Para cambiar la contraseña, escriba la **actual**, la **nueva** (mínimo 10 caracteres) y repítala.
4. Pulse **Guardar**. Sus otras sesiones abiertas (por ejemplo, en otra tableta) se cierran.

Úsela solo usted. Todo lo que se haga con su cuenta se le atribuye.

---

## 12. Problemas frecuentes

| Qué pasa | Qué hacer |
|---|---|
| *«El caso cambió de etapa: revise su estado actual»* | Otra persona lo movió antes. La pantalla se actualiza sola: revise la etapa y vuelva a intentarlo si sigue haciendo falta |
| No puedo cerrar el caso | Debe elegir un motivo y no tener **tareas pendientes**. Complételas o cancélelas |
| No puedo transferir el caso | Solo se transfieren casos *Registrado*, *En atención* o *En espera*. Uno resuelto o cerrado no |
| No puedo editar, asignar ni crear tareas | El caso está **cerrado**. Pulse **Reabrir caso** |
| *«Ya existe un paciente con esa cédula»* | El paciente ya está registrado: búsquelo en **Pacientes** |
| *«El enlace no es válido o ya venció»* | Los enlaces del correo sirven una vez y vencen (72 h la invitación, 1 h el restablecimiento). Pida otro con **¿Olvidó su contraseña?** o al administrador |
| En el Directorio, «La web del centro no respondió» | La web del centro solo responde desde Venezuela, o está caída. Use el plan B de la misma ventana |
| Me sacó de la sesión sin tocar nada | Alguien cambió o restableció su contraseña, y eso cierra las sesiones abiertas. Entre con la contraseña nueva |
| *«Escríbalo así: 4141234567»* | El teléfono no tiene el formato correcto. Escriba 10 dígitos, sin el 0 inicial |
| No puedo responder en un chat | Primero **acepte** el caso, o pasaron más de 24 horas del último mensaje del paciente |
| No veo un chat de otra área | En Conversaciones los chats se ven por área. Si el chat dio origen a un caso, puede leerlo desde el caso con **Ver conversación** |
| No veo Paneles, Informes o Usuarios | Son solo para supervisores y administradores. Pida el cambio de rol a un administrador |
| La campana tiene un círculo rojo pero no veo nada nuevo | Ábrala: puede haber una notificación sin leer más abajo. Use **Marcar todas como leídas** |
| El paciente dice que no le llegó la encuesta | Revise en el caso la fila **Encuesta**: dice si salió y por dónde. Si recibió una en los últimos 7 días, no se envía otra. Verifique el teléfono y el correo de su ficha |
| El paciente dice que el enlace de la encuesta «venció» | El enlace vale 7 días y una sola respuesta. No se puede reenviar: la próxima atención enviará una nueva |
| La página no carga o dice «error 502» | Es un problema de conexión con el servidor. Espere un minuto y recargue; si persiste, avise a soporte |

---

## 13. Glosario

| Término | Significado |
|---|---|
| **Área** | Departamento del centro (Atención al paciente, Laboratorio, Imagenología…) |
| **Asignar** | Poner un caso o tarea a cargo de una persona |
| **Bot** | El asistente automático que atiende primero los chats de WhatsApp |
| **Campana** | El botón de notificaciones |
| **Caso** | Requerimiento de un paciente gestionado entre áreas |
| **Cola** | Chats que esperan a que un agente los acepte |
| **Copiloto** | La ayuda de redacción con inteligencia artificial (Sugerir, Mejorar, Resumir) |
| **CES** | Facilidad: qué tan fácil le resultó al paciente resolver lo que necesitaba (1 a 5) |
| **CSAT** | Satisfacción general del paciente con la atención (1 a 5) |
| **Encuesta** | La que recibe el paciente al resolver su caso o al cerrar su chat, o que responde en la tableta. Mide NPS, CSAT y CES |
| **Fuera de meta** | Caso por atender que lleva más tiempo esperando que la meta |
| **Meta** | Tiempo máximo esperado hasta empezar a atender (15 minutos para casos) |
| **Minutos hábiles** | Minutos dentro del horario de atención, sin feriados |
| **NPS** | Recomendación: % de promotores menos % de detractores (−100 a 100) |
| **SLA** | Cumplimiento de la meta de primera respuesta de un chat |
| **Tarea** | Contacto pendiente con el paciente: Llamar, WhatsApp o Correo |
| **Transferir** | Pasar un caso o chat a otra área |
