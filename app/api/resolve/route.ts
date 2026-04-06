import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { simulateFix } from '@/lib/aiEngine';
import type { ResolveRequest, FixExecution, RCAReport } from '@/lib/types';

export async function POST(req: Request) {
  const body: ResolveRequest = await req.json();
  const { incidentId, fixId } = body;

  const incident = store.getById(incidentId);
  if (!incident) {
    return NextResponse.json({ success: false, error: 'Incident not found' }, { status: 404 });
  }

  if (!incident.analysis) {
    return NextResponse.json({ success: false, error: 'Run AI analysis first' }, { status: 400 });
  }

  const fix = incident.analysis.suggestions.find(s => s.id === fixId);
  if (!fix) {
    return NextResponse.json({ success: false, error: 'Fix not found' }, { status: 404 });
  }

  const output = await simulateFix(fix);
  const startedAt = new Date().toISOString();

  const execution: FixExecution = {
    incidentId,
    startedAt,
    completedAt: new Date().toISOString(),
    status: 'completed',
    steps: output.map((line, i) => ({
      id: `step-${i}`,
      command: fix.command ?? fix.action,
      description: line,
      status: 'success',
      output: line,
      duration: Math.floor(Math.random() * 800 + 200),
    })),
    appliedFix: fix,
  };

  // Generate RCA report
  const report: RCAReport = {
    id: `RCA-${Date.now()}`,
    incidentId,
    incidentTitle: incident.title,
    severity: incident.severity,
    service: incident.service,
    generatedAt: new Date().toISOString(),
    summary: incident.analysis.summary,
    rootCause: incident.analysis.rootCause,
    timeline: incident.analysis.timeline,
    impactAssessment: `${incident.analysis.affectedUsers}. ${incident.analysis.businessImpact}`,
    fixApplied: `${fix.action}: ${fix.description}${fix.command ? `\nCommand: ${fix.command}` : ''}`,
    preventionRecommendations: [
      'Implement comprehensive alerting with multi-threshold escalation policies',
      'Conduct weekly chaos engineering exercises to validate failure modes',
      'Document runbooks for all recurring incident patterns',
      'Establish automated remediation pipelines for known failure scenarios',
      'Schedule monthly incident post-mortems with cross-functional review',
    ],
    duration: incident.resolvedAt
      ? `${Math.round((new Date(incident.resolvedAt).getTime() - new Date(incident.timestamp).getTime()) / 60000)} minutes`
      : `${Math.round((Date.now() - new Date(incident.timestamp).getTime()) / 60000)} minutes (ongoing)`,
  };

  store.addReport(report);
  store.update(incidentId, {
    fixExecution: execution,
    status: 'resolved',
    resolvedAt: new Date().toISOString(),
    mttr: Math.round((Date.now() - new Date(incident.timestamp).getTime()) / 60000),
  });

  return NextResponse.json({ success: true, data: { execution, report } });
}
