"""Encuesta por enlace: envío (chat cerrado, caso resuelto), respuesta pública e indicadores."""

import itertools
from datetime import timedelta
from email.message import EmailMessage
from zoneinfo import ZoneInfo

import pytest
from sqlalchemy import func, select, update

from app.core.config import get_settings
from app.db.base import utcnow
from app.models import CaseEvent, Contact, Conversation, ConversationEvent, Message, PatientSurvey
from app.models.enums import CaseEventType, EventType, SurveyChannel, SurveyStatus
from app.services import email, survey_form, surveys, whatsapp
from tests.conftest import area_id, patient_says, reason_id
from tests.test_patients_cases import new_case, new_patient, to_stage


def local_today():
    """El día en Caracas: los períodos de los indicadores son en hora local, no en UTC (de 20:00 a
    24:00 de Caracas, UTC ya está en el día siguiente)."""
    return utcnow().astimezone(ZoneInfo(get_settings().timezone)).date()


GOOD_ANSWER = {
    "nps": 9,
    "csat": 5,
    "ces": 4,
    "answers": {"trato": "siempre", "claridad": "a_veces", "tiempos": "siempre", "pasos": "si"},
    "departments_good": ["laboratorio"],
    "departments_bad": ["admision"],
    "comment": "La espera en admisión fue larga.",
}


@pytest.fixture
def tokens(monkeypatch):
    """Códigos predecibles para poder abrir la encuesta como lo haría el paciente."""
    counter = itertools.count(1)
    issued: list[str] = []

    def fake() -> str:
        issued.append(f"codigo-de-prueba-{next(counter):04d}")
        return issued[-1]

    monkeypatch.setattr(surveys, "new_token", fake)
    return issued


@pytest.fixture
def outbox(monkeypatch):
    """Lo que saldría hacia Meta (en simulación no se envía nada)."""
    sent: list[dict] = []
    real = whatsapp._post

    def capture(message: dict):
        sent.append(message)
        return real(message)

    monkeypatch.setattr(whatsapp, "_post", capture)
    return sent


def close_chat(anon, db, agent, wa_id="584141234567", send_survey=True):
    patient_says(anon, "Hola", wa_id)
    patient_says(anon, "2", wa_id)
    cid = db.scalar(select(func.max(Conversation.id)))
    agent.post(f"/api/conversations/{cid}/accept")
    response = agent.post(
        f"/api/conversations/{cid}/close",
        json={"contact_reason_id": reason_id(db), "send_survey": send_survey},
    )
    assert response.status_code == 200
    return cid, response.json()


def resolve_case(client, db, **patient):
    created = new_patient(client, **patient)
    case = new_case(client, db, created["id"])
    assert to_stage(client, case["id"], "in_progress").status_code == 200
    response = to_stage(client, case["id"], "resolved")
    assert response.status_code == 200, response.text
    return response.json()


# --- Chat de WhatsApp ----------------------------------------------------------------------------


def test_closing_a_chat_sends_the_link_in_the_chat_without_storing_it(
    anon, db, lab_agent, tokens, outbox
):
    cid, closed = close_chat(anon, db, lab_agent)
    [survey] = closed["surveys"]
    assert survey["channel"] == "whatsapp" and survey["status"] == "sent"
    assert survey["whatsapp_status"] == "simulated" and survey["email_status"] == "skipped"

    text = outbox[-1]
    assert text["type"] == "text" and f"/encuesta/{tokens[0]}" in text["text"]["body"]
    # El agente ve que se envió, pero no el enlace personal del paciente.
    last = db.scalar(
        select(Message).where(Message.conversation_id == cid).order_by(Message.id.desc())
    )
    assert last.body == surveys.SHOWN_IN_CHAT and tokens[0] not in last.body
    stored = db.scalar(select(PatientSurvey))
    assert stored.token_hash != tokens[0] and len(stored.token_hash) == 64
    sent = db.scalar(
        select(ConversationEvent).where(ConversationEvent.type == EventType.SURVEY_SENT)
    )
    assert sent.data == {"survey_id": stored.id, "kind": "link"}


def test_outside_the_24h_window_the_link_goes_in_a_template(anon, db, lab_agent, tokens, outbox):
    patient_says(anon, "Hola")
    patient_says(anon, "2")
    cid = db.scalar(select(Conversation.id))
    lab_agent.post(f"/api/conversations/{cid}/accept")
    db.execute(update(Conversation).values(last_inbound_at=utcnow() - timedelta(hours=30)))
    db.commit()
    lab_agent.post(f"/api/conversations/{cid}/close", json={"contact_reason_id": reason_id(db)})

    template = outbox[-1]["template"]
    assert template["name"] == get_settings().whatsapp_survey_template
    [param] = template["components"][0]["parameters"]
    assert param["text"].endswith(f"/encuesta/{tokens[0]}")


