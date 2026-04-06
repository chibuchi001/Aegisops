"""
AegisOps AI Analysis Service
- Uses OpenAI GPT (if key configured) for real intelligent analysis
- Falls back to a rich pattern-matching engine (zero-config)
"""
from __future__ import annotations

import asyncio
import json
import logging
import re
import random
from datetime import datetime
from typing import Any

from tenacity import retry, stop_after_attempt, wait_exponential

from ..config import settings
from ..schemas import AIAnalysisOut, FixSuggestion, TimelineEvent

logger = logging.getLogger(__name__)


# ─── Pattern Library ─────────────────────────────────────────────────────────

PATTERNS: dict[str, re.Pattern] = {
    "connection_pool": re.compile(
        r"connection pool|max_connections|pool.*exhausted|acquire.*timeout|pgbouncer", re.I
    ),
    "oom": re.compile(
        r"out.*memory|heap.*out|oom|allocation failed|memory.*pressure|javascript heap", re.I
    ),
    "timeout": re.compile(
        r"timeout|timed out|deadline exceeded|read timeout|write timeout|request.*timeout", re.I
    ),
    "authentication": re.compile(
        r"jwt|token.*expired|unauthorized|signature.*verif|auth.*fail|401|forbidden|403", re.I
    ),
    "database": re.compile(
        r"postgres|mysql|mongodb|database|sql.*error|connection.*refused|db.*error", re.I
    ),
    "network": re.compile(
        r"network|dns|tcp|socket|econnrefused|econnreset|net_err", re.I
    ),
    "kubernetes": re.compile(
        r"pod.*evict|crashloopbackoff|oomkilled|node.*pressure|imagepullbackoff|pending", re.I
    ),
    "cache": re.compile(
        r"redis|memcached|cache.*miss|eviction|failover|replication.*lag", re.I
    ),
    "payment": re.compile(
        r"stripe|payment|webhook|transaction.*fail|charge.*error|billing", re.I
    ),
    "disk": re.compile(
        r"disk.*full|no space left|disk.*pressure|inode|storage.*capacity", re.I
    ),
}

