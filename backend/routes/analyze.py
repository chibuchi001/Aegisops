from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from ..database import get_db
from ..models import Incident, LogEntry, AIAnalysis
from ..schemas import AnalyzeRequest
from ..services.ai_service import analyze_incident

router = APIRouter(prefix="/analyze", tags=["ai"])


@router.post("/{incident_id}")
async def run_analysis(incident_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    logs_result = await db.execute(
        select(LogEntry).where(LogEntry.incident_id == incident_id).order_by(LogEntry.timestamp)
    )
    logs = logs_result.scalars().all()

    incident_dict = {
        "id": str(inc.id),
        "title": inc.title,
        "severity": inc.severity.value,
        "service": inc.service,
        "status": inc.status.value,
        "environment": inc.environment,
        "tags": inc.tags or [],
        "timestamp": inc.created_at.isoformat(),
    }
    log_dicts = [
        {
            "timestamp": l.timestamp.isoformat(),
            "level": l.level.value,
            "service": l.service,
            "message": l.message,
        }
        for l in logs
    ]

    ai_result = await analyze_incident(incident_dict, log_dicts)

    # Upsert analysis
    existing_result = await db.execute(
        select(AIAnalysis).where(AIAnalysis.incident_id == incident_id)
    )
    existing = existing_result.scalar_one_or_none()

    if existing:
        existing.summary = ai_result["summary"]
        existing.root_cause = ai_result["root_cause"]
        existing.impacted_services = ai_result.get("impacted_services", [])
        existing.affected_users = ai_result.get("affected_users", "")
        existing.business_impact = ai_result.get("business_impact", "")
        existing.timeline = ai_result.get("timeline", [])
        existing.suggestions = ai_result.get("suggestions", [])
        existing.confidence = ai_result.get("confidence", 0.0)
        analysis = existing
    else:
        analysis = AIAnalysis(
            incident_id=incident_id,
            summary=ai_result["summary"],
            root_cause=ai_result["root_cause"],
            impacted_services=ai_result.get("impacted_services", []),
            affected_users=ai_result.get("affected_users", ""),
            business_impact=ai_result.get("business_impact", ""),
            timeline=ai_result.get("timeline", []),
            suggestions=ai_result.get("suggestions", []),
            confidence=ai_result.get("confidence", 0.0),
        )
        db.add(analysis)

    # Update incident status to investigating
    from ..models import IncidentStatus
    if inc.status == IncidentStatus.active:
        inc.status = IncidentStatus.investigating

    await db.commit()
    await db.refresh(analysis)

    return {
        "incident_id": incident_id,
        "analysis": {
            "id": analysis.id,
            "summary": analysis.summary,
            "root_cause": analysis.root_cause,
            "impacted_services": analysis.impacted_services,
            "affected_users": analysis.affected_users,
            "business_impact": analysis.business_impact,
            "timeline": analysis.timeline,
            "suggestions": analysis.suggestions,
            "confidence": analysis.confidence,
            "analysed_at": analysis.analysed_at.isoformat() + "Z",
        },
    }
