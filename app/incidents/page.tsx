import Link from 'next/link';
import { MOCK_INCIDENTS } from '@/lib/data';
import { SEVERITY_CONFIG, STATUS_CONFIG, formatRelative, formatTimestamp } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { AlertTriangle, Brain, Clock, Filter } from 'lucide-react';

export default function IncidentsPage() {
  const incidents = MOCK_INCIDENTS;

  const stats = {
    critical: incidents.filter(i => i.severity === 'critical').length,
    high:     incidents.filter(i => i.severity === 'high').length,
    active:   incidents.filter(i => i.status === 'active' || i.status === 'investigating').length,
    resolved: incidents.filter(i => i.status === 'resolved').length,
  };

  return (
    <main className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 px-6 py-4 border-b border-[#1e2d4d] bg-[#080c18]/90 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertTriangle size={18} className="text-yellow-400" />
              Incident Management
            </h1>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              {incidents.length} total · {stats.active} active · {stats.critical} critical
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#1e2d4d] text-xs text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-all">
              <Filter size={12} />
              Filter
            </button>
          </div>
        </div>

        {/* Quick stats */}
        <div className="flex gap-4 mt-3">
          {[
            { label: 'Critical', value: stats.critical, color: 'text-red-400 bg-red-500/10 border-red-500/20' },
            { label: 'High',     value: stats.high,     color: 'text-orange-400 bg-orange-500/10 border-orange-500/20' },
            { label: 'Active',   value: stats.active,   color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' },
            { label: 'Resolved', value: stats.resolved, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
          ].map(s => (
            <div key={s.label} className={cn('px-3 py-1 rounded-full border text-xs font-mono font-bold', s.color)}>
              {s.value} {s.label}
            </div>
          ))}
        </div>
      </div>

      <div className="p-6">
        <div className="space-y-3">
          {incidents.map((inc, index) => {
            const sev = SEVERITY_CONFIG[inc.severity];
            const stat = STATUS_CONFIG[inc.status];
            return (
              <Link
                key={inc.id}
                href={`/incidents/${inc.id}`}
                className="block rounded-xl border border-[#1e2d4d] bg-[#0d1225] hover:border-cyan-500/25 hover:bg-[#111827] transition-all duration-200 group overflow-hidden"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="p-4">
                  <div className="flex items-start gap-4">
                    {/* Severity pulse */}
                    <div className="mt-1 shrink-0">
                      <span className={cn(
                        'inline-block w-3 h-3 rounded-full',
                        sev.dot,
                        inc.severity === 'critical' ? 'pulse-critical' : '',
                        inc.severity === 'high' ? 'pulse-high' : '',
                      )} />
                    </div>

                    {/* Main content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-100 group-hover:text-white transition-colors truncate">
                            {inc.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">{inc.description}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={cn('text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border', sev.color, sev.bg, sev.border)}>
                            {sev.label}
                          </span>
                          <span className={cn('text-[10px] font-mono font-bold px-2 py-0.5 rounded', stat.color, stat.bg)}>
                            {stat.label}
                          </span>
                        </div>
                      </div>

                      {/* Meta row */}
                      <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-500 font-mono">
                        <span className="text-cyan-600">{inc.id}</span>
                        <span>{inc.service}</span>
                        <span className="uppercase text-slate-600">{inc.environment}</span>
                        <span className="flex items-center gap-1">
                          <Clock size={9} />
                          {formatRelative(inc.timestamp)}
                        </span>
                        {inc.mttr && (
                          <span className="text-emerald-600">MTTR: {inc.mttr}m</span>
                        )}
                      </div>

                      {/* Tags */}
                      <div className="flex items-center gap-2 mt-2">
                        {inc.tags.slice(0, 4).map(tag => (
                          <span key={tag} className="text-[10px] font-mono bg-[#080c18] border border-[#1e2d4d] text-slate-500 px-1.5 py-0.5 rounded">
                            {tag}
                          </span>
                        ))}
                        {inc.analysis && (
                          <span className="flex items-center gap-1 text-[10px] font-mono text-violet-400 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 rounded">
                            <Brain size={9} />
                            AI Analysed · {inc.analysis.confidence}% confident
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Logs count */}
                    <div className="text-right shrink-0">
                      <div className="text-lg font-bold font-mono text-slate-600">{inc.logs.length}</div>
                      <div className="text-[10px] text-slate-600">log entries</div>
                    </div>
                  </div>
                </div>

                {/* Bottom action bar */}
                <div className="px-4 py-2 border-t border-[#1e2d4d] bg-[#080c18]/30 flex items-center justify-between">
                  <span className="text-[11px] text-slate-600 font-mono">{formatTimestamp(inc.timestamp)}</span>
                  <span className="text-[11px] text-cyan-500 group-hover:text-cyan-300 transition-colors font-medium">
                    {inc.analysis ? 'View AI Analysis →' : 'Investigate with AI →'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
