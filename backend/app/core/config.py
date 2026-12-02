from functools import lru_cache

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_JWT_SECRET = "dev-secret-cambiar-en-cada-entorno-0123456789abcdef0123456789abcdef"  # noqa: S105
DEFAULT_EMERGENCY_MESSAGE = (
    "Si se trata de una emergencia, acuda de inmediato al servicio de Emergencia del "
    "Centro Médico San Bernardino o llame a los servicios de emergencia. "
    "Un agente revisará su mensaje con prioridad."
)


def _normalize_db_url(url: str) -> str:
    # Neon/Vercel entregan postgres:// o postgresql://; SQLAlchemy necesita el driver explícito.
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"

    database_url: str = "postgresql+psycopg://app:app@localhost:5432/atencion"
    database_url_unpooled: str | None = None

    jwt_secret: str = DEV_JWT_SECRET
    jwt_expire_minutes: int = 720
    session_cookie_name: str = "session"

    whatsapp_verify_token: str = ""
    whatsapp_app_secret: str = ""
    whatsapp_access_token: str = ""
    whatsapp_phone_number_id: str = ""
    whatsapp_graph_version: str = "v23.0"
    whatsapp_force_dry_run: bool = False
    # Plantillas aprobadas en Meta (fuera de la ventana de 24 h solo se envían plantillas)
    whatsapp_template_language: str = "es"
    # Encuesta: un parámetro en el cuerpo, el enlace (ver docs/ENCUESTA.md)
    whatsapp_survey_template: str = "encuesta_enlace"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    copilot_timeout_seconds: float = 15.0
    copilot_max_messages: int = 20

    cron_secret: str = ""
    timezone: str = "America/Caracas"

    # Correo (invitaciones y restablecer contraseña). Sin SMTP_HOST no se envía nada: en pruebas el
    # administrador ve el enlace para compartirlo; en producción el envío falla con un aviso claro.
    app_base_url: str = "http://localhost:5173"  # dirección pública de la web, para los enlaces
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_starttls: bool = True
    email_from: str = "Atención al Paciente <no-responder@localhost>"
    invite_expire_hours: int = 72
    reset_expire_minutes: int = 60
    # Meta del módulo de Casos, igual para todas las áreas: minutos hasta empezar a atender.
    case_goal_minutes: int = 15

    # Reglas de negocio (pendientes de confirmar con el centro, §16)
    reopen_window_hours: int = 48
    abandon_after_hours: int = 24
    # Encuesta por enlace: como máximo una por paciente cada N días; el enlace vence a las N horas.
    survey_cooldown_days: int = 7
    survey_answer_window_hours: int = 168
    center_name: str = "Centro Médico de Caracas"  # firma de la encuesta y de su correo
    emergency_message: str = DEFAULT_EMERGENCY_MESSAGE
    bot_max_invalid_attempts: int = 3

    @field_validator("database_url", "database_url_unpooled")
    @classmethod
    def _normalize(cls, v: str | None) -> str | None:
        return _normalize_db_url(v) if v else v

    @model_validator(mode="after")
    def _require_real_secret(self) -> "Settings":
        if self.environment in ("preview", "production") and (
            self.jwt_secret == DEV_JWT_SECRET or len(self.jwt_secret) < 64
        ):
            raise ValueError("JWT_SECRET debe tener 64+ caracteres en preview y producción")
        return self

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def whatsapp_dry_run(self) -> bool:
        """Sin credenciales (o forzado) no se llama a Meta: los envíos quedan SIMULATED."""
        return (
            self.whatsapp_force_dry_run
            or not self.whatsapp_access_token
            or not self.whatsapp_phone_number_id
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
