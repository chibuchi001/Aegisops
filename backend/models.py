from datetime import datetime
from typing import Optional
import uuid
from sqlalchemy import (
    Column, String, Text, DateTime, Integer, Float,
    Enum as SAEnum, ForeignKey, JSON, Boolean,
)
from sqlalchemy.orm import relationship
from .database import Base
import enum


# ─── Enums ────────────────────────────────────────────────────────────────────

class Severity(str, enum.Enum):
    critical = "critical"
    high     = "high"
    medium   = "medium"
    low      = "low"


class IncidentStatus(str, enum.Enum):
    active        = "active"
    investigating = "investigating"
    mitigated     = "mitigated"
    resolved      = "resolved"


class LogLevel(str, enum.Enum):
    FATAL = "FATAL"
    ERROR = "ERROR"
    WARN  = "WARN"
    INFO  = "INFO"
    DEBUG = "DEBUG"


# ─── Models ───────────────────────────────────────────────────────────────────

class Incident(Base):
    __tablename__ = "incidents"

    id          = Column(String(20),  primary_key=True)
    title       = Column(String(255), nullable=False)
    description = Column(Text,        nullable=False)
    severity    = Column(SAEnum(Severity),       nullable=False)
    status      = Column(SAEnum(IncidentStatus), nullable=False, default="active")
    service     = Column(String(100), nullable=False)
    environment = Column(String(50),  nullable=False, default="production")
    assignee    = Column(String(100), nullable=True)
    tags        = Column(JSON,        nullable=False, default=list)

    timestamp     = Column(DateTime, nullable=False, default=datetime.utcnow)
    created_at    = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at    = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    resolved_at   = Column(DateTime, nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    mttr          = Column(Integer,  nullable=True)  # minutes

    # Relationships
    logs          = relationship("LogEntry",  back_populates="incident", cascade="all, delete-orphan", order_by="LogEntry.timestamp")
    analysis      = relationship("AIAnalysis", back_populates="incident", uselist=False, cascade="all, delete-orphan")
    fix_execution = relationship("FixExecution", back_populates="incident", uselist=False, cascade="all, delete-orphan")
    reports       = relationship("RCAReport",  back_populates="incident", cascade="all, delete-orphan")


class LogEntry(Base):
    __tablename__ = "log_entries"

    id          = Column(String(36),  primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = Column(String(20),  ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True)
    timestamp   = Column(DateTime,    nullable=False, index=True)
    level       = Column(SAEnum(LogLevel), nullable=False)
    service     = Column(String(100), nullable=False)
    message     = Column(Text,        nullable=False)
    trace_id    = Column(String(50),  nullable=True)
    extra_data   = Column("metadata", JSON, nullable=True)

    incident = relationship("Incident", back_populates="logs")


class AIAnalysis(Base):
    __tablename__ = "ai_analyses"

    id                = Column(Integer,     primary_key=True, autoincrement=True)
    incident_id       = Column(String(20),  ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, unique=True)
    summary           = Column(Text,        nullable=False)
    root_cause        = Column(Text,        nullable=False)
    impacted_services = Column(JSON,        nullable=False, default=list)
    affected_users    = Column(String(255), nullable=False)
    business_impact   = Column(Text,        nullable=False)
    timeline          = Column(JSON,        nullable=False, default=list)
    suggestions       = Column(JSON,        nullable=False, default=list)
    confidence        = Column(Float,       nullable=False, default=0.0)
    analysed_at       = Column(DateTime,    nullable=False, default=datetime.utcnow)

    incident = relationship("Incident", back_populates="analysis")


class FixExecution(Base):
    __tablename__ = "fix_executions"

    id          = Column(Integer,  primary_key=True, autoincrement=True)
    incident_id = Column(String(20), ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, unique=True)
    started_at  = Column(DateTime,   nullable=False, default=datetime.utcnow)
    completed_at = Column(DateTime,  nullable=True)
    status      = Column(String(20), nullable=False, default="running")
    steps       = Column(JSON,       nullable=False, default=list)
    applied_fix = Column(JSON,       nullable=False)

    incident = relationship("Incident", back_populates="fix_execution")


class RCAReport(Base):
    __tablename__ = "rca_reports"

    id                         = Column(String(30),  primary_key=True)
    incident_id                = Column(String(20),  ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False)
    incident_title             = Column(String(255), nullable=False)
    severity                   = Column(SAEnum(Severity), nullable=False)
    service                    = Column(String(100), nullable=False)
    generated_at               = Column(DateTime,    nullable=False, default=datetime.utcnow)
    summary                    = Column(Text,        nullable=False)
    root_cause                 = Column(Text,        nullable=False)
    timeline                   = Column(JSON,        nullable=False, default=list)
    impact_assessment          = Column(Text,        nullable=False)
    fix_applied                = Column(Text,        nullable=False)
    prevention_recommendations = Column(JSON,        nullable=False, default=list)
    duration                   = Column(String(50),  nullable=False)

    incident = relationship("Incident", back_populates="reports")


class LiveLog(Base):
    """Stores the incoming raw log stream for the live feed."""
    __tablename__ = "live_logs"

    id        = Column(Integer,     primary_key=True, autoincrement=True)
    timestamp = Column(DateTime,    nullable=False, default=datetime.utcnow, index=True)
    level     = Column(SAEnum(LogLevel), nullable=False)
    service   = Column(String(100), nullable=False)
    message   = Column(Text,        nullable=False)
    trace_id  = Column(String(50),  nullable=True)
    source    = Column(String(100), nullable=True)


# ─── Users ────────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id              = Column(Integer,     primary_key=True, autoincrement=True)
    username        = Column(String(50),  unique=True, nullable=False, index=True)
    email           = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name       = Column(String(100), nullable=True)
    role            = Column(String(20),  nullable=False, default="engineer")
    is_active       = Column(Boolean,     nullable=False, default=True)
    created_at      = Column(DateTime,    nullable=False, default=datetime.utcnow)
    last_login      = Column(DateTime,    nullable=True)
