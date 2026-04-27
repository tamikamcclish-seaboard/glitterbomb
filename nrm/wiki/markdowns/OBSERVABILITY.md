# Observability & Monitoring Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This document defines standards for application observability — health checks, monitoring, alerting, performance tracking, and incident response. While [CODING-STANDARDS.md](CODING-STANDARDS.md) covers logging format and levels, this document covers how applications expose their health, how teams detect and respond to issues, and what instrumentation is expected in every application.

### Agent Usage Note

Agents generating APIs or services must include health check endpoints and structured logging with correlation IDs. When scaffolding a new project, agents must include the health check setup described in this document. Agents must not suppress or remove observability instrumentation.

---

## 1. Health Check Endpoints

Every deployed application must expose health check endpoints for infrastructure monitoring.

### Required Endpoints

| Endpoint | Purpose | Response |
|----------|---------|----------|
| `GET /health` | Basic liveness — is the process running? | `200 OK` with `{ "status": "healthy" }` |
| `GET /health/ready` | Readiness — can this instance serve traffic? | `200` if all dependencies are reachable; `503` otherwise |
| `GET /health/details` | Detailed dependency status (internal use only) | JSON with each dependency's status |

### Liveness vs. Readiness

| Check | What It Validates | Fails When |
|-------|-------------------|------------|
| **Liveness** (`/health`) | Process is running and responsive | App is crashed or hung — restart needed |
| **Readiness** (`/health/ready`) | App can serve requests (DB connected, cache available) | Dependency is down — stop sending traffic until ready |

### Node.js / Express Example

```typescript
// routes/health.ts
import { Router, Request, Response } from 'express';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

router.get('/health/ready', async (_req: Request, res: Response) => {
  const checks = {
    database: await checkDatabase(),
    cache: await checkCache(),
  };

  const allHealthy = Object.values(checks).every(c => c.status === 'up');

  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? 'ready' : 'degraded',
    checks,
    timestamp: new Date().toISOString(),
  });
});

async function checkDatabase(): Promise<{ status: string }> {
  try {
    await db.query('SELECT 1');
    return { status: 'up' };
  } catch {
    return { status: 'down' };
  }
}
```

### .NET Example

```csharp
// Program.cs
builder.Services.AddHealthChecks()
    .AddSqlServer(builder.Configuration.GetConnectionString("Default")!)
    .AddCheck("cache", () => HealthCheckResult.Healthy());

app.MapHealthChecks("/health", new HealthCheckOptions
{
    Predicate = _ => false, // Liveness only — no dependency checks
    ResponseWriter = async (context, _) =>
    {
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsync("{\"status\":\"healthy\"}");
    }
});

app.MapHealthChecks("/health/ready", new HealthCheckOptions
{
    ResponseWriter = UIResponseWriter.WriteHealthCheckUIResponse
});
```

### Rules

- `/health` must respond in < 100ms — no dependency checks.
- `/health/ready` may call dependencies but must timeout at 5 seconds.
- `/health/details` must **not** be exposed externally — internal network only.
- Health endpoints do not require authentication.
- Never include secrets, connection strings, or PII in health check responses.

---

## 2. Structured Logging

Building on [CODING-STANDARDS.md](CODING-STANDARDS.md) §2, all applications must use structured (JSON) logging in deployed environments.

### Required Fields

Every log entry must include:

| Field | Description | Example |
|-------|-------------|---------|
| `timestamp` | UTC ISO 8601 | `2026-02-13T14:30:00.000Z` |
| `level` | Log level | `INFO`, `ERROR` |
| `message` | Human-readable description | `Order processed successfully` |
| `correlationId` | Request trace ID (matches API `traceId`) | `abc-123-def-456` |
| `service` | Application name | `feed-order-api` |
| `environment` | Current environment | `DEV`, `TST`, `PRD` |
| `userId` | Authenticated user (if available) | `ryan.mitchell` |

### Optional Enrichment

| Field | When to Include |
|-------|----------------|
| `httpMethod` | API requests |
| `httpPath` | API requests |
| `httpStatus` | API responses |
| `durationMs` | Performance-sensitive operations |
| `errorCode` | Error responses (from [API.md](API.md) §10 error catalog) |
| `stackTrace` | ERROR and FATAL only (never in responses, only in logs) |

