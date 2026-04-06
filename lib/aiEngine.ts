import type { Incident, AIAnalysis, FixSuggestion, TimelineEvent, LogEntry } from './types';

// ─── Pattern Matchers ────────────────────────────────────────────────────────

const PATTERNS = {
  connectionPool:  /connection pool|max_connections|pool.*exhausted|acquire.*timeout/i,
  oom:             /out.*memory|heap.*out|oom|allocation failed|memory.*pressure/i,
  timeout:         /timeout|timed out|deadline exceeded|read timeout|write timeout/i,
  authentication:  /jwt|token.*expired|unauthorized|signature.*verif|auth.*fail/i,
  database:        /postgres|mysql|mongodb|database|sql.*error|connection.*refused/i,
  network:         /network|dns|tcp|socket|connection refused|econnrefused/i,
  kubernetes:      /pod.*evict|crashloopbackoff|oomkilled|node.*pressure|kubectl/i,
  cache:           /redis|memcached|cache.*miss|eviction|failover/i,
  payment:         /stripe|payment|webhook|transaction.*fail|charge.*error/i,
  diskSpace:       /disk.*full|no space left|disk.*pressure|inode/i,
};

type PatternKey = keyof typeof PATTERNS;

function detectPatterns(logs: LogEntry[]): PatternKey[] {
  const logText = logs.map(l => l.message).join(' ');
  return (Object.keys(PATTERNS) as PatternKey[]).filter(k => PATTERNS[k].test(logText));
}

