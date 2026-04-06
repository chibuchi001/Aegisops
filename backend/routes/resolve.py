from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone

from ..database import get_db
from ..models import Incident, AIAnalysis, FixExecution, IncidentStatus
from ..services.ai_service import simulate_fix

router = APIRouter(prefix="/resolve", tags=["resolve"])


@router.post("/{incident_id}/fix/{fix_id}")
async def apply_fix(incident_id: int, fix_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    # Find the fix in the analysis suggestions
    analysis_result = await db.execute(
        select(AIAnalysis).where(AIAnalysis.incident_id == incident_id)
    )
    analysis = analysis_result.scalar_one_or_none()
    if not analysis:
        raise HTTPException(status_code=404, detail="No analysis found — run /analyze first")

    suggestions = analysis.suggestions or []
    fix = next((s for s in suggestions if s.get("id") == fix_id), None)
    if not fix:
        raise HTTPException(status_code=404, detail=f"Fix '{fix_id}' not found in analysis")

    # Simulate execution
    output_lines = await simulate_fix(fix)

    execution = FixExecution(
        incident_id=incident_id,
        fix_id=fix_id,
        action=fix["action"],
        command=fix.get("command", ""),
        category=fix.get("category", "restart"),
        output="\n".join(output_lines),
        success=True,
        executed_at=datetime.now(timezone.utc),
    )
    db.add(execution)

    # Update incident status
    if inc.status in (IncidentStatus.active, IncidentStatus.investigating):
        inc.status = IncidentStatus.mitigated

    await db.commit()
    await db.refresh(execution)

    return {
        "execution_id": execution.id,
        "incident_id": incident_id,
        "fix_id": fix_id,
        "action": fix["action"],
        "success": True,
        "output": output_lines,
        "executed_at": execution.executed_at.isoformat() + "Z",
        "new_status": inc.status.value,
    }


@router.post("/{incident_id}/close")
async def close_incident(incident_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    inc.status = IncidentStatus.resolved
    inc.resolved_at = datetime.now(timezone.utc)
    await db.commit()

    return {"id": incident_id, "status": "resolved", "resolved_at": inc.resolved_at.isoformat() + "Z"}
