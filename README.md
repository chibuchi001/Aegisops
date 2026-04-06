# AegisOps � AI-Powered Incident Intelligence Platform

> **From Alert to Resolution in Seconds, Not Hours.**

AegisOps is an AI-driven incident response and operations intelligence platform built for modern engineering teams. It detects incidents, investigates logs autonomously, identifies root causes, executes fixes, and generates professional RCA reports � all behind a secure, authenticated interface.

---

## ?? Core Features

| Feature | Description |
|---------|-------------|
| **Secure Authentication** | JWT login, bcrypt passwords, httpOnly cookie sessions, role-based access (admin / engineer) |
| **Route Guards** | Next.js middleware � unauthenticated users redirected to `/login` |
| **Live Incident Dashboard** | Real-time KPIs, severity charts, incident trends, and service health grid |
| **AI Investigation Engine** | Log pattern analysis across 10 failure domains with confidence scoring |
| **Fix Suggestion Engine** | Context-aware remediations with risk assessment and executable commands |
| **One-Click Fix Simulation** | Simulated terminal execution of fixes with step-by-step output stream |
| **RCA Report Generator** | Auto-generated root cause analysis reports, downloadable as `.txt` |
| **Live Log Stream** | Real-time WebSocket log feed across all monitored services |
| **Service Health Monitor** | Per-service uptime and incident tracking |

---

## ??? Architecture

```
+--------------------------------------+
�   Browser                             �
�   Login page � Dashboard � Reports   �
+--------------------------------------+
                � httpOnly cookie (JWT)
        +-------?--------+
        �  Next.js 14     �
        �  App Router     �
        �  middleware.ts  �  ? route guards
        �  /api/auth/*    �  ? login / logout / me
        +-----------------+
                � Authorization: Bearer <token>
   +------------?-------------------------+
   �     FastAPI (Python 3.11)             �
   �  /api/v1/auth/login  (public)         �
   �  /api/v1/incidents   (protected)      �
   �  /api/v1/analyze     (protected)      �
   �  /api/v1/resolve     (protected)      �
   �  /api/v1/reports     (protected)      �
   �  /api/v1/metrics     (protected)      �
   �  ws://�/ws/logs/{id} (WebSocket)      �
   +--------------------------------------+
                �
   +------------?------------+
   �  SQLite (aiosqlite)      �
   �  SQLAlchemy 2 async ORM  �
   +-------------------------+
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend framework** | Next.js 14 (App Router), TypeScript |
| **Styling** | Tailwind CSS |
| **Charts** | Recharts |
| **Icons** | Lucide React |
| **Session management** | httpOnly cookie � Next.js middleware |
| **Backend framework** | FastAPI (Python 3.11), uvicorn |
| **Authentication** | JWT (python-jose � HS256) + bcrypt (passlib) |
| **ORM** | SQLAlchemy 2.0 async + aiosqlite |
| **Database** | SQLite (zero-config for demo) |
| **Real-time** | WebSockets |
| **AI / LLM** | Built-in pattern engine + OpenAI API (optional) |

---

## ?? Quick Start

### Prerequisites

- Node.js 18+
- Python 3.11+
- npm

### 1. Install frontend dependencies

```bash
cd aegisops
npm install
```

### 2. Install backend dependencies

```bash
pip install -r backend/requirements.txt
```

> **Note**: `bcrypt` is pinned to `3.1.7` for passlib compatibility.

### 3. Start the backend (terminal 1)

```bash
# Windows PowerShell
$env:PYTHONPATH = "C:\path\to\aegisops"
python -m uvicorn backend.main:app --port 8000