KNOWLEDGE_BASE: dict[str, dict[str, Any]] = {
    "connection_pool": {
        "summary": "Database connection pool has been exhausted, causing cascading failures across all dependent services. No new database connections can be established until existing connections are released.",
        "root_cause": "The connection pool reached its maximum capacity. Primary causes: (1) slow queries blocking connections longer than expected, (2) connection leaks where application code fails to release connections after use, (3) sudden traffic spike overwhelming pool capacity, or (4) inefficient N+1 query patterns.",
        "business_impact": "All database-dependent operations failing. APIs returning 503/504 errors. Revenue impact scales with duration.",
        "affected_users": "All users attempting database-backed operations — estimated 8,000–15,000 active users impacted",
        "suggestions": [
            {"action": "Terminate Idle Connections", "command": "psql -c \"SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle' AND query_start < now() - interval '5 minutes';\"", "description": "Kill stale idle connections to free pool capacity immediately", "risk": "low", "estimated_time": "2 min", "category": "database"},
            {"action": "Restart Connection Pooler", "command": "kubectl rollout restart deployment/pgbouncer && kubectl rollout status deployment/pgbouncer", "description": "Restart PgBouncer to reset pool state and clear leaked connections", "risk": "medium", "estimated_time": "3 min", "category": "restart"},
            {"action": "Scale Connection Pool", "command": "kubectl set env deployment/api DB_POOL_MAX=150 && kubectl rollout restart deployment/api", "description": "Temporarily increase max pool connections to relieve pressure", "risk": "medium", "estimated_time": "5 min", "category": "scale"},
            {"action": "Kill Long-Running Queries", "command": "psql -c \"SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE now() - query_start > interval '30 seconds' AND state = 'active';\"", "description": "Identify and terminate queries blocking connections", "risk": "low", "estimated_time": "3 min", "category": "database"},
        ],
    },
    "oom": {
        "summary": "A Node.js worker process has exhausted its memory allocation and been killed by the OOM killer. Unclosed stream buffers or memory leaks are preventing garbage collection from reclaiming memory.",
        "root_cause": "Memory leak detected in the application process. Primary suspects: (1) Readable/Writable streams not properly closed, causing data to accumulate in buffers, (2) event listener accumulation without cleanup, (3) large payloads cached in-process without expiry.",
        "business_impact": "Data processing pipeline halted. Workers in CrashLoopBackOff. Processing throughput at 0%.",
        "affected_users": "Background processing halted — estimated 2,000–5,000 users experiencing delayed data",
        "suggestions": [
            {"action": "Restart OOM Workers", "command": "kubectl delete pods -l app=data-pipeline --field-selector=status.phase=Failed && kubectl rollout restart deployment/data-pipeline", "description": "Force restart crashed pods to restore processing capacity", "risk": "low", "estimated_time": "2 min", "category": "restart"},
            {"action": "Increase Memory Limit", "command": "kubectl set resources deployment/data-pipeline --limits=memory=4Gi --requests=memory=2Gi", "description": "Temporarily double memory limit to prevent immediate recurrence", "risk": "low", "estimated_time": "3 min", "category": "scale"},
            {"action": "Enable Heap Profiling", "command": "kubectl set env deployment/data-pipeline NODE_OPTIONS='--max-old-space-size=3072 --heap-prof' && kubectl rollout restart deployment/data-pipeline", "description": "Enable V8 heap profiling to capture leak source", "risk": "low", "estimated_time": "5 min", "category": "config"},
        ],
    },
    "timeout": {
        "summary": "Service-to-service communication is experiencing timeouts. Downstream services are overwhelmed or unreachable, causing upstream request queues to back up.",
        "root_cause": "Request timeouts triggered by downstream service overload. Likely causes: (1) downstream service under heavy CPU/memory load, (2) slow database queries blocking requests, (3) missing circuit breakers allowing slow calls to accumulate.",
        "business_impact": "User requests failing with 503/504 errors. Retry storms may amplify load on struggling services.",
        "affected_users": "All users on affected request paths — estimated 3,000–8,000 users experiencing errors",
        "suggestions": [
            {"action": "Open Circuit Breaker", "command": "kubectl set env deployment/api-gateway CIRCUIT_BREAKER_OPEN=true && kubectl rollout restart deployment/api-gateway", "description": "Open circuit breaker to fail fast and protect upstream services", "risk": "low", "estimated_time": "2 min", "category": "config"},
            {"action": "Scale Downstream Service", "command": "kubectl scale deployment/payment-service --replicas=8", "description": "Increase replica count to handle current traffic volume", "risk": "low", "estimated_time": "3 min", "category": "scale"},
            {"action": "Increase Timeout Threshold", "command": "kubectl set env deployment/api-gateway DOWNSTREAM_TIMEOUT_MS=15000", "description": "Temporarily increase timeout to prevent false failures during recovery", "risk": "medium", "estimated_time": "2 min", "category": "config"},
        ],
    },
    "authentication": {
        "summary": "Authentication service is rejecting all token validation requests. JWT signing keys may be expired or rotated without coordinating with dependent services.",
        "root_cause": "JWT signing key has expired or been silently rotated. Auto-rotation mechanism likely failed due to insufficient IAM permissions or misconfigured secrets management.",
        "business_impact": "Complete authentication blackout. All authenticated endpoints returning 401. Users cannot log in or maintain sessions.",
        "affected_users": "All authenticated users system-wide — 100% of active sessions affected",
        "suggestions": [
            {"action": "Rotate JWT Signing Key", "command": "aws kms create-key --description 'jwt-signing-$(date +%Y-%m)' && kubectl create secret generic jwt-key --from-literal=private-key='<new-key>' --dry-run=client -o yaml | kubectl apply -f -", "description": "Provision new RSA signing key and update Kubernetes secret", "risk": "medium", "estimated_time": "8 min", "category": "config"},
            {"action": "Restart Auth Service", "command": "kubectl rollout restart deployment/auth-service && kubectl rollout status deployment/auth-service --timeout=120s", "description": "Restart auth service to pick up new key configuration", "risk": "low", "estimated_time": "3 min", "category": "restart"},
            {"action": "Fix IAM Permissions", "command": "aws iam attach-role-policy --role-name key-rotator-prod --policy-arn arn:aws:iam::aws:policy/AWSKeyManagementServicePowerUser", "description": "Grant kms:CreateKey permission to rotation Lambda", "risk": "low", "estimated_time": "3 min", "category": "config"},
        ],
    },
    "database": {
        "summary": "Database connectivity errors detected across multiple services. The database instance may be overloaded, unreachable, or experiencing storage issues.",
        "root_cause": "Database failures can stem from: (1) max connection count exceeded, (2) I/O saturation from large queries, (3) WAL archiver stalls causing write blocking, (4) network partition between app servers and DB.",
        "business_impact": "All data persistence operations failing. Reads and writes returning errors across all database-dependent services.",
        "affected_users": "All users interacting with data-driven features — estimated 10,000+ users affected",
        "suggestions": [
            {"action": "Check DB Health", "command": "psql -h $DB_HOST -U $DB_USER -c \"SELECT version(), now(), pg_database_size(current_database()), numbackends FROM pg_stat_database WHERE datname = current_database();\"", "description": "Verify database connectivity and gather health metrics", "risk": "low", "estimated_time": "1 min", "category": "database"},
            {"action": "Failover to Replica", "command": "aws rds failover-db-cluster --db-cluster-identifier prod-cluster --target-db-instance-identifier prod-replica-1", "description": "Initiate manual failover to read replica if primary is unresponsive", "risk": "high", "estimated_time": "10 min", "category": "database"},
        ],
    },
    "network": {
        "summary": "Network-level connectivity failures are disrupting inter-service communication. DNS resolution or TCP connections are failing between services.",
        "root_cause": "Network failures typically indicate: (1) DNS misconfiguration, (2) firewall rule changes blocking traffic, (3) Kubernetes network policy changes, (4) load balancer health check failures removing healthy backends.",
        "business_impact": "Inter-service communication disrupted. External API calls failing. User-facing features dependent on affected services unavailable.",
        "affected_users": "Users on affected request paths — estimated 2,000–6,000 users experiencing connectivity errors",
        "suggestions": [
            {"action": "Test DNS Resolution", "command": "kubectl exec -it debug-pod -- nslookup payment-service.prod.svc.cluster.local", "description": "Verify DNS resolution for affected services", "risk": "low", "estimated_time": "2 min", "category": "network"},
            {"action": "Restart CoreDNS", "command": "kubectl rollout restart deployment/coredns -n kube-system", "description": "Restart CoreDNS to resolve potential DNS cache poisoning", "risk": "medium", "estimated_time": "3 min", "category": "restart"},
        ],
    },
    "kubernetes": {
        "summary": "Kubernetes cluster experiencing resource pressure. Node memory exhaustion is triggering pod evictions and scheduling failures.",
        "root_cause": "Node memory exhaustion caused by pods consuming more memory than their declared limits. Often occurs after deployments without proper resource limits or during unexpected traffic spikes.",
        "business_impact": "Service replicas terminated unexpectedly. Degraded capacity causing increased request failures and latency.",
        "affected_users": "Sporadic failures for users while pods are evicted and rescheduled — estimated 500–2,000 users affected",
        "suggestions": [
            {"action": "Scale Node Group", "command": "aws eks update-nodegroup-config --cluster-name prod --nodegroup-name workers --scaling-config desiredSize=8,minSize=4,maxSize=12", "description": "Add nodes to provide additional memory capacity", "risk": "low", "estimated_time": "8 min", "category": "scale"},
            {"action": "Set Resource Limits", "command": "kubectl set resources deployment/analytics-worker --limits=cpu=2,memory=2Gi --requests=cpu=500m,memory=512Mi", "description": "Apply resource limits to prevent memory overcommit", "risk": "low", "estimated_time": "3 min", "category": "config"},
        ],
    },
    "cache": {
        "summary": "Cache layer failure causing all requests to bypass cache and hit the database directly. Cache miss storm is overwhelming the database tier.",
        "root_cause": "Redis primary node exhausted memory, triggering LRU eviction and subsequent failover. The replication lag during failover caused simultaneous cache invalidation across all keys.",
        "business_impact": "Database experiencing 40x normal query load. API response times degraded 400%. Risk of database overload.",
        "affected_users": "All users experiencing severely degraded response times — estimated 15,000 users affected",
        "suggestions": [
            {"action": "Warm Up Cache", "command": "redis-cli -h $REDIS_HOST FLUSHALL && node scripts/cache-warm.js --keys=product,user,session", "description": "Execute cache pre-warming script to restore hit rates", "risk": "low", "estimated_time": "10 min", "category": "database"},
            {"action": "Throttle DB Reads", "command": "kubectl set env deployment/api DB_READ_THROTTLE=100 DB_READ_TIMEOUT=2000", "description": "Throttle DB reads to prevent overload during cache recovery", "risk": "medium", "estimated_time": "2 min", "category": "config"},
        ],
    },
    "payment": {
        "summary": "Payment processing pipeline has failed. Webhook signature validation is rejecting all incoming events, preventing payment confirmations.",
        "root_cause": "Stripe webhook signing secret rotated in the Stripe dashboard without updating the corresponding STRIPE_WEBHOOK_SECRET environment variable in the application. All webhook events are being rejected.",
        "business_impact": "Payment confirmations not processed. Orders stuck in pending state. Direct revenue impact.",
        "affected_users": "All customers completing purchases — 100% of checkout flows affected",
        "suggestions": [
            {"action": "Update Webhook Secret", "command": "kubectl create secret generic stripe-secrets --from-literal=webhook-secret=$(stripe webhooks get <id> --format=json | jq -r .secret) --dry-run=client -o yaml | kubectl apply -f -", "description": "Fetch latest webhook secret from Stripe and update K8s secret", "risk": "low", "estimated_time": "5 min", "category": "config"},
            {"action": "Restart Payment Service", "command": "kubectl rollout restart deployment/payment-service && kubectl rollout status deployment/payment-service", "description": "Restart to pick up the new secret configuration", "risk": "low", "estimated_time": "3 min", "category": "restart"},
            {"action": "Replay Failed Events", "command": "stripe events resend --limit=500 --event-type=payment_intent.succeeded", "description": "Replay failed webhook events after the secret is corrected", "risk": "medium", "estimated_time": "10 min", "category": "config"},
        ],
    },
    "disk": {
        "summary": "Disk space exhausted on one or more nodes. Write operations including logs, database transactions, and temp files are failing.",
        "root_cause": "Disk exhaustion caused by runaway log files or insufficient log rotation, WAL accumulation, or unexpectedly large temporary files not being cleaned up.",
        "business_impact": "Write operations failing system-wide. Database transactions rolling back. Logs not being written.",
        "affected_users": "All write-path operations affected — complete service degradation",
        "suggestions": [
            {"action": "Clear Old Logs", "command": "find /var/log -name '*.log' -mtime +7 -exec rm {} \\; && journalctl --vacuum-time=48h", "description": "Remove log files older than 7 days to free disk space", "risk": "low", "estimated_time": "5 min", "category": "config"},
            {"action": "Expand Disk Volume", "command": "aws ec2 modify-volume --volume-id vol-xxxx --size 500 && xfs_growfs /data", "description": "Expand EBS volume and grow filesystem online", "risk": "low", "estimated_time": "5 min", "category": "scale"},
        ],
    },
}


