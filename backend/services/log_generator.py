"""
Realistic log generator for AegisOps.
Produces believable, timestamp-ordered log lines for any incident type.
"""
from __future__ import annotations

import random
from datetime import datetime, timedelta
from typing import Iterator

from ..models import LogLevel


# ─── Log Templates per Domain ─────────────────────────────────────────────────

_TEMPLATES: dict[str, list[dict]] = {
    "connection_pool": [
        {"level": "INFO",  "message": "Incoming request: POST /api/v1/checkout — user_id=usr_{uid}"},
        {"level": "INFO",  "message": "Acquiring database connection from pool (size={pool}/{max})"},
        {"level": "WARN",  "message": "Connection pool utilization at {pct}% — approaching limit"},
        {"level": "WARN",  "message": "Connection acquire timeout after {ms}ms — retrying (attempt {n}/3)"},
        {"level": "ERROR", "message": "Could not acquire connection from pool: pool exhausted (max_connections={max})"},
        {"level": "ERROR", "message": "Query failed: connection to postgres:5432 refused — FATAL: too many connections"},
        {"level": "ERROR", "message": "PgBouncer: no more connections allowed (max_client_conn={max})"},
        {"level": "FATAL", "message": "Unhandled exception: PoolTimeoutError — all {max} connections in use for >{wait}s"},
        {"level": "ERROR", "message": "HTTP 503 returned to client — downstream postgres unavailable"},
        {"level": "WARN",  "message": "Circuit breaker HALF_OPEN — probing postgres connectivity"},
    ],
    "oom": [
        {"level": "INFO",  "message": "Worker process PID {pid} started — heap limit: {mb}MB"},
        {"level": "INFO",  "message": "Processing batch job batch_id={batch} ({n} records)"},
        {"level": "WARN",  "message": "Heap usage at {pct}% — GC pressure increasing"},
        {"level": "WARN",  "message": "RSS memory: {mb}MB — approaching node limit"},
        {"level": "ERROR", "message": "<--- Last few GCs --->\n[{pid}:{ts}] GC scavenge (reduce) — {mb} MB → {mb2} MB"},
        {"level": "FATAL", "message": "FATAL ERROR: Reached heap limit — Allocation failed — JavaScript heap out of memory"},
        {"level": "ERROR", "message": "Worker killed by OOMKiller — signal 9 — pod status: OOMKilled"},
        {"level": "WARN",  "message": "Pod {pod} restarting (CrashLoopBackOff) — exit code 137"},
        {"level": "ERROR", "message": "Unclosed readable stream detected — 847 pending stream handles"},
        {"level": "INFO",  "message": "Pod restart #{n} — backoff: {s}s"},
    ],
    "timeout": [
        {"level": "INFO",  "message": "Outbound request: GET https://payment-svc.internal/v1/charges/{id}"},
        {"level": "INFO",  "message": "Request queued — waiting for available upstream slot"},
        {"level": "WARN",  "message": "Upstream latency elevated: p50={p50}ms p99={p99}ms"},
        {"level": "WARN",  "message": "Timeout approaching — {elapsed}ms elapsed of {limit}ms limit"},
        {"level": "ERROR", "message": "Request timed out after {limit}ms: ETIMEDOUT payment-svc.internal:443"},
        {"level": "ERROR", "message": "Retry 1/3 failed — downstream still unresponsive"},
        {"level": "ERROR", "message": "Retry 2/3 failed — backoff {ms}ms"},
        {"level": "ERROR", "message": "All retries exhausted — returning 503 to client"},
        {"level": "WARN",  "message": "Active requests pending: {n} — queue depth increasing"},
        {"level": "ERROR", "message": "Circuit breaker OPEN — blocking calls to payment-svc for {s}s"},
    ],
    "authentication": [
        {"level": "INFO",  "message": "POST /auth/token — user={user}@corp.io"},
        {"level": "INFO",  "message": "JWT validation initiated — algorithm: RS256"},
        {"level": "WARN",  "message": "Token signature verification failed — checking key rotation"},
        {"level": "ERROR", "message": "JWT verification error: invalid signature — key ID: {kid}"},
        {"level": "ERROR", "message": "KMS GetPublicKey: AccessDeniedException — role arn:aws:iam::{acct}:role/key-rotator"},
        {"level": "FATAL", "message": "Auto-rotation FAILED: insufficient IAM permissions — all new auth requests will fail"},
        {"level": "ERROR", "message": "401 Unauthorized — token rejected for user={user}"},
        {"level": "WARN",  "message": "Auth failure rate: {pct}% — SLO breach imminent"},
        {"level": "ERROR", "message": "Session invalidated — force-logout triggered for {n} active sessions"},
        {"level": "INFO",  "message": "Incident escalated: authentication blackout across all environments"},
    ],
    "database": [
        {"level": "INFO",  "message": "Executing query: SELECT * FROM orders WHERE user_id=$1 — plan: seq scan"},
        {"level": "WARN",  "message": "Slow query detected: {ms}ms — threshold: 200ms"},
        {"level": "ERROR", "message": "ERROR: could not connect to server: Connection refused — host pg-primary"},
        {"level": "WARN",  "message": "WAL archiver stalled — disk: {pct}% full on pg-primary:{path}"},
        {"level": "ERROR", "message": "FATAL: database \"{db}\" does not exist (pg_hba.conf configuration issue)"},
        {"level": "ERROR", "message": "Replication slot inactive for {hrs}h — WAL accumulation at {gb}GB"},
        {"level": "WARN",  "message": "Standby replica lag: {ms}ms — failover risk"},
        {"level": "FATAL", "message": "pg_wal full — all write operations suspended"},
        {"level": "INFO",  "message": "Attempting failover to replica pg-replica-01..."},
        {"level": "WARN",  "message": "Checkpoint frequency elevated — {n} checkpoints in last 10 min"},
    ],
    "cache": [
        {"level": "INFO",  "message": "Redis cluster status check — node: redis-primary-0"},
        {"level": "WARN",  "message": "Redis memory usage: {mb}MB/{total}MB ({pct}%)"},
        {"level": "WARN",  "message": "maxmemory-policy: allkeys-lru — active eviction in progress"},
        {"level": "ERROR", "message": "Redis NOAUTH Authentication required — connection rejected"},
        {"level": "ERROR", "message": "Cache MISS rate: {pct}% — database read-through storm beginning"},
        {"level": "WARN",  "message": "DB query rate spike: {qps} QPS (baseline: {base} QPS)"},
        {"level": "FATAL", "message": "Redis primary OOM evicted all keys — cluster entering failover"},
        {"level": "ERROR", "message": "Replica promotion failed: split-brain detected ({n} masters)"},
        {"level": "WARN",  "message": "Cache hit ratio dropped: {pct}% (SLO: >85%)"},
        {"level": "INFO",  "message": "Initiating emergency cache warm-up from database snapshot..."},
    ],
    "payment": [
        {"level": "INFO",  "message": "Stripe webhook received: payment_intent.succeeded — id: pi_{id}"},
        {"level": "INFO",  "message": "Validating webhook signature — computed HMAC-SHA256"},
        {"level": "ERROR", "message": "Stripe webhook signature verification failed: No signatures found matching"},
        {"level": "WARN",  "message": "STRIPE_WEBHOOK_SECRET mismatch — expected whsec_{expected}... got whsec_{actual}..."},
        {"level": "ERROR", "message": "422 Unprocessable Entity — webhook event rejected"},
        {"level": "WARN",  "message": "Payment webhook retry #{n} — Stripe will stop after {max} attempts"},
        {"level": "ERROR", "message": "Order {id} stuck in PENDING — payment never confirmed"},
        {"level": "FATAL", "message": "Revenue pipeline HALTED — all payment webhooks failing (affected: {n} orders)"},
        {"level": "ERROR", "message": "Fraud detection service unreachable — fallback to static rules"},
        {"level": "WARN",  "message": "Stripe dashboard: webhook endpoint health DEGRADED — {pct}% failure rate"},
    ],
    "disk": [
        {"level": "WARN",  "message": "Disk usage: {pct}% on /var/lib/docker — threshold: 80%"},
        {"level": "WARN",  "message": "Log rotation skipped: logrotate locked by another process"},
        {"level": "ERROR", "message": "Write failed: No space left on device — path: /var/log/app/access.log"},
        {"level": "ERROR", "message": "PostgreSQL: could not write to file pg_wal/{file}: No space left on device"},
        {"level": "FATAL", "message": "Disk FULL ({pct}%) — all write operations aborted"},
        {"level": "ERROR", "message": "Docker image pull failed: insufficient disk space"},
        {"level": "WARN",  "message": "Inode exhaustion approaching — {n}/{total} inodes used ({pct}%)"},
        {"level": "ERROR", "message": "etcd: failed to write WAL: no space left on device — cluster UNHEALTHY"},
        {"level": "INFO",  "message": "Attempting emergency log purge: /var/log/**/*.gz"},
        {"level": "WARN",  "message": "Volume resize required — current: {gb}GB, requested: {gb2}GB"},
    ],
    "network": [
        {"level": "INFO",  "message": "Outbound call: GET http://inventory-svc.prod.svc.cluster.local/v1/stock"},
        {"level": "WARN",  "message": "DNS resolution slow: {ms}ms — CoreDNS cache miss"},
        {"level": "ERROR", "message": "getaddrinfo ENOTFOUND inventory-svc.prod.svc.cluster.local"},
        {"level": "ERROR", "message": "connect ECONNREFUSED 10.96.{a}.{b}:8080"},
        {"level": "WARN",  "message": "Pod CIDR overlap detected — NetworkPolicy misconfiguration"},
        {"level": "ERROR", "message": "Istio sidecar rejected mTLS handshake — certificate mismatch"},
        {"level": "FATAL", "message": "Network partition detected between zones us-east-1a and us-east-1b"},
        {"level": "WARN",  "message": "Packet loss: {pct}% to upstream gateway — MTU mismatch suspected"},
        {"level": "ERROR", "message": "Load balancer health check FAIL — target group: tg-api-prod"},
        {"level": "INFO",  "message": "AWS VPC flow logs show rejected traffic on port 443 from 10.0.{a}.0/24"},
    ],
    "kubernetes": [
        {"level": "INFO",  "message": "Kubernetes scheduler: new pod api-worker-{n} — node: k8s-worker-{w}"},
        {"level": "WARN",  "message": "Node k8s-worker-{w} memory pressure: {mb}MB/{total}MB ({pct}%)"},
        {"level": "WARN",  "message": "Evicting pod analytics-{id} — low node memory"},
        {"level": "ERROR", "message": "Pod analytics-{id} evicted — status: Evicted — policy: BestEffort"},
        {"level": "WARN",  "message": "CrashLoopBackOff: api-worker-{n} — restarts: {r}"},
        {"level": "ERROR", "message": "ImagePullBackOff: registry.prod/api:{tag} — 403 Forbidden from ECR"},
        {"level": "FATAL", "message": "Node k8s-worker-{w} NotReady — kubelet unresponsive for 5m"},
        {"level": "WARN",  "message": "HPA MaxReplicas reached: {cur}/{max} — cannot scale further"},
        {"level": "ERROR", "message": "PVC {name} ReadWriteOnce locked by pod {pod} — scheduling blocked"},
        {"level": "INFO",  "message": "Cluster autoscaler requesting new node — estimated 4 min to Ready"},
    ],
}

