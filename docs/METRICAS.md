# Diccionario de indicadores

Definición oficial de cada KPI de la consola. La implementación está en
`backend/app/services/metrics.py` y cada fórmula tiene su prueba con escenarios fijos en
`backend/tests/test_metrics_kpis.py`. Si se cambia una definición aquí, se cambian también el código
y la prueba.

## Principios

- **Fuente única**: todo se calcula desde `conversation_events` (y `surveys` para las encuestas), y
  los indicadores de la sala desde `case_events`.
  Si una acción no registró su evento, no existe para los indicadores.
- **Minutos hábiles**: los tiempos se miden en minutos dentro del horario hábil del área
  (tabla `business_hours`), sin contar feriados (`holidays`), en hora de Caracas. Un área sin
  horario propio usa el horario por defecto; sin ningún horario configurado se usan minutos de reloj.
- **Pausas**: el tiempo con el caso *en espera del paciente* (`PENDING_STARTED` → `PENDING_RESUMED`
  o cierre) se descuenta de los tiempos de atención.
- **Período**: `from` y `to` son fechas locales (Caracas), ambas incluidas. Cada indicador indica
  qué fecha lo ubica en el período.
- **Sin datos**: si el denominador es 0, el valor es `null` (la interfaz muestra «—»), nunca 0 %.
- **Proporciones** se devuelven como `{value, numerator, denominator}` para poder auditarlas.

## Episodio de atención

Un **episodio** es un tramo de atención humana de una conversación. Una conversación puede tener
varios (por ejemplo, si se cierra y el paciente vuelve a escribir).

| Empieza con | Origen |
|---|---|
| `BOT_ESCALATED` (el bot o una urgencia deriva a la cola) | `queue` |
| `REOPENED` por el paciente que vuelve a la cola (`status: queued`) | `queue` |
| `ACCEPTED` con `from_status: bot` (un supervisor interviene al bot) | `intervention` |
| `REOPENED` por un agente (`status: open`) | `agent_reopen` |

Termina con `CLOSED`. Su **área** es la del momento en que entra en cola: las transferencias no la
cambian (se cuentan aparte). Un episodio pertenece al período por la **fecha en que empieza**.

Los episodios `agent_reopen` los inicia el propio agente, por eso no cuentan para la primera
respuesta, el SLA ni el abandono.

## Indicadores

### Volumen
- **Conversaciones**: conversaciones con `CREATED` en el período.
- **Episodios**: episodios que empiezan en el período.
- **Urgencias**: eventos `URGENCY_DETECTED` en el período.

### Tiempo de primera respuesta (FRT)
Minutos hábiles desde el inicio del episodio hasta el primer `AGENT_MESSAGE` con estado distinto de
`failed`, descontando pausas. Se informan el promedio, la mediana y el p90 (rango más cercano).
Solo episodios con respuesta y origen distinto de `agent_reopen`.

### Cumplimiento de SLA
`cumplen / (cumplen + incumplen)`, con meta = `areas.sla_first_response_minutes` del área del episodio.
- **Cumple**: FRT ≤ meta.
- **Incumple**: FRT > meta, **o** sigue sin respuesta y ya lleva más minutos hábiles que la meta.
- **Excluido**: sigue sin respuesta pero dentro de plazo, o se cerró sin respuesta humana (spam,
  duplicado), o es `agent_reopen`.

### Tiempo de resolución
Minutos hábiles desde el inicio del episodio hasta su `CLOSED` por un agente, descontando pausas.
Promedio, mediana y p90.

### Tasa de resolución
`episodios cerrados (por agente o bot) / episodios`.

### Resolución al primer contacto (FCR)
Entre los episodios cerrados por un agente: `sin transferencias y sin reapertura dentro de
REOPEN_WINDOW_HOURS / episodios evaluables`.
- No es FCR si tuvo alguna `TRANSFERRED` o si un `REOPENED` llegó antes de que venciera la ventana.
- Es FCR si no tuvo transferencias y la ventana ya venció sin reapertura.
- **Pendiente** (fuera del cálculo) mientras la ventana no haya vencido y no haya otro motivo para
  descartarlo. Por eso el FCR de «hoy» suele tener un denominador pequeño.

### Tasa de reapertura
`episodios cerrados por agente que se reabrieron dentro de la ventana / episodios cerrados por agente`.

### Tasa de transferencia
`episodios con al menos un TRANSFERRED / episodios`.

### Tasa de abandono
`episodios abandonados / episodios (sin agent_reopen)`. Un episodio está abandonado si nunca tuvo
respuesta humana y además tiene el evento `ABANDONED` (lo registra `daily-rollup`) **o** sigue abierto
y lleva `ABANDON_AFTER_HOURS` horas de reloj desde que empezó (cálculo al vuelo para «hoy»).

### Contención del bot
`conversaciones resueltas por el bot (BOT_RESOLVED) que nunca tuvieron un episodio humano /
conversaciones`. Con filtro de área no aplica (el bot no tiene área) y vale `null`.