# ─── Pattern Engine ────────────────────────────────────────────────────────────

def _detect_patterns(log_text: str) -> list[str]:
    return [k for k, pattern in PATTERNS.items() if pattern.search(log_text)]


def _build_timeline(incident_id: str, logs: list[dict], status: str, timestamp: str) -> list[dict]:
    base = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).timestamp() * 1000

    events = []
    if logs:
        events.append({
            "timestamp": logs[0].get("timestamp", timestamp),
            "event": f"First anomaly: {str(logs[0].get('message', ''))[:80]}",
            "type": "trigger",
        })

    error_log = next((l for l in logs if l.get("level") in ("ERROR", "FATAL")), None)
    if error_log:
        events.append({
            "timestamp": error_log.get("timestamp", timestamp),
            "event": f"Incident {incident_id} escalated — error threshold breached",
            "type": "escalation",
        })

    events.append({
        "timestamp": datetime.utcfromtimestamp(base / 1000 + 120).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "event": "AI investigation engine activated — log analysis in progress",
        "type": "investigation",
    })
    events.append({
        "timestamp": datetime.utcfromtimestamp(base / 1000 + 300).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "event": "Root cause identified — remediation options generated",
        "type": "investigation",
    })

    if status in ("mitigated", "resolved"):
        events.append({
            "timestamp": datetime.utcfromtimestamp(base / 1000 + 1800).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "event": "Fix applied — service health recovering",
            "type": "mitigation",
        })
    if status == "resolved":
        events.append({
            "timestamp": datetime.utcfromtimestamp(base / 1000 + 2700).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "event": "Incident resolved — all systems nominal",
            "type": "resolution",
        })

    return events


