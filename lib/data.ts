import type { Incident, DashboardMetrics, TrendPoint, RCAReport } from './types';

// ─── Realistic Mock Incidents ────────────────────────────────────────────────

export const MOCK_INCIDENTS: Incident[] = [
  // ── INC-001: Database Connection Pool Exhausted ──
  {
    id: 'INC-001',
    title: 'Database Connection Pool Exhausted — Production PostgreSQL',
    description: 'PostgreSQL connection pool has reached maximum capacity causing cascading API failures across all services.',
    severity: 'critical',
    status: 'investigating',
    service: 'postgres-primary',
    environment: 'production',
    assignee: 'ops-team',
    timestamp: new Date(Date.now() - 18 * 60000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 60000).toISOString(),
    tags: ['database', 'postgresql', 'connection-pool', 'p0'],
    logs: [
      { id: 'l1', timestamp: new Date(Date.now() - 20 * 60000).toISOString(), level: 'WARN',  service: 'api-gateway', message: 'DB query latency exceeding 2000ms threshold — pool_size=85/100', traceId: 'abc123' },
      { id: 'l2', timestamp: new Date(Date.now() - 19 * 60000).toISOString(), level: 'ERROR', service: 'user-service', message: 'Connection pool timeout after 5000ms — max_connections=100 reached', traceId: 'def456', metadata: { pool_used: 100, pool_max: 100 } },
      { id: 'l3', timestamp: new Date(Date.now() - 18 * 60000).toISOString(), level: 'FATAL', service: 'postgres-primary', message: 'FATAL: remaining connection slots are reserved for non-replication superuser connections', traceId: 'ghi789' },
      { id: 'l4', timestamp: new Date(Date.now() - 18 * 60000).toISOString(), level: 'ERROR', service: 'order-service', message: 'PoolError: acquire connection timeout — 47 requests queued', traceId: 'jkl012' },
      { id: 'l5', timestamp: new Date(Date.now() - 17 * 60000).toISOString(), level: 'ERROR', service: 'payment-service', message: 'Transaction rollback: connection unavailable — Order processing halted', traceId: 'mno345' },
      { id: 'l6', timestamp: new Date(Date.now() - 15 * 60000).toISOString(), level: 'ERROR', service: 'auth-service', message: 'Unable to authenticate — DB connection refused for session validation', traceId: 'pqr678' },
      { id: 'l7', timestamp: new Date(Date.now() - 12 * 60000).toISOString(), level: 'WARN',  service: 'api-gateway', message: 'Circuit breaker OPEN for downstream postgres-primary after 50 failures', traceId: 'stu901' },
      { id: 'l8', timestamp: new Date(Date.now() - 10 * 60000).toISOString(), level: 'INFO',  service: 'monitoring', message: 'Alert escalated to P0 — ops-team paged via PagerDuty', traceId: 'vwx234' },
    ],
  },

  // ── INC-002: Payment Service Cascade Failure ──
  {
    id: 'INC-002',
    title: 'Payment Processing Cascade Failure — Stripe Webhook Timeout',
    description: 'Stripe webhook events are timing out causing payment confirmations to fail and orders to remain in pending state.',
    severity: 'critical',
    status: 'active',
    service: 'payment-service',
    environment: 'production',
    assignee: 'backend-team',
    timestamp: new Date(Date.now() - 45 * 60000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60000).toISOString(),
    tags: ['payment', 'stripe', 'webhook', 'timeout', 'p0'],
    logs: [
      { id: 'l1', timestamp: new Date(Date.now() - 47 * 60000).toISOString(), level: 'WARN',  service: 'payment-service', message: 'Stripe webhook response time 4200ms — threshold 3000ms', traceId: 'pay001' },
      { id: 'l2', timestamp: new Date(Date.now() - 46 * 60000).toISOString(), level: 'ERROR', service: 'payment-service', message: 'Stripe webhook timeout after 5000ms — event: payment_intent.succeeded id=pi_3Qk1234', traceId: 'pay002' },
      { id: 'l3', timestamp: new Date(Date.now() - 45 * 60000).toISOString(), level: 'ERROR', service: 'payment-service', message: 'StripeSignatureVerificationError: No signatures found matching the expected signature — webhook secret mismatch', traceId: 'pay003' },
      { id: 'l4', timestamp: new Date(Date.now() - 44 * 60000).toISOString(), level: 'ERROR', service: 'order-service', message: 'Order status update failed — payment confirmation not received for 234 orders', traceId: 'pay004', metadata: { affected_orders: 234 } },
      { id: 'l5', timestamp: new Date(Date.now() - 40 * 60000).toISOString(), level: 'FATAL', service: 'payment-service', message: 'Payment processor queue backed up — 1,847 events pending retry', traceId: 'pay005', metadata: { queue_depth: 1847 } },
      { id: 'l6', timestamp: new Date(Date.now() - 35 * 60000).toISOString(), level: 'ERROR', service: 'notification-service', message: 'Failed to dispatch payment confirmation emails — upstream dependency unavailable', traceId: 'pay006' },
      { id: 'l7', timestamp: new Date(Date.now() - 30 * 60000).toISOString(), level: 'WARN',  service: 'payment-service', message: 'Retry attempt 3/5 for batch pi_3Qk1234 — exponential backoff 16s', traceId: 'pay007' },
    ],
  },

  // ── INC-003: Auth Service JWT Key Rotation Failure ──
  {
    id: 'INC-003',
    title: 'Authentication Blackout — JWT Signing Key Expired',
    description: 'JWT signing key has expired causing all token validation to fail. Users are being logged out system-wide.',
    severity: 'critical',
    status: 'mitigated',
    service: 'auth-service',
    environment: 'production',
    assignee: 'security-team',
    timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 25 * 60000).toISOString(),
    resolvedAt: new Date(Date.now() - 20 * 60000).toISOString(),
    tags: ['auth', 'jwt', 'security', 'key-rotation', 'p0'],
    mttr: 95,
    logs: [
      { id: 'l1', timestamp: new Date(Date.now() - 125 * 60000).toISOString(), level: 'WARN',  service: 'auth-service', message: 'JWT signing key expires in 24 hours — auto-rotation failed, manual intervention required', traceId: 'auth001' },
      { id: 'l2', timestamp: new Date(Date.now() - 120 * 60000).toISOString(), level: 'ERROR', service: 'auth-service', message: 'TokenExpiredError: jwt expired at 2026-04-05T09:00:00.000Z — key_id=rsa-2024-01', traceId: 'auth002' },
      { id: 'l3', timestamp: new Date(Date.now() - 119 * 60000).toISOString(), level: 'FATAL', service: 'auth-service', message: 'CRITICAL: All 14,523 active sessions invalidated — signing key null', traceId: 'auth003', metadata: { sessions_affected: 14523 } },
      { id: 'l4', timestamp: new Date(Date.now() - 118 * 60000).toISOString(), level: 'ERROR', service: 'api-gateway', message: '401 Unauthorized — JWT signature verification failed for all routes', traceId: 'auth004' },
      { id: 'l5', timestamp: new Date(Date.now() - 115 * 60000).toISOString(), level: 'ERROR', service: 'user-service', message: 'Cannot verify user identity — auth-service circuit breaker OPEN', traceId: 'auth005' },
      { id: 'l6', timestamp: new Date(Date.now() - 45 * 60000).toISOString(), level: 'INFO',  service: 'auth-service', message: 'New JWT signing key rsa-2026-04 deployed — starting key rollout', traceId: 'auth006' },
      { id: 'l7', timestamp: new Date(Date.now() - 30 * 60000).toISOString(), level: 'INFO',  service: 'auth-service', message: 'Key rotation complete — token validation restored for all services', traceId: 'auth007' },
      { id: 'l8', timestamp: new Date(Date.now() - 25 * 60000).toISOString(), level: 'INFO',  service: 'monitoring', message: 'Incident mitigated — auth-service healthy, 95% sessions re-established', traceId: 'auth008' },
    ],
    analysis: {
      summary: 'JWT signing key rsa-2024-01 expired at 09:00 UTC causing complete authentication blackout. Auto-rotation cron job failed silently 24h prior due to misconfigured IAM permissions on the key management service.',
      rootCause: 'The automated key rotation Lambda function (key-rotator-prod) lacked the necessary kms:CreateKey IAM permission added during a recent security audit. The rotation silently failed, and the monitoring alert threshold was set too high (>48h expiry) to catch the issue in time.',
      impactedServices: ['auth-service', 'api-gateway', 'user-service', 'admin-panel', 'mobile-api'],
      affectedUsers: '14,523 active sessions invalidated — estimated 8,200 unique users affected',
      businessImpact: 'Complete user authentication failure for ~95 minutes. Estimated revenue impact: $47,000. User trust score degraded.',
      timeline: [
        { timestamp: new Date(Date.now() - 130 * 60000).toISOString(), event: 'Key rotation Lambda execution failed silently — IAM permission denied', type: 'trigger' },
        { timestamp: new Date(Date.now() - 125 * 60000).toISOString(), event: 'Warning alert triggered: key expires in 24h — no auto-rotation', type: 'escalation' },
        { timestamp: new Date(Date.now() - 120 * 60000).toISOString(), event: 'JWT signing key expired — all session validations failing', type: 'trigger' },
        { timestamp: new Date(Date.now() - 118 * 60000).toISOString(), event: 'P0 incident declared — security-team paged', type: 'escalation' },
        { timestamp: new Date(Date.now() - 80 * 60000).toISOString(), event: 'Root cause identified: IAM permission missing on key-rotator-prod', type: 'investigation' },
        { timestamp: new Date(Date.now() - 45 * 60000).toISOString(), event: 'New signing key rsa-2026-04 manually provisioned and deployed', type: 'mitigation' },
        { timestamp: new Date(Date.now() - 25 * 60000).toISOString(), event: 'Authentication fully restored — incident mitigated', type: 'resolution' },
      ],
      suggestions: [
        { id: 'fix-1', action: 'Rotate JWT Signing Key', command: 'aws kms create-key --description "jwt-signing-2026-04" && kubectl rollout restart deployment/auth-service', description: 'Provision new RSA key and redeploy auth service', risk: 'medium', estimatedTime: '8 min', category: 'config' },
        { id: 'fix-2', action: 'Fix IAM Permissions', command: 'aws iam attach-role-policy --role-name key-rotator-prod --policy-arn arn:aws:iam::aws:policy/AWSKeyManagementServicePowerUser', description: 'Grant KMS CreateKey permission to rotation Lambda', risk: 'low', estimatedTime: '3 min', category: 'config' },
        { id: 'fix-3', action: 'Restore Active Sessions', command: 'redis-cli FLUSHDB && kubectl rollout restart deployment/session-service', description: 'Clear session cache and force re-authentication gracefully', risk: 'low', estimatedTime: '5 min', category: 'restart' },
      ],
      confidence: 97,
      analysedAt: new Date(Date.now() - 80 * 60000).toISOString(),
    },
  },

  // ── INC-004: Memory Leak in Data Pipeline ──
  {
    id: 'INC-004',
    title: 'Memory Leak — Data Pipeline Worker OOM Crash',
    description: 'Node.js data pipeline workers are crashing with Out-of-Memory errors due to unclosed stream buffers in the ETL processor.',
    severity: 'high',
    status: 'investigating',
    service: 'data-pipeline',
    environment: 'production',
    assignee: 'data-team',
    timestamp: new Date(Date.now() - 35 * 60000).toISOString(),
    updatedAt: new Date(Date.now() - 8 * 60000).toISOString(),
    tags: ['nodejs', 'memory-leak', 'oom', 'etl', 'pipeline'],
    logs: [
      { id: 'l1', timestamp: new Date(Date.now() - 38 * 60000).toISOString(), level: 'WARN',  service: 'data-pipeline', message: 'Heap usage at 78% (1.56GB/2GB) — streams not being collected', traceId: 'dp001', metadata: { heap_used_mb: 1587, heap_total_mb: 2048 } },
      { id: 'l2', timestamp: new Date(Date.now() - 36 * 60000).toISOString(), level: 'WARN',  service: 'data-pipeline', message: 'GC pressure detected — major GC cycles: 847 in last 60s', traceId: 'dp002' },
      { id: 'l3', timestamp: new Date(Date.now() - 35 * 60000).toISOString(), level: 'ERROR', service: 'data-pipeline', message: 'FATAL ERROR: CALL_AND_RETRY_LAST Allocation failed - JavaScript heap out of memory', traceId: 'dp003', metadata: { heap_used_mb: 2048, heap_total_mb: 2048 } },
      { id: 'l4', timestamp: new Date(Date.now() - 35 * 60000).toISOString(), level: 'FATAL', service: 'data-pipeline', message: 'Worker process pid=14823 killed — OOM. Readable streams not properly closed in CSV processor', traceId: 'dp004' },
      { id: 'l5', timestamp: new Date(Date.now() - 33 * 60000).toISOString(), level: 'ERROR', service: 'data-pipeline', message: '3 pipeline workers restarting — 2,340 records queued for processing', traceId: 'dp005', metadata: { queued_records: 2340 } },
      { id: 'l6', timestamp: new Date(Date.now() - 20 * 60000).toISOString(), level: 'ERROR', service: 'data-pipeline', message: 'Worker restart loop detected — pod aegis-pipeline-worker-7d9f crashed 4 times in 15min', traceId: 'dp006' },
      { id: 'l7', timestamp: new Date(Date.now() - 10 * 60000).toISOString(), level: 'WARN',  service: 'data-pipeline', message: 'CrashLoopBackOff: Kubernetes throttling restart attempts — pipeline halted', traceId: 'dp007' },
    ],
  },

  // ── INC-005: CDN / Redis Cache Miss Storm ──
  {
    id: 'INC-005',
    title: 'Cache Miss Storm — Redis Cluster Failover Triggered',
    description: 'Redis primary node failure caused a cache miss storm overwhelming the database tier with 40x normal query load.',
    severity: 'high',
    status: 'resolved',
    service: 'cache-layer',
    environment: 'production',
    assignee: 'infra-team',
    timestamp: new Date(Date.now() - 4 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 3600000).toISOString(),
    resolvedAt: new Date(Date.now() - 3 * 3600000).toISOString(),
    tags: ['redis', 'cache', 'failover', 'database', 'performance'],
    mttr: 62,
    logs: [
      { id: 'l1', timestamp: new Date(Date.now() - 245 * 60000).toISOString(), level: 'WARN',  service: 'redis-primary', message: 'Memory usage 94% (7.5GB/8GB) — eviction policy allkeys-lru triggered', traceId: 'redis001' },
      { id: 'l2', timestamp: new Date(Date.now() - 242 * 60000).toISOString(), level: 'ERROR', service: 'redis-primary', message: 'Redis primary connection lost — attempting failover to replica-01', traceId: 'redis002' },
      { id: 'l3', timestamp: new Date(Date.now() - 241 * 60000).toISOString(), level: 'FATAL', service: 'redis-cluster', message: 'Failover initiated — replica-01 promoted, replication lag 8.3s', traceId: 'redis003', metadata: { replication_lag_ms: 8300 } },
      { id: 'l4', timestamp: new Date(Date.now() - 240 * 60000).toISOString(), level: 'ERROR', service: 'api-gateway', message: 'Cache miss rate 100% — all requests hitting database directly', traceId: 'redis004', metadata: { cache_hit_rate: 0, db_qps: 18400 } },
      { id: 'l5', timestamp: new Date(Date.now() - 238 * 60000).toISOString(), level: 'ERROR', service: 'postgres-primary', message: 'Connection saturation — DB handling 18,400 QPS (normal: 450 QPS)', traceId: 'redis005' },
      { id: 'l6', timestamp: new Date(Date.now() - 200 * 60000).toISOString(), level: 'INFO',  service: 'redis-cluster', message: 'Failover complete — replica-01 now primary, warming cache', traceId: 'redis006' },
      { id: 'l7', timestamp: new Date(Date.now() - 185 * 60000).toISOString(), level: 'INFO',  service: 'api-gateway', message: 'Cache hit rate recovering — 67% hit rate, DB load normalizing', traceId: 'redis007' },
      { id: 'l8', timestamp: new Date(Date.now() - 182 * 60000).toISOString(), level: 'INFO',  service: 'monitoring', message: 'Incident resolved — cache fully warmed, all services nominal', traceId: 'redis008' },
    ],
  },

  // ── INC-006: Kubernetes Node Memory Pressure ──
  {
    id: 'INC-006',
    title: 'K8s Node Memory Pressure — Pod Evictions Cascading',
    description: 'Multiple Kubernetes nodes reaching memory pressure threshold causing pod evictions and service degradation.',
    severity: 'medium',
    status: 'active',
    service: 'kubernetes-cluster',
    environment: 'production',
    assignee: 'devops-team',
    timestamp: new Date(Date.now() - 12 * 60000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 60000).toISOString(),
    tags: ['kubernetes', 'memory', 'eviction', 'nodes', 'infra'],
    logs: [
      { id: 'l1', timestamp: new Date(Date.now() - 14 * 60000).toISOString(), level: 'WARN',  service: 'kubelet', message: 'Node k8s-worker-03 hit memory pressure — available: 512Mi/64Gi', traceId: 'k8s001' },
      { id: 'l2', timestamp: new Date(Date.now() - 13 * 60000).toISOString(), level: 'ERROR', service: 'kubelet', message: 'Evicting pod analytics-worker-5c9d7b-xkp2z from node k8s-worker-03 — memory pressure', traceId: 'k8s002' },
      { id: 'l3', timestamp: new Date(Date.now() - 12 * 60000).toISOString(), level: 'WARN',  service: 'kubelet', message: 'Node k8s-worker-04 entering memory pressure — 4 pods at risk', traceId: 'k8s003' },
      { id: 'l4', timestamp: new Date(Date.now() - 10 * 60000).toISOString(), level: 'ERROR', service: 'kube-scheduler', message: 'Failed to schedule 7 pods — insufficient memory on available nodes', traceId: 'k8s004' },
      { id: 'l5', timestamp: new Date(Date.now() - 8 * 60000).toISOString(), level: 'WARN',  service: 'analytics-service', message: 'Pod restarts detected — service degraded, processing at 30% capacity', traceId: 'k8s005' },
    ],
  },
];