### CSAT
En el panel de WhatsApp: la pregunta de satisfacción (1–5) de las encuestas de los **chats**,
**respondidas** en el período (fecha de respuesta). Para todas las encuestas (casos y chats) ver
«Encuesta de satisfacción», más abajo.
- **Promedio**: media de las puntuaciones.
- **% satisfechos**: `respuestas con 4 o 5 / respuestas`.
- **Tasa de respuesta**: `respondidas en el período / (respondidas + enviadas sin respuesta en el
  período)`. Los envíos fallidos no cuentan.
- Por agente: la del agente que cerró el caso. Por área: el área de la conversación.

### NPS
Pregunta de recomendación (0–10) de las encuestas respondidas en el período. Promotores 9–10, pasivos
7–8, detractores 0–6. `NPS = 100 × (promotores − detractores) / respuestas`, de −100 a 100.

## Encuesta de satisfacción

Una sola encuesta por enlace (`patient_surveys`, preguntas en `backend/app/services/survey_form.py`,
texto completo en [ENCUESTA.md](ENCUESTA.md)). Sale al **resolver un caso** (WhatsApp y correo con
QR) y al **cerrar un chat** (en el chat), como máximo una por paciente cada `SURVEY_COOLDOWN_DAYS`
(7), o el paciente la responde **en la tableta** del personal (módulo Encuesta, canal `in_person`).
Una respuesta en la tableta cuenta para ese límite. Se calcula en `backend/app/services/satisfaction.py` (`GET /metrics/satisfaction`), con
pruebas en `backend/tests/test_surveys.py`.

- **Qué encuestas cuentan**: las respondidas en el período (fecha de respuesta) y las enviadas en el
  período que no se respondieron. Las que no salieron por ningún canal (`failed`) no cuentan.
- **Tasa de respuesta**: `respondidas / encuestas que cuentan`.
- **NPS**: la fórmula de arriba sobre la pregunta 0–10.
- **CSAT** (satisfacción, 1–5) y **CES** (facilidad, 1–5): promedio y `% con 4 o 5 / respuestas`
  («satisfechos» y «le resultó fácil»).
- **Preguntas de la atención** (trato, claridad, tiempos de espera, pasos siguientes): reparto de las
  respuestas y `% «Siempre» (o «Sí») / respuestas` de esa pregunta.
- **Departamentos**: cada paciente puede marcar varios como de buena y de mala atención (no el mismo
  en ambas). Por departamento: menciones buenas, malas y `% positivo = buenas / (buenas + malas)`.
- **Desgloses**: por canal (caso, chat o tableta), por área (el área del caso, del chat o, en la
  tableta, la del empleado que hizo la encuesta) y por día. En la tableta la encuesta se guarda al
  enviarla, así que siempre cuenta como respondida.
- **Comentarios**: texto del paciente. Solo lo ven supervisores y administradores; nunca va a los
  registros, a los eventos ni a Gemini.

## Desgloses

| Endpoint | Agrupa por | Notas |
|---|---|---|
| `/metrics/by-hour` | Hora local de inicio del episodio | Incluye mensajes entrantes por hora (`INBOUND_MESSAGE`) |
| `/metrics/by-area` | Área del episodio | Mismos KPI que el resumen |
| `/metrics/by-agent` | Agente | Aceptados (`accepted_by`), FRT de quien respondió primero, resolución, FCR y CSAT de quien cerró |
| `/metrics/reasons` | Motivo de cierre | Cierres por agente con **fecha de cierre** en el período |
| `/metrics/csat-daily` | Día local de respuesta | Todos los días del período, con `null` si no hubo respuestas |

## Rendimiento

Los indicadores se calculan al vuelo cargando los eventos de las conversaciones con actividad en el
período. Es suficiente para el volumen esperado (miles de conversaciones al mes). Si los paneles se
vuelven lentos, `daily-rollup` puede guardar contadores diarios por área (numeradores y
denominadores, no porcentajes) sin cambiar estas definiciones.

## Módulo de Casos: Paneles e Informes

Implementación en `backend/app/services/case_metrics.py` y pruebas en
`backend/tests/test_case_metrics.py`. Son **minutos hábiles**, como el resto de este documento; solo
la sala en tiempo real usa minutos de reloj.

Un **tramo** es el paso de un caso por un área: empieza con `CREATED` o `TRANSFERRED` y termina con
la siguiente transferencia o con la resolución. Un caso transferido tiene un tramo en cada área, y
cada área responde por el suyo. Un tramo pertenece al período por la **fecha en que empieza**, y un
caso por la fecha en que se crea.

