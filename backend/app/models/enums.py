from enum import StrEnum


class AgentRole(StrEnum):
    AGENT = "agent"
    SUPERVISOR = "supervisor"
    ADMIN = "admin"


class ConversationStatus(StrEnum):
    BOT = "bot"  # atendida por el bot, aún sin área
    QUEUED = "queued"  # en cola de un área, sin agente
    OPEN = "open"  # asignada a un agente
    PENDING = "pending"  # esperando al paciente (hitos pausados)
    CLOSED = "closed"


class Priority(StrEnum):
    NORMAL = "normal"
    HIGH = "high"


class MessageDirection(StrEnum):
    INBOUND = "inbound"
    OUTBOUND = "outbound"


class SenderType(StrEnum):
    CONTACT = "contact"
    BOT = "bot"
    AGENT = "agent"
    SYSTEM = "system"


class MessageStatus(StrEnum):
    RECEIVED = "received"
    SENT = "sent"
    DELIVERED = "delivered"
    READ = "read"
    FAILED = "failed"
    SIMULATED = "simulated"
    NOTE = "note"  # nota interna, nunca sale a WhatsApp


class SurveyKind(StrEnum):
    """Indicadores de la encuesta. La encuesta por enlace mide los tres a la vez."""

    CSAT = "csat"  # satisfacción, 1–5
    NPS = "nps"  # recomendación, 0–10
    CES = "ces"  # facilidad, 1–5


class SurveyStatus(StrEnum):
    SENT = "sent"
    ANSWERED = "answered"
    EXPIRED = "expired"  # pasó el plazo para responder
    FAILED = "failed"  # no salió por ningún canal


class SurveyChannel(StrEnum):
    """Qué atención se evalúa (no por dónde llegó el enlace)."""

    CASE = "case"  # caso resuelto: enlace por WhatsApp y por correo (con QR)
    WHATSAPP = "whatsapp"  # chat cerrado: enlace en el mismo chat
    IN_PERSON = "in_person"  # módulo Encuesta: el paciente responde en la tableta del personal


class EventType(StrEnum):
    CREATED = "created"
    INBOUND_MESSAGE = "inbound_message"
    BOT_MESSAGE = "bot_message"
    BOT_ESCALATED = "bot_escalated"
    BOT_RESOLVED = "bot_resolved"
    URGENCY_DETECTED = "urgency_detected"
    ACCEPTED = "accepted"
    AGENT_MESSAGE = "agent_message"
    INTERNAL_NOTE = "internal_note"
    PENDING_STARTED = "pending_started"
    PENDING_RESUMED = "pending_resumed"
    TRANSFERRED = "transferred"
    CLOSED = "closed"
    REOPENED = "reopened"
    ABANDONED = "abandoned"
    SURVEY_SENT = "survey_sent"
    SURVEY_ANSWERED = "survey_answered"
    CASE_CREATED = "case_created"  # se creó un caso del módulo de Casos desde esta conversación


class CaseStage(StrEnum):
    REGISTERED = "registered"  # en el área, nadie lo atiende todavía
    IN_PROGRESS = "in_progress"
    WAITING = "waiting"  # detenido: esperando al paciente, un resultado u otra persona
    RESOLVED = "resolved"  # solucionado, falta confirmar y cerrar
    CLOSED = "closed"


class PatientEventType(StrEnum):
    CREATED = "created"
    UPDATED = "updated"
    CONTACT_LINKED = "contact_linked"


class CaseEventType(StrEnum):
    CREATED = "created"
    STAGE_CHANGED = "stage_changed"
    TRANSFERRED = "transferred"
    TAKEN = "taken"
    UPDATED = "updated"
    NOTE_ADDED = "note_added"
    ASSIGNED = "assigned"  # un caso se asigna a una persona (distinto de tomarlo uno mismo)
    TASK_CREATED = "task_created"
    TASK_COMPLETED = "task_completed"
    TASK_CANCELLED = "task_cancelled"
    SURVEY_SENT = "survey_sent"  # al resolver: enlace por WhatsApp y correo
    SURVEY_ANSWERED = "survey_answered"


class AccountTokenPurpose(StrEnum):
    INVITE = "invite"  # cuenta nueva: la persona crea su primera contraseña
    RESET = "reset"  # olvidó su contraseña o el administrador le envió un enlace


class NotificationType(StrEnum):
    TASK_ASSIGNED = "task_assigned"
    CASE_ASSIGNED = "case_assigned"


class CaseTaskType(StrEnum):
    CALL = "call"
    WHATSAPP = "whatsapp"
    EMAIL = "email"


class CaseTaskStatus(StrEnum):
    PENDING = "pending"
    DONE = "done"
    CANCELLED = "cancelled"
