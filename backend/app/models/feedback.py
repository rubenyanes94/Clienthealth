from datetime import datetime
from typing import Any

from sqlalchemy import ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JSONType, UTCDateTime, utcnow
from app.models.enums import SurveyChannel, SurveyStatus
from app.models.org import enum_col


class PatientSurvey(Base):
    """Encuesta de satisfacción por enlace: una por caso resuelto o chat cerrado.

    El paciente la responde en una página pública (`/encuesta/<código>`). Solo se guarda el SHA-256
    del código. Mide NPS, CSAT y CES, las preguntas de la atención y los departamentos que el
    paciente señala como buena o mala atención. El comentario es texto del paciente: nunca se loguea
    ni se envía a Gemini.
    """

    __tablename__ = "patient_surveys"
    __table_args__ = (
        Index("ix_patient_surveys_sent", "sent_at"),
        Index("ix_patient_surveys_answered", "answered_at"),
        Index("ix_patient_surveys_patient", "patient_id", "sent_at"),
        Index("ix_patient_surveys_contact", "contact_id", "sent_at"),
        Index("ix_patient_surveys_case", "case_id"),
        Index("ix_patient_surveys_conversation", "conversation_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    channel: Mapped[SurveyChannel] = mapped_column(enum_col(SurveyChannel, "survey_channel"))
    status: Mapped[SurveyStatus] = mapped_column(
        enum_col(SurveyStatus, "patient_survey_status"), default=SurveyStatus.SENT
    )
    form_version: Mapped[str] = mapped_column(String(20))

    case_id: Mapped[int | None] = mapped_column(ForeignKey("cases.id"))
    conversation_id: Mapped[int | None] = mapped_column(ForeignKey("conversations.id"))
    patient_id: Mapped[int | None] = mapped_column(ForeignKey("patients.id"))
    contact_id: Mapped[int | None] = mapped_column(ForeignKey("contacts.id"))
    area_id: Mapped[int | None] = mapped_column(ForeignKey("areas.id"))
    agent_id: Mapped[int | None] = mapped_column(ForeignKey("agents.id"))  # quien atendió

    # Cómo salió el enlace: sent, simulated, failed o skipped (sin teléfono o sin correo).
    whatsapp_status: Mapped[str | None] = mapped_column(String(12))
    email_status: Mapped[str | None] = mapped_column(String(12))

    sent_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime)
    opened_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    answered_at: Mapped[datetime | None] = mapped_column(UTCDateTime)

    nps: Mapped[int | None] = mapped_column(Integer)  # 0–10
    csat: Mapped[int | None] = mapped_column(Integer)  # 1–5
    ces: Mapped[int | None] = mapped_column(Integer)  # 1–5
    answers: Mapped[dict[str, Any]] = mapped_column(JSONType, default=dict)  # pregunta → opción
    departments_good: Mapped[list[str]] = mapped_column(JSONType, default=list)
    departments_bad: Mapped[list[str]] = mapped_column(JSONType, default=list)
    comment: Mapped[str | None] = mapped_column(Text)