def test_one_survey_per_patient_every_7_days(anon, db, lab_agent):
    def age_chats():  # más allá de la ventana de reapertura: el próximo «Hola» abre otro chat
        db.execute(update(Conversation).values(closed_at=utcnow() - timedelta(hours=72)))
        db.commit()

    _, first = close_chat(anon, db, lab_agent)
    assert len(first["surveys"]) == 1
    age_chats()
    _, second = close_chat(anon, db, lab_agent)  # el mismo paciente, dentro de los 7 días
    assert second["id"] != first["id"] and second["surveys"] == []

    db.execute(update(PatientSurvey).values(sent_at=utcnow() - timedelta(days=8)))
    age_chats()
    _, third = close_chat(anon, db, lab_agent)
    assert len(third["surveys"]) == 1
    _, other = close_chat(anon, db, lab_agent, wa_id="584149999999", send_survey=False)
    assert other["surveys"] == []


def test_no_survey_after_an_urgency(anon, db, general_agent):
    patient_says(anon, "mi papá tiene dolor de pecho")
    cid = db.scalar(select(Conversation.id))
    detail = general_agent.get(f"/api/conversations/{cid}").json()
    assert detail["survey_skip_reason"] == "urgent"
    general_agent.post(f"/api/conversations/{cid}/accept")
    closed = general_agent.post(
        f"/api/conversations/{cid}/close", json={"contact_reason_id": reason_id(db)}
    ).json()
    assert closed["surveys"] == []


# --- Caso resuelto -------------------------------------------------------------------------------


def test_resolving_a_case_sends_whatsapp_and_email_once(lab_agent, db, tokens, outbox):
    case = resolve_case(lab_agent, db)
    [survey] = case["surveys"]
    assert survey["channel"] == "case"
    assert survey["whatsapp_status"] == "simulated"  # sin credenciales de Meta
    assert survey["email_status"] == "simulated"  # sin SMTP configurado
    # Fuera de la ventana de 24 h (el paciente no escribió por WhatsApp): plantilla con el enlace.
    assert outbox[-1]["to"] == "584141234567" and outbox[-1]["type"] == "template"
    sent = db.scalar(select(CaseEvent).where(CaseEvent.type == CaseEventType.SURVEY_SENT))
    assert sent.data["whatsapp"] == "simulated" and sent.data["email"] == "simulated"

    # Si se reabre y se vuelve a resolver, no se repite.
    to_stage(lab_agent, case["id"], "in_progress")
    again = to_stage(lab_agent, case["id"], "resolved").json()
    assert len(again["surveys"]) == 1
    assert db.scalar(select(func.count()).select_from(PatientSurvey)) == 1


def test_case_survey_respects_the_cooldown_of_the_same_patient(lab_agent, db):
    first = resolve_case(lab_agent, db)
    assert len(first["surveys"]) == 1
    second = new_case(lab_agent, db, first["patient"]["id"])
    to_stage(lab_agent, second["id"], "in_progress")
    resolved = to_stage(lab_agent, second["id"], "resolved").json()
    assert resolved["surveys"] == []


def test_case_email_has_button_link_and_qr():
    link = "https://consola.test/encuesta/abc"
    subject, text, body, images = surveys.case_email("Ana", link, utcnow() + timedelta(days=7))
    assert "1 minuto" in subject
    assert link in text and f'href="{link}"' in body and 'src="cid:qr"' in body
    assert images["qr"].startswith(b"\x89PNG")


def test_email_embeds_the_qr_inline(monkeypatch):
    sent: list[EmailMessage] = []

    class FakeSMTP:
        def __init__(self, *_, **__):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *_):
            return False

        def starttls(self):
            pass

        def login(self, *_):
            pass

        def send_message(self, message):
            sent.append(message)

    settings = get_settings().model_copy(update={"smtp_host": "smtp.test", "smtp_user": ""})
    monkeypatch.setattr(email, "get_settings", lambda: settings)
    monkeypatch.setattr(email.smtplib, "SMTP", FakeSMTP)
    result = email.send("a@b.test", "Asunto", "texto", '<img src="cid:qr">', {"qr": b"\x89PNG"})
    assert result.sent
    images = [p for p in sent[0].walk() if p.get_content_type() == "image/png"]
    assert len(images) == 1 and images[0]["Content-ID"] == "<qr>"


# --- Página pública ------------------------------------------------------------------------------