_SERVICES_BY_TYPE: dict[str, list[str]] = {
    "connection_pool": ["api-gateway", "order-service", "postgres", "pgbouncer"],
    "oom":             ["data-pipeline", "analytics-worker", "node-processor"],
    "timeout":         ["api-gateway", "payment-service", "checkout-service"],
    "authentication":  ["auth-service", "user-service", "api-gateway", "aws-kms"],
    "database":        ["postgres", "order-service", "api-gateway", "pg-replica"],
    "cache":           ["redis-cluster", "api-gateway", "product-service", "session-store"],
    "payment":         ["payment-service", "stripe-webhooks", "order-service"],
    "disk":            ["k8s-worker-02", "postgres", "log-aggregator"],
    "network":         ["api-gateway", "inventory-service", "load-balancer", "coredns"],
    "kubernetes":      ["k8s-control-plane", "analytics-worker", "api-worker", "hpa-controller"],
}


def _fill(template: str) -> str:
    """Fill template placeholders with random realistic values."""
    replacements = {
        "{uid}": str(random.randint(100000, 999999)),
        "{pool}": str(random.randint(80, 100)),
        "{max}": str(random.choice([100, 200, 50, 75])),
        "{pct}": str(random.randint(85, 99)),
        "{ms}": str(random.randint(1000, 30000)),
        "{n}": str(random.randint(1, 500)),
        "{wait}": str(random.randint(5, 60)),
        "{pid}": str(random.randint(1000, 9999)),
        "{mb}": str(random.randint(1024, 8192)),
        "{mb2}": str(random.randint(256, 512)),
        "{batch}": f"btch_{random.randint(10000, 99999)}",
        "{pod}": f"worker-{random.randint(1, 9)}-{random.choice('abcdef')}{random.randint(100,999)}",
        "{s}": str(random.randint(30, 300)),
        "{p50}": str(random.randint(1000, 5000)),
        "{p99}": str(random.randint(8000, 30000)),
        "{elapsed}": str(random.randint(8000, 14900)),
        "{limit}": str(random.choice([5000, 10000, 15000, 30000])),
        "{ts}": datetime.utcnow().strftime("%H%M%S"),
        "{user}": random.choice(["alice", "bob", "charlie", "devops", "sre-bot"]),
        "{kid}": f"key-{random.choice(['2024-01', '2024-06', '2023-12'])}",
        "{acct}": str(random.randint(100000000000, 999999999999)),
        "{db}": "aegisops_prod",
        "{hrs}": str(random.randint(2, 24)),
        "{gb}": str(random.randint(10, 100)),
        "{gb2}": str(random.randint(200, 500)),
        "{path}": "/var/lib/postgresql/data",
        "{qps}": str(random.randint(5000, 20000)),
        "{base}": str(random.randint(200, 800)),
        "{total}": str(random.choice([8192, 16384, 32768])),
        "{id}": f"{random.randint(100000, 999999)}",
        "{expected}": f"{''.join(random.choices('abcdef0123456789', k=8))}",
        "{actual}":   f"{''.join(random.choices('abcdef0123456789', k=8))}",
        "{r}": str(random.randint(3, 50)),
        "{file}": f"{''.join(random.choices('abcdef0123456789', k=16))}",
        "{a}": str(random.randint(100, 254)),
        "{b}": str(random.randint(1, 254)),
        "{tag}": f"v{random.randint(2,4)}.{random.randint(1,9)}.{random.randint(0,9)}",
        "{name}": f"pvc-api-data-{random.randint(1,9)}",
        "{w}": str(random.randint(1, 5)),
        "{cur}": str(random.randint(8, 20)),
    }
    for k, v in replacements.items():
        template = template.replace(k, v)
    return template


