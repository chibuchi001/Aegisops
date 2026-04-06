'use client';

import { useState } from 'react';
import { MOCK_REPORTS } from '@/lib/data';
import { SEVERITY_CONFIG, cn, formatTimestamp, formatRelative } from '@/lib/utils';
import { FileText, Download, Eye, CheckCircle2, Shield, Clock } from 'lucide-react';
import type { RCAReport, Severity } from '@/lib/types';

function ReportCard({ report }: { report: RCAReport }) {
  const [expanded, setExpanded] = useState(false);
  const sev = SEVERITY_CONFIG[report.severity as Severity];

  const downloadReport = () => {
    const text = [
      `╔═══════════════════════════════════════════════════════════╗`,
      `║         AegisOps — Root Cause Analysis Report             ║`,
      `╚═══════════════════════════════════════════════════════════╝`,
      ``,
      `Report ID      : ${report.id}`,
      `Incident ID    : ${report.incidentId}`,
      `Title          : ${report.incidentTitle}`,
      `Severity       : ${report.severity.toUpperCase()}`,
      `Service        : ${report.service}`,
      `Duration       : ${report.duration}`,
      `Generated      : ${formatTimestamp(report.generatedAt)}`,
      ``,
      `┌───────────────────────────────────────────────────────────┐`,
      `│ EXECUTIVE SUMMARY                                          │`,
      `└───────────────────────────────────────────────────────────┘`,
      report.summary,
      ``,
      `┌───────────────────────────────────────────────────────────┐`,
      `│ ROOT CAUSE ANALYSIS                                        │`,
      `└───────────────────────────────────────────────────────────┘`,
      report.rootCause,
      ``,
      `┌───────────────────────────────────────────────────────────┐`,
      `│ IMPACT ASSESSMENT                                          │`,
      `└───────────────────────────────────────────────────────────┘`,
      report.impactAssessment,
      ``,
      `┌───────────────────────────────────────────────────────────┐`,
      `│ INCIDENT TIMELINE                                          │`,
      `└───────────────────────────────────────────────────────────┘`,
      ...report.timeline.map(e => `[${e.type.toUpperCase().padEnd(13)}] ${formatTimestamp(e.timestamp)}\n  → ${e.event}`),
      ``,
      `┌───────────────────────────────────────────────────────────┐`,
      `│ FIX APPLIED                                                │`,
      `└───────────────────────────────────────────────────────────┘`,
      report.fixApplied,
      ``,
      `┌───────────────────────────────────────────────────────────┐`,
      `│ PREVENTION RECOMMENDATIONS                                 │`,
      `└───────────────────────────────────────────────────────────┘`,
      ...report.preventionRecommendations.map((r, i) => `  ${i + 1}. ${r}`),
      ``,
      `════════════════════════════════════════════════════════════`,
      `  AegisOps AI-Powered Incident Intelligence Platform`,
      `  Quantum Hackathon 2026  ·  aegisops.ai`,
      `════════════════════════════════════════════════════════════`,
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.id}-${report.incidentId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-[#1e2d4d] bg-[#0d1225] overflow-hidden hover:border-cyan-500/20 transition-all">
      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20 shrink-0">
            <FileText size={18} className="text-blue-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-200 mb-0.5">{report.incidentTitle}</h3>
                <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
                  <span className="text-cyan-600">{report.id}</span>
                  <span>·</span>
                  <span>{report.incidentId}</span>
                  <span>·</span>
                  <span>{report.service}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={cn('text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border', sev.color, sev.bg, sev.border)}>
                  {sev.label}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-3">
              <div className="text-center p-2 rounded-lg bg-[#080c18] border border-[#1e2d4d]">
                <div className="flex items-center justify-center gap-1 text-emerald-400 mb-0.5">
                  <CheckCircle2 size={11} />
                  <span className="text-[10px] font-mono font-bold">RESOLVED</span>
                </div>
                <span className="text-[10px] text-slate-600">Status</span>
              </div>
              <div className="text-center p-2 rounded-lg bg-[#080c18] border border-[#1e2d4d]">
                <div className="flex items-center justify-center gap-1 text-orange-400 mb-0.5">
                  <Clock size={11} />
                  <span className="text-[10px] font-mono font-bold">{report.duration}</span>
                </div>
                <span className="text-[10px] text-slate-600">Duration</span>
              </div>
              <div className="text-center p-2 rounded-lg bg-[#080c18] border border-[#1e2d4d]">
                <div className="flex items-center justify-center gap-1 text-violet-400 mb-0.5">
                  <Shield size={11} />
                  <span className="text-[10px] font-mono font-bold">{report.preventionRecommendations.length}</span>
                </div>
                <span className="text-[10px] text-slate-600">Recommendations</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-[#1e2d4d] p-5 space-y-4 bg-[#080c18] fade-in-up">
          <div>
            <h4 className="text-[11px] text-slate-400 uppercase tracking-wider mb-2 font-semibold">Executive Summary</h4>
            <p className="text-xs text-slate-300 leading-relaxed">{report.summary}</p>
          </div>
          <div>
            <h4 className="text-[11px] text-red-400 uppercase tracking-wider mb-2 font-semibold">Root Cause</h4>
            <p className="text-xs text-slate-300 leading-relaxed">{report.rootCause}</p>
          </div>
          <div>
            <h4 className="text-[11px] text-cyan-400 uppercase tracking-wider mb-2 font-semibold">Prevention Recommendations</h4>
            <ol className="space-y-1">
              {report.preventionRecommendations.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                  <span className="text-cyan-600 font-mono shrink-0">{i + 1}.</span>
                  {r}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* Action bar */}
      <div className="px-5 py-3 border-t border-[#1e2d4d] flex items-center justify-between bg-[#080c18]/50">
        <span className="text-[11px] text-slate-600 font-mono">{formatRelative(report.generatedAt)} · {formatTimestamp(report.generatedAt)}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setExpanded(e => !e)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1e2d4d] text-xs text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-all"
          >
            <Eye size={11} />
            {expanded ? 'Collapse' : 'Preview'}
          </button>
          <button
            onClick={downloadReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/30 text-xs text-cyan-400 hover:bg-cyan-500/10 transition-all font-medium"
          >
            <Download size={11} />
            Download
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const reports = MOCK_REPORTS;

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 px-6 py-4 border-b border-[#1e2d4d] bg-[#080c18]/90 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText size={18} className="text-blue-400" />
              RCA Reports
            </h1>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              {reports.length} reports generated · AI-powered root cause analysis
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 font-mono bg-[#0d1225] border border-[#1e2d4d] px-3 py-2 rounded-lg">
            <span className="text-emerald-400 font-bold">{reports.length}</span>
            <span>reports available</span>
          </div>
        </div>
      </div>

      <div className="p-6">
        {reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-4">
              <FileText size={24} className="text-blue-400" />
            </div>
            <h3 className="text-sm font-semibold text-slate-200 mb-1">No Reports Yet</h3>
            <p className="text-xs text-slate-500 max-w-xs">
              Resolve an incident with AI to automatically generate a detailed RCA report.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map(report => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