// ─── Dashboard Metrics ────────────────────────────────────────────────────────

const generateTrend = (): TrendPoint[] => {
  const points: TrendPoint[] = [];
  for (let i = 23; i >= 0; i--) {
    const h = new Date(Date.now() - i * 3600000);
    const label = h.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    points.push({
      time: label,
      critical: Math.max(0, Math.floor(Math.random() * 3) + (i < 3 ? 2 : 0)),
      high: Math.max(0, Math.floor(Math.random() * 4) + (i < 5 ? 1 : 0)),
      medium: Math.max(0, Math.floor(Math.random() * 5)),
      low: Math.max(0, Math.floor(Math.random() * 6)),
    });
  }
  return points;
};

export const DASHBOARD_METRICS: DashboardMetrics = {
  activeIncidents: 4,
  criticalCount: 2,
  resolvedToday: 8,
  avgMTTR: 34,
  aiAnalysesRun: 127,
  autoResolved: 3,
  incidentTrend: generateTrend(),
  severityDistribution: [
    { name: 'Critical', value: 2, color: '#ef4444' },
    { name: 'High',     value: 2, color: '#f97316' },
    { name: 'Medium',   value: 1, color: '#f59e0b' },
    { name: 'Low',      value: 3, color: '#60a5fa' },
  ],
  serviceHealth: [
    { service: 'api-gateway',      status: 'degraded', uptime: 97.2, incidents: 3 },
    { service: 'auth-service',     status: 'degraded', uptime: 98.8, incidents: 1 },
    { service: 'payment-service',  status: 'down',     uptime: 89.1, incidents: 2 },
    { service: 'postgres-primary', status: 'down',     uptime: 91.4, incidents: 1 },
    { service: 'data-pipeline',    status: 'degraded', uptime: 94.3, incidents: 1 },
    { service: 'user-service',     status: 'healthy',  uptime: 99.9, incidents: 0 },
    { service: 'cache-layer',      status: 'healthy',  uptime: 99.1, incidents: 0 },
    { service: 'notification-svc', status: 'healthy',  uptime: 99.7, incidents: 0 },
  ],
};

