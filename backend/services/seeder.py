"""
Database seeder — populates a fresh AegisOps database with realistic incidents.
Run once on startup if the DB is empty.
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from ..models import (
    Incident, LogEntry, AIAnalysis, FixExecution, RCAReport, LiveLog,
    Severity, IncidentStatus, LogLevel,
)
from .log_generator import generate_logs

logger = logging.getLogger(__name__)

_INCIDENT_SEEDS = [
    {
        "title": "Database Connection Pool Exhaustion",
        "description": "All API services reporting 503 errors — postgres connection pool at maximum capacity. PgBouncer unable to accept new connections. Revenue-impacting checkout failures escalating.",
        "severity": Severity.critical,
        "status": IncidentStatus.active,
        "service": "postgres / pgbouncer",
        "environment": "production",
        "tags": ["database", "connection-pool", "p0", "revenue-impact"],
        "age_minutes": 12,
        "type": "connection_pool",
        "metric_timeline": [
            {"time": "T-10m", "connections": 45},
            {"time": "T-7m",  "connections": 78},
            {"time": "T-5m",  "connections": 95},
            {"time": "T-3m",  "connections": 100},
            {"time": "T-0m",  "connections": 100},
        ],
    },
    {
        "title": "Node.js Worker Out-of-Memory Crash Loop",
        "description": "Data pipeline workers entering CrashLoopBackOff. V8 heap exhaustion caused by unclosed readable streams. Processing backlog growing at 2,400 records/minute.",
        "severity": Severity.high,
        "status": IncidentStatus.investigating,
        "service": "data-pipeline",
        "environment": "production",
        "tags": ["memory", "oom", "kubernetes", "pipeline"],
        "age_minutes": 28,
        "type": "oom",
    },
    {
        "title": "Payment Service Webhook Signature Failure",
        "description": "Stripe webhook endpoint rejecting all incoming events with signature mismatch. STRIPE_WEBHOOK_SECRET rotated in Stripe dashboard but not updated in Kubernetes secret. All payment confirmations blocked.",
        "severity": Severity.critical,
        "status": IncidentStatus.mitigated,
        "service": "payment-service",
        "environment": "production",
        "tags": ["payments", "stripe", "webhook", "p0", "revenue-impact"],
        "age_minutes": 95,
        "type": "payment",
    },
    {
        "title": "JWT Signing Key Auto-Rotation Failure",
        "description": "Automated JWT key rotation failed due to missing IAM permissions. All authentication tokens now invalid. Complete auth blackout affecting 100% of authenticated users.",
        "severity": Severity.critical,
        "status": IncidentStatus.resolved,
        "service": "auth-service",
        "environment": "production",
        "tags": ["authentication", "jwt", "iam", "p0"],
        "age_minutes": 240,
        "type": "authentication",
    },
    {
        "title": "Redis Cache Cluster Memory Exhaustion",
        "description": "Redis primary node exhausted 16GB memory allocation. LRU eviction cleared entire keyspace. Database read-through storm causing 40x normal DB query load. API latency degraded 400%.",
        "severity": Severity.high,
        "status": IncidentStatus.investigating,
        "service": "redis-cluster",
        "environment": "production",
        "tags": ["cache", "redis", "performance", "database"],
        "age_minutes": 45,
        "type": "cache",
    },
    {
        "title": "Kubernetes Node Memory Pressure Pod Evictions",
        "description": "Two worker nodes experiencing severe memory pressure. Analytics pods being evicted. CrashLoopBackOff on 6 pods. Cluster autoscaler requested new nodes but 4-minute provisioning lag is causing service degradation.",
        "severity": Severity.medium,
        "status": IncidentStatus.active,
        "service": "k8s-cluster",
        "environment": "production",
        "tags": ["kubernetes", "memory", "eviction", "k8s-worker-02"],
        "age_minutes": 18,
        "type": "kubernetes",
    },
]

_RCA_TEMPLATES: dict[str, dict] = {
    "connection_pool": {
        "title": "Post-Incident Review: Database Connection Pool Exhaustion — P0",
        "executive_summary": "A 34-minute database connection pool exhaustion event caused complete API unavailability from 14:22–14:56 UTC. The root cause was an unbounded slow query triggered by a missing index on the orders.user_id_created_at composite column, deployed in v3.12.1. Estimated revenue impact: $47,200.",
        "root_cause": "Missing composite index on orders(user_id, created_at DESC) caused full table scans on order history queries. Under normal load this completed in ~800ms; a flash sale at 14:20 UTC increased concurrent queries 8x, causing each query to take 12–45 seconds. With a pool max of 100 connections, all connections became occupied within 90 seconds.\n\nPrimary Contributing Factor: Index not created as part of migration v3.12.1-20241103.\nSecondary Factor: No connection pool saturation alert was configured below 90%.\nTertiary Factor: PgBouncer session mode allowed connections to remain open for idle clients.",
        "timeline_summary": "14:20 UTC — Flash sale event triggers 8x query volume spike\n14:22 UTC — First 503 errors observed in API gateway logs\n14:24 UTC — PagerDuty alert triggered (2-minute alert delay)\n14:28 UTC — On-call engineer acknowledged — AegisOps analysis initiated\n14:31 UTC — Root cause identified: missing index + pool exhaustion\n14:38 UTC — Index creation started (online, non-blocking)\n14:52 UTC — Index build complete, query times normalized\n14:56 UTC — Pool fully drained and recovered — incident closed",
        "contributing_factors": ["Missing database index created out-of-band without load testing", "No pool utilization alert at <90% threshold", "PgBouncer in session mode rather than transaction mode", "Flash sale traffic not load-tested against production data volume"],
        "action_items": ["Add EXPLAIN ANALYZE to CI/CD pipeline for all query-touching PRs", "Configure pool utilization alerts at 70% and 85%", "Switch PgBouncer to transaction pooling mode", "Add composite index on orders(user_id, created_at) to migration backlog", "Implement adaptive circuit breaker on order history endpoint"],
        "mttr_minutes": 34,
        "severity": "P0",
    },
    "payment": {
        "title": "Post-Incident Review: Stripe Webhook Authentication Failure — P0",
        "executive_summary": "A 47-minute complete payment pipeline failure caused by webhook secret rotation without coordinating Kubernetes secret update. Approximately 1,847 orders left in PENDING state. Resolved after secret synchronisation and webhook event replay.",
        "root_cause": "Stripe webhook signing secret was rotated manually in the Stripe dashboard at 09:14 UTC during a security audit. The rotation was not communicated to the engineering on-call channel. The STRIPE_WEBHOOK_SECRET Kubernetes secret was not updated, causing all subsequent webhook signature validations to fail with HMAC mismatch.",
        "timeline_summary": "09:14 UTC — Stripe webhook secret rotated in dashboard\n09:18 UTC — First webhook failures logged (4-minute propagation delay)\n09:23 UTC — Alert: payment webhook error rate >10%\n09:31 UTC — Incident declared P0 — AegisOps activated\n09:41 UTC — Root cause identified in payment-service logs\n09:51 UTC — K8s secret updated and payment-service restarted\n10:01 UTC — Webhook validation restored — event replay initiated\n10:18 UTC — All 1,847 pending events replayed — incident closed",
        "contributing_factors": ["No audit trail linking Stripe secret rotation to K8s secret update", "Secret rotation runbook did not include cross-team notification step", "No automated secret synchronisation between Stripe and K8s"],
        "action_items": ["Implement External Secrets Operator to sync Stripe secrets automatically", "Add secret rotation checklist to Stripe dashboard runbook", "Configure alert: any manual Secret rotation triggers Slack notification", "Add smoke test for webhook signature validation to deployment pipeline"],
        "mttr_minutes": 47,
        "severity": "P0",
    },
    "authentication": {
        "title": "Post-Incident Review: JWT Key Auto-Rotation IAM Failure — P0",
        "executive_summary": "A 2-hour complete authentication outage caused by the key-rotation Lambda lacking kms:CreateKey IAM permission. All authenticated sessions invalidated. Manual key re-provisioning required. Zero users could authenticate during the incident window.",
        "root_cause": "Quarterly automated JWT signing key rotation Lambda executed at 03:00 UTC. An IAM policy update two weeks prior removed the kms:CreateKey permission from the key-rotator role as part of a least-privilege initiative. The Lambda successfully detected key expiry but failed silently when trying to create a replacement key, leaving the system with an expired signing key.",
        "timeline_summary": "03:00 UTC — Rotation Lambda triggered on schedule\n03:01 UTC — Lambda fails: AccessDeniedException on kms:CreateKey\n03:01 UTC — Old signing key expires (no replacement created)\n03:01 UTC — All token validations begin failing (silent failure)\n06:47 UTC — On-call engineer woken by customer escalation\n07:12 UTC — IAM permission gap identified via CloudTrail\n08:23 UTC — Key manually re-provisioned and deployed\n09:01 UTC — Authentication fully restored with fresh key",
        "contributing_factors": ["Lambda IAM policy update not regression-tested against key rotation scenario", "Silent Lambda failure — no CloudWatch alarm on rotation job failure", "3.75-hour gap before human detection (no alert on auth failure spike)"],
        "action_items": ["Add CloudWatch alarm on rotation Lambda function errors", "Configure auth 401 error rate alert at >1% threshold", "Add IAM permission test to infrastructure CI pipeline", "Implement rotation dry-run mode that validates prerequisites before changing keys"],
        "mttr_minutes": 360,
        "severity": "P0",
    },
}


async def _already_seeded(session: AsyncSession) -> bool:
    result = await session.execute(select(func.count()).select_from(Incident))
    count = result.scalar_one()
    return count > 0


async def seed_database(session: AsyncSession) -> None:
    if await _already_seeded(session):
        logger.info("Database already seeded — skipping")
        return

    logger.info("Seeding database with %d incidents...", len(_INCIDENT_SEEDS))
    now = datetime.now(timezone.utc)

    for idx, seed in enumerate(_INCIDENT_SEEDS, start=1):
        age = timedelta(minutes=seed["age_minutes"])
        ts = now - age
        resolved_at = None
        if seed["status"] == IncidentStatus.resolved:
            resolved_at = ts + timedelta(minutes=seed.get("mttr_minutes", 60))

        incident = Incident(
            id=f"INC-{idx:03d}",
            title=seed["title"],
            description=seed["description"],
            severity=seed["severity"],
            status=seed["status"],
            service=seed["service"],
            environment=seed["environment"],
            tags=seed["tags"],
            resolved_at=resolved_at,
            created_at=ts,
        )
        session.add(incident)
        await session.flush()  # get the incident.id

        # Generate realistic logs
        log_dicts = generate_logs(seed["type"], count=random.randint(12, 20), start_time=ts)
        for log in log_dicts:
            level_map = {
                "FATAL": LogLevel.FATAL,
                "ERROR": LogLevel.ERROR,
                "WARN": LogLevel.WARN,
                "INFO": LogLevel.INFO,
                "DEBUG": LogLevel.DEBUG,
            }
            ts_str = log["timestamp"]
            if ts_str.endswith("Z"):
                ts_str = ts_str[:-1] + "+00:00"
            entry = LogEntry(
                incident_id=incident.id,
                timestamp=datetime.fromisoformat(ts_str),
                level=level_map.get(log["level"], LogLevel.INFO),
                service=log["service"],
                message=log["message"],
            )
            session.add(entry)

        # Auto-AI analysis for investigated/mitigated/resolved
        if seed["status"] in (IncidentStatus.investigating, IncidentStatus.mitigated, IncidentStatus.resolved):
            # Use the synchronous pattern analysis (no OpenAI during seeding)
            from .ai_service import _pattern_analysis
            result = _pattern_analysis(
                {"id": str(incident.id), "status": seed["status"].value},
                log_dicts,
            )
            ai = AIAnalysis(
                incident_id=incident.id,
                summary=result["summary"],
                root_cause=result["root_cause"],
                impacted_services=result["impacted_services"],
                affected_users=result.get("affected_users", ""),
                business_impact=result.get("business_impact", ""),
                timeline=result.get("timeline", []),
                suggestions=result.get("suggestions", []),
                confidence=result["confidence"],
            )
            session.add(ai)

        # Add RCA for resolved/mitigated incidents
        rca_data = _RCA_TEMPLATES.get(seed["type"])
        if rca_data and seed["status"] in (IncidentStatus.mitigated, IncidentStatus.resolved):
            rca = RCAReport(
                id=f"RCA-{incident.id}",
                incident_id=incident.id,
                incident_title=incident.title,
                severity=incident.severity,
                service=incident.service,
                summary=rca_data["executive_summary"],
                root_cause=rca_data["root_cause"],
                timeline=[],
                impact_assessment="\n".join(rca_data.get("contributing_factors", [])),
                fix_applied="\n".join(rca_data.get("action_items", [])[:3]),
                prevention_recommendations=rca_data.get("action_items", []),
                duration=f"{rca_data.get('mttr_minutes', 60)} minutes",
            )
            session.add(rca)

    # ─── Seed demo users ─────────────────────────────────────────────────────
    from ..models import User
    from ..security import hash_password

    users_count = (await session.execute(
        select(func.count()).select_from(User)
    )).scalar_one()

    if users_count == 0:
        session.add(User(
            username="admin",
            email="admin@aegisops.io",
            hashed_password=hash_password("aegisops2026"),
            full_name="AegisOps Admin",
            role="admin",
        ))
        session.add(User(
            username="engineer",
            email="eng@aegisops.io",
            hashed_password=hash_password("engineer123"),
            full_name="On-Call Engineer",
            role="engineer",
        ))
        logger.info("Demo users seeded (admin, engineer)")

    await session.commit()
    logger.info("Database seeded successfully")


import random  # noqa: E402 (placed after to not shadow std lib)