function countLogLevels(logs: LogEntry[]) {
  return logs.reduce((acc, l) => {
    acc[l.level] = (acc[l.level] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
}

function extractServices(logs: LogEntry[]): string[] {
  return Array.from(new Set(logs.map(l => l.service)));
}

// ─── Knowledge Base ──────────────────────────────────────────────────────────

const KNOWLEDGE_BASE: Record<PatternKey, {
  rootCause: string;
  summary: string;
  businessImpact: string;
  suggestions: Omit<FixSuggestion, 'id'>[];
}> = {
  connectionPool: {
    summary: 'Database connection pool has been exhausted, causing cascading failures across all dependent services. No new database connections can be established until existing connections are released.',
    rootCause: 'The connection pool reached its maximum capacity (typically 100 connections). This is commonly caused by: (1) slow queries blocking connections, (2) connection leaks where code fails to release connections after use, (3) a sudden traffic spike, or (4) inefficient connection management in the application layer.',
    businessImpact: 'All database-dependent operations are failing. API endpoints returning 503/504 errors. User-facing features degraded or unavailable.',
    suggestions: [
      { action: 'Terminate Idle Connections', command: 'psql -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = \'idle\' AND query_start < now() - interval \'5 minutes\';"', description: 'Kill stale idle connections to free pool capacity immediately', risk: 'low', estimatedTime: '2 min', category: 'database' },
      { action: 'Restart Connection Pooler', command: 'kubectl rollout restart deployment/pgbouncer && kubectl rollout status deployment/pgbouncer', description: 'Restart PgBouncer to reset pool state and clear leaked connections', risk: 'medium', estimatedTime: '3 min', category: 'restart' },
      { action: 'Scale Connection Pool', command: 'kubectl set env deployment/api-gateway DB_POOL_MAX=150 && kubectl rollout restart deployment/api-gateway', description: 'Temporarily increase pool limit while root cause is investigated', risk: 'medium', estimatedTime: '5 min', category: 'scale' },
      { action: 'Check & Kill Long Queries', command: 'psql -c "SELECT pid, now() - query_start AS duration, query FROM pg_stat_activity WHERE state != \'idle\' ORDER BY duration DESC LIMIT 10;"', description: 'Identify and terminate long-running queries blocking connections', risk: 'low', estimatedTime: '3 min', category: 'database' },
    ],
  },
  oom: {
    summary: 'A Node.js worker process has exhausted its memory allocation and been killed by the OOM killer. Unclosed streams or accumulating buffers are preventing garbage collection from reclaiming memory.',
    rootCause: 'Memory leak detected in the application process. Primary suspects: (1) Readable/Writable streams not being properly closed, causing data to accumulate in buffers, (2) event listener accumulation without cleanup, (3) large JSON payloads being stored in memory without streaming, or (4) circular references preventing GC.',
    businessImpact: 'Data processing pipeline halted. Background jobs failing. Kubernetes entering CrashLoopBackOff restart cycle causing additional latency.',
    suggestions: [
      { action: 'Restart OOM Workers', command: 'kubectl delete pods -l app=data-pipeline --field-selector=status.phase=Failed && kubectl rollout restart deployment/data-pipeline', description: 'Force restart crashed pods to restore processing capacity', risk: 'low', estimatedTime: '2 min', category: 'restart' },
      { action: 'Increase Memory Limit', command: 'kubectl set resources deployment/data-pipeline --limits=memory=4Gi --requests=memory=2Gi', description: 'Temporarily double memory limit to prevent immediate recurrence', risk: 'low', estimatedTime: '3 min', category: 'scale' },
      { action: 'Enable Heap Profiling', command: 'kubectl set env deployment/data-pipeline NODE_OPTIONS="--max-old-space-size=3072 --heap-prof" && kubectl rollout restart deployment/data-pipeline', description: 'Enable V8 heap profiling to capture leak source', risk: 'low', estimatedTime: '5 min', category: 'config' },
      { action: 'Drain & Scale Down', command: 'kubectl scale deployment/data-pipeline --replicas=0 && sleep 30 && kubectl scale deployment/data-pipeline --replicas=3', description: 'Full drain of pipeline workers to clear all memory state', risk: 'medium', estimatedTime: '5 min', category: 'scale' },
    ],
  },
  timeout: {
    summary: 'Service-to-service communication is experiencing timeouts, indicating a downstream service is overwhelmed, network partitioned, or processing requests too slowly.',
    rootCause: 'Request timeouts are being triggered at the upstream service. This is typically caused by: (1) downstream service under heavy load, (2) slow database queries blocking the request path, (3) network congestion between services, or (4) missing circuit breakers allowing slow responses to accumulate.',
    businessImpact: 'User requests failing with 503/504 errors. Retries may be amplifying load on the struggling service. Revenue impact increasing with each minute.',
    suggestions: [
      { action: 'Open Circuit Breaker', command: 'kubectl set env deployment/api-gateway CIRCUIT_BREAKER_TIMEOUT=true && kubectl rollout restart deployment/api-gateway', description: 'Open circuit breaker to fail fast and protect upstream services', risk: 'low', estimatedTime: '2 min', category: 'config' },
      { action: 'Scale Downstream Service', command: 'kubectl scale deployment/payment-service --replicas=8', description: 'Increase replica count to handle current traffic volume', risk: 'low', estimatedTime: '3 min', category: 'scale' },
      { action: 'Increase Timeout Threshold', command: 'kubectl set env deployment/api-gateway DOWNSTREAM_TIMEOUT_MS=10000', description: 'Temporarily increase timeout to prevent false failures during recovery', risk: 'medium', estimatedTime: '2 min', category: 'config' },
    ],
  },
  authentication: {
    summary: 'Authentication service is rejecting all token validation requests. JWT signing keys may be expired or misconfigured, causing system-wide authentication failures.',
    rootCause: 'JWT signing key has expired or been rotated without updating dependent services. All tokens signed with the old key are now invalid. Auto-rotation mechanism likely failed silently due to insufficient permissions or configuration errors.',
    businessImpact: 'All authenticated users are being logged out. No new logins possible. Admin access blocked. Complete service disruption for authenticated endpoints.',
    suggestions: [
      { action: 'Rotate JWT Signing Key', command: 'aws kms create-key --description "jwt-signing-$(date +%Y-%m)" && kubectl create secret generic jwt-signing-key --from-literal=private-key="$(aws kms generate-data-key --key-id <new-key-id>)"', description: 'Provision new RSA signing key and update Kubernetes secret', risk: 'medium', estimatedTime: '8 min', category: 'config' },
      { action: 'Restart Auth Service', command: 'kubectl rollout restart deployment/auth-service && kubectl rollout status deployment/auth-service --timeout=120s', description: 'Restart auth service to pick up new key configuration', risk: 'low', estimatedTime: '3 min', category: 'restart' },
      { action: 'Enable Emergency Bypass', command: 'kubectl set env deployment/api-gateway AUTH_BYPASS_EMERGENCY=true BYPASS_TOKEN=$(openssl rand -hex 32)', description: 'Enable temporary admin bypass for critical operations only', risk: 'high', estimatedTime: '2 min', category: 'config' },
    ],
  },
  database: {
    summary: 'Database connectivity issues detected across multiple services. Connection errors suggest the database instance is experiencing problems or has become unreachable.',
    rootCause: 'Database connection failures can stem from: (1) database process crash or restart, (2) network isolation between app servers and database, (3) exceeded connection limits, (4) storage capacity issues, or (5) long-running queries blocking the connection queue.',
    businessImpact: 'All data persistence operations failing. Read and write operations returning errors. Dependent services degraded or completely down.',
    suggestions: [
      { action: 'Check DB Health', command: 'psql -h $DB_HOST -U $DB_USER -c "SELECT version(), now(), pg_database_size(current_database());"', description: 'Verify database connectivity and check basic health metrics', risk: 'low', estimatedTime: '1 min', category: 'database' },
      { action: 'Failover to Replica', command: 'aws rds failover-db-cluster --db-cluster-identifier prod-cluster --target-db-instance-identifier prod-replica-1', description: 'Initiate manual failover to read replica if primary is unresponsive', risk: 'high', estimatedTime: '10 min', category: 'database' },
      { action: 'Restart DB Service', command: 'kubectl rollout restart statefulset/postgresql-primary', description: 'Restart database pod if running in Kubernetes', risk: 'high', estimatedTime: '5 min', category: 'restart' },
    ],
  },
  network: {
    summary: 'Network connectivity issues are causing service communication failures. DNS resolution or TCP connections between services are failing.',
    rootCause: 'Network-level failures typically indicate: (1) DNS misconfiguration or propagation delay, (2) firewall rule changes blocking inter-service traffic, (3) load balancer health check failures removing healthy backends, or (4) network policy changes in Kubernetes.',
    businessImpact: 'Inter-service communication degraded. External API calls failing. User-facing features dependent on affected services unavailable.',
    suggestions: [
      { action: 'Test DNS Resolution', command: 'kubectl exec -it debug-pod -- nslookup payment-service.prod.svc.cluster.local', description: 'Verify DNS resolution for affected services', risk: 'low', estimatedTime: '2 min', category: 'network' },
      { action: 'Check Network Policies', command: 'kubectl get networkpolicies -A && kubectl describe networkpolicy -n prod', description: 'Review network policies for unexpected restrictions', risk: 'low', estimatedTime: '3 min', category: 'network' },
      { action: 'Restart CoreDNS', command: 'kubectl rollout restart deployment/coredns -n kube-system', description: 'Restart CoreDNS to resolve DNS cache issues', risk: 'medium', estimatedTime: '3 min', category: 'restart' },
    ],
  },
  kubernetes: {
    summary: 'Kubernetes cluster is experiencing resource pressure causing pod evictions and scheduling failures. Node memory is exhausted, triggering the kubelet to evict low-priority pods.',
    rootCause: 'Node memory exhaustion is caused by pods consuming more memory than their requests, triggering the kubelet OOM killer to evict pods. This often occurs after deployments without proper resource limits or during traffic spikes.',
    businessImpact: 'Service replicas being unexpectedly terminated. Pod restart loops consuming cluster resources. Degraded service capacity causing increased latency or failures.',
    suggestions: [
      { action: 'Add Cluster Nodes', command: 'aws eks update-nodegroup-config --cluster-name prod --nodegroup-name workers --scaling-config desiredSize=8,minSize=4,maxSize=12', description: 'Scale up node group to provide additional memory capacity', risk: 'low', estimatedTime: '8 min', category: 'scale' },
      { action: 'Evict Resource-Heavy Pods', command: 'kubectl top pods -A --sort-by=memory | head -20', description: 'Identify and manually evict pods consuming excessive memory', risk: 'medium', estimatedTime: '5 min', category: 'restart' },
      { action: 'Set Resource Limits', command: 'kubectl set resources deployment/analytics-worker --limits=cpu=2,memory=2Gi --requests=cpu=500m,memory=512Mi', description: 'Apply resource limits to prevent single pods from starving nodes', risk: 'low', estimatedTime: '3 min', category: 'config' },
    ],
  },
  cache: {
    summary: 'Cache layer has failed or is being bypassed, causing all requests to hit the database directly. Cache miss storm is overwhelming the database with significantly elevated query volume.',
    rootCause: 'Redis primary node failure due to memory exhaustion triggered an emergency failover. The replication lag during failover caused cache inconsistency, leading to a full cache miss storm as all keys expired simultaneously.',
    businessImpact: 'Database experiencing 40x normal query load. Response times severely degraded. Risk of database overload and extended outage if not addressed.',
    suggestions: [
      { action: 'Warm Up Cache', command: 'redis-cli -h $REDIS_HOST FLUSHALL && node scripts/cache-warm.js --keys=product,user,session', description: 'Execute cache pre-warming script to restore hit rates', risk: 'low', estimatedTime: '10 min', category: 'database' },
      { action: 'Enable Read Throttling', command: 'kubectl set env deployment/api-gateway DB_READ_THROTTLE=100 DB_READ_TIMEOUT=2000', description: 'Throttle DB reads to prevent overload during cache recovery', risk: 'medium', estimatedTime: '2 min', category: 'config' },
      { action: 'Scale Redis Cluster', command: 'redis-cli -h $REDIS_HOST CLUSTER ADDSLOTS 0 5460 && kubectl scale statefulset/redis --replicas=6', description: 'Add Redis replicas for improved resilience', risk: 'medium', estimatedTime: '15 min', category: 'scale' },
    ],
  },
  payment: {
    summary: 'Payment processing pipeline has failed due to webhook authentication issues. Stripe webhook signature validation is failing, preventing payment confirmations from being processed.',
    rootCause: 'Stripe webhook signing secret was rotated in the Stripe dashboard but the corresponding environment variable STRIPE_WEBHOOK_SECRET was not updated in the application deployment. All webhook events are being rejected by signature verification.',
    businessImpact: 'Payment confirmations not being processed. Orders stuck in "pending" state. Revenue collection halted for affected transaction period.',
    suggestions: [
      { action: 'Update Webhook Secret', command: 'kubectl create secret generic stripe-secrets --from-literal=webhook-secret=$(stripe webhooks update <endpoint_id> --format=json | jq -r .secret) --dry-run=client -o yaml | kubectl apply -f -', description: 'Fetch latest webhook secret from Stripe and update K8s secret', risk: 'low', estimatedTime: '5 min', category: 'config' },
      { action: 'Restart Payment Service', command: 'kubectl rollout restart deployment/payment-service && kubectl rollout status deployment/payment-service', description: 'Restart to pick up new secret configuration', risk: 'low', estimatedTime: '3 min', category: 'restart' },
      { action: 'Replay Failed Events', command: 'stripe events resend --limit=500 --event-type=payment_intent.succeeded', description: 'Replay failed webhook events after secret is fixed', risk: 'medium', estimatedTime: '10 min', category: 'config' },
    ],
  },
  diskSpace: {
    summary: 'Disk space has been exhausted on one or more nodes, preventing write operations including log writes, database transactions, and temporary file creation.',
    rootCause: 'Disk exhaustion typically caused by: runaway log files without rotation, database WAL accumulation, large temporary files not being cleaned up, or insufficient disk provisioning for current data volume.',
    businessImpact: 'Write operations failing. Database transactions rolling back. Services unable to write logs. Potential data corruption risk if not addressed immediately.',
    suggestions: [
      { action: 'Clear Old Logs', command: 'find /var/log -name "*.log" -mtime +7 -exec rm {} \\; && journalctl --vacuum-time=48h', description: 'Remove log files older than 7 days to free disk space immediately', risk: 'low', estimatedTime: '5 min', category: 'config' },
      { action: 'Expand Disk Volume', command: 'aws ec2 modify-volume --volume-id vol-xxxx --size 500 && xfs_growfs /data', description: 'Expand EBS volume and grow filesystem online', risk: 'low', estimatedTime: '5 min', category: 'scale' },
    ],
  },
};

// ─── Timeline Generator ───────────────────────────────────────────────────────

function generateTimeline(incident: Incident, patterns: PatternKey[]): TimelineEvent[] {
  const base = new Date(incident.timestamp).getTime();
  const events: TimelineEvent[] = [];

  // First log entry = trigger
  if (incident.logs.length > 0) {
    events.push({
      timestamp: incident.logs[0].timestamp,
      event: `First anomaly detected: ${incident.logs[0].message.substring(0, 80)}${incident.logs[0].message.length > 80 ? '…' : ''}`,
      type: 'trigger',
    });
  }

  // If there are errors, escalation point
  const firstError = incident.logs.find(l => l.level === 'ERROR' || l.level === 'FATAL');
  if (firstError) {
    events.push({
      timestamp: firstError.timestamp,
      event: `Error threshold breached — incident ${incident.id} auto-created`,
      type: 'escalation',
    });
  }

  // Investigation start (2 min after first error)
  events.push({
    timestamp: new Date(base + 2 * 60000).toISOString(),
    event: 'AI investigation engine activated — log analysis in progress',
    type: 'investigation',
  });

  events.push({
    timestamp: new Date(base + 5 * 60000).toISOString(),
    event: 'Root cause identified — remediation options generated',
    type: 'investigation',
  });

  if (incident.status === 'mitigated' || incident.status === 'resolved') {
    events.push({
      timestamp: incident.resolvedAt ?? new Date(base + 30 * 60000).toISOString(),
      event: 'Fix applied — service recovering',
      type: 'mitigation',
    });
    if (incident.status === 'resolved') {
      events.push({
        timestamp: incident.resolvedAt ?? new Date(base + 45 * 60000).toISOString(),
        event: 'Incident resolved — all systems nominal',
        type: 'resolution',
      });
    }
  }

  return events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

// ─── Main AI Analysis Function ────────────────────────────────────────────────

export async function analyzeIncident(incident: Incident): Promise<AIAnalysis> {
  // Simulate AI processing time
  await new Promise(r => setTimeout(r, 1800 + Math.random() * 1200));

  const patterns = detectPatterns(incident.logs);
  const levels = countLogLevels(incident.logs);
  const services = extractServices(incident.logs);

  // Pick best matching knowledge base entry
  const primaryPattern = patterns[0] ?? ('timeout' as PatternKey);
  const kb = KNOWLEDGE_BASE[primaryPattern];

  const timeline = generateTimeline(incident, patterns);

  const fatalOrError = (levels['FATAL'] ?? 0) + (levels['ERROR'] ?? 0);
  const confidence = Math.min(97, 70 + patterns.length * 8 + (fatalOrError > 3 ? 10 : 0));

  const suggestions = kb.suggestions.map((s, i) => ({ ...s, id: `fix-${i + 1}` }));

  const affectedUsers = incident.severity === 'critical'
    ? 'Estimated 10,000–15,000 users directly impacted'
    : incident.severity === 'high'
    ? 'Estimated 2,000–5,000 users experiencing degraded service'
    : 'Limited user impact — non-critical path affected';

  return {
    summary: kb.summary,
    rootCause: kb.rootCause,
    impactedServices: services,
    affectedUsers,
    businessImpact: kb.businessImpact,
    timeline,
    suggestions,
    confidence,
    analysedAt: new Date().toISOString(),
  };
}

// ─── Fix Simulation ───────────────────────────────────────────────────────────

export async function simulateFix(fix: FixSuggestion): Promise<string[]> {
  const outputs: Record<string, string[]> = {
    restart: [
      'Sending SIGTERM to existing pods...',
      'Waiting for graceful shutdown (30s)...',
      'Pod termination confirmed ✓',
      'Pulling latest image: registry.prod/service:latest',
      'Starting new pod instance...',
      'Liveness probe: PASS ✓',
      'Readiness probe: PASS ✓',
      'Service endpoints registered ✓',
      'Rollout complete — 0 errors',
    ],
    config: [
      'Validating configuration changes...',
      'Applying environment variable updates...',
      'Notifying dependent services of config change...',
      'Triggering rolling restart with new config...',
      'Health checks passing on updated instances ✓',
      'Configuration applied successfully ✓',
    ],
    scale: [
      'Calculating optimal replica count...',
      'Requesting additional cluster resources...',
      'New pods scheduled on available nodes ✓',
      'Waiting for pods to reach Running state...',
      `Replicas: 1/4 ready`,
      `Replicas: 2/4 ready`,
      `Replicas: 3/4 ready`,
      `Replicas: 4/4 ready ✓`,
      'Load balancer updated — traffic distributing evenly ✓',
    ],
    database: [
      'Connecting to database instance...',
      'Connection established ✓',
      'Executing remediation query...',
      'Rows affected: OK',
      'Connection pool status: 23/100 active',
      'Idle connection cleanup: 77 connections released ✓',
      'Database health check: PASS ✓',
    ],
    network: [
      'Running connectivity diagnostics...',
      'DNS lookup: RESOLVED ✓',
      'TCP handshake: SUCCESS ✓',
      'Network policy check: OK ✓',
      'Load balancer health: HEALTHY ✓',
      'Service mesh connectivity restored ✓',
    ],
    rollback: [
      'Fetching previous deployment revision...',
      'Initiating rollback to revision #47...',
      'Previous image: registry.prod/service:v2.3.8',
      'Rolling back pods sequentially...',
      'Rollback complete — previous version running ✓',
      'Post-rollback health check: PASS ✓',
    ],
  };

  await new Promise(r => setTimeout(r, 500));
  return outputs[fix.category] ?? outputs.restart;
}
