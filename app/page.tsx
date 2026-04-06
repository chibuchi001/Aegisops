import Link from 'next/link';
import {
  ShieldAlert, Zap, Brain, Terminal,
  ArrowRight, CheckCircle, Server, AlertTriangle, Activity, GitBranch,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#09090b] text-[#f4f4f5]">

      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-[#1c1c1e] bg-[#09090b]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center">
              <ShieldAlert size={14} className="text-[#09090b]" />
            </div>
            <span className="text-sm font-semibold tracking-tight">AegisOps</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-[#71717a]">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how" className="hover:text-white transition-colors">How it works</a>
            <a href="#architecture" className="hover:text-white transition-colors">Architecture</a>
          </nav>
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-4 py-2 rounded-md bg-white text-[#09090b] text-sm font-semibold hover:bg-[#e4e4e7] transition-colors"
          >
            Open Dashboard <ArrowRight size={13} />
          </Link>
        </div>
      </header>

      {/* Announcement */}
      <div className="flex items-center justify-center gap-2 py-2.5 text-xs text-[#71717a] border-b border-[#1c1c1e] bg-[#0a0a0a]">
        <span className="flex items-center gap-1.5 bg-[#111111] border border-[#1c1c1e] px-2.5 py-1 rounded-full font-medium">
          <Zap size={10} className="text-yellow-400" />
          <span className="text-white">Built for Quantum Hackathon 2026</span>
        </span>
        <span>· AI-powered incident response with Python FastAPI + OpenAI</span>
      </div>

      {/* Hero */}
      <section className="pt-24 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-xs font-mono bg-[#111111] border border-[#1c1c1e] text-[#71717a] px-3 py-1.5 rounded-full mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Python FastAPI · OpenAI GPT-4o-mini · SQLAlchemy ORM
          </div>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-white leading-[1.1] mb-6">
            Incidents resolved in<br /><span className="text-[#71717a]">minutes, not hours</span>
          </h1>
          <p className="text-lg text-[#71717a] max-w-2xl mx-auto leading-relaxed mb-10">
            AegisOps uses AI to automatically detect, investigate, and resolve production incidents.
            Root cause analysis, one-click fixes, and automated RCA reports — powered by a Python AI engine.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 px-6 py-3 rounded-lg bg-white text-[#09090b] text-sm font-semibold hover:bg-[#e4e4e7] transition-colors shadow-lg"
            >
              <Zap size={14} /> Open Dashboard
            </Link>
            <a
              href="http://localhost:8000/api/v1/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-6 py-3 rounded-lg border border-[#1c1c1e] text-sm text-[#a1a1aa] font-medium hover:text-white hover:border-[#27272a] transition-colors"
            >
              <Terminal size={14} /> API Docs
            </a>
          </div>
        </div>

        {/* Terminal preview */}
        <div className="max-w-3xl mx-auto mt-16">
          <div className="rounded-xl border border-[#1c1c1e] bg-[#0a0a0a] overflow-hidden shadow-2xl">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-[#1c1c1e]">
              <span className="w-3 h-3 rounded-full bg-[#ff5f57]" />
              <span className="w-3 h-3 rounded-full bg-[#febc2e]" />
              <span className="w-3 h-3 rounded-full bg-[#28c840]" />
              <span className="text-[11px] text-[#52525b] font-mono ml-3">aegisops AI engine — incident analysis</span>
            </div>
            <div className="p-5 font-mono text-[12px] space-y-1.5">
              <div className="text-[#52525b]"># <span className="text-red-400">CRITICAL — db connection pool exhausted</span></div>
              <div className="text-[#71717a]">→ Fetching 47 log entries from postgres / pgbouncer...</div>
              <div className="text-[#71717a]">→ Initialising OpenAI GPT-4o-mini analysis...</div>
              <div className="text-[#71717a]">→ Running pattern matching engine (10 failure domains)...</div>
              <div className="mt-2 text-emerald-400">✓ Root cause identified (confidence: 94%)</div>
              <div className="text-[#a1a1aa] mt-1 leading-relaxed">
                Pool exhausted due to missing composite index on <span className="text-white">orders(user_id, created_at)</span>.
                Flash sale triggered 8x query volume.
              </div>
              <div className="mt-2 text-[#3b82f6]">→ 4 remediation options generated · Estimated fix time: 8 min</div>
              <div className="text-emerald-400">✓ Fix applied: Terminated 77 idle connections · Pool recovered</div>
              <div className="mt-1 text-[#71717a]">MTTR: <span className="text-white">34 min</span> · Status: <span className="text-emerald-400">RESOLVED</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-[#1c1c1e] bg-[#0a0a0a]">
        <div className="max-w-4xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: '127', label: 'AI analyses run',   sub: 'today' },
            { value: '94%', label: 'Avg AI confidence', sub: 'accuracy' },
            { value: '34m', label: 'Avg MTTR',          sub: 'vs 4h industry avg' },
            { value: '3',   label: 'Auto-resolved',     sub: 'zero human touch' },
          ].map(s => (
            <div key={s.label}>
              <div className="text-2xl font-bold text-white font-mono">{s.value}</div>
              <div className="text-sm text-[#71717a] mt-1">{s.label}</div>
              <div className="text-xs text-[#3f3f46] mt-0.5">{s.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-3">Everything you need</h2>
            <p className="text-[#71717a]">Enterprise-grade incident response, powered by AI</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: Brain,        title: 'AI Root Cause Analysis',   desc: 'OpenAI GPT-4o-mini analyses your logs in real-time. Pattern matching fallback — works offline too.',       tag: 'Python + OpenAI'    },
              { icon: Zap,          title: 'One-Click Remediation',    desc: 'Execute risk-assessed fixes with a single click. Watch live terminal output as commands run.',            tag: 'Simulated execution' },
              { icon: Activity,     title: 'Real-Time Log Streaming',  desc: 'WebSocket-powered live log stream feeds into the AI engine. See incidents develop as they happen.',        tag: 'WebSockets'          },
              { icon: AlertTriangle,title: 'Incident Management',      desc: 'Full lifecycle: detect → investigate → mitigate → resolve. Persistent SQLite/PostgreSQL storage.',            tag: 'SQLAlchemy ORM'      },
              { icon: GitBranch,    title: 'Automated RCA Reports',    desc: 'Auto-generated post-incident reviews with contributing factors, action items, and MTTR. Exportable.',      tag: 'Downloadable'        },
              { icon: Server,       title: 'Enterprise Backend',       desc: 'Python FastAPI with async SQLAlchemy, full REST API, WebSockets, Docker + docker-compose. PG-ready.',      tag: 'Production-ready'    },
            ].map(f => (
              <div key={f.title} className="p-5 rounded-lg border border-[#1c1c1e] bg-[#111111] hover:border-[#27272a] transition-colors">
                <div className="w-9 h-9 rounded-lg bg-[#1c1c1e] flex items-center justify-center mb-4">
                  <f.icon size={16} className="text-[#a1a1aa]" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-xs text-[#71717a] leading-relaxed mb-3">{f.desc}</p>
                <span className="text-[10px] font-mono text-[#52525b] bg-[#0a0a0a] border border-[#1c1c1e] px-2 py-0.5 rounded">{f.tag}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-24 px-6 bg-[#0a0a0a] border-y border-[#1c1c1e]">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-3">How it works</h2>
            <p className="text-[#71717a]">From alert to resolution in three steps</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Detect',      desc: 'Incidents are created from alerts. The system ingests log entries and begins correlation immediately.', icon: AlertTriangle, color: 'text-red-400'    },
              { step: '02', title: 'Investigate', desc: 'Click "Run AI Analysis" — the Python engine sends logs to OpenAI (or uses pattern matching) and returns root cause and fixes.', icon: Brain, color: 'text-[#a78bfa]' },
              { step: '03', title: 'Resolve',     desc: 'Apply a fix with one click. Watch real-time output. Incident is resolved and an RCA report is auto-generated.', icon: CheckCircle, color: 'text-emerald-400' },
            ].map(s => (
              <div key={s.step}>
                <div className="text-[11px] font-mono text-[#3f3f46] mb-3">{s.step}</div>
                <div className="w-10 h-10 rounded-lg border border-[#1c1c1e] bg-[#111111] flex items-center justify-center mb-4">
                  <s.icon size={16} className={s.color} />
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-[#71717a] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture */}
      <section id="architecture" className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-3">Architecture</h2>
            <p className="text-[#71717a]">Modern stack, production-ready from day one</p>
          </div>
          <div className="rounded-xl border border-[#1c1c1e] bg-[#0a0a0a] p-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="space-y-2">
              <div className="text-[11px] font-mono text-[#52525b] uppercase tracking-wider mb-3">Frontend</div>
              {['Next.js 14 App Router','TypeScript + Tailwind CSS','Recharts · WebSocket client'].map(l => (
                <div key={l} className="flex items-center gap-2 p-3 rounded-lg bg-[#111111] border border-[#1c1c1e]">
                  <span className="text-xs text-[#a1a1aa]">{l}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-center text-[#3f3f46] text-xs font-mono text-center">
              <div>REST API<br />←────────→<br />WebSocket</div>
            </div>
            <div className="space-y-2">
              <div className="text-[11px] font-mono text-[#52525b] uppercase tracking-wider mb-3">Backend</div>
              {['Python FastAPI','SQLAlchemy async ORM','OpenAI GPT-4o-mini','PostgreSQL / SQLite'].map(l => (
                <div key={l} className="flex items-center gap-2 p-3 rounded-lg bg-[#111111] border border-[#1c1c1e]">
                  <span className="text-xs text-[#a1a1aa]">{l}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-6 justify-center">
            {['FastAPI','SQLAlchemy 2.0','OpenAI SDK','Pydantic v2','WebSockets','Next.js 14','TypeScript','Tailwind CSS','Recharts','Docker'].map(t => (
              <span key={t} className="text-[11px] font-mono text-[#52525b] bg-[#111111] border border-[#1c1c1e] px-2.5 py-1 rounded-full">{t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 border-t border-[#1c1c1e] bg-[#0a0a0a]">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to resolve incidents faster?</h2>
          <p className="text-[#71717a] mb-10 leading-relaxed">
            6 realistic incidents pre-loaded, full AI engine running, on SQLite with zero configuration.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2.5 px-8 py-4 rounded-lg bg-white text-[#09090b] font-semibold hover:bg-[#e4e4e7] transition-colors text-sm"
          >
            <Zap size={15} /> Open AegisOps Dashboard
          </Link>
          <p className="mt-5 text-xs text-[#3f3f46] font-mono">
            No sign-in · SQLite database · Python backend · Demo incidents pre-loaded
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-[#1c1c1e]">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-xs text-[#3f3f46] font-mono">
          <div className="flex items-center gap-2">
            <ShieldAlert size={12} />
            <span>AegisOps — AI Incident Intelligence</span>
          </div>
          <span>Quantum Hackathon 2026 · Next.js 14 + Python FastAPI</span>
        </div>
      </footer>
    </div>
  );
}
