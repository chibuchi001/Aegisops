from fastapi import APIRouter, HTTPException, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from typing import Optional

from ..database import get_db
from ..models import Incident, LogEntry, AIAnalysis, IncidentStatus, Severity
from ..schemas import IncidentOut, IncidentCreate, LogEntryOut, PaginatedResponse

router = APIRouter(prefix="/incidents", tags=["incidents"])


def _fmt(dt) -> str:
    """Format a datetime to ISO string without double timezone."""
    if dt is None:
        return None
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def _map_incident(inc: Incident, logs: list[LogEntry], analysis: AIAnalysis | None) -> dict:
    log_list = [
        {
            "id": l.id,
            "timestamp": _fmt(l.timestamp),
            "level": l.level.value,
            "service": l.service,
            "message": l.message,
            "trace_id": l.trace_id,
        }
        for l in (logs or [])
    ]
    analysis_dict = None
    if analysis:
        analysis_dict = {
            "id": analysis.id,
            "incident_id": analysis.incident_id,
            "summary": analysis.summary,
            "root_cause": analysis.root_cause,
            "impacted_services": analysis.impacted_services or [],
            "affected_users": analysis.affected_users,
            "business_impact": analysis.business_impact,
            "timeline": analysis.timeline or [],
            "suggestions": analysis.suggestions or [],
            "confidence": analysis.confidence,
            "analysed_at": _fmt(analysis.analysed_at),
        }

    return {
        "id": inc.id,
        "title": inc.title,
        "description": inc.description,
        "severity": inc.severity.value,
        "status": inc.status.value,
        "service": inc.service,
        "environment": inc.environment,
        "tags": inc.tags or [],
        "logs": log_list,
        "analysis": analysis_dict,
        "created_at": inc.created_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "updated_at": inc.updated_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "resolved_at": inc.resolved_at.strftime("%Y-%m-%dT%H:%M:%SZ") if inc.resolved_at else None,
    }


@router.get("", response_model=PaginatedResponse)
async def list_incidents(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    severity: Optional[str] = None,
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    q = select(Incident).order_by(desc(Incident.created_at))
    if severity:
        q = q.where(Incident.severity == Severity(severity))
    if status:
        q = q.where(Incident.status == IncidentStatus(status))

    total_result = await db.execute(select(func.count()).select_from(q.subquery()))
    total = total_result.scalar_one()

    q = q.offset((page - 1) * limit).limit(limit)
    result = await db.execute(q)
    incidents = result.scalars().all()

    items = []
    for inc in incidents:
        logs_result = await db.execute(
            select(LogEntry).where(LogEntry.incident_id == inc.id).limit(5)
        )
        logs = logs_result.scalars().all()
        analysis_result = await db.execute(
            select(AIAnalysis).where(AIAnalysis.incident_id == inc.id)
        )
        analysis = analysis_result.scalar_one_or_none()
        items.append(_map_incident(inc, logs, analysis))

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": limit,
        "total_pages": (total + limit - 1) // limit,
    }


@router.get("/{incident_id}")
async def get_incident(incident_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    logs_result = await db.execute(
        select(LogEntry).where(LogEntry.incident_id == incident_id).order_by(LogEntry.timestamp)
    )
    logs = logs_result.scalars().all()

    analysis_result = await db.execute(
        select(AIAnalysis).where(AIAnalysis.incident_id == incident_id)
    )
    analysis = analysis_result.scalar_one_or_none()

    return _map_incident(inc, logs, analysis)


@router.post("", status_code=201)
async def create_incident(payload: IncidentCreate, db: AsyncSession = Depends(get_db)):
    inc = Incident(
        title=payload.title,
        description=payload.description,
        severity=Severity(payload.severity),
        service=payload.service,
        environment=payload.environment or "production",
        tags=payload.tags or [],
    )
    db.add(inc)
    await db.commit()
    await db.refresh(inc)
    return _map_incident(inc, [], None)


@router.patch("/{incident_id}/status")
async def update_status(
    incident_id: int,
    payload: dict,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    new_status = payload.get("status")
    if new_status:
        inc.status = IncidentStatus(new_status)
        if new_status == "resolved":
            from datetime import datetime, timezone
            inc.resolved_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(inc)
    return {"id": inc.id, "status": inc.status.value}
