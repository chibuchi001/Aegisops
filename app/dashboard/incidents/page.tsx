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
    <main className="flex-1 overflow-y-auto bg-[#09090b]">
      {/* Header */}
      <div className="sticky top-0 z-10 px-6 h-14 border-b border-[#1c1c1e] bg-[#09090b]/95 backdrop-blur-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-semibold text-white">Incidents</h1>
          <span className="text-[#3f3f46] text-sm">/</span>
          <span className="text-xs text-[#71717a] font-mono">
            {incidents.length} total · {stats.active} active · {stats.critical} critical
          </span>
        </div>
        <button className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#1c1c1e] text-xs text-[#71717a] hover:text-white hover:border-[#27272a] transition-colors">
          <Filter size={11} />
          Filter
        </button>
      </div>

      {/* Stats bar */}
      <div className="px-6 py-3 border-b border-[#1c1c1e] flex gap-3">
        {[
          { label: 'Critical', value: stats.critical, color: 'text-red-400 bg-red-950/40 border-red-900/40' },
          { label: 'High',     value: stats.high,     color: 'text-orange-400 bg-orange-950/40 border-orange-900/40' },
          { label: 'Active',   value: stats.active,   color: 'text-yellow-400 bg-yellow-950/40 border-yellow-900/40' },
          { label: 'Resolved', value: stats.resolved, color: 'text-emerald-400 bg-emerald-950/30 border-emerald-900/30' },
        ].map(s => (
          <div key={s.label} className={cn('px-2.5 py-1 rounded-md border text-xs font-mono font-medium', s.color)}>
            {s.value} {s.label}
          </div>
        ))}
      </div>

      <div className="p-6">
        <div className="space-y-2">
          {incidents.map((inc, index) => {
            const sev = SEVERITY_CONFIG[inc.severity];
            const stat = STATUS_CONFIG[inc.status];
            return (
              <Link
                key={inc.id}
                href={`/dashboard/incidents/${inc.id}`}
                className="block rounded-lg border border-[#1c1c1e] bg-[#111111] hover:border-[#27272a] hover:bg-[#161616] transition-colors duration-150 group overflow-hidden"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="mt-1 shrink-0">
                      <span className={cn(
                        'inline-block w-2.5 h-2.5 rounded-full',
                        sev.dot,
                        inc.severity === 'critical' ? 'pulse-critical' : '',
                        inc.severity === 'high' ? 'pulse-high' : '',
                      )} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="text-sm font-medium text-[#e4e4e7] group-hover:text-white transition-colors truncate">
                            {inc.title}
                          </h3>
                          <p className="text-xs text-[#52525b] mt-0.5 truncate">{inc.description}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={cn('text-[10px] font-mono font-semibold px-2 py-0.5 rounded border', sev.color, sev.bg, sev.border)}>
                            {sev.label}
                          </span>
                          <span className={cn('text-[10px] font-mono font-semibold px-2 py-0.5 rounded', stat.color, stat.bg)}>
                            {stat.label}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 mt-2 text-[11px] text-[#52525b] font-mono">
                        <span className="text-[#3f6fa8]">{inc.id}</span>
                        <span>{inc.service}</span>
                        <span className="uppercase text-[#3f3f46]">{inc.environment}</span>
                        <span className="flex items-center gap-1">
                          <Clock size={9} />
                          {formatRelative(inc.timestamp)}
                        </span>
                        {inc.mttr && (
                          <span className="text-emerald-600">MTTR: {inc.mttr}m</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-2">
                        {inc.tags.slice(0, 4).map(tag => (
                          <span key={tag} className="text-[10px] font-mono bg-[#0a0a0a] border border-[#1c1c1e] text-[#52525b] px-1.5 py-0.5 rounded">
                            {tag}
                          </span>
                        ))}
                        {inc.analysis && (
                          <span className="flex items-center gap-1 text-[10px] font-mono text-[#a78bfa] bg-violet-950/30 border border-violet-900/30 px-1.5 py-0.5 rounded">
                            <Brain size={9} />
                            AI · {inc.analysis.confidence}% confident
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-base font-semibold font-mono text-[#3f3f46]">{inc.logs.length}</div>
                      <div className="text-[10px] text-[#3f3f46]">logs</div>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-2 border-t border-[#1c1c1e] bg-[#0a0a0a]/50 flex items-center justify-between">
                  <span className="text-[11px] text-[#3f3f46] font-mono">{formatTimestamp(inc.timestamp)}</span>
                  <span className="text-[11px] text-[#52525b] group-hover:text-[#a1a1aa] transition-colors">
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