# macOS / Linux
PYTHONPATH=. python -m uvicorn backend.main:app --port 8000
```

The backend automatically:
- Creates the SQLite database (`aegisops.db`) and all tables
- Seeds 6 demo incidents + two user accounts

### 4. Start the frontend (terminal 2)

```bash
npm run dev
# Opens on http://localhost:3001
```

### 5. Log in

Open **http://localhost:3001** � the middleware redirects you to the login page.

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `aegisops2026` |
| Engineer | `engineer` | `engineer123` |

### Optional: OpenAI integration

```bash
cp .env.example .env.local
# Edit .env.local and add: OPENAI_API_KEY=sk-...
```

---

## ?? Authentication

AegisOps implements a production-grade auth stack:

- **Backend** issues a signed JWT (HS256, 8-hour expiry) via `POST /api/v1/auth/login`
- **Next.js API route** (`/api/auth/login`) calls the backend, stores the token in an **httpOnly cookie** (XSS-safe)
- **`middleware.ts`** runs server-side on every request:
  - `/dashboard/*` without cookie ? redirect to `/login`
  - `/login` with cookie ? redirect to `/dashboard`
  - `/api/v1/*` with cookie ? inject `Authorization: Bearer <token>` header
- All backend routes (except `/auth/login`) require `Depends(get_current_user)`
- Passwords hashed with **bcrypt**; `sameSite: lax` cookie guards against CSRF

---

## ?? Usage Guide

### 1. Login
Navigate to `http://localhost:3001`. Sign in with the demo credentials above.

### 2. Dashboard
- **KPI Cards**: Active incidents, critical count, resolved today, MTTR, AI analyses, auto-resolved
- **Incident Frequency Chart**: 12-hour trend by severity
- **Severity Distribution**: Donut chart
- **Service Health Grid**: Per-service status with uptime bars
- **Live Log Stream**: Real-time WebSocket feed (pause/resume)

### 3. Incident Investigation
1. Open any incident from the **Incidents** page
2. Click **"Run AI Analysis"** in the AI panel
3. The AI identifies root cause, timeline, business impact, and fix suggestions
4. Expand a fix suggestion ? click **"Execute Fix � Simulate"** for terminal simulation

### 4. RCA Reports
Navigate to **RCA Reports** to preview or download auto-generated post-mortems.

### 5. Sign Out
Use the **Sign out** button at the bottom of the sidebar.

---

## ?? AI Engine

Pattern-matching intelligence across **10 failure domains**:

| Domain | Examples |
|--------|----------|
| Database | Connection pool exhaustion, slow queries, replication lag |
| Memory | OOM errors, GC pressure, heap exhaustion |
| Auth | JWT failures, session expiry, brute force spikes |
| Network | Timeouts, DNS failures, SSL/TLS errors |
| Cache | Redis miss cascades, eviction storms |
| Payments | Webhook failures, gateway timeouts |
| Deployment | Regression after deploy, schema migration errors |
| CPU | Throttling, hot threads |
| Network partition | Split-brain, consensus failures |
| General | Unclassified error spikes |

### Optional: Real OpenAI Integration
Set `OPENAI_API_KEY=sk-...` in `.env.local` to use GPT-4o-mini. The pattern engine is the fallback when the key is absent or the API is unavailable.

---

## ?? Project Structure

```
aegisops/
+-- app/
�   +-- layout.tsx              # Root layout � wraps AuthProvider
�   +-- login/page.tsx          # Login page
�   +-- dashboard/
�   �   +-- page.tsx            # Main dashboard
�   �   +-- incidents/
�   �   �   +-- page.tsx        # Incident list
�   �   �   +-- [id]/page.tsx   # Detail + AI analysis
�   �   +-- reports/page.tsx
�   �   +-- activity/page.tsx
�   +-- api/
�       +-- auth/login/route.ts   # Sets httpOnly cookie
�       +-- auth/logout/route.ts  # Clears cookie
�       +-- auth/me/route.ts      # Reads cookie, proxies /auth/me
+-- backend/
�   +-- main.py                 # FastAPI app
�   +-- config.py               # Settings (SECRET_KEY, DB URL, �)
�   +-- database.py             # Async engine + Base
�   +-- models.py               # Incident, Analysis, User, RCAReport, �
�   +-- security.py             # JWT utils, get_current_user
�   +-- routes/
�   �   +-- auth.py             # /auth/login + /auth/me
�   �   +-- incidents.py
�   �   +-- analyze.py
�   �   +-- resolve.py
�   �   +-- reports.py
�   �   +-- metrics.py
�   +-- services/
�   �   +-- ai_engine.py
�   �   +-- seeder.py           # Demo data + user seeding
�   +-- ws/log_stream.py
+-- components/layout/Sidebar.tsx   # User info + sign out
+-- contexts/AuthContext.tsx        # AuthProvider + useAuth()
+-- middleware.ts                   # Route guards + token injection
+-- presentation.html               # Slide deck (open ? Print ? Save as PDF)
+-- DEMO_SCRIPT.md
```

---

## ?? Hackathon Submission

**Project**: AegisOps  
**Track**: Best AI Innovation  
**Event**: Quantum Hackathon 2026

### Problem Statement
Production incidents cost an average of $5,600/minute (Gartner). 73% of MTTR is manual log investigation. Engineers spend hours in Slack war rooms, searching through thousands of log lines to find what broke.

### Solution
AegisOps uses an AI investigation engine to automatically analyze logs, determine root causes, suggest targeted remediations, and generate post-mortems � reducing MTTR from hours to under 10 minutes. A full authentication layer provides secure, role-based access.

### Innovation Highlights
- **Zero-Config AI** � works without any API keys using built-in pattern intelligence
- **Secure by Design** � full JWT auth stack included from day one (not bolted on)
- **Auto Post-Mortems** � RCA reports generated automatically at incident close
- **Real-time Architecture** � WebSocket log streaming, live dashboard metrics
- **Production Stack** � async FastAPI + SQLAlchemy ORM + httpOnly cookie auth

---

## ?? License

MIT License � Built for Quantum Hackathon 2026

---

*AegisOps: Shield your systems with intelligent incident response.*







