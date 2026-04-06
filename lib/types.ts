// ─── Severity & Status ────────────────────────────────────────────────────────

export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type IncidentStatus = 'active' | 'investigating' | 'mitigated' | 'resolved';
export type LogLevel = 'ERROR' | 'WARN' | 'INFO' | 'DEBUG' | 'FATAL';
export type FixRisk = 'low' | 'medium' | 'high';
export type TimelineEventType = 'trigger' | 'escalation' | 'investigation' | 'mitigation' | 'resolution';

// ─── Log Entry ────────────────────────────────────────────────────────────────

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  service: string;
  message: string;
  traceId?: string;
  metadata?: Record<string, string | number | boolean>;
}

// ─── AI Analysis ──────────────────────────────────────────────────────────────

export interface TimelineEvent {
  timestamp: string;
  event: string;
  type: TimelineEventType;
}

export interface FixSuggestion {
  id: string;
  action: string;
  command?: string;
  description: string;
  risk: FixRisk;
  estimatedTime: string;
  category: 'restart' | 'config' | 'scale' | 'rollback' | 'network' | 'database';
}

export interface AIAnalysis {
  summary: string;
  rootCause: string;
  impactedServices: string[];
  affectedUsers: string;
  businessImpact: string;
  timeline: TimelineEvent[];
  suggestions: FixSuggestion[];
  confidence: number;
  analysedAt: string;
}

// ─── Fix Execution ────────────────────────────────────────────────────────────

export interface FixStep {
  id: string;
  command: string;
  description: string;
  status: 'pending' | 'running' | 'success' | 'failed';
  output?: string;
  duration?: number;
}

export interface FixExecution {
  incidentId: string;
  startedAt: string;
  completedAt?: string;
  status: 'running' | 'completed' | 'failed';
  steps: FixStep[];
  appliedFix: FixSuggestion;
}

// ─── Incident ─────────────────────────────────────────────────────────────────

export interface Incident {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  status: IncidentStatus;
  service: string;
  environment: string;
  assignee?: string;
  timestamp: string;
  updatedAt: string;
  resolvedAt?: string;
  acknowledgedAt?: string;
  logs: LogEntry[];
  analysis?: AIAnalysis;
  fixExecution?: FixExecution;
  tags: string[];
  mttr?: number; // minutes to resolve
}

// ─── Dashboard Metrics ────────────────────────────────────────────────────────

export interface DashboardMetrics {
  activeIncidents: number;
  criticalCount: number;
  resolvedToday: number;
  avgMTTR: number; // minutes
  aiAnalysesRun: number;
  autoResolved: number;
  incidentTrend: TrendPoint[];
  severityDistribution: SeverityPoint[];
  serviceHealth: ServiceHealth[];
}

export interface TrendPoint {
  time: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface SeverityPoint {
  name: string;
  value: number;
  color: string;
}

export interface ServiceHealth {
  service: string;
  status: 'healthy' | 'degraded' | 'down';
  uptime: number;
  incidents: number;
}

// ─── RCA Report ───────────────────────────────────────────────────────────────

export interface RCAReport {
  id: string;
  incidentId: string;
  incidentTitle: string;
  severity: Severity;
  service: string;
  generatedAt: string;
  summary: string;
  rootCause: string;
  timeline: TimelineEvent[];
  impactAssessment: string;
  fixApplied: string;
  preventionRecommendations: string[];
  duration: string;
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface AnalyzeRequest {
  incidentId: string;
}

export interface ResolveRequest {
  incidentId: string;
  fixId: string;
}