// ─── Live Log Stream (simulated) ─────────────────────────────────────────────

export const LIVE_LOG_TEMPLATES = [
  { level: 'ERROR' as const, service: 'api-gateway',     messages: ['POST /api/orders 503 Service Unavailable — upstream timeout', '502 Bad Gateway — postgres-primary unhealthy', 'Circuit breaker OPEN for payment-service'] },
  { level: 'WARN'  as const, service: 'user-service',    messages: ['DB query latency 1843ms — exceeds 500ms SLA', 'Connection pool 87% utilized', 'Cache miss rate elevated: 34%'] },
  { level: 'INFO'  as const, service: 'monitoring',      messages: ['Health check: auth-service [OK]', 'Prometheus scrape complete — 847 metrics collected', 'Alert rule evaluated: no new conditions'] },
  { level: 'ERROR' as const, service: 'payment-service', messages: ['Stripe webhook validation failed — signature mismatch', 'Payment intent confirmation timeout', 'Queue depth: 2,341 events pending'] },
  { level: 'WARN'  as const, service: 'data-pipeline',   messages: ['Worker heap at 91% — GC pressure', 'Process restart #5 — CrashLoopBackOff', 'ETL batch delayed: 3,400 records queued'] },
  { level: 'INFO'  as const, service: 'kubernetes',      messages: ['Pod replica scaled to 4/4', 'Rolling update: aegis-api v2.4.1 → v2.4.2', 'Liveness probe passing for all nodes'] },
  { level: 'DEBUG' as const, service: 'auth-service',    messages: ['Token validated for user_id=u_9k3m2', 'Session refreshed — TTL extended 24h', 'RBAC check passed: role=admin'] },
  { level: 'FATAL' as const, service: 'postgres-primary',messages: ['Connection pool exhausted — max_connections=100 reached', 'Autovacuum worker blocked — table bloat critical', 'WAL archiver stalled — disk pressure'] },
];