def test_patient_answers_once_from_the_public_page(anon, lab_agent, db, tokens):
    case = resolve_case(lab_agent, db)
    token = tokens[0]

    opened = anon.post("/api/public/surveys/open", json={"token": token}).json()
    assert opened["state"] == "open" and opened["channel"] == "case"
    assert [q["id"] for q in opened["form"]["questions"]] == [q.id for q in survey_form.QUESTIONS]
    assert "nombre" not in str(opened).lower()  # la página no muestra datos del paciente

    incomplete = {**GOOD_ANSWER, "answers": {"trato": "siempre"}}
    response = anon.post("/api/public/surveys/answer", json={"token": token, **incomplete})
    assert response.status_code == 422
    response = anon.post("/api/public/surveys/answer", json={"token": token, **GOOD_ANSWER})
    assert response.json() == {"state": "answered"}

    stored = db.scalar(select(PatientSurvey))
    db.refresh(stored)
    assert (stored.nps, stored.csat, stored.ces) == (9, 5, 4)
    assert stored.departments_bad == ["admision"] and stored.comment.startswith("La espera")
    answered = db.scalar(select(CaseEvent).where(CaseEvent.type == CaseEventType.SURVEY_ANSWERED))
    assert answered.data == {"survey_id": stored.id, "nps": 9, "csat": 5, "ces": 4}
    assert "comment" not in answered.data  # el texto del paciente no va a los eventos

    again = anon.post("/api/public/surveys/answer", json={"token": token, **GOOD_ANSWER})
    assert again.json() == {"state": "answered"}
    assert anon.post("/api/public/surveys/open", json={"token": token}).json()["form"] is None
    detail = lab_agent.get(f"/api/cases/{case['id']}").json()
    assert detail["surveys"][0]["status"] == "answered" and detail["surveys"][0]["nps"] == 9


def test_unknown_and_expired_links(anon, lab_agent, db, tokens):
    unknown = anon.post("/api/public/surveys/open", json={"token": "no-existe-este-codigo"})
    assert unknown.status_code == 404
    resolve_case(lab_agent, db)
    db.execute(update(PatientSurvey).values(expires_at=utcnow() - timedelta(minutes=1)))
    db.commit()
    assert anon.post("/api/public/surveys/open", json={"token": tokens[0]}).json()["state"] == (
        "expired"
    )
    late = anon.post("/api/public/surveys/answer", json={"token": tokens[0], **GOOD_ANSWER})
    assert late.json() == {"state": "expired"}
    assert surveys.expire_old(db) == 1
    assert db.scalar(select(PatientSurvey.status)) == SurveyStatus.EXPIRED


def test_answer_validation():
    ok = survey_form.validate(10, 1, 5, GOOD_ANSWER["answers"], [], [], "  ")
    assert ok["comment"] is None and ok["nps"] == 10
    with pytest.raises(survey_form.InvalidAnswer):
        survey_form.validate(11, 5, 5, GOOD_ANSWER["answers"], [], [], None)
    with pytest.raises(survey_form.InvalidAnswer):
        survey_form.validate(9, 0, 5, GOOD_ANSWER["answers"], [], [], None)
    with pytest.raises(survey_form.InvalidAnswer, match="no válido"):
        survey_form.validate(9, 5, 5, GOOD_ANSWER["answers"], ["caja"], [], None)
    with pytest.raises(survey_form.InvalidAnswer, match="buena y mala"):
        survey_form.validate(
            9, 5, 5, GOOD_ANSWER["answers"], ["laboratorio"], ["laboratorio"], None
        )


# --- Indicadores ---------------------------------------------------------------------------------


def test_satisfaction_metrics_and_comments(anon, lab_agent, supervisor, db, tokens):
    resolve_case(lab_agent, db)
    anon.post("/api/public/surveys/answer", json={"token": tokens[0], **GOOD_ANSWER})
    close_chat(anon, db, lab_agent, wa_id="584148888888")  # enviada, sin responder

    today = local_today()
    params = {"from": (today - timedelta(days=1)).isoformat(), "to": today.isoformat()}
    assert lab_agent.get("/api/metrics/satisfaction", params=params).status_code == 403
    out = supervisor.get("/api/metrics/satisfaction", params=params).json()
    assert out["sent"] == 2 and out["answered"] == 1
    assert out["response_rate"]["value"] == 0.5
    assert out["nps"]["score"] == 100.0 and out["csat"]["avg"] == 5 and out["ces"]["avg"] == 4
    trato = next(q for q in out["questions"] if q["id"] == "trato")
    assert trato["top"]["value"] == 1.0
    names = {d["slug"]: (d["good"], d["bad"]) for d in out["departments"]}
    assert names == {"laboratorio": (1, 0), "admision": (0, 1)}
    assert {c["channel"]: c["sent"] for c in out["by_channel"]} == {"case": 1, "whatsapp": 1}

    only_chats = supervisor.get(
        "/api/metrics/satisfaction", params={**params, "channel": "whatsapp"}
    ).json()
    assert only_chats["sent"] == 1 and only_chats["answered"] == 0

    [comment] = supervisor.get("/api/metrics/satisfaction/comments", params=params).json()
    assert comment["comment"] == GOOD_ANSWER["comment"] and comment["case_id"] is not None
    assert lab_agent.get("/api/metrics/satisfaction/comments", params=params).status_code == 403


