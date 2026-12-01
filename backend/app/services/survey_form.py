"""La encuesta de satisfacción: una sola, general, para casos y chats de WhatsApp.

Adaptada del borrador del centro (docs/ENCUESTA.md): en lugar de un cuestionario por servicio, mide
lo primordial en todas las atenciones y pregunta en qué departamentos la atención fue buena o mala,
para segmentar por departamento con los datos. Si cambian las preguntas, se sube `VERSION`: cada
respuesta guarda la versión con la que se contestó.
"""

from dataclasses import dataclass
from typing import Any

VERSION = "2026-12"

NPS_TEXT = (
    "En una escala del 0 al 10, ¿qué tan probable es que nos recomiende con familiares o amigos?"
)
CSAT_TEXT = "En general, ¿qué tan satisfecho quedó con la atención que recibió?"
CSAT_LABELS = ["Muy insatisfecho", "Insatisfecho", "Regular", "Satisfecho", "Muy satisfecho"]
CES_TEXT = "¿Qué tan fácil fue resolver lo que necesitaba con nosotros?"
CES_LABELS = ["Muy difícil", "Difícil", "Regular", "Fácil", "Muy fácil"]

FREQUENCY = [("nunca", "Nunca"), ("a_veces", "A veces"), ("siempre", "Siempre")]
YES_NO = [("no", "No"), ("si", "Sí")]
# La mejor respuesta de cada escala: el porcentaje que la elige es el indicador de la pregunta.
TOP_BOX = {"frequency": "siempre", "yes_no": "si"}


@dataclass(frozen=True)
class Question:
    id: str
    text: str
    kind: str  # "frequency" | "yes_no"

    @property
    def options(self) -> list[tuple[str, str]]:
        return FREQUENCY if self.kind == "frequency" else YES_NO


QUESTIONS = [
    Question(
        "trato",
        "¿Con qué frecuencia el personal lo trató con amabilidad, respeto y empatía?",
        "frequency",
    ),
    Question(
        "claridad",
        "¿Con qué frecuencia le explicaron todo de forma clara y fácil de entender?",
        "frequency",
    ),
    Question(
        "tiempos",
        "¿Con qué frecuencia le informaron claramente sobre los tiempos de espera?",
        "frequency",
    ),
    Question(
        "pasos",
        "¿Le explicaron claramente los pasos siguientes (resultados, cuidados en casa o trámites)?",
        "yes_no",
    ),
]

GOOD_TEXT = "¿En qué departamentos recibió una buena atención?"
BAD_TEXT = "¿En cuáles la atención fue mala o podemos mejorar?"
COMMENT_TEXT = "¿Por qué? Cuéntenos qué podemos hacer para mejorar su experiencia."
COMMENT_MAX = 1000

# Departamentos que el paciente puede señalar. El slug se guarda en la respuesta: no cambiarlo.
DEPARTMENTS = [
    ("admision", "Admisión"),
    ("atencion-paciente", "Atención al paciente"),
    ("consultas", "Consultas médicas"),
    ("laboratorio", "Laboratorio"),
    ("microbiologia", "Microbiología"),
    ("imagenologia", "Imagenología"),
    ("rehabilitacion", "Rehabilitación"),
    ("emergencia", "Emergencia"),
    ("hospitalizacion", "Hospitalización"),
    ("cirugia", "Cirugía ambulatoria"),
    ("oncologia", "Oncología"),
    ("pediatria", "Pediatría"),
    ("maternidad", "Maternidad"),
    ("seguros", "Seguros y facturación"),
    ("hoteleria", "Hotelería (habitación, comida, limpieza)"),
]
DEPARTMENT_NAMES = dict(DEPARTMENTS)


class InvalidAnswer(ValueError):
    pass


def definition() -> dict[str, Any]:
    """La encuesta tal como la dibuja la página pública."""
    return {
        "version": VERSION,
        "nps": {"text": NPS_TEXT},
        "csat": {"text": CSAT_TEXT, "labels": CSAT_LABELS},
        "ces": {"text": CES_TEXT, "labels": CES_LABELS},
        "questions": [
            {
                "id": q.id,
                "text": q.text,
                "kind": q.kind,
                "options": [{"value": v, "label": label} for v, label in q.options],
            }
            for q in QUESTIONS
        ],
        "departments": [{"slug": s, "name": n} for s, n in DEPARTMENTS],
        "good_text": GOOD_TEXT,
        "bad_text": BAD_TEXT,
        "comment_text": COMMENT_TEXT,
        "comment_max": COMMENT_MAX,
    }


def _score(value: Any, low: int, high: int, name: str) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or not low <= value <= high:
        raise InvalidAnswer(f"Responda la pregunta de {name}")
    return value


def validate(
    nps: Any,
    csat: Any,
    ces: Any,
    answers: dict[str, Any],
    good: list[str],
    bad: list[str],
    comment: str | None,
) -> dict[str, Any]:
    """Revisa una respuesta completa y la devuelve normalizada."""
    clean_answers: dict[str, str] = {}
    for q in QUESTIONS:
        value = answers.get(q.id)
        if value not in {v for v, _ in q.options}:
            raise InvalidAnswer("Responda todas las preguntas sobre la atención")
        clean_answers[q.id] = value
    for slug in [*good, *bad]:
        if slug not in DEPARTMENT_NAMES:
            raise InvalidAnswer("Departamento no válido")
    if set(good) & set(bad):
        raise InvalidAnswer("Un departamento no puede estar en buena y mala atención a la vez")
    text = (comment or "").strip()
    if len(text) > COMMENT_MAX:
        raise InvalidAnswer(f"El comentario admite hasta {COMMENT_MAX} caracteres")
    return {
        "nps": _score(nps, 0, 10, "recomendación"),
        "csat": _score(csat, 1, 5, "satisfacción"),
        "ces": _score(ces, 1, 5, "facilidad"),
        "answers": clean_answers,
        "departments_good": sorted(set(good)),
        "departments_bad": sorted(set(bad)),
        "comment": text or None,
    }
