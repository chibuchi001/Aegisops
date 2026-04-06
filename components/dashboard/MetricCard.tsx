'use client';

import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: { value: number; label: string };
  variant?: 'default' | 'critical' | 'success' | 'warning' | 'ai';
  className?: string;
}

const VARIANTS = {
  default:  { card: 'border-[#1e2d4d]',         icon: 'bg-slate-500/10 text-slate-400',   value: 'text-white' },
  critical: { card: 'border-red-500/30',          icon: 'bg-red-500/10 text-red-400',       value: 'text-red-300' },
  success:  { card: 'border-emerald-500/30',      icon: 'bg-emerald-500/10 text-emerald-400', value: 'text-emerald-300' },
  warning:  { card: 'border-yellow-500/30',       icon: 'bg-yellow-500/10 text-yellow-400', value: 'text-yellow-300' },
  ai:       { card: 'border-violet-500/30',       icon: 'bg-violet-500/10 text-violet-400', value: 'text-violet-300' },
};

export function MetricCard({ title, value, subtitle, icon, trend, variant = 'default', className }: MetricCardProps) {
  const v = VARIANTS[variant];
  return (
    <div className={cn(
      'rounded-xl p-5 border bg-[#0d1225] hover:bg-[#111827] transition-all duration-200 fade-in-up',
      v.card,
      className
    )}>
      <div className="flex items-start justify-between mb-3">
        <div className={cn('p-2 rounded-lg', v.icon)}>
          {icon}
        </div>
        {trend && (
          <div className={cn(
            'text-xs font-mono px-2 py-0.5 rounded-full border',
            trend.value > 0
              ? 'text-red-400 bg-red-500/10 border-red-500/20'
              : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
          )}>
            {trend.value > 0 ? '↑' : '↓'} {Math.abs(trend.value)}%
          </div>
        )}
      </div>
      <div className={cn('text-3xl font-bold tracking-tight font-mono', v.value)}>
        {value}
      </div>
      <div className="mt-1 text-sm text-slate-500 font-medium">{title}</div>
      {subtitle && <div className="mt-1 text-xs text-slate-600">{subtitle}</div>}
      {trend && <div className="mt-1 text-xs text-slate-600">{trend.label}</div>}
    </div>
  );
}
