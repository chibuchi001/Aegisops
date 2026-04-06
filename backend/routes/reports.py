from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc

from ..database import get_db
from ..models import RCAReport, Incident

router = APIRouter(prefix="/reports", tags=["reports"])


def _fmt_rca(rca: RCAReport, inc: Incident | None = None) -> dict:
    return {
        "id": rca.id,
        "incident_id": rca.incident_id,
        "incident_title": rca.incident_title,
        "incident_severity": inc.severity.value if inc else rca.severity.value,
        "service": rca.service,
        "severity": rca.severity.value,
        "summary": rca.summary,
        "root_cause": rca.root_cause,
        "timeline": rca.timeline or [],
        "impact_assessment": rca.impact_assessment,
        "fix_applied": rca.fix_applied,
        "prevention_recommendations": rca.prevention_recommendations or [],
        "duration": rca.duration,
        "generated_at": rca.generated_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
    }


@router.get("")
async def list_reports(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(RCAReport, Incident)
        .join(Incident, RCAReport.incident_id == Incident.id)
        .order_by(desc(RCAReport.generated_at))
    )
    rows = result.all()
    return [_fmt_rca(rca, inc) for rca, inc in rows]


@router.get("/{report_id}")
async def get_report(report_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(RCAReport, Incident)
        .join(Incident, RCAReport.incident_id == Incident.id)
        .where(RCAReport.id == report_id)
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Report not found")
    rca, inc = row
    return _fmt_rca(rca, inc)


@router.post("/{incident_id}/generate")
async def generate_report(incident_id: str, db: AsyncSession = Depends(get_db)):
    """Generate a new RCA report for a resolved/mitigated incident."""
    result = await db.execute(select(Incident).where(Incident.id == incident_id))
    inc = result.scalar_one_or_none()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    existing = await db.execute(
        select(RCAReport).where(RCAReport.incident_id == incident_id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Report already exists for this incident")

    from ..models import AIAnalysis
    analysis_result = await db.execute(
        select(AIAnalysis).where(AIAnalysis.incident_id == incident_id)
    )
    analysis = analysis_result.scalar_one_or_none()

    prevention = ["Review incident timeline", "Update runbook"]
    impact = "See root cause analysis above."
    fix_applied = "Remediation applied per AI suggestions."
    duration_str = "unknown"

    if analysis:
        tl = analysis.timeline or []
        prevention = [s["action"] for s in (analysis.suggestions or [])]
        impact = analysis.business_impact or impact
        fix_applied = analysis.root_cause[:300] if analysis.root_cause else fix_applied

    from datetime import datetime
    rca_id = f"RCA-{incident_id}"
    rca = RCAReport(
        id=rca_id,
        incident_id=incident_id,
        incident_title=inc.title,
        severity=inc.severity,
        service=inc.service,
        summary=analysis.summary if analysis else "Analysis pending.",
        root_cause=analysis.root_cause if analysis else "Root cause not yet determined.",
        timeline=analysis.timeline if analysis else [],
        impact_assessment=impact,
        fix_applied=fix_applied,
        prevention_recommendations=prevention,
        duration=duration_str,
    )
    db.add(rca)
    await db.commit()
    await db.refresh(rca)

    return {"id": rca.id, "incident_id": incident_id, "created": True}