### Correlation ID Pattern

Every inbound request gets a correlation ID. Pass it through all service calls and include it in every log entry for that request.

```typescript
// Middleware: attach correlationId to every request
import { v4 as uuidv4 } from 'uuid';

app.use((req, _res, next) => {
  req.correlationId = req.headers['x-correlation-id'] as string || uuidv4();
  next();
});
```

### Rules

- **Structured JSON** in deployed environments; human-readable format in local dev.
- **Correlation ID** must be propagated through all downstream service calls via `x-correlation-id` header.
- The `traceId` returned in API error responses (see [API.md](API.md) §10) must match the `correlationId` in logs.
- Follow PII rules from [SECURITY.md](SECURITY.md) §7 — never log Restricted or PII fields.

---

## 3. Application Performance Monitoring (APM)

### What to Instrument

| Category | Metrics | Why |
|----------|---------|-----|
| **Request throughput** | Requests/second per endpoint | Identify hot paths and traffic patterns |
| **Response latency** | p50, p95, p99 response times | Detect slowdowns before users notice |
| **Error rate** | Errors/minute by status code | Catch spikes in failures |
| **Database query time** | Average and p95 query duration | Identify slow queries |
| **External call latency** | Response time from M3, AS400, OpenText, etc. | Pinpoint upstream bottlenecks |
| **Resource utilization** | CPU, memory, disk, connection pool usage | Capacity planning and leak detection |

### Response Time Targets

| Operation | Target | Alert Threshold |
|-----------|--------|----------------|
| Health check (`/health`) | < 100ms | > 500ms |
| Standard API request | < 500ms | > 2s |
| Complex query / report | < 3s | > 10s |
| Batch job step | Varies by volume | > 2x historical average |

### Rules

- All production applications must have APM instrumentation.
- Include request duration logging in middleware (see structured logging above).
- Monitor connection pool exhaustion for database and HTTP client pools.
- Track external dependency health separately from application health.

---

## 4. Alerting Standards

### Alert Severity Levels

| Severity | Definition | Response Time | Notification |
|----------|-----------|---------------|-------------|
| **P1 — Critical** | Service is down or data integrity at risk | Immediate (< 15 min) | Page on-call; notify management |
| **P2 — High** | Major feature degraded; workaround exists | < 1 hour | Notify team channel |
| **P3 — Medium** | Minor feature impacted; low user impact | < 4 hours | Team channel notification |
| **P4 — Low** | Cosmetic or informational | Next business day | Logged for review |

### Standard Alert Conditions

| Condition | Severity | Example |
|-----------|----------|---------|
| Health check failing | P1 | `/health/ready` returns 503 for > 2 minutes |
| Error rate spike | P1/P2 | 5xx errors exceed 5% of traffic for 5 minutes |
| Response latency | P2 | p95 latency > 2x baseline for 10 minutes |
| Disk / memory threshold | P2 | > 90% utilization |
| Certificate expiry | P3 | TLS cert expires within 30 days |
| Dependency degraded | P2/P3 | External service (M3, AS400) response time > 3x normal |
| Security scan finding | P2 | Critical vulnerability detected in dependency scan |
| Batch job failure | P2/P3 | Scheduled job fails or exceeds time limit |

### Rules

- Alerts must be **actionable** — every alert should have a clear response procedure.
- Avoid alert fatigue — tune thresholds based on actual baselines, not arbitrary values.
- P1 and P2 alerts must have a **runbook** — a documented set of diagnostic and remediation steps.
- Alert channels must be configured per team — no global blast for team-specific services.

---

## 5. Incident Response

### Incident Workflow

```
Detection → Triage → Investigate → Mitigate → Resolve → Post-Mortem
```

| Phase | Actions |
|-------|---------|
| **Detection** | Alert fires or user reports issue |
| **Triage** | Assign severity (P1–P4); identify owner; notify stakeholders |
| **Investigate** | Check health endpoints, logs (using correlationId), APM dashboards, recent deployments |
| **Mitigate** | Apply immediate fix (rollback, feature flag toggle, config change, restart) |
| **Resolve** | Deploy permanent fix through normal SDLC; verify with monitoring |
| **Post-Mortem** | Document root cause, timeline, lessons learned; update runbooks |