def _pattern_analysis(incident: dict, logs: list[dict]) -> dict:
    log_text = " ".join(l.get("message", "") for l in logs)
    patterns = _detect_patterns(log_text)
    primary = patterns[0] if patterns else "timeout"
    kb = KNOWLEDGE_BASE.get(primary, KNOWLEDGE_BASE["timeout"])

    services = list({l.get("service", "") for l in logs if l.get("service")})
    fatal_errors = sum(1 for l in logs if l.get("level") in ("FATAL", "ERROR"))
    confidence = min(97, 65 + len(patterns) * 10 + (10 if fatal_errors > 3 else 0))

    suggestions = [
        {**s, "id": f"fix-{i + 1}"}
        for i, s in enumerate(kb["suggestions"])
    ]

    ts = incident.get("timestamp", datetime.utcnow().isoformat())
    timeline = _build_timeline(incident.get("id", "INC-?"), logs, incident.get("status", "active"), ts)

    return {
        "summary": kb["summary"],
        "root_cause": kb["root_cause"],
        "impacted_services": services,
        "affected_users": kb["affected_users"],
        "business_impact": kb["business_impact"],
        "timeline": timeline,
        "suggestions": suggestions,
        "confidence": float(confidence),
        "analysed_at": datetime.utcnow().isoformat(),
    }


