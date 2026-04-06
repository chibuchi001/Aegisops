import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Severity, IncidentStatus, LogLevel } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTimestamp(ts: string): string {
  return new Date(ts).toLocaleString('en-US', {
    month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  });
}

export function formatRelative(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export const SEVERITY_CONFIG: Record<Severity, { label: string; color: string; bg: string; border: string; dot: string }> = {
  critical: {
    label: 'CRITICAL',
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/30',
    dot: 'bg-red-500',
  },
  high: {
    label: 'HIGH',
    color: 'text-orange-400',
    bg: 'bg-orange-500/10',
    border: 'border-orange-500/30',
    dot: 'bg-orange-500',
  },
  medium: {
    label: 'MEDIUM',
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/30',
    dot: 'bg-yellow-500',
  },
  low: {
    label: 'LOW',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/30',
    dot: 'bg-blue-400',
  },
};

export const STATUS_CONFIG: Record<IncidentStatus, { label: string; color: string; bg: string }> = {
  active: { label: 'ACTIVE', color: 'text-red-400', bg: 'bg-red-500/10' },
  investigating: { label: 'INVESTIGATING', color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
  mitigated: { label: 'MITIGATED', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  resolved: { label: 'RESOLVED', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
};

export const LOG_LEVEL_CONFIG: Record<LogLevel, { color: string; bg: string }> = {
  FATAL: { color: 'text-red-300', bg: 'bg-red-900/40' },
  ERROR: { color: 'text-red-400', bg: 'bg-red-900/20' },
  WARN:  { color: 'text-yellow-400', bg: 'bg-yellow-900/20' },
  INFO:  { color: 'text-cyan-400', bg: 'bg-cyan-900/10' },
  DEBUG: { color: 'text-slate-400', bg: 'bg-slate-900/20' },
};

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9).toUpperCase();
}

export function incidentsToCSV(incidents: Array<{ id: string; title: string; severity: string; status: string; service: string; timestamp: string }>): string {
  const header = 'ID,Title,Severity,Status,Service,Timestamp\n';
  const rows = incidents.map(i =>
    `"${i.id}","${i.title}","${i.severity}","${i.status}","${i.service}","${i.timestamp}"`
  ).join('\n');
  return header + rows;
}