### Post-Mortem Template

For P1 and P2 incidents, complete a post-mortem:

| Section | Content |
|---------|---------|
| **Summary** | One-sentence description of the incident |
| **Timeline** | Chronological list of events (detection → resolution) with timestamps |
| **Root Cause** | What broke and why |
| **Impact** | Users affected, duration, data impact |
| **What Went Well** | Detection speed, response actions that worked |
| **What Needs Improvement** | Gaps in monitoring, documentation, or process |
| **Action Items** | Specific follow-ups with owners and due dates |

---

## 6. Dashboard Standards

### Required Dashboards

Every production application should have a dashboard showing:

| Panel | Content |
|-------|---------|
| **Service Health** | Current status of `/health` and `/health/ready` |
| **Request Volume** | Requests/second over time |
| **Latency** | p50, p95, p99 response times |
| **Error Rate** | 4xx and 5xx rates over time |
| **Dependencies** | Status and latency of each external dependency |
| **Resource Usage** | CPU, memory, connection pools |

### Rules

- Dashboards must be accessible to the entire engineering team.
- Include a link to the dashboard in the project's README (see [DOCUMENTATION.md](DOCUMENTATION.md) for README standards) under the **Startup** section.
- Update dashboards when new endpoints or dependencies are added.

---

## 7. SLA / SLO Definitions

### Terminology

| Term | Definition |
|------|-----------|
| **SLA** (Service Level Agreement) | Contractual commitment to users/stakeholders (e.g., "99.9% uptime") |
| **SLO** (Service Level Objective) | Internal target that's stricter than the SLA (e.g., "99.95% uptime") |
| **SLI** (Service Level Indicator) | The metric that measures the SLO (e.g., "% of requests returning 2xx within 500ms") |
| **Error Budget** | Allowed downtime/errors before the SLO is breached |

### Default SLOs

Unless a project defines stricter targets:

| SLI | SLO Target |
|-----|-----------|
| Availability (2xx + 3xx responses) | ≥ 99.5% |
| Latency (p95) | ≤ 1 second |
| Error rate (5xx) | ≤ 0.5% of requests |

### Rules

- SLOs must be defined for all production-facing applications.
- Track SLOs on the application dashboard.
- When error budget is exhausted, prioritize reliability work over new features.
- Review SLOs quarterly and adjust based on actual performance data.

---

## 8. Polaris Monitoring

Applications and pipelines hosted on the Polaris platform have access to the platform's built-in monitoring, alerting, and health-tracking capabilities. The observability principles in this document still apply:

| Concern | Guidance |
|---------|----------|
| **Pipeline health** | Monitor Polaris pipeline execution status (success, failure, duration). Failed pipelines should trigger alerts following the severity matrix in §4. |
| **Data quality** | Configure Polaris data health checks to detect schema drift, null spikes, row count anomalies, and stale data. These complement the EDW testing standards in [EDW.md](EDW.md) §9. |
| **Application monitoring** | Polaris-native applications should expose status through the platform's built-in monitoring. For hybrid solutions where custom APIs wrap Polaris data, the custom API must implement `/health` endpoints per §1. |
| **Alerting** | Polaris alerts should route to the same team channels and follow the same severity/response time matrix as traditional alerts (§4). |
| **Dashboards** | Polaris operational dashboards serving production users should be listed in the application's README and linked from the project's observability dashboard. |
| **Incident response** | Polaris-related incidents follow the same incident workflow (§5) — detection, triage, investigation, mitigation, resolution, post-mortem. |

---

## Quick Reference

| Question | Answer |
|----------|--------|
| Must every app have `/health`? | Yes — liveness and readiness endpoints required |
| What logging format in production? | Structured JSON with correlationId |
| What's a P1 incident? | Service down or data integrity at risk — respond in < 15 min |
| Do I need a dashboard? | Yes for all production applications |
| What's the default availability SLO? | ≥ 99.5% |
| Who owns the post-mortem? | The team that owns the service |
| Can agents remove health checks? | No — observability instrumentation is mandatory |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — new document for agentic pipeline |
| 2026-02-17 | Ryan Mitchell | Added §8 Polaris Monitoring |
