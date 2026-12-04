from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.models.enums import SurveyChannel
from app.schemas.metrics import NpsSummary, Ratio

# --- Página pública ------------------------------------------------------------------------------


class ScaleText(BaseModel):
    text: str
    labels: list[str] = []


class Option(BaseModel):
    value: str
    label: str


class QuestionOut(BaseModel):
    id: str
    text: str
    kind: Literal["frequency", "yes_no"]
    options: list[Option]


class DepartmentOut(BaseModel):
    slug: str
    name: str


class SurveyForm(BaseModel):
    version: str
    nps: ScaleText
    csat: ScaleText
    ces: ScaleText
    questions: list[QuestionOut]
    departments: list[DepartmentOut]
    good_text: str
    bad_text: str
    comment_text: str
    comment_max: int


SurveyState = Literal["open", "answered", "expired"]


class SurveyTokenIn(BaseModel):
    # El código va en el cuerpo (no en la URL de la API) para que no quede en los registros.
    token: str = Field(min_length=10, max_length=100)


class PublicSurveyOut(BaseModel):
    state: SurveyState
    center_name: str
    channel: SurveyChannel
    sent_at: datetime
    form: SurveyForm | None


class SurveyAnswerIn(SurveyTokenIn):
    nps: int
    csat: int
    ces: int
    answers: dict[str, str]
    departments_good: list[str] = Field(default=[], max_length=20)
    departments_bad: list[str] = Field(default=[], max_length=20)
    comment: str | None = Field(default=None, max_length=2000)


class SurveyAnswerOut(BaseModel):
    state: SurveyState


# --- Indicadores ---------------------------------------------------------------------------------


class ScaleSummary(BaseModel):
    """CSAT o CES, de 1 a 5. `top`: porcentaje que eligió 4 o 5."""

    responses: int
    avg: float | None
    top: Ratio


class SatisfactionHeadline(BaseModel):
    sent: int
    answered: int
    response_rate: Ratio
    nps: NpsSummary
    csat: ScaleSummary
    ces: ScaleSummary


class OptionCount(BaseModel):
    value: str
    label: str
    count: int


class QuestionSummary(BaseModel):
    id: str
    text: str
    kind: str
    counts: list[OptionCount]
    top: Ratio  # porcentaje que respondió «Siempre» o «Sí»


class DepartmentSummary(BaseModel):
    slug: str
    name: str
    good: int
    bad: int
    positive: Ratio


class ChannelSummary(SatisfactionHeadline):
    channel: SurveyChannel


class AreaSummary(SatisfactionHeadline):
    area_id: int | None
    area_name: str = "Sin área"


class SatisfactionDay(BaseModel):
    day: date
    responses: int
    nps: float | None
    csat: float | None
    ces: float | None


class SatisfactionOut(SatisfactionHeadline):
    questions: list[QuestionSummary]
    departments: list[DepartmentSummary]
    by_channel: list[ChannelSummary]
    by_area: list[AreaSummary]
    daily: list[SatisfactionDay]


class SurveyComment(BaseModel):
    """Comentario de un paciente: solo para supervisores, nunca se loguea ni va a Gemini."""

    id: int
    answered_at: datetime
    channel: SurveyChannel
    area_name: str | None
    nps: int | None
    csat: int | None
    ces: int | None
    comment: str
    case_id: int | None
    conversation_id: int | None


# --- En persona (módulo Encuesta) ----------------------------------------------------------------


class InPersonAnswerIn(BaseModel):
    """La encuesta respondida en la tableta del empleado, para un paciente."""

    patient_id: int
    nps: int
    csat: int
    ces: int
    answers: dict[str, str]
    departments_good: list[str] = Field(default=[], max_length=20)
    departments_bad: list[str] = Field(default=[], max_length=20)
    comment: str | None = Field(default=None, max_length=2000)


class InPersonAnswerOut(BaseModel):
    survey_id: int


class InPersonFormOut(BaseModel):
    center_name: str
    form: SurveyForm


class InPersonCheckOut(BaseModel):
    last_answered_at: datetime | None  # para avisar si respondió hace poco