# ─── OpenAI Engine ────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are AegisOps AI — an expert SRE and incident response specialist.
You are given an incident with log entries. Your job is to:
1. Identify the root cause with precision
2. Explain what broke and why in clear, technical language
3. Assess business impact
4. Suggest ranked, executable remediation steps

Respond ONLY with a JSON object matching this exact schema:
{
  "summary": "2-3 sentence executive summary of what happened",
  "root_cause": "Detailed technical root cause explanation (3-5 sentences)",
  "impacted_services": ["list", "of", "service", "names"],
  "affected_users": "Estimated user impact description",
  "business_impact": "Business impact description",
  "timeline": [
    {"timestamp": "ISO8601", "event": "Event description", "type": "trigger|escalation|investigation|mitigation|resolution"}
  ],
  "suggestions": [
    {
      "id": "fix-1",
      "action": "Short action name",
      "command": "bash command to execute (or null)",
      "description": "What this fix does",
      "risk": "low|medium|high",
      "estimated_time": "X min",
      "category": "restart|config|scale|rollback|network|database"
    }
  ],
  "confidence": 92
}"""


@retry(stop=stop_after_attempt(2), wait=wait_exponential(multiplier=1, min=1, max=4))
async def _openai_analysis(incident: dict, logs: list[dict]) -> dict:
    from openai import AsyncOpenAI
    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    log_sample = logs[:20]  # cap to avoid token overflow
    log_text = "\n".join(
        f"[{l.get('timestamp', '')}] [{l.get('level', '')}] {l.get('service', '')} — {l.get('message', '')}"
        for l in log_sample
    )

    user_message = f"""Incident ID: {incident.get('id')}
Title: {incident.get('title')}
Severity: {incident.get('severity')}
Service: {incident.get('service')}
Status: {incident.get('status')}
Environment: {incident.get('environment', 'production')}
Tags: {incident.get('tags', [])}

