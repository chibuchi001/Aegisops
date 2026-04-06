'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Terminal, Wifi } from 'lucide-react';
import { cn, LOG_LEVEL_CONFIG } from '@/lib/utils';
import { LIVE_LOG_TEMPLATES } from '@/lib/data';
import type { LogEntry, LogLevel } from '@/lib/types';

function generateLog(): LogEntry {
  const template = LIVE_LOG_TEMPLATES[Math.floor(Math.random() * LIVE_LOG_TEMPLATES.length)];
  const messages = template.messages;
  return {
    id: Math.random().toString(36).slice(2),
    timestamp: new Date().toISOString(),
    level: template.level as LogLevel,
    service: template.service,
    message: messages[Math.floor(Math.random() * messages.length)],
    traceId: Math.random().toString(36).slice(2, 10),
  };
}

export function LiveLogStream() {
  const [logs, setLogs] = useState<LogEntry[]>(() =>
    Array.from({ length: 8 }, generateLog)
  );
  const [paused, setPaused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const addLog = useCallback(() => {
    setLogs(prev => {
      const next = [generateLog(), ...prev].slice(0, 50);
      return next;
    });
  }, []);

  useEffect(() => {
    if (paused) return;
    const interval = setInterval(addLog, 1400 + Math.random() * 800);
    return () => clearInterval(interval);
  }, [paused, addLog]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Terminal size={14} className="text-cyan-400" />
          <span className="text-sm font-semibold text-slate-300">Live Log Stream</span>
          {!paused && (
            <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono">
              <Wifi size={9} className="text-emerald-400" />
              LIVE
            </span>
          )}
        </div>
        <button
          onClick={() => setPaused(p => !p)}
          className={cn(
            'text-[10px] font-mono px-2 py-0.5 rounded border transition-all',
            paused
              ? 'border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/10'
              : 'border-slate-600 text-slate-500 hover:border-slate-500 hover:text-slate-300'
          )}
        >
          {paused ? '▶ RESUME' : '⏸ PAUSE'}
        </button>
      </div>

      <div ref={containerRef} className="flex-1 overflow-y-auto space-y-0.5 font-mono text-[11px]">
        {logs.map((log, i) => {
          const cfg = LOG_LEVEL_CONFIG[log.level] ?? LOG_LEVEL_CONFIG.INFO;
          return (
            <div
              key={log.id}
              className={cn(
                'flex gap-2 px-2 py-1 rounded transition-all',
                i === 0 && !paused ? 'animate-slide-in' : '',
                cfg.bg,
                'hover:opacity-90'
              )}
            >
              <span className="text-slate-600 shrink-0 w-[70px]">
                {new Date(log.timestamp).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
              <span className={cn('font-bold shrink-0 w-[40px]', cfg.color)}>
                {log.level}
              </span>
              <span className="text-cyan-600 shrink-0 w-[120px] truncate">
                {log.service}
              </span>
              <span className="text-slate-300 flex-1 truncate">
                {log.message}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
