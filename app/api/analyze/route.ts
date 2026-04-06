import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { analyzeIncident } from '@/lib/aiEngine';
import type { AnalyzeRequest } from '@/lib/types';

export async function POST(req: Request) {
  const body: AnalyzeRequest = await req.json();
  const { incidentId } = body;

  const incident = store.getById(incidentId);
  if (!incident) {
    return NextResponse.json({ success: false, error: 'Incident not found' }, { status: 404 });
  }

  // If already analyzed, return cached result
  if (incident.analysis) {
    return NextResponse.json({ success: true, data: incident.analysis });
  }

  const analysis = await analyzeIncident(incident);

  store.update(incidentId, {
    analysis,
    status: incident.status === 'active' ? 'investigating' : incident.status,
  });

  return NextResponse.json({ success: true, data: analysis });
}