LOG ENTRIES ({len(logs)} total, showing {len(log_sample)}):
{log_text}

Analyze this incident and return the JSON response."""

    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user",   "content": user_message},
        ],
        temperature=0.2,
        max_tokens=2048,
        response_format={"type": "json_object"},
    )

    raw = response.choices[0].message.content
    result = json.loads(raw)
    result["analysed_at"] = datetime.utcnow().isoformat()

    # Ensure fix IDs are set
    for i, s in enumerate(result.get("suggestions", [])):
        s["id"] = s.get("id", f"fix-{i+1}")

    return result


# ─── Public API ───────────────────────────────────────────────────────────────

async def analyze_incident(incident: dict, logs: list[dict]) -> dict:
    """
    Analyze an incident using AI.
    Tries OpenAI first; falls back to the pattern engine if unavailable.
    """
    # Simulate analysis delay for realism
    await asyncio.sleep(1.5 + random.uniform(0, 0.8))

    if settings.OPENAI_API_KEY and settings.OPENAI_API_KEY.startswith("sk-"):
        try:
            logger.info("Running OpenAI analysis for incident %s", incident.get("id"))
            return await _openai_analysis(incident, logs)
        except Exception as e:
            logger.warning("OpenAI analysis failed (%s), falling back to pattern engine", str(e))

    logger.info("Running pattern-matching analysis for incident %s", incident.get("id"))
    return _pattern_analysis(incident, logs)


async def simulate_fix(fix: dict) -> list[str]:
    """Simulate terminal execution output for a fix."""
    await asyncio.sleep(0.6)

    outputs: dict[str, list[str]] = {
        "restart": [
            "Sending SIGTERM to existing pods...",
            "Waiting for graceful shutdown (30s grace period)...",
            "Pod termination confirmed ✓",
            "Pulling latest image from registry...",
            "Starting new pod instance on node k8s-worker-02...",
            "Liveness probe: HTTP 200 OK ✓",
            "Readiness probe: HTTP 200 OK ✓",
            "Service endpoints updated in load balancer ✓",
            "Rollout complete — 0 errors, 2 pods healthy",
        ],
        "config": [
            "Validating configuration changes...",
            "Configuration values validated ✓",
            "Applying environment variable updates...",
            "Triggering rolling restart with new configuration...",
            "Pod 1/2 updated and healthy ✓",
            "Pod 2/2 updated and healthy ✓",
            "Configuration applied successfully ✓",
        ],
        "scale": [
            "Calculating optimal replica count based on current load...",
            "Requesting additional cluster resources...",
            "New pods scheduled on available nodes ✓",
            "Waiting for pods to reach Running state...",
            "Replicas: 1/4 ready",
            "Replicas: 2/4 ready",
            "Replicas: 3/4 ready",
            "Replicas: 4/4 ready ✓",
            "Load balancer updated — traffic distributing evenly ✓",
            "HPA target: CPU 34%, Memory 41% — within thresholds ✓",
        ],
        "database": [
            "Connecting to database instance...",
            "Connection established ✓",
            "Executing remediation procedure...",
            "Query executed: OK — rows affected: 77",
            "Connection pool status: 23/100 active",
            "Idle connections released: 77 ✓",
            "Database health check: PASS — latency 4ms ✓",
        ],
        "network": [
            "Running network connectivity diagnostics...",
            "DNS lookup: RESOLVED (1.2ms) ✓",
            "TCP handshake: SUCCESS ✓",
            "Network policy check: No blocking rules ✓",
            "Load balancer health: 4/4 backends HEALTHY ✓",
            "Service mesh connectivity restored ✓",
        ],
        "rollback": [
            "Fetching deployment revision history...",
            "Found 3 previous revisions",
            "Initiating rollback to revision #47 (v2.3.8)...",
            "Previous image: registry.prod/api:v2.3.8",
            "Rolling back pods sequentially (max-surge=1)...",
            "Rollback complete ✓",
            "Post-rollback health check: PASS ✓",
        ],
    }

    return outputs.get(fix.get("category", "restart"), outputs["restart"])
