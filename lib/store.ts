import type { Incident, RCAReport } from './types';
import { MOCK_INCIDENTS, MOCK_REPORTS } from './data';

// ─── In-Memory Store (persists for server lifetime) ───────────────────────────

class IncidentStore {
  private incidents: Map<string, Incident>;
  private reports: Map<string, RCAReport>;

  constructor() {
    this.incidents = new Map(MOCK_INCIDENTS.map(i => [i.id, i]));
    this.reports = new Map(MOCK_REPORTS.map(r => [r.id, r]));
  }

  getAll(): Incident[] {
    return Array.from(this.incidents.values()).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  getById(id: string): Incident | undefined {
    return this.incidents.get(id);
  }

  update(id: string, patch: Partial<Incident>): Incident | undefined {
    const existing = this.incidents.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    this.incidents.set(id, updated);
    return updated;
  }

  getAllReports(): RCAReport[] {
    return Array.from(this.reports.values()).sort(
      (a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime()
    );
  }

  getReport(id: string): RCAReport | undefined {
    return this.reports.get(id);
  }

  addReport(report: RCAReport): void {
    this.reports.set(report.id, report);
  }
}

// Singleton — survives hot reloads in dev
const globalStore = global as typeof globalThis & { __aegisStore?: IncidentStore };
if (!globalStore.__aegisStore) {
  globalStore.__aegisStore = new IncidentStore();
}

export const store = globalStore.__aegisStore;
