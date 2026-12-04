"""Encuesta de satisfacción por enlace (NPS, CSAT y CES): envío y respuestas.

- **Caso resuelto**: el enlace sale por WhatsApp al teléfono del paciente y por correo, con un QR.
- **Chat de WhatsApp cerrado**: el enlace sale en el mismo chat.

Como máximo una encuesta por paciente cada `SURVEY_COOLDOWN_DAYS`. El enlace es personal y de un
solo uso; en la base solo queda su SHA-256 y en el chat se guarda sin el enlace. Se envía dentro de
la misma petición (serverless): si WhatsApp o el correo fallan, el caso o el chat igual se cierran
y la encuesta queda con el canal en `failed`.
"""

import hashlib
import html
import io
import logging
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

import segno
from sqlalchemy import func, or_, select, update
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.base import utcnow
from app.models import Agent, Area, Case, Conversation, Patient, PatientSurvey
from app.models.enums import (
    CaseEventType,
    EventType,
    MessageStatus,
    SenderType,
    SurveyChannel,
    SurveyStatus,
)
from app.services import email, events, survey_form, whatsapp
from app.services.outbound import send_message, send_template

logger = logging.getLogger(__name__)

SHOWN_IN_CHAT = "[Encuesta] Se envió al paciente su enlace personal a la encuesta de satisfacción."
MONTHS = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]  # fmt: skip


class SurveyNotFound(LookupError):
    pass


@dataclass(frozen=True)
class Issued:
    survey: PatientSurvey
    token: str
    link: str


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def link_for(token: str) -> str:
    return f"{get_settings().app_base_url.rstrip('/')}/encuesta/{token}"


def invitation_text(link: str) -> str:
    name = get_settings().center_name
    return (
        f"¡Gracias por confiar en {name}! ¿Nos regala 1 minuto? Cuéntenos cómo fue su atención "
        f"en esta encuesta: {link}"
    )


def _delivery(status: MessageStatus) -> str:
    if status == MessageStatus.SIMULATED:
        return "simulated"
    return "failed" if status == MessageStatus.FAILED else "sent"


# --- Cuándo se envía -----------------------------------------------------------------------------


def _recent(db: Session, patient_id: int | None, contact_id: int | None) -> bool:
    """¿Ya recibió una encuesta en los últimos días? Cuenta igual por caso, chat o tableta."""
    who = []
    if patient_id is not None:
        who.append(PatientSurvey.patient_id == patient_id)
    if contact_id is not None:
        who.append(PatientSurvey.contact_id == contact_id)
    if not who:
        return False
    cutoff = utcnow() - timedelta(days=get_settings().survey_cooldown_days)
    return (
        db.scalar(
            select(PatientSurvey.id)
            .where(or_(*who), PatientSurvey.sent_at >= cutoff)
            .where(PatientSurvey.status != SurveyStatus.FAILED)
            .limit(1)
        )
        is not None
    )


def conversation_skip_reason(db: Session, conversation: Conversation) -> str | None:
    """Por qué no saldría la encuesta al cerrar este chat (None = sí sale)."""
    if conversation.is_urgent:
        return "urgent"  # no se pide calificación tras una urgencia
    patient_id = db.scalar(select(Patient.id).where(Patient.contact_id == conversation.contact_id))
    return "cooldown" if _recent(db, patient_id, conversation.contact_id) else None


def new_token() -> str:
    return secrets.token_urlsafe(24)


def _issue(db: Session, channel: SurveyChannel, **fields: Any) -> Issued:
    token = new_token()
    now = utcnow()
    survey = PatientSurvey(
        token_hash=_hash(token),
        channel=channel,
        status=SurveyStatus.SENT,
        form_version=survey_form.VERSION,
        sent_at=now,
        expires_at=now + timedelta(hours=get_settings().survey_answer_window_hours),
        **fields,
    )
    db.add(survey)
    db.flush()
    return Issued(survey, token, link_for(token))


def send_for_conversation(
    db: Session, conversation: Conversation, agent: Agent | None
) -> PatientSurvey | None:
    """Al cerrar un chat: el enlace va en el chat (texto libre o plantilla, según la ventana)."""
    if conversation_skip_reason(db, conversation) is not None:
        return None
    patient_id = db.scalar(select(Patient.id).where(Patient.contact_id == conversation.contact_id))
    issued = _issue(
        db,
        SurveyChannel.WHATSAPP,
        conversation_id=conversation.id,
        contact_id=conversation.contact_id,
        patient_id=patient_id,
        area_id=conversation.area_id,
        agent_id=agent.id if agent else None,
    )
    if whatsapp.within_service_window(conversation.last_inbound_at, utcnow()):
        message = send_message(
            db,
            conversation,
            invitation_text(issued.link),
            sender_type=SenderType.SYSTEM,
            shown=SHOWN_IN_CHAT,
        )
    else:
        message = send_template(
            db,
            conversation,
            get_settings().whatsapp_survey_template,
            SHOWN_IN_CHAT,
            body_params=[issued.link],
        )
    survey = issued.survey
    survey.whatsapp_status = _delivery(message.status)
    survey.email_status = "skipped"
    if survey.whatsapp_status == "failed":
        survey.status = SurveyStatus.FAILED
    else:
        events.record(
            db,
            conversation,
            EventType.SURVEY_SENT,
            agent=agent,
            data={"survey_id": survey.id, "kind": "link"},
        )
    return survey