def test_chat_survey_feeds_the_whatsapp_csat(anon, lab_agent, supervisor, db, tokens):
    close_chat(anon, db, lab_agent)
    anon.post("/api/public/surveys/answer", json={"token": tokens[0], **GOOD_ANSWER})
    today = local_today().isoformat()
    overview = supervisor.get("/api/metrics/overview", params={"from": today, "to": today}).json()
    assert overview["csat"]["avg"] == 5 and overview["nps"]["score"] == 100.0


def test_consent_endpoint(anon, db, lab_agent, general_agent):
    close_chat(anon, db, lab_agent)
    contact_id = db.scalar(select(Contact.id))
    granted = lab_agent.put(f"/api/contacts/{contact_id}/consent", json={"opt_in": True})
    assert granted.status_code == 200 and granted.json()["opt_in_at"] is not None
    # Un agente que no ve ninguna conversación del contacto no puede cambiarlo.
    assert (
        general_agent.put(f"/api/contacts/{contact_id}/consent", json={"opt_in": False}).status_code
        == 404
    )
    revoked = lab_agent.put(f"/api/contacts/{contact_id}/consent", json={"opt_in": False})
    assert revoked.json()["opt_in_at"] is None


# --- En persona: módulo Encuesta (tableta del personal) ------------------------------------------


def answer_on_tablet(client, patient_id, **overrides):
    body = {"patient_id": patient_id, **GOOD_ANSWER, **overrides}
    return client.post("/api/surveys/in-person", json=body)


def test_the_module_shows_the_same_survey(lab_agent):
    out = lab_agent.get("/api/surveys/in-person/form").json()
    form = survey_form.definition()
    assert out["form"]["version"] == form["version"]
    assert out["form"]["questions"] == form["questions"]
    assert out["form"]["nps"]["text"] == form["nps"]["text"]
    assert out["center_name"] == get_settings().center_name


def test_answering_on_the_tablet_saves_it_at_once(lab_agent, db):
    patient = new_patient(lab_agent)
    check = lab_agent.get("/api/surveys/in-person/check", params={"patient_id": patient["id"]})
    assert check.json() == {"last_answered_at": None}

    response = answer_on_tablet(lab_agent, patient["id"])
    assert response.status_code == 201, response.text
    survey = db.get(PatientSurvey, response.json()["survey_id"])
    assert survey.channel == SurveyChannel.IN_PERSON and survey.status == SurveyStatus.ANSWERED
    assert (survey.nps, survey.csat, survey.ces) == (9, 5, 4)
    assert survey.area_id == area_id(db, "laboratorio")  # el área de quien hizo la encuesta
    assert survey.whatsapp_status == "skipped" and survey.email_status == "skipped"
    check = lab_agent.get("/api/surveys/in-person/check", params={"patient_id": patient["id"]})
    assert check.json()["last_answered_at"] is not None

    # Ya respondió: al resolver un caso no se le envía otra por WhatsApp ni correo.
    case = new_case(lab_agent, db, patient["id"])
    to_stage(lab_agent, case["id"], "in_progress")
    assert to_stage(lab_agent, case["id"], "resolved").json()["surveys"] == []


def test_tablet_answers_are_validated(lab_agent):
    patient = new_patient(lab_agent)
    incomplete = answer_on_tablet(lab_agent, patient["id"], answers={"trato": "siempre"})
    assert incomplete.status_code == 422
    assert answer_on_tablet(lab_agent, 999_999).status_code == 404
    missing = lab_agent.get("/api/surveys/in-person/check", params={"patient_id": 999_999})
    assert missing.status_code == 404


def test_tablet_surveys_appear_as_their_own_channel(lab_agent, supervisor):
    patient = new_patient(lab_agent)
    answer_on_tablet(lab_agent, patient["id"])
    today = local_today().isoformat()
    params = {"from": today, "to": today, "channel": "in_person"}
    out = supervisor.get("/api/metrics/satisfaction", params=params).json()
    assert out["answered"] == 1 and out["by_channel"][0]["channel"] == "in_person"
