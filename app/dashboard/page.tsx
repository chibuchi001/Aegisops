import { Suspense } from 'react';
import {
  AlertTriangle, CheckCircle, Clock, Zap, Brain, TrendingUp, ArrowUpRight,
} from 'lucide-react';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { IncidentTrendChart, SeverityDonutChart } from '@/components/dashboard/Charts';
import { LiveLogStream } from '@/components/dashboard/LiveLogStream';
import { RecentIncidents } from '@/components/dashboard/RecentIncidents';
import { ServiceHealthGrid } from '@/components/dashboard/ServiceHealthGrid';
import { DASHBOARD_METRICS, MOCK_INCIDENTS } from '@/lib/data';
import { formatDuration } from '@/lib/utils';

export default function DashboardPage() {
  const m = DASHBOARD_METRICS;

  return (
    <main className="flex-1 overflow-y-auto bg-[#09090b]">
      {/* Top Header */}
      <div className="sticky top-0 z-10 px-6 h-14 border-b border-[#1c1c1e] bg-[#09090b]/95 backdrop-blur-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-semibold text-white">Dashboard</h1>
          <span className="text-[#3f3f46] text-sm">/</span>
          <span className="text-xs text-[#71717a] font-mono">
            {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs text-red-400 bg-red-950/40 border border-red-900/40 px-2.5 py-1 rounded-md font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 status-blink" />
            {m.criticalCount} CRITICAL
          </span>
          <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/30 border border-emerald-900/30 px-2.5 py-1 rounded-md font-mono">
            <Zap size={10} />
            AI ONLINE
          </span>
        </div>
      </div>

      <div className="p-6 space-y-5 max-w-[1600px]">
        {/* KPI Row */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <MetricCard
            title="Active"
            value={m.activeIncidents}
            subtitle="Requires attention"
            icon={<AlertTriangle size={14} />}
            variant="critical"
            trend={{ value: 33, label: 'vs. yesterday' }}
          />
          <MetricCard
            title="Critical"
            value={m.criticalCount}
            subtitle="P0 incidents open"
            icon={<AlertTriangle size={14} />}
            variant="critical"
          />
          <MetricCard
            title="Resolved"
            value={m.resolvedToday}
            subtitle="Last 24 hours"
            icon={<CheckCircle size={14} />}
            variant="success"
            trend={{ value: -12, label: 'vs. yesterday' }}
          />
          <MetricCard
            title="Avg MTTR"
            value={formatDuration(m.avgMTTR)}
            subtitle="Mean time to resolve"
            icon={<Clock size={14} />}
            variant="warning"
          />
          <MetricCard
            title="AI Analyses"
            value={m.aiAnalysesRun}
            subtitle="Models run today"
            icon={<Brain size={14} />}
            variant="ai"
          />
          <MetricCard
            title="Auto-Resolved"
            value={m.autoResolved}
            subtitle="By AI agent"
            icon={<TrendingUp size={14} />}
            variant="success"
          />
        </section>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-lg border border-[#1c1c1e] bg-[#111111] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-medium text-white">Incident Frequency</h2>
                <p className="text-xs text-[#52525b] mt-0.5">Last 12 hours by severity</p>
              </div>
              <div className="flex items-center gap-3 text-[10px] font-mono text-[#71717a]">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500" />Critical</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-orange-500" />High</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-500" />Medium</span>
              </div>
            </div>
            <Suspense fallback={<div className="h-[180px] animate-pulse bg-[#1c1c1e] rounded-lg" />}>
              <IncidentTrendChart data={m.incidentTrend} />
            </Suspense>
          </div>

          <div className="rounded-lg border border-[#1c1c1e] bg-[#111111] p-5">
            <div className="mb-4">
              <h2 className="text-sm font-medium text-white">Severity Distribution</h2>
              <p className="text-xs text-[#52525b] mt-0.5">Current active incidents</p>
            </div>
            <SeverityDonutChart data={m.severityDistribution} />
          </div>
        </div>

        {/* Incidents + Service Health */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 rounded-lg border border-[#1c1c1e] bg-[#111111] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-medium text-white">Active Incidents</h2>
                <p className="text-xs text-[#52525b] mt-0.5">Click to investigate with AI</p>
              </div>
              <a
                href="/dashboard/incidents"
                className="flex items-center gap-1 text-xs text-[#71717a] hover:text-white transition-colors"
              >
                View all <ArrowUpRight size={12} />
              </a>
            </div>
            <RecentIncidents incidents={MOCK_INCIDENTS} />
          </div>

          <div className="rounded-lg border border-[#1c1c1e] bg-[#111111] p-5">
            <div className="mb-4">
              <h2 className="text-sm font-medium text-white">Service Health</h2>
              <p className="text-xs text-[#52525b] mt-0.5">Real-time status</p>
            </div>
            <ServiceHealthGrid services={m.serviceHealth} />
          </div>
        </div>

        {/* Live Logs */}
        <div
          className="rounded-lg border border-[#1c1c1e] bg-[#111111] p-5"
          style={{ height: '280px', display: 'flex', flexDirection: 'column' }}
        >
          <LiveLogStream />
        </div>
      </div>
    </main>
  );
}
