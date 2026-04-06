from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel, Field


# ─── Log Entry ────────────────────────────────────────────────────────────────

class LogEntryOut(BaseModel):
    id: str
    timestamp: datetime
    level: str
    service: str
    message: str
    trace_id: Optional[str] = None
    extra_data: Optional[dict[str, Any]] = None

    model_config = {"from_attributes": True}


# ─── Analysis ─────────────────────────────────────────────────────────────────

class TimelineEvent(BaseModel):
    timestamp: str
    event: str
    type: str


class FixSuggestion(BaseModel):
    id: str
    action: str
    command: Optional[str] = None
    description: str
    risk: str
    estimated_time: str
    category: str


class AIAnalysisOut(BaseModel):
    summary: str
    root_cause: str
    impacted_services: list[str]
    affected_users: str
    business_impact: str
    timeline: list[TimelineEvent]
    suggestions: list[FixSuggestion]
    confidence: float
    analysed_at: datetime

    model_config = {"from_attributes": True}


# ─── Fix Execution ────────────────────────────────────────────────────────────

class FixStep(BaseModel):
    id: str
    command: str
    description: str
    status: str
    output: Optional[str] = None
    duration: Optional[int] = None


class FixExecutionOut(BaseModel):
    started_at: datetime
    completed_at: Optional[datetime] = None
    status: str
    steps: list[FixStep]
    applied_fix: dict[str, Any]

    model_config = {"from_attributes": True}


# ─── Incident ─────────────────────────────────────────────────────────────────

class IncidentOut(BaseModel):
    id: str
    title: str
    description: str
    severity: str
    status: str
    service: str
    environment: str
    assignee: Optional[str] = None
    timestamp: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None
    tags: list[str]
    mttr: Optional[int] = None
    logs: list[LogEntryOut] = []
    analysis: Optional[AIAnalysisOut] = None
    fix_execution: Optional[FixExecutionOut] = None

    model_config = {"from_attributes": True}


class IncidentCreate(BaseModel):
    title: str
    description: str
    severity: str
    service: str
    environment: str = "production"
    assignee: Optional[str] = None
    tags: list[str] = []
    logs: list[dict[str, Any]] = []


# ─── RCA Report ───────────────────────────────────────────────────────────────

class RCAReportOut(BaseModel):
    id: str
    incident_id: str
    incident_title: str
    severity: str
    service: str
    generated_at: datetime
    summary: str
    root_cause: str
    timeline: list[TimelineEvent]
    impact_assessment: str
    fix_applied: str
    prevention_recommendations: list[str]
    duration: str

    model_config = {"from_attributes": True}


# ─── Dashboard Metrics ────────────────────────────────────────────────────────

class ServiceHealth(BaseModel):
    service: str
    status: str
    uptime: float
    incidents: int


class TrendPoint(BaseModel):
    time: str
    critical: int
    high: int
    medium: int
    low: int


class SeverityPoint(BaseModel):
    name: str
    value: int
    color: str


class PaginatedResponse(BaseModel):
    items: list[Any]
    total: int
    page: int
    page_size: int
    total_pages: int


class DashboardMetrics(BaseModel):
    active_incidents: int
    critical_count: int
    resolved_today: int
    avg_mttr: float
    ai_analyses_run: int
    auto_resolved: int
    incident_trend: list[TrendPoint]
    severity_distribution: list[SeverityPoint]
    service_health: list[ServiceHealth]


# ─── Log Ingest ───────────────────────────────────────────────────────────────

class LogIngestPayload(BaseModel):
    logs: list[dict[str, Any]]
    source: Optional[str] = None


# ─── Requests ─────────────────────────────────────────────────────────────────

class AnalyzeRequest(BaseModel):
    force_refresh: bool = False


class ResolveRequest(BaseModel):
    fix_id: str


# ─── API Envelope ─────────────────────────────────────────────────────────────

class APIResponse(BaseModel):
    success: bool
    data: Optional[Any] = None
    error: Optional[str] = None
