'use client';

import Link from 'next/link';
import { cn, SEVERITY_CONFIG, STATUS_CONFIG, formatRelative } from '@/lib/utils';
import type { Incident } from '@/lib/types';
import { ArrowRight, Brain } from 'lucide-react';

interface RecentIncidentsProps {
  incidents: Incident[];
}

export function RecentIncidents({ incidents }: RecentIncidentsProps) {
  const recent = incidents.slice(0, 6);

  return (
    <div className="space-y-2">
      {recent.map((inc) => {
        const sev = SEVERITY_CONFIG[inc.severity];
        const stat = STATUS_CONFIG[inc.status];
        return (
          <Link
            key={inc.id}
            href={`/incidents/${inc.id}`}
            className="flex items-center gap-4 p-3 rounded-lg bg-[#0d1225] border border-[#1e2d4d] hover:border-cyan-500/20 hover:bg-[#111827] transition-all group"
          >
            {/* Severity indicator */}
            <div className="flex items-center gap-2 shrink-0">
              <span className={cn(
                'w-2 h-2 rounded-full',
                sev.dot,
                inc.severity === 'critical' ? 'pulse-critical' : '',
                inc.severity === 'high' ? 'pulse-high' : '',
              )} />
              <span className={cn('text-[10px] font-mono font-bold w-[58px]', sev.color)}>
                {sev.label}
              </span>
            </div>

            {/* Title */}
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-200 group-hover:text-white truncate font-medium">
                {inc.title}
              </p>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="text-[11px] text-slate-500 font-mono">{inc.id}</span>
                <span className="text-[11px] text-slate-600">{inc.service}</span>
              </div>
            </div>

            {/* Status & time */}
            <div className="flex items-center gap-3 shrink-0">
              {inc.analysis && (
                <div className="flex items-center gap-1 text-[10px] text-violet-400 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 rounded">
                  <Brain size={9} />
                  <span>AI</span>
                </div>
              )}
              <span className={cn('text-[11px] font-mono font-bold px-1.5 py-0.5 rounded', stat.color, stat.bg)}>
                {stat.label}
              </span>
              <span className="text-[11px] text-slate-600 w-14 text-right">
                {formatRelative(inc.timestamp)}
              </span>
              <ArrowRight size={12} className="text-slate-700 group-hover:text-cyan-400 transition-colors" />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
