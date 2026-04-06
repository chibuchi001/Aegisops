from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from datetime import datetime, timedelta, timezone

from ..database import get_db
from ..models import Incident, FixExecution, RCAReport, Severity, IncidentStatus

router = APIRouter(prefix="/metrics", tags=["metrics"])


@router.get("")
async def get_dashboard_metrics(db: AsyncSession = Depends(get_db)):
    now = datetime.now(timezone.utc)
    last_24h = now - timedelta(hours=24)
    last_7d = now - timedelta(days=7)

    # Total incidents
    total_result = await db.execute(select(func.count()).select_from(Incident))
    total = total_result.scalar_one()

    # Active incidents
    active_result = await db.execute(
        select(func.count()).select_from(Incident).where(
            Incident.status.in_([IncidentStatus.active, IncidentStatus.investigating])
        )
    )
    active = active_result.scalar_one()

    # Critical open
    critical_result = await db.execute(
        select(func.count()).select_from(Incident).where(
            Incident.severity == Severity.critical,
            Incident.status.in_([IncidentStatus.active, IncidentStatus.investigating]),
        )
    )
    critical_open = critical_result.scalar_one()

    # Resolved in last 24h
    resolved_24h_result = await db.execute(
        select(func.count()).select_from(Incident).where(
            Incident.status == IncidentStatus.resolved,
            Incident.resolved_at >= last_24h,
        )
    )
    resolved_24h = resolved_24h_result.scalar_one()

    # MTTR (average minutes to resolve over last 7 days)
    resolved_result = await db.execute(
        select(Incident).where(
            Incident.status == IncidentStatus.resolved,
            Incident.resolved_at >= last_7d,
            Incident.resolved_at.isnot(None),
        )
    )
    resolved_incidents = resolved_result.scalars().all()

    mttr_minutes = None
    if resolved_incidents:
        diffs = [
            (inc.resolved_at - inc.created_at).total_seconds() / 60
            for inc in resolved_incidents
            if inc.resolved_at and inc.created_at
        ]
        if diffs:
            mttr_minutes = round(sum(diffs) / len(diffs), 1)

    # Fixes applied (count mitigated/resolved fix executions)
    fixes_result = await db.execute(
        select(func.count()).select_from(FixExecution).where(FixExecution.status == "completed")
    )
    fixes_applied = fixes_result.scalar_one()

    # RCA reports
    rca_result = await db.execute(select(func.count()).select_from(RCAReport))
    rca_count = rca_result.scalar_one()

    # Severity breakdown
    breakdown = {}
    for sev in Severity:
        r = await db.execute(
            select(func.count()).select_from(Incident).where(Incident.severity == sev)
        )
        breakdown[sev.value] = r.scalar_one()

    # Status breakdown
    status_breakdown = {}
    for st in IncidentStatus:
        r = await db.execute(
            select(func.count()).select_from(Incident).where(Incident.status == st)
        )
        status_breakdown[st.value] = r.scalar_one()

    # Recent 7 days volume (chart data)
    daily_volumes = []
    for days_ago in range(6, -1, -1):
        day_start = now - timedelta(days=days_ago)
        day_end = day_start + timedelta(days=1)
        r = await db.execute(
            select(func.count()).select_from(Incident).where(
                Incident.created_at >= day_start.replace(hour=0, minute=0, second=0),
                Incident.created_at < day_end.replace(hour=0, minute=0, second=0),
            )
        )
        daily_volumes.append({
            "date": day_start.strftime("%b %d"),
            "incidents": r.scalar_one(),
        })

    # Recent incidents (top 5)
    recent_result = await db.execute(
        select(Incident).order_by(desc(Incident.created_at)).limit(5)
    )
    recent = recent_result.scalars().all()

    return {
        "summary": {
            "total_incidents": total,
            "active_incidents": active,
            "critical_open": critical_open,
            "resolved_24h": resolved_24h,
            "mttr_minutes": mttr_minutes,
            "fixes_applied": fixes_applied,
            "rca_reports": rca_count,
        },
        "breakdown": {
            "severity": breakdown,
            "status": status_breakdown,
        },
        "chart": {
            "daily_volumes": daily_volumes,
        },
        "recent_incidents": [
            {
                "id": inc.id,
                "title": inc.title,
                "severity": inc.severity.value,
                "status": inc.status.value,
                "service": inc.service,
                "created_at": inc.created_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
            for inc in recent
        ],
    }
