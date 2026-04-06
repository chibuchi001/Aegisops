'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShieldAlert, LayoutDashboard, AlertTriangle,
  FileText, Activity, LogOut, Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

const NAV_ITEMS = [
  { href: '/dashboard',           icon: LayoutDashboard, label: 'Dashboard',  badge: null },
  { href: '/dashboard/incidents', icon: AlertTriangle,   label: 'Incidents',  badge: '4'  },
  { href: '/dashboard/reports',   icon: FileText,        label: 'RCA Reports',badge: null },
  { href: '/dashboard/activity',  icon: Activity,        label: 'Activity',   badge: null },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="w-[220px] min-h-screen flex flex-col border-r border-[#1c1c1e] bg-[#0a0a0a] shrink-0">
      {/* Logo */}
      <div className="p-5 border-b border-[#1c1c1e]">
        <Link href="/dashboard" className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
            <ShieldAlert size={16} className="text-[#09090b]" />
          </div>
          <div>
            <span className="text-sm font-semibold text-white tracking-tight">AegisOps</span>
            <p className="text-[10px] text-[#71717a] font-mono mt-0.5">INCIDENT AI</p>
          </div>
        </Link>
      </div>

      {/* System Status */}
      <div className="mx-3 mt-4 mb-2 px-3 py-2 rounded-md bg-red-950/40 border border-red-900/40">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 status-blink" />
          <span className="text-[11px] text-red-400 font-mono font-medium">2 CRITICAL ACTIVE</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 pt-2 space-y-px">
        {NAV_ITEMS.map(({ href, icon: Icon, label, badge }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors duration-100 group',
                active
                  ? 'bg-white/8 text-white'
                  : 'text-[#71717a] hover:text-[#a1a1aa] hover:bg-white/5'
              )}
            >
              <Icon size={15} className={active ? 'text-white' : 'text-[#52525b] group-hover:text-[#71717a]'} />
              <span className="flex-1 font-medium">{label}</span>
              {badge && (
                <span className="text-[10px] font-bold bg-red-950/60 text-red-400 border border-red-900/60 px-1.5 py-0.5 rounded-full">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* AI Status */}
      <div className="m-3 p-3 rounded-lg bg-[#111111] border border-[#1c1c1e]">
        <div className="flex items-center gap-2 mb-2">
          <Zap size={12} className="text-[#a1a1aa]" />
          <span className="text-[11px] text-[#a1a1aa] font-semibold">AI ENGINE</span>
          <span className="ml-auto text-[10px] text-emerald-500 font-mono">ONLINE</span>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-[10px]">
            <span className="text-[#52525b]">Analyses today</span>
            <span className="text-[#a1a1aa] font-mono">127</span>
          </div>
          <div className="flex justify-between text-[10px]">
            <span className="text-[#52525b]">Auto-resolved</span>
            <span className="text-emerald-500 font-mono">3</span>
          </div>
          <div className="flex justify-between text-[10px]">
            <span className="text-[#52525b]">Avg confidence</span>
            <span className="text-[#a1a1aa] font-mono">94%</span>
          </div>
        </div>
      </div>

      {/* User + Logout */}
      <div className="px-3 pb-4 border-t border-[#1c1c1e] pt-3">
        {user && (
          <div className="flex items-center gap-2.5 px-1 mb-2">
            <div className="w-7 h-7 rounded-full bg-[#27272a] border border-[#3f3f46] flex items-center justify-center shrink-0">
              <span className="text-[11px] font-semibold text-[#a1a1aa] uppercase">
                {user.username.slice(0, 2)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-[#e4e4e7] truncate">{user.username}</p>
              <p className="text-[10px] text-[#52525b] font-mono capitalize">{user.role}</p>
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2 w-full rounded-md text-sm text-[#52525b] hover:text-red-400 hover:bg-red-950/20 transition-colors"
        >
          <LogOut size={14} />
          <span>Sign out</span>
        </button>
        <p className="text-[10px] text-[#3f3f46] font-mono text-center mt-2">v1.0.0 · Quantum Hackathon</p>
      </div>
    </aside>
  );
}