| Indicador | Definición |
|---|---|
| Recibidos | Tramos que empiezan en el período: casos creados más los que llegan transferidos |
| Tiempo hasta atender | Por tramo: desde que empieza hasta su primer paso a *En atención*. Promedio, mediana y p90 |
| Meta cumplida | `cumplen / (cumplen + incumplen)`. Cumple si el tiempo hasta atender es ≤ `CASE_GOAL_MINUTES`. Incumple si es mayor, o si sigue sin atender (o se transfirió sin atender) y superó la meta. Sin atender y dentro de la meta queda fuera |
| Tiempo en atención | Por tramo terminado: suma del tiempo en *En atención*. Los tramos en curso no cuentan |
| En espera | Por tramo terminado que estuvo en *En espera*: suma de ese tiempo. Los tramos que nunca esperaron no cuentan |
| Resolución | Por caso resuelto: tiempo hasta atender más tiempo en atención en todas sus áreas. No cuenta las esperas ni lo que estuvo cerrado antes de reabrirse |
| Tasa de resolución | `casos resueltos / casos creados` |
| Tasa de transferencia | `casos con más de un tramo / casos creados` |
| Tasa de reapertura | `casos reabiertos / casos cerrados alguna vez`, entre los creados en el período |
| Cerrados | Pasos a *Cerrado* en el período, por **fecha de cierre** y en el área donde se cerró |
| Motivos | Los mismos cierres, agrupados por el motivo actual del caso |

Con **filtro de área**: los tiempos usan solo los tramos de esa área, y los casos creados son los que
han pasado por ella.

**Por persona**, según la cuenta que registró cada evento en el período: *atendidos* (quien inició la
atención en cada tramo), *en atención* (la mediana de minutos de los periodos que esa persona inició,
por tramo), *resueltos*, *cerrados* y *transferidos*.

## Sala en tiempo real (módulo de Casos)

Implementación en `backend/app/services/cases.py` (`live`) y pruebas en
`backend/tests/test_patients_cases.py`. A diferencia del resto de este documento, se miden en
**minutos de reloj**: quien espera en la sala espera igual fuera del horario hábil. «Hoy» es el día
local de Caracas.

| Indicador | Definición |
|---|---|
| Registrado, En atención, En espera, Resuelto | Casos que están ahora en esa etapa, en total y por área |
| Urgentes | Casos no cerrados con prioridad alta |
| Espera más larga | Tiempo desde `stage_changed_at` del caso *Registrado* más antiguo. Transferir reinicia el conteo |
| Fuera de meta | Casos *Registrados* que llevan en su área al menos `CASE_GOAL_MINUTES` (15 por defecto, igual para todas las áreas) |
| Creados hoy / Cerrados hoy | Casos con `opened_at` / `closed_at` en el día |
| 1ª atención (mediana) | Casos abiertos hoy: desde la apertura hasta su primer `STAGE_CHANGED` a `in_progress`. Los aún no atendidos no cuentan |
| Resolución (mediana) | Casos con `resolved_at` hoy: desde la apertura hasta `resolved_at`, descontando el tiempo en *En espera*. Si se reabrió, el tiempo entre medias cuenta |

## Interpretación en el informe PDF

El informe (`GET /reports/indicators.pdf`) usa las mismas fórmulas de este documento y las compara
con el **período anterior de la misma duración**, justo antes. Las conclusiones salen de
`backend/app/services/report_analysis.py` (pruebas en `backend/tests/test_reports.py`) con estos
criterios de referencia, que el centro puede ajustar:

| Indicador | Verde (va bien) | Ámbar (vigilar) | Rojo (requiere atención) |
|---|---|---|---|
| NPS | 30 o más («bueno»); 70 o más «excelente» | 0 a 29 («por mejorar») | menos de 0 («crítico») |
| CSAT | 4,0 o más («bueno»); 4,5 o más «excelente» | 3,5 a 3,99 («aceptable») | menos de 3,5 («bajo») |
| CES | 4,0 o más («fácil»); 4,5 o más «muy fácil» | 3,5 a 3,99 («aceptable») | menos de 3,5 («difícil») |
| Tasa de respuesta de la encuesta | 30 % o más | menos de 30 % | — |
| Meta cumplida (casos) y SLA (WhatsApp) | 90 % o más | 75 % a 89 % | menos de 75 % |
| Abandono | 5 % o menos | hasta 10 % | más de 10 % |

- Con menos de **30 respuestas**, el NPS se acompaña de un aviso de muestra pequeña.
- El **área más débil** solo se señala si recibió al menos 5 casos y está por debajo del 90 %.
- **Departamentos** (con al menos 3 menciones): el mejor valorado es el de mayor % positivo; el peor,
  el de **menor % positivo** (no el que más malas menciones tiene, que suele ser solo el más
  visitado). Se marca en rojo si la mitad o más de sus menciones son malas.
- Las variaciones de **cantidades** se dan en porcentaje solo si el período anterior tuvo 10 o más;
  si no, solo la diferencia (con una base chica, el porcentaje engaña).
- Una variación se considera «igual» si es menor que medio punto, medio minuto o 0,05 en el CSAT.