def generate_logs(
    incident_type: str,
    count: int = 15,
    start_time: datetime | None = None,
) -> list[dict]:
    """
    Generate a realistic, time-ordered list of log entries for an incident type.
    Returns list of dicts suitable for bulk-inserting as LogEntry rows.
    """
    if start_time is None:
        start_time = datetime.utcnow() - timedelta(minutes=30)

    templates = _TEMPLATES.get(incident_type, _TEMPLATES["timeout"])
    services = _SERVICES_BY_TYPE.get(incident_type, ["api-gateway", "backend"])

    # Escalation curve: start INFO, escalate to FATAL, then stabilise
    log_list: list[dict] = []
    current_time = start_time

    # Weight towards the incident-appropriate templates
    chosen = random.choices(templates, k=count)
    # Always include at least one FATAL or ERROR
    if not any(t["level"] in ("FATAL", "ERROR") for t in chosen):
        chosen[-3] = next(t for t in templates if t["level"] in ("FATAL", "ERROR"))

    for i, tmpl in enumerate(chosen):
        jitter_sec = random.uniform(15, 120)
        current_time += timedelta(seconds=jitter_sec)

        # Use "Z" suffix only for naive datetimes; timezone-aware already have offset
        ts_str = current_time.isoformat()
        if current_time.tzinfo is None:
            ts_str += "Z"

        log_list.append({
            "timestamp": ts_str,
            "level": tmpl["level"],
            "service": random.choice(services),
            "message": _fill(tmpl["message"]),
        })

    return log_list


def stream_live_logs(incident_type: str) -> Iterator[dict]:
    """
    Infinite iterator of realistic live log lines for WebSocket streaming.
    Yields one log entry at a time.
    """
    templates = _TEMPLATES.get(incident_type, _TEMPLATES["timeout"])
    services = _SERVICES_BY_TYPE.get(incident_type, ["api-gateway", "backend"])

    while True:
        tmpl = random.choice(templates)
        yield {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "level": tmpl["level"],
            "service": random.choice(services),
            "message": _fill(tmpl["message"]),
        }