def _patient_window_open(db: Session, patient: Patient) -> bool:
    if patient.contact_id is None:
        return False
    last = db.scalar(
        select(func.max(Conversation.last_inbound_at)).where(
            Conversation.contact_id == patient.contact_id
        )
    )
    return whatsapp.within_service_window(last, utcnow())


def send_for_case(db: Session, case: Case, agent: Agent | None) -> PatientSurvey | None:
    """Al resolver un caso: enlace por WhatsApp al teléfono del paciente y por correo con QR.

    Una sola vez por caso (si se reabre y se vuelve a resolver, no se repite).
    """
    if db.scalar(select(PatientSurvey.id).where(PatientSurvey.case_id == case.id)) is not None:
        return None
    patient = case.patient
    if _recent(db, patient.id, patient.contact_id):
        return None
    issued = _issue(
        db,
        SurveyChannel.CASE,
        case_id=case.id,
        patient_id=patient.id,
        contact_id=patient.contact_id,
        area_id=case.area_id,
        agent_id=case.assigned_agent_id or (agent.id if agent else None),
    )
    survey = issued.survey

    if patient.phone:
        if _patient_window_open(db, patient):
            result = whatsapp.send_text(patient.phone, invitation_text(issued.link))
        else:
            result = whatsapp.send_template(
                patient.phone, get_settings().whatsapp_survey_template, [issued.link]
            )
        survey.whatsapp_status = _delivery(result.status)
    else:
        survey.whatsapp_status = "skipped"

    if patient.email:
        subject, text, body, images = case_email(patient.first_name, issued.link, survey.expires_at)
        sent = email.send(patient.email, subject, text, body, images)
        survey.email_status = "sent" if sent.sent else ("simulated" if sent.dry_run else "failed")
    else:
        survey.email_status = "skipped"

    if {survey.whatsapp_status, survey.email_status} <= {"failed", "skipped"}:
        survey.status = SurveyStatus.FAILED
    events.record_case(
        db,
        case,
        CaseEventType.SURVEY_SENT,
        agent=agent,
        data={
            "survey_id": survey.id,
            "whatsapp": survey.whatsapp_status,
            "email": survey.email_status,
        },
    )
    logger.info(
        "survey_sent",
        extra={"event": "survey_sent", "survey_id": survey.id, "case_id": case.id},
    )
    return survey


# --- En persona: módulo Encuesta (tableta del personal) -----------------------------------------


class InvalidRequest(ValueError):
    pass


def last_answered_at(db: Session, patient: Patient) -> datetime | None:
    """La última vez que el paciente respondió una encuesta (por cualquier vía)."""
    who = [PatientSurvey.patient_id == patient.id]
    if patient.contact_id is not None:
        who.append(PatientSurvey.contact_id == patient.contact_id)
    return db.scalar(
        select(func.max(PatientSurvey.answered_at)).where(
            or_(*who), PatientSurvey.status == SurveyStatus.ANSWERED
        )
    )


def _agent_area(db: Session, agent: Agent) -> int | None:
    """El área del empleado que hizo la encuesta; si no tiene, la área por defecto del centro."""
    if agent.area_id is not None:
        return agent.area_id
    return db.scalar(select(Area.id).where(Area.is_default, Area.is_active).limit(1))


def answer_in_person(
    db: Session, agent: Agent, patient_id: int, payload: dict[str, Any]
) -> PatientSurvey:
    """El paciente respondió en la tableta del empleado: se guarda en un solo paso, ya respondida.

    No aplica el límite de una cada 7 días (lo decide el empleado, con el aviso de la pantalla),
    pero esta respuesta sí cuenta para no enviarle otra por WhatsApp o correo.
    """
    patient = db.get(Patient, patient_id)
    if patient is None:
        raise InvalidRequest("Paciente no encontrado")
    clean = survey_form.validate(
        payload.get("nps"),
        payload.get("csat"),
        payload.get("ces"),
        payload.get("answers") or {},
        payload.get("departments_good") or [],
        payload.get("departments_bad") or [],
        payload.get("comment"),
    )
    now = utcnow()
    survey = PatientSurvey(
        token_hash=_hash(new_token()),  # sin enlace: nadie conoce el código
        channel=SurveyChannel.IN_PERSON,
        status=SurveyStatus.ANSWERED,
        form_version=survey_form.VERSION,
        patient_id=patient.id,
        contact_id=patient.contact_id,
        area_id=_agent_area(db, agent),
        agent_id=agent.id,
        whatsapp_status="skipped",
        email_status="skipped",
        sent_at=now,
        expires_at=now,
        opened_at=now,
        answered_at=now,
        **clean,
    )
    db.add(survey)
    db.commit()
    logger.info("survey_in_person", extra={"event": "survey_in_person", "survey_id": survey.id})
    return survey


# --- Correo con QR -------------------------------------------------------------------------------


