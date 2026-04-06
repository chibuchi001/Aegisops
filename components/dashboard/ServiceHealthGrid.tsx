'use client';

import { cn } from '@/lib/utils';
import type { ServiceHealth } from '@/lib/types';

interface ServiceHealthGridProps {
  services: ServiceHealth[];
}

const STATUS_CFG = {
  healthy:  { dot: 'bg-emerald-400', text: 'text-emerald-400', bg: 'bg-emerald-500/5  border-emerald-500/10',  label: 'Healthy'  },
  degraded: { dot: 'bg-yellow-400',  text: 'text-yellow-400',  bg: 'bg-yellow-500/5  border-yellow-500/10',   label: 'Degraded' },
  down:     { dot: 'bg-red-400',     text: 'text-red-400',     bg: 'bg-red-500/5    border-red-500/10',       label: 'Down'     },
};

export function ServiceHealthGrid({ services }: ServiceHealthGridProps) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {services.map(svc => {
        const cfg = STATUS_CFG[svc.status];
        return (
          <div
            key={svc.service}
            className={cn(
              'rounded-lg px-3 py-2.5 border text-xs transition-all hover:opacity-90',
              cfg.bg
            )}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', cfg.dot, svc.status !== 'healthy' ? 'status-blink' : '')} />
              <span className="text-slate-200 font-medium truncate flex-1 text-[11px]">{svc.service}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className={cn('font-mono text-[10px] font-bold', cfg.text)}>{cfg.label}</span>
              <span className="text-slate-600 font-mono text-[10px]">{svc.uptime.toFixed(1)}%</span>
            </div>
            {/* Uptime bar */}
            <div className="mt-1.5 h-0.5 rounded-full bg-[#1e2d4d] overflow-hidden">
              <div
                className={cn('h-full rounded-full transition-all', svc.status === 'healthy' ? 'bg-emerald-400' : svc.status === 'degraded' ? 'bg-yellow-400' : 'bg-red-400')}
                style={{ width: `${svc.uptime}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
