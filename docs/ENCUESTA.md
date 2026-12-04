# Encuesta de satisfacción del paciente

Versión de trabajo **2026-12**, adaptada del borrador del centro («Evaluación de satisfacción
pacientes»). Es la que hoy envía la consola. Las preguntas viven en
`backend/app/services/survey_form.py`; si cambian, se sube la versión.

## Cómo se adaptó el borrador

- **Una sola encuesta general** para todos los pacientes, en lugar de un cuestionario por servicio.
  Mide lo primordial de cualquier atención. En vez de preguntar por servicio, el paciente marca **en qué
  departamentos** lo atendieron bien o mal, y el centro segmenta por departamento con esos datos.
- Se tomaron del borrador las preguntas que aplican a todos los servicios: trato, claridad, tiempos de
  espera y pasos siguientes.
- Además del **NPS** del borrador, mide **CSAT** (satisfacción) y **CES** (facilidad).
- Una pregunta = una sola cosa. En el borrador, algunas preguntaban dos o tres cosas a la vez
  (Emergencia 1, Quirúrgicos 1 y 3), y así no se sabe a cuál responde el paciente.
- «¿Por qué?» y «¿Qué podemos mejorar?» se unieron en un solo comentario opcional.
- La **hotelería** (habitación, comida, limpieza) es uno de los departamentos que se pueden marcar,
  como sugería la nota del borrador.
- Toma **1 minuto**: 7 respuestas obligatorias con un toque cada una, y el resto opcional.

## Preguntas

| # | Pregunta | Respuesta | Indicador |
|---|---|---|---|
| 1 | En una escala del 0 al 10, ¿qué tan probable es que nos recomiende con familiares o amigos? | 0 a 10 | **NPS** |
| 2 | En general, ¿qué tan satisfecho quedó con la atención que recibió? | Muy insatisfecho · Insatisfecho · Regular · Satisfecho · Muy satisfecho (1–5) | **CSAT** |
| 3 | ¿Qué tan fácil fue resolver lo que necesitaba con nosotros? | Muy difícil · Difícil · Regular · Fácil · Muy fácil (1–5) | **CES** |
| 4 | ¿Con qué frecuencia el personal lo trató con amabilidad, respeto y empatía? | Nunca · A veces · Siempre | % «Siempre» |
| 5 | ¿Con qué frecuencia le explicaron todo de forma clara y fácil de entender? | Nunca · A veces · Siempre | % «Siempre» |
| 6 | ¿Con qué frecuencia le informaron claramente sobre los tiempos de espera? | Nunca · A veces · Siempre | % «Siempre» |
| 7 | ¿Le explicaron claramente los pasos siguientes (resultados, cuidados en casa o trámites)? | Sí · No | % «Sí» |
| 8 | ¿En qué departamentos recibió una buena atención? | Varios, opcional | Menciones por departamento |
| 9 | ¿En cuáles la atención fue mala o podemos mejorar? | Varios, opcional | Menciones por departamento |
| 10 | ¿Por qué? Cuéntenos qué podemos hacer para mejorar su experiencia. | Texto, opcional | Comentarios |

**Departamentos**: Admisión, Atención al paciente, Consultas médicas, Laboratorio, Microbiología,
Imagenología, Rehabilitación, Emergencia, Hospitalización, Cirugía ambulatoria, Oncología,
Pediatría, Maternidad, Seguros y facturación, y Hotelería (habitación, comida, limpieza).

## Cuándo y cómo llega

| Atención | Momento | Por dónde |
|---|---|---|
| **Caso** | Al marcarlo como *Resuelto* (una vez por caso) | WhatsApp al teléfono de la ficha **y** correo con botón y código QR |
| **Chat de WhatsApp** | Al cerrarlo (salvo urgencias o si el agente la desmarca) | En el mismo chat |
| **En persona** | Cuando el empleado lo decide, al terminar la atención | En la **tableta del personal** (módulo Encuesta, «Encuesta de servicio»): el paciente responde ahí mismo y pulsa «Enviar» |

- Como máximo **una encuesta por paciente cada 7 días**, para no cansarlo. En la tableta el empleado ve
  un aviso si el paciente respondió hace poco; si responde ahí, no se le envía otra por enlace.
- El enlace es personal, sirve una vez y vence a los **7 días**.

## Textos para aprobar

**Mensaje de WhatsApp** (dentro de las 24 h desde el último mensaje del paciente se envía como texto;
fuera de ellas, como la plantilla `encuesta_enlace`, que hay que crear y aprobar en Meta, categoría
*Utilidad*, idioma español):

> ¡Gracias por confiar en Centro Médico de Caracas! ¿Nos regala 1 minuto? Cuéntenos cómo fue su
> atención en esta encuesta: {{1}}

`{{1}}` es el enlace personal (ejemplo para Meta: `https://consola.ejemplo.com/encuesta/abc123`).

**Correo** — asunto: «¿Cómo fue su atención en Centro Médico de Caracas? (1 minuto)». Saludo con el
nombre, el botón **Responder la encuesta**, el código QR y la fecha hasta la que vale el enlace.

## Por confirmar con el centro

1. Las preguntas y la lista de departamentos definitivas.
2. El nombre que firma (`CENTER_NAME`).
3. La aprobación de la plantilla `encuesta_enlace` en Meta y el remitente del correo (SMTP).
4. La revisión legal de los mensajes a pacientes (§12 de la infraestructura).