def qr_png(link: str) -> bytes:
    buffer = io.BytesIO()
    segno.make(link, error="m").save(buffer, kind="png", scale=6, border=2, dark="#0b0b0d")
    return buffer.getvalue()


def _local_date(moment: datetime) -> str:
    local = moment.astimezone(ZoneInfo(get_settings().timezone))
    return f"{local.day} de {MONTHS[local.month - 1]}"


def case_email(
    first_name: str, link: str, expires_at: datetime
) -> tuple[str, str, str, dict[str, bytes]]:
    center = get_settings().center_name
    until = _local_date(expires_at)
    subject = f"¿Cómo fue su atención en {center}? (1 minuto)"
    text = (
        f"Hola, {first_name}:\n\n"
        f"Gracias por confiar en {center}. Queremos saber cómo fue su atención para seguir "
        "mejorando. La encuesta toma 1 minuto:\n\n"
        f"{link}\n\n"
        f"El enlace es personal y vale hasta el {until}.\n"
    )
    name, url, ctr = html.escape(first_name), html.escape(link), html.escape(center)
    body = f"""\
<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;color:#0b0b0d">
  <p style="font-size:16px">Hola, {name}:</p>
  <p style="font-size:16px;line-height:1.5">Gracias por confiar en {ctr}. Queremos saber cómo fue
  su atención para seguir mejorando. La encuesta toma <b>1 minuto</b>.</p>
  <p style="text-align:center;margin:28px 0">
    <a href="{url}" style="background:#0b0b0d;color:#ffffff;padding:14px 28px;border-radius:999px;
    text-decoration:none;font-size:16px;font-weight:bold;display:inline-block">Responder la
    encuesta</a>
  </p>
  <p style="text-align:center;font-size:14px;color:#3f3f46">O escanee este código con la cámara
  de su teléfono:</p>
  <p style="text-align:center"><img src="cid:qr" width="180" height="180"
  alt="Código QR de la encuesta"></p>
  <p style="font-size:13px;color:#71717a">El enlace es personal y vale hasta el {until}.
  Si el botón no funciona, copie esta dirección: {url}</p>
</div>"""
    return subject, text, body, {"qr": qr_png(link)}


# --- Respuestas (página pública) -----------------------------------------------------------------


def _find(db: Session, token: str, *, lock: bool = False) -> PatientSurvey:
    query = select(PatientSurvey).where(PatientSurvey.token_hash == _hash(token))
    survey = db.scalar(query.with_for_update() if lock else query)
    if survey is None or survey.status == SurveyStatus.FAILED:
        raise SurveyNotFound("Este enlace de encuesta no es válido")
    return survey


def _state(survey: PatientSurvey, now: datetime) -> str:
    if survey.status == SurveyStatus.ANSWERED:
        return "answered"
    if survey.status == SurveyStatus.EXPIRED or survey.expires_at <= now:
        return "expired"
    return "open"


def open_survey(db: Session, token: str) -> dict[str, Any]:
    survey = _find(db, token)
    now = utcnow()
    state = _state(survey, now)
    if state == "open" and survey.opened_at is None:
        survey.opened_at = now
        db.commit()
    return {
        "state": state,
        "center_name": get_settings().center_name,
        "channel": survey.channel,
        "sent_at": survey.sent_at,
        "form": survey_form.definition() if state == "open" else None,
    }


def answer(db: Session, token: str, payload: dict[str, Any]) -> str:
    """Guarda la respuesta. Devuelve el estado final ("answered" o "expired")."""
    survey = _find(db, token, lock=True)
    now = utcnow()
    state = _state(survey, now)
    if state != "open":
        return state
    clean = survey_form.validate(
        payload.get("nps"),
        payload.get("csat"),
        payload.get("ces"),
        payload.get("answers") or {},
        payload.get("departments_good") or [],
        payload.get("departments_bad") or [],
        payload.get("comment"),
    )
    for key, value in clean.items():
        setattr(survey, key, value)
    survey.status = SurveyStatus.ANSWERED
    survey.answered_at = now
    survey.opened_at = survey.opened_at or now
    scores = {"survey_id": survey.id, "nps": survey.nps, "csat": survey.csat, "ces": survey.ces}
    if survey.case_id is not None:
        case = db.get(Case, survey.case_id)
        events.record_case(db, case, CaseEventType.SURVEY_ANSWERED, data=scores)
    if survey.conversation_id is not None:
        conversation = db.get(Conversation, survey.conversation_id)
        events.record(db, conversation, EventType.SURVEY_ANSWERED, data={**scores, "kind": "link"})
    db.commit()
    logger.info("survey_answered", extra={"event": "survey_answered", "survey_id": survey.id})
    return "answered"


def expire_old(db: Session, now: datetime | None = None) -> int:
    """Marca vencidas las encuestas sin responder cuyo enlace ya caducó (cron diario)."""
    result = db.execute(
        update(PatientSurvey)
        .where(PatientSurvey.status == SurveyStatus.SENT)
        .where(PatientSurvey.expires_at <= (now or utcnow()))
        .values(status=SurveyStatus.EXPIRED)
    )
    db.commit()
    return result.rowcount or 0
