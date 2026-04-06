'use client';

import { useState, useCallback } from 'react';
import { SEVERITY_CONFIG, STATUS_CONFIG, LOG_LEVEL_CONFIG, cn, formatTimestamp, formatRelative } from '@/lib/utils';
import type { Incident, AIAnalysis, FixSuggestion, FixExecution } from '@/lib/types';
import {
  Brain, Zap, CheckCircle2, AlertCircle, Clock, Terminal,
  ChevronDown, ChevronRight, RefreshCw, Shield, Download,
  Activity, Server, Users, TrendingDown, Loader2, Play,
  ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';

// ─── Log Viewer ──────────────────────────────────────────────────────────────

function LogViewer({ logs }: { logs: Incident['logs'] }) {
  return (
    <div className="font-mono text-[11px] space-y-0.5 max-h-[320px] overflow-y-auto">
      {logs.map(log => {
        const cfg = LOG_LEVEL_CONFIG[log.level] ?? LOG_LEVEL_CONFIG.INFO;
        return (
          <div key={log.id} className={cn('flex gap-2 px-3 py-1.5 rounded', cfg.bg, 'hover:opacity-90')}>
            <span className="text-slate-600 shrink-0">
              {new Date(log.timestamp).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
            <span className={cn('font-bold w-[42px] shrink-0', cfg.color)}>{log.level}</span>
            <span className="text-cyan-600 w-[130px] shrink-0 truncate">{log.service}</span>
            <span className="text-slate-300 flex-1">{log.message}</span>
            {log.traceId && (
              <span className="text-slate-700 shrink-0 text-[10px]">#{log.traceId}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── AI Analysis Panel ────────────────────────────────────────────────────────

function AnalysisPanel({ analysis, incidentId, onAnalyze, loading }: {
  analysis?: AIAnalysis;
  incidentId: string;
  onAnalyze: () => void;
  loading: boolean;
}) {
  const [tab, setTab] = useState<'overview' | 'timeline' | 'fixes'>('overview');

  if (!analysis && !loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-4">
          <Brain size={24} className="text-violet-400" />
        </div>
        <h3 className="text-sm font-semibold text-slate-200 mb-1">AI Investigation Ready</h3>
        <p className="text-xs text-slate-500 mb-5 max-w-xs">
          The AI engine will analyze all log entries, identify the root cause, and suggest targeted fixes.
        </p>
        <button
          onClick={onAnalyze}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm text-white font-semibold transition-all shadow-lg shadow-violet-900/40"
        >
          <Zap size={14} />
          Run AI Analysis
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center mb-4">
            <Brain size={28} className="text-violet-400 animate-pulse" />
          </div>
          <span className="absolute top-0 right-0 w-3 h-3 bg-cyan-400 rounded-full animate-ping" />
        </div>
        <h3 className="text-sm font-semibold text-slate-200 mb-1 mt-3 terminal-cursor">Analysing logs</h3>
        <p className="text-xs text-slate-500 font-mono mt-1">Scanning {Math.floor(Math.random() * 500 + 200)} log patterns...</p>
        <div className="flex gap-1 mt-4">
          {['Parsing logs', 'Pattern matching', 'Causal inference', 'Generating fixes'].map((step, i) => (
            <span key={step} className="text-[10px] font-mono text-violet-400 bg-violet-500/10 px-2 py-1 rounded animate-pulse" style={{ animationDelay: `${i * 300}ms` }}>
              {step}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (!analysis) return null;

  const TABS = [
    { id: 'overview' as const, label: 'Overview' },
    { id: 'timeline' as const, label: `Timeline (${analysis.timeline.length})` },
    { id: 'fixes'    as const, label: `Fix Suggestions (${analysis.suggestions.length})` },
  ];

  return (
    <div className="space-y-4">
      {/* Confidence badge */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-violet-500/10 border border-violet-500/20 px-3 py-1.5 rounded-lg">
          <Brain size={13} className="text-violet-400" />
          <span className="text-xs text-violet-300 font-semibold">{analysis.confidence}% Confidence</span>
        </div>
        <span className="text-xs text-slate-500 font-mono">Analysed {formatRelative(analysis.analysedAt)}</span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#1e2d4d]">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'px-4 py-2 text-xs font-medium border-b-2 -mb-px transition-all',
              tab === t.id
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-500 hover:text-slate-300'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="space-y-4 fade-in-up">
          {/* Summary */}
          <div className="p-4 rounded-lg bg-[#080c18] border border-[#1e2d4d]">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">AI Summary</h4>
            <p className="text-sm text-slate-300 leading-relaxed">{analysis.summary}</p>
          </div>

          {/* Root Cause */}
          <div className="p-4 rounded-lg bg-red-500/5 border border-red-500/20">
            <h4 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <AlertCircle size={12} />
              Root Cause
            </h4>
            <p className="text-sm text-slate-300 leading-relaxed">{analysis.rootCause}</p>
          </div>

          {/* Impact metrics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-[#080c18] border border-[#1e2d4d]">
              <div className="flex items-center gap-2 mb-1">
                <Users size={12} className="text-orange-400" />
                <span className="text-[11px] text-slate-500">Affected Users</span>
              </div>
              <p className="text-xs text-slate-300">{analysis.affectedUsers}</p>
            </div>
            <div className="p-3 rounded-lg bg-[#080c18] border border-[#1e2d4d]">
              <div className="flex items-center gap-2 mb-1">
                <TrendingDown size={12} className="text-red-400" />
                <span className="text-[11px] text-slate-500">Business Impact</span>
              </div>
              <p className="text-xs text-slate-300">{analysis.businessImpact}</p>
            </div>
          </div>

          {/* Impacted services */}
          <div className="p-3 rounded-lg bg-[#080c18] border border-[#1e2d4d]">
            <div className="flex items-center gap-2 mb-2">
              <Server size={12} className="text-cyan-400" />
              <span className="text-[11px] text-slate-500">Impacted Services</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {analysis.impactedServices.map(svc => (
                <span key={svc} className="text-[11px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded">
                  {svc}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'timeline' && (
        <div className="space-y-0 relative fade-in-up">
          <div className="absolute left-[19px] top-0 bottom-0 w-px bg-[#1e2d4d]" />
          {analysis.timeline.map((event, i) => {
            const TYPE_CFG = {
              trigger:       { color: 'bg-red-500 border-red-400',     text: 'text-red-400'     },
              escalation:    { color: 'bg-orange-500 border-orange-400',text: 'text-orange-400'  },
              investigation: { color: 'bg-violet-500 border-violet-400',text: 'text-violet-400'  },
              mitigation:    { color: 'bg-blue-500 border-blue-400',    text: 'text-blue-400'    },
              resolution:    { color: 'bg-emerald-500 border-emerald-400',text: 'text-emerald-400'},
            };
            const cfg = TYPE_CFG[event.type];
            return (
              <div key={i} className="flex gap-4 items-start pl-2 pb-4 relative z-0">
                <div className={cn('w-5 h-5 rounded-full border-2 shrink-0 mt-0.5 z-10', cfg.color)} />
                <div className="flex-1">
                  <p className="text-xs text-slate-300">{event.event}</p>
                  <p className="text-[10px] text-slate-600 font-mono mt-0.5">
                    {formatTimestamp(event.timestamp)}
                    <span className={cn('ml-2 uppercase font-bold', cfg.text)}>{event.type}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'fixes' && (
        <FixSuggestions suggestions={analysis.suggestions} incidentId={incidentId} />
      )}
    </div>
  );
}

// ─── Fix Suggestions ──────────────────────────────────────────────────────────

function FixSuggestions({ suggestions, incidentId }: { suggestions: FixSuggestion[]; incidentId: string }) {
  const [executing, setExecuting] = useState<string | null>(null);
  const [execution, setExecution] = useState<FixExecution | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const RISK_CFG = {
    low:    { label: 'LOW RISK',    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
    medium: { label: 'MED RISK',    color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20'   },
    high:   { label: 'HIGH RISK',   color: 'text-red-400 bg-red-500/10 border-red-500/20'             },
  };

  const handleFix = useCallback(async (fix: FixSuggestion) => {
    setExecuting(fix.id);
    setExecution(null);

    try {
      const res = await fetch('/api/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incidentId, fixId: fix.id }),
      });
      const data = await res.json();
      if (data.success) {
        setExecution(data.data.execution);
      }
    } finally {
      setExecuting(null);
    }
  }, [incidentId]);

  if (execution) {
    return <FixTerminal execution={execution} />;
  }

  return (
    <div className="space-y-3 fade-in-up">
      {suggestions.map(fix => {
        const risk = RISK_CFG[fix.risk];
        const isExpanded = expanded === fix.id;
        return (
          <div key={fix.id} className="rounded-lg border border-[#1e2d4d] bg-[#080c18] overflow-hidden">
            <div
              className="flex items-center gap-3 p-4 cursor-pointer hover:bg-white/5 transition-all"
              onClick={() => setExpanded(isExpanded ? null : fix.id)}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-slate-200">{fix.action}</span>
                  <span className={cn('text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border', risk.color)}>
                    {risk.label}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{fix.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                  <Clock size={9} />{fix.estimatedTime}
                </span>
                {isExpanded ? <ChevronDown size={14} className="text-slate-600" /> : <ChevronRight size={14} className="text-slate-600" />}
              </div>
            </div>

            {isExpanded && (
              <div className="border-t border-[#1e2d4d] px-4 py-3 space-y-3 bg-[#0a0e1b]">
                {fix.command && (
                  <div>
                    <span className="text-[10px] text-slate-500 font-mono uppercase">Command</span>
                    <pre className="mt-1 p-2 rounded bg-[#060a15] border border-[#1e2d4d] text-[10px] font-mono text-cyan-300 overflow-x-auto whitespace-pre-wrap">
                      {fix.command}
                    </pre>
                  </div>
                )}
                <button
                  onClick={() => handleFix(fix)}
                  disabled={executing !== null}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm text-white font-semibold transition-all w-full justify-center"
                >
                  {executing === fix.id ? (
                    <><Loader2 size={14} className="animate-spin" />Executing Fix...</>
                  ) : (
                    <><Play size={14} />Execute Fix — Simulate</>
                  )}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Fix Terminal ─────────────────────────────────────────────────────────────

function FixTerminal({ execution }: { execution: FixExecution }) {
  const [visibleSteps, setVisibleSteps] = useState(1);

  useState(() => {
    const interval = setInterval(() => {
      setVisibleSteps(prev => {
        if (prev >= execution.steps.length) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 600);
  });

  return (
    <div className="rounded-lg border border-emerald-500/20 bg-[#050a0f] overflow-hidden fade-in-up">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-emerald-500/10 bg-[#080f0a]">
        <div className="flex gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-500/70" />
          <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
          <span className="w-3 h-3 rounded-full bg-green-500/70" />
        </div>
        <span className="text-[11px] text-emerald-400 font-mono ml-2">
          aegisops-fix-runner — {execution.appliedFix.action}
        </span>
        <CheckCircle2 size={12} className="text-emerald-400 ml-auto" />
      </div>
      <div className="p-4 font-mono text-[11px] space-y-1 min-h-[180px]">
        <div className="text-cyan-500 mb-2">$ {execution.appliedFix.command ?? execution.appliedFix.action}</div>
        {execution.steps.slice(0, visibleSteps).map((step, i) => (
          <div key={step.id} className={cn(
            'flex items-start gap-2 transition-all',
            i === visibleSteps - 1 ? 'fade-in-up' : ''
          )}>
            <CheckCircle2 size={10} className="text-emerald-400 mt-0.5 shrink-0" />
            <span className="text-slate-300">{step.description}</span>
          </div>
        ))}
        {visibleSteps < execution.steps.length && (
          <span className="text-cyan-400 terminal-cursor" />
        )}
        {visibleSteps >= execution.steps.length && (
          <div className="mt-3 pt-3 border-t border-emerald-500/20 text-emerald-400 font-bold">
            ✓ Fix executed successfully — Incident marked as RESOLVED
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

import { MOCK_INCIDENTS } from '@/lib/data';

export default function IncidentDetailPage({ params }: { params: { id: string } }) {
  const [incident, setIncident] = useState<Incident | null>(
    () => MOCK_INCIDENTS.find(i => i.id === params.id) ?? null
  );
  const [analysisLoading, setAnalysisLoading] = useState(false);

  const runAnalysis = useCallback(async () => {
    if (!incident) return;
    setAnalysisLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incidentId: incident.id }),
      });
      const data = await res.json();
      if (data.success) {
        setIncident(prev => prev ? { ...prev, analysis: data.data } : prev);
      }
    } finally {
      setAnalysisLoading(false);
    }
  }, [incident]);

  const downloadReport = useCallback(async () => {
    if (!incident?.analysis) return;
    const report = [
      `═══════════════════════════════════════════════════════════`,
      `   AegisOps — Root Cause Analysis Report`,
      `═══════════════════════════════════════════════════════════`,
      ``,
      `Incident ID   : ${incident.id}`,
      `Title         : ${incident.title}`,
      `Severity      : ${incident.severity.toUpperCase()}`,
      `Service       : ${incident.service}`,
      `Environment   : ${incident.environment}`,
      `Status        : ${incident.status.toUpperCase()}`,
      `Detected      : ${formatTimestamp(incident.timestamp)}`,
      `Generated     : ${formatTimestamp(new Date().toISOString())}`,
      ``,
      `───────────────────────────────────────────────────────────`,
      `  EXECUTIVE SUMMARY`,
      `───────────────────────────────────────────────────────────`,
      ``,
      incident.analysis.summary,
      ``,
      `───────────────────────────────────────────────────────────`,
      `  ROOT CAUSE`,
      `───────────────────────────────────────────────────────────`,
      ``,
      incident.analysis.rootCause,
      ``,
      `───────────────────────────────────────────────────────────`,
      `  IMPACT ASSESSMENT`,
      `───────────────────────────────────────────────────────────`,
      ``,
      `Users Affected : ${incident.analysis.affectedUsers}`,
      `Business Impact: ${incident.analysis.businessImpact}`,
      ``,
      `───────────────────────────────────────────────────────────`,
      `  INCIDENT TIMELINE`,
      `───────────────────────────────────────────────────────────`,
      ``,
      ...incident.analysis.timeline.map(e => `  [${e.type.toUpperCase().padEnd(13)}] ${formatTimestamp(e.timestamp)} — ${e.event}`),
      ``,
      `───────────────────────────────────────────────────────────`,
      `  REMEDIATION RECOMMENDATIONS`,
      `───────────────────────────────────────────────────────────`,
      ``,
      ...incident.analysis.suggestions.map((s, i) =>
        `  ${i + 1}. ${s.action} [${s.risk.toUpperCase()} RISK · ${s.estimatedTime}]\n     ${s.description}${s.command ? `\n     Command: ${s.command}` : ''}`
      ),
      ``,
      `───────────────────────────────────────────────────────────`,
      `  AI ANALYSIS METADATA`,
      `───────────────────────────────────────────────────────────`,
      ``,
      `Confidence    : ${incident.analysis.confidence}%`,
      `Model         : AegisOps AI Engine v1.0`,
      `Analysed At   : ${formatTimestamp(incident.analysis.analysedAt)}`,
      ``,
      `═══════════════════════════════════════════════════════════`,
      `  Generated by AegisOps — AI-Powered Incident Intelligence`,
      `  Quantum Hackathon 2026`,
      `═══════════════════════════════════════════════════════════`,
    ].join('\n');

    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RCA-${incident.id}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [incident]);

  if (!incident) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-400">Incident not found</p>
          <Link href="/dashboard/incidents" className="text-cyan-400 hover:underline mt-2 block">← Back to incidents</Link>
        </div>
      </main>
    );
  }

  const sev = SEVERITY_CONFIG[incident.severity];
  const stat = STATUS_CONFIG[incident.status];

  return (
    <main className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b border-[#1e2d4d] bg-[#080c18]/95 backdrop-blur-sm">
        <div className="px-6 py-3 flex items-center gap-4">
          <Link href="/dashboard/incidents" className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors">
            <ArrowLeft size={13} />Back
          </Link>
          <div className="w-px h-4 bg-[#1e2d4d]" />
          <span className={cn('text-[11px] font-mono font-bold px-2 py-1 rounded-full border', sev.color, sev.bg, sev.border)}>
            {sev.label}
          </span>
          <h1 className="text-sm font-semibold text-white flex-1 truncate">{incident.title}</h1>
          <span className={cn('text-[11px] font-mono font-bold px-2 py-0.5 rounded', stat.color, stat.bg)}>
            {stat.label}
          </span>
          <span className="text-xs text-slate-500 font-mono">{incident.id}</span>
          {incident.analysis && (
            <button
              onClick={downloadReport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/30 text-xs text-cyan-400 hover:bg-cyan-500/10 transition-all font-medium"
            >
              <Download size={12} />Export RCA
            </button>
          )}
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Left: Incident Details + Logs */}
        <div className="space-y-4">
          {/* Incident Meta */}
          <div className="rounded-xl border border-[#1e2d4d] bg-[#0d1225] p-5">
            <div className="flex items-center gap-2 mb-3">
              <Activity size={14} className="text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-200">Incident Details</h2>
            </div>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">{incident.description}</p>
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              {[
                ['Service',     incident.service],
                ['Environment', incident.environment.toUpperCase()],
                ['Assignee',    incident.assignee ?? 'Unassigned'],
                ['Detected',    formatRelative(incident.timestamp)],
                ['Last Update', formatRelative(incident.updatedAt)],
                ['Log Entries', incident.logs.length.toString()],
              ].map(([k, v]) => (
                <div key={k}>
                  <span className="text-slate-600">{k}</span>
                  <div className="text-slate-300 mt-0.5">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-[#1e2d4d] flex flex-wrap gap-1.5">
              {incident.tags.map(tag => (
                <span key={tag} className="text-[10px] font-mono bg-[#080c18] border border-[#1e2d4d] text-slate-500 px-1.5 py-0.5 rounded">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Log Viewer */}
          <div className="rounded-xl border border-[#1e2d4d] bg-[#0d1225] p-5">
            <div className="flex items-center gap-2 mb-3">
              <Terminal size={14} className="text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-200">Log Entries</h2>
              <span className="ml-auto text-[11px] font-mono text-slate-500">{incident.logs.length} events</span>
            </div>
            <LogViewer logs={incident.logs} />
          </div>
        </div>

        {/* Right: AI Analysis */}
        <div className="rounded-xl border border-violet-500/20 bg-[#0d1225] p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg bg-violet-500/10">
              <Brain size={14} className="text-violet-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-200">AI Investigation Engine</h2>
              <p className="text-[10px] text-slate-500 font-mono">Powered by AegisOps Intelligence</p>
            </div>
            {incident.analysis && (
              <button
                onClick={runAnalysis}
                disabled={analysisLoading}
                className="ml-auto p-1.5 rounded text-slate-500 hover:text-cyan-400 transition-colors"
                title="Re-run analysis"
              >
                <RefreshCw size={13} className={analysisLoading ? 'animate-spin' : ''} />
              </button>
            )}
          </div>

          <AnalysisPanel
            analysis={incident.analysis}
            incidentId={incident.id}
            onAnalyze={runAnalysis}
            loading={analysisLoading}
          />
        </div>
      </div>
    </main>
  );
}
