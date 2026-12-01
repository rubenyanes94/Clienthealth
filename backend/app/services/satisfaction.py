"""Indicadores de la encuesta por enlace: NPS, CSAT, CES, preguntas y departamentos.

Fórmulas en docs/METRICAS.md («Encuesta de satisfacción»). Una encuesta entra en el período si se
respondió dentro de él o, si no se respondió, si se envió dentro de él (igual que el resto de los
indicadores de satisfacción). `summarize` es pura; `load` es la única parte que consulta la base.
"""

import statistics
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from typing import Any

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models import PatientSurvey
from app.models.enums import SurveyChannel, SurveyStatus
from app.services import survey_form
from app.services.metrics import Period, make_period, ratio


@dataclass(frozen=True)
class Row:
    id: int
    channel: SurveyChannel
    status: SurveyStatus
    sent_at: datetime
    answered_at: datetime | None
    area_id: int | None
    agent_id: int | None
    case_id: int | None = None
    conversation_id: int | None = None
    nps: int | None = None
    csat: int | None = None
    ces: int | None = None
    answers: dict[str, str] = field(default_factory=dict)
    good: list[str] = field(default_factory=list)
    bad: list[str] = field(default_factory=list)
    comment: str | None = None

    @property
    def answered(self) -> bool:
        return self.status == SurveyStatus.ANSWERED


def _avg(values: list[int]) -> float | None:
    return round(statistics.fmean(values), 2) if values else None


def nps(scores: list[int]) -> dict[str, Any]:
    promoters = sum(1 for s in scores if s >= 9)
    detractors = sum(1 for s in scores if s <= 6)
    return {
        "responses": len(scores),
        "promoters": promoters,
        "passives": len(scores) - promoters - detractors,
        "detractors": detractors,
        "score": round(100 * (promoters - detractors) / len(scores), 1) if scores else None,
    }


def scale(scores: list[int]) -> dict[str, Any]:
    """CSAT o CES (1 a 5): promedio y porcentaje que eligió 4 o 5."""
    return {
        "responses": len(scores),
        "avg": _avg(scores),
        "top": ratio(sum(1 for s in scores if s >= 4), len(scores)),
    }


def headline(rows: list[Row]) -> dict[str, Any]:
    answered = [r for r in rows if r.answered]
    sent = [r for r in rows if r.status != SurveyStatus.FAILED]
    return {
        "sent": len(sent),
        "answered": len(answered),
        "response_rate": ratio(len(answered), len(sent)),
        "nps": nps([r.nps for r in answered if r.nps is not None]),
        "csat": scale([r.csat for r in answered if r.csat is not None]),
        "ces": scale([r.ces for r in answered if r.ces is not None]),
    }


def questions(rows: list[Row]) -> list[dict[str, Any]]:
    answered = [r for r in rows if r.answered]
    out = []
    for q in survey_form.QUESTIONS:
        counts = Counter(r.answers.get(q.id) for r in answered if r.answers.get(q.id))
        total = sum(counts.values())
        out.append(
            {
                "id": q.id,
                "text": q.text,
                "kind": q.kind,
                "counts": [
                    {"value": v, "label": label, "count": counts.get(v, 0)}
                    for v, label in q.options
                ],
                "top": ratio(counts.get(survey_form.TOP_BOX[q.kind], 0), total),
            }
        )
    return out


def departments(rows: list[Row]) -> list[dict[str, Any]]:
    """Menciones de buena y mala atención por departamento, de más a menos mencionado."""
    good: Counter[str] = Counter()
    bad: Counter[str] = Counter()
    for r in rows:
        if r.answered:
            good.update(r.good)
            bad.update(r.bad)
    out = []
    for slug, name in survey_form.DEPARTMENTS:
        g, b = good.get(slug, 0), bad.get(slug, 0)
        if g or b:
            out.append(
                {"slug": slug, "name": name, "good": g, "bad": b, "positive": ratio(g, g + b)}
            )
    return sorted(out, key=lambda d: (-(d["good"] + d["bad"]), d["name"]))


def by_key(rows: list[Row], key: str) -> list[dict[str, Any]]:
    groups: dict[Any, list[Row]] = defaultdict(list)
    for r in rows:
        groups[getattr(r, key)].append(r)
    return [
        {key: k, **headline(group)}
        for k, group in sorted(groups.items(), key=lambda kv: (kv[0] is None, str(kv[0])))
    ]


def daily(rows: list[Row], period: Period) -> list[dict[str, Any]]:
    by_day: dict[date, list[Row]] = defaultdict(list)
    for r in rows:
        if r.answered and r.answered_at is not None:
            by_day[period.local_day(r.answered_at)].append(r)
    out = []
    day = period.date_from
    while day <= period.date_to:
        h = headline(by_day.get(day, []))
        out.append(
            {
                "day": day,
                "responses": h["answered"],
                "nps": h["nps"]["score"],
                "csat": h["csat"]["avg"],
                "ces": h["ces"]["avg"],
            }
        )
        day += timedelta(days=1)
    return out


def summarize(rows: list[Row], period: Period) -> dict[str, Any]:
    return {
        **headline(rows),
        "questions": questions(rows),
        "departments": departments(rows),
        "by_channel": by_key(rows, "channel"),
        "by_area": by_key(rows, "area_id"),
        "daily": daily(rows, period),
    }


def comments(rows: list[Row], limit: int = 100) -> list[Row]:
    answered = [r for r in rows if r.answered and r.comment]
    return sorted(answered, key=lambda r: r.answered_at or r.sent_at, reverse=True)[:limit]


def load(
    db: Session,
    date_from: date,
    date_to: date,
    area_id: int | None = None,
    channel: SurveyChannel | None = None,
) -> tuple[Period, list[Row]]:
    period = make_period(date_from, date_to)
    query = select(PatientSurvey).where(
        or_(
            (PatientSurvey.answered_at >= period.start) & (PatientSurvey.answered_at < period.end),
            PatientSurvey.answered_at.is_(None)
            & (PatientSurvey.sent_at >= period.start)
            & (PatientSurvey.sent_at < period.end),
        )
    )
    if area_id is not None:
        query = query.where(PatientSurvey.area_id == area_id)
    if channel is not None:
        query = query.where(PatientSurvey.channel == channel)
    rows = [
        Row(
            id=s.id,
            channel=s.channel,
            status=s.status,
            sent_at=s.sent_at,
            answered_at=s.answered_at,
            area_id=s.area_id,
            agent_id=s.agent_id,
            case_id=s.case_id,
            conversation_id=s.conversation_id,
            nps=s.nps,
            csat=s.csat,
            ces=s.ces,
            answers=s.answers or {},
            good=s.departments_good or [],
            bad=s.departments_bad or [],
            comment=s.comment,
        )
        for s in db.scalars(query)
    ]
    return period, rows
