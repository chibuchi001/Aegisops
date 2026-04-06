import { Activity } from 'lucide-react';
import { MOCK_INCIDENTS } from '@/lib/data';
import { SEVERITY_CONFIG, STATUS_CONFIG, LOG_LEVEL_CONFIG, formatTimestamp, cn } from '@/lib/utils';

export default function ActivityPage() {
  const allLogs = MOCK_INCIDENTS.flatMap(inc =>
    inc.logs.map(log => ({ ...log, incidentId: inc.id, incidentTitle: inc.title, severity: inc.severity }))
  ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 px-6 py-4 border-b border-[#1e2d4d] bg-[#080c18]/90 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              <Activity size={18} className="text-cyan-400" />
              Activity Feed
            </h1>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              {allLogs.length} log events across all incidents
            </p>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="rounded-xl border border-[#1e2d4d] bg-[#0d1225] p-4">
          <div className="space-y-0.5 font-mono text-[11px]">
            {allLogs.map(log => {
              const cfg = LOG_LEVEL_CONFIG[log.level] ?? LOG_LEVEL_CONFIG.INFO;
              const sev = SEVERITY_CONFIG[log.severity as keyof typeof SEVERITY_CONFIG];
              return (
                <div key={log.id} className={cn('flex gap-3 px-3 py-1.5 rounded hover:opacity-90', cfg.bg)}>
                  <span className="text-slate-600 shrink-0 w-[80px]">
                    {new Date(log.timestamp).toLocaleTimeString('en-US', { hour12: false })}
                  </span>
                  <span className={cn('font-bold w-[42px] shrink-0', cfg.color)}>{log.level}</span>
                  <span className={cn('shrink-0 w-[65px] font-bold text-[10px]', sev?.color ?? 'text-slate-400')}>
                    {log.incidentId}
                  </span>
                  <span className="text-cyan-600 shrink-0 w-[130px] truncate">{log.service}</span>
                  <span className="text-slate-300 flex-1 truncate">{log.message}</span>
                  {log.traceId && <span className="text-slate-700 shrink-0">#{log.traceId}</span>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
