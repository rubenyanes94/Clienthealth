"""Encuesta de satisfacción: la página pública que responde el paciente y sus indicadores."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_permission
from app.api.metrics import _check_range
from app.core.config import get_settings
from app.core.permissions import Permission
from app.db.session import get_db
from app.models import Agent, Area, Patient
from app.models.enums import SurveyChannel
from app.schemas.surveys import (
    InPersonAnswerIn,
    InPersonAnswerOut,
    InPersonCheckOut,
    InPersonFormOut,
    PublicSurveyOut,
    SatisfactionOut,
    SurveyAnswerIn,
    SurveyAnswerOut,
    SurveyComment,
    SurveyTokenIn,
)
from app.services import satisfaction, survey_form, surveys
from app.services.survey_form import InvalidAnswer

# Sin sesión: el código personal del enlace es la credencial (solo sirve para esa encuesta).
public = APIRouter(prefix="/public/surveys", tags=["surveys"])
in_person = APIRouter(
    prefix="/surveys/in-person",
    tags=["surveys"],
)
staff = APIRouter(
    prefix="/metrics/satisfaction",
    tags=["metrics"],
    dependencies=[Depends(require_permission(Permission.METRICS_VIEW))],
)


@public.post("/open", response_model=PublicSurveyOut)
def open_survey(body: SurveyTokenIn, db: Session = Depends(get_db)) -> dict:
    try:
        return surveys.open_survey(db, body.token)
    except surveys.SurveyNotFound as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc


@public.post("/answer", response_model=SurveyAnswerOut)
def answer_survey(body: SurveyAnswerIn, db: Session = Depends(get_db)) -> SurveyAnswerOut:
    try:
        state = surveys.answer(db, body.token, body.model_dump(exclude={"token"}))
    except surveys.SurveyNotFound as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except InvalidAnswer as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, str(exc)) from exc
    return SurveyAnswerOut(state=state)


def _rows(
    date_from: date = Query(alias="from"),
    date_to: date = Query(alias="to"),
    area_id: int | None = None,
    channel: SurveyChannel | None = None,
    db: Session = Depends(get_db),
) -> tuple:
    _check_range(date_from, date_to)
    return satisfaction.load(db, date_from, date_to, area_id, channel)


@staff.get("", response_model=SatisfactionOut)
def overview(data: tuple = Depends(_rows), db: Session = Depends(get_db)) -> dict:
    period, rows = data
    out = satisfaction.summarize(rows, period)
    names = dict(db.execute(select(Area.id, Area.name)).all())
    for row in out["by_area"]:
        row["area_name"] = names.get(row["area_id"], "Sin área")
    return out


@staff.get("/comments", response_model=list[SurveyComment])
def comments(data: tuple = Depends(_rows), db: Session = Depends(get_db)) -> list[SurveyComment]:
    _, rows = data
    names = dict(db.execute(select(Area.id, Area.name)).all())
    return [
        SurveyComment(
            id=r.id,
            answered_at=r.answered_at,
            channel=r.channel,
            area_name=names.get(r.area_id),
            nps=r.nps,
            csat=r.csat,
            ces=r.ces,
            comment=r.comment,
            case_id=r.case_id,
            conversation_id=r.conversation_id,
        )
        for r in satisfaction.comments(rows)
    ]


# --- En persona: el empleado entrega la tableta al paciente ---------------------------------------


@in_person.get("/check", response_model=InPersonCheckOut)
def check(
    patient_id: int,
    _: Agent = Depends(require_permission(Permission.SURVEYS_CONDUCT)),
    db: Session = Depends(get_db),
) -> InPersonCheckOut:
    patient = db.get(Patient, patient_id)
    if patient is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Paciente no encontrado")
    return InPersonCheckOut(last_answered_at=surveys.last_answered_at(db, patient))


@in_person.get("/form", response_model=InPersonFormOut)
def in_person_form(_: Agent = Depends(require_permission(Permission.SURVEYS_CONDUCT))) -> dict:
    return {"center_name": get_settings().center_name, "form": survey_form.definition()}


@in_person.post("", response_model=InPersonAnswerOut, status_code=status.HTTP_201_CREATED)
def answer_in_person(
    body: InPersonAnswerIn,
    agent: Agent = Depends(require_permission(Permission.SURVEYS_CONDUCT)),
    db: Session = Depends(get_db),
) -> InPersonAnswerOut:
    try:
        survey = surveys.answer_in_person(
            db, agent, body.patient_id, body.model_dump(exclude={"patient_id"})
        )
    except surveys.InvalidRequest as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(exc)) from exc
    except InvalidAnswer as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, str(exc)) from exc
    return InPersonAnswerOut(survey_id=survey.id)