// ─── RCA Reports ─────────────────────────────────────────────────────────────

export const MOCK_REPORTS: RCAReport[] = [
  {
    id: 'RCA-001',
    incidentId: 'INC-003',
    incidentTitle: 'Authentication Blackout — JWT Signing Key Expired',
    severity: 'critical',
    service: 'auth-service',
    generatedAt: new Date(Date.now() - 20 * 60000).toISOString(),
    summary: 'A complete authentication service outage lasting 95 minutes was caused by the expiration of the JWT signing key rsa-2024-01. The automated rotation mechanism failed silently 24 hours prior due to insufficient IAM permissions.',
    rootCause: 'The key-rotator-prod Lambda function lacked the kms:CreateKey permission added during a security audit. This caused the rotation to fail without generating alerts, allowing the key to expire at 09:00 UTC.',
    timeline: MOCK_INCIDENTS[2].analysis!.timeline,
    impactAssessment: '14,523 active sessions invalidated. ~8,200 unique users unable to authenticate for 95 minutes. Estimated revenue impact: $47,000.',
    fixApplied: 'Manual provisioning of new JWT signing key rsa-2026-04 via AWS KMS. IAM permission kms:CreateKey added to key-rotator-prod role. Auth service redeployed.',
    preventionRecommendations: [
      'Implement multi-level key expiry alerts (72h, 48h, 24h, 6h before expiration)',
      'Test key rotation in staging environment monthly',
      'Add explicit error handling and dead-letter queue for key-rotator-prod Lambda',
      'Set up canary monitoring for auth service token validation success rate',
      'Implement key rotation runbook in ops documentation',
    ],
    duration: '95 minutes',
  },
  {
    id: 'RCA-002',
    incidentId: 'INC-005',
    incidentTitle: 'Cache Miss Storm — Redis Cluster Failover',
    severity: 'high',
    service: 'cache-layer',
    generatedAt: new Date(Date.now() - 3 * 3600000).toISOString(),
    summary: 'Redis primary node failure during peak traffic caused a 62-minute degradation affecting database load. The cache miss storm generated 40x normal database query volume.',
    rootCause: 'Redis primary exhausted memory (94% usage) triggering aggressive LRU eviction. Under eviction load, the primary became unresponsive causing the cluster to initiate failover with an 8.3-second replication lag.',
    timeline: [],
    impactAssessment: 'API response times degraded 400% for 62 minutes. Database QPS peaked at 18,400 (normal: 450). No data loss. ~15,000 users experienced slow responses.',
    fixApplied: 'Redis replica-01 promoted to primary. Cache warm-up procedure executed. Memory limits increased. New primary sized at 12GB.',
    preventionRecommendations: [
      'Increase Redis memory to 12GB with 20% headroom buffer',
      'Implement cache pre-warming scripts for failover scenarios',
      'Add memory usage alerts at 70%, 85%, and 95% thresholds',
      'Configure Redis replication lag alerting > 1 second',
      'Implement read-through caching fallback in application layer',
    ],
    duration: '62 minutes',
  },
];
