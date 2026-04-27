# AUDIT.md — Freight Rate Analysis

> **Project:** Freight Rate Analysis
> **Date:** 2026-04-16
> **Auditor:** GitHub Copilot 🛡️ Auditor
> **Phase Audited:** Phase 1 — Mock data prototype (no live database)
> **Tests Pre-Audit:** 131 frontend (Vitest) + 115 backend (.NET xUnit) = **246 passing, 0 failing**
> **AI/GenAI Application:** No — OWASP LLM Top 10 not applicable

---

## Verdict

| | |
|---|---|
| **Overall Status** | ⛔ BLOCKED — Phase 2 gated on auth remediation |
| **Blocking Findings** | 3 High (F1, F2, F3) |
| **Non-Blocking Findings** | 5 Medium (F4–F8), 2 Low (F9–F10) |
| **Dependency Scan** | ✅ PASS — 0 Critical/High CVEs |
| **Static Analysis (Snyk)** | ⚠️ GAP — Snyk CLI unavailable; gap documented |

### Verdict Rationale

This is a **Phase 1 mock prototype** with no live database, no real API keys, and no production data.
Findings F1, F2, and F3 represent structural authentication and authorization gaps that are acceptable
only while the backend serves mock data. These **MUST be resolved before Phase 2** (live Fabric SQL
Database, real Entra ID tokens, production user data) can begin.

The current WIP push to dev is **conditionally acceptable** for continued Phase 1 development under
the following constraints:

1. The deployment target is a dev environment with no real user data
2. F1/F2/F3 must be tracked as must-fix items on the Phase 2 task list
3. Phase 2 development cannot begin until a clean re-audit confirms the auth layer is implemented
4. This AUDIT.md must be committed alongside the code so the security debt is formally tracked

---

## OWASP Top 10 Web Applications (2021)

| # | Category | Status | Severity | Findings |
|---|----------|--------|----------|----------|
| A01 | Broken Access Control | ❌ FINDING | **High** | F1, F2, F3 |
| A02 | Cryptographic Failures | ✅ Pass | — | None |
| A03 | Injection | ✅ Pass | — | None |
| A04 | Insecure Design | ⚠️ Finding | Low | F9 |
| A05 | Security Misconfiguration | ⚠️ Finding | Medium + Low | F4, F10 |
| A06 | Vulnerable & Outdated Components | ✅ Pass (gap noted) | — | None (Snyk CLI gap) |
| A07 | Identification & Authentication Failures | ❌ FINDING | **High** | F1, F2, F3 |
| A08 | Software & Data Integrity Failures | ⚠️ Finding | Medium | F7, F8 |
| A09 | Security Logging & Monitoring Failures | ⚠️ Finding | Medium × 2 | F5, F6 |
| A10 | Server-Side Request Forgery (SSRF) | ✅ Pass | — | None |

### Category Evidence

**A01 / A07 — Broken Access Control & Auth Failures (HIGH)**
No authentication or authorization middleware is wired in `Program.cs`. All backend routes — including all `/api/admin/*` endpoints — are anonymous. The `X-MS-CLIENT-PRINCIPAL-ID` header is consumed as an identity claim without any SWA middleware validation, making it trivially spoofable via direct HTTP requests. Findings F1, F2, and F3 are concrete, exploitable gaps that would allow any caller to read/write model settings, trigger model runs, download CSVs, and add/remove users in a Phase 2 deployment.

**A02 — Cryptographic Failures (PASS)**
No hardcoded secrets, API keys, or connection strings found in source. `appsettings.json` contains only structural placeholders. Key Vault integration is referenced in `PLAN.md`. `appsettings.Development.json` does not contain production secrets.

**A03 — Injection (PASS)**
All data access in Phase 1 is mock (in-memory). No raw SQL string construction or dynamic query building observed. When real DB access is added in Phase 2, parameterized queries and the ORM pattern specified in PLAN.md must be followed.

**A04 — Insecure Design (LOW)**
Security requirements are documented in `PLAN.md` SC1–SC15. Threat model present. Auth design follows `identity-auth/SKILL.md` patterns structurally, though not yet implemented. One low-severity design gap exists: the download token scheme uses a predictable format (F9).

**A05 — Security Misconfiguration (MEDIUM + LOW)**
Both `staticwebapp.config.json` files are missing the `globalHeaders` section entirely (F4, Medium). The backend `appsettings.json` uses `AllowedHosts: "*"` (F10, Low). No debug mode or stack trace disclosure observed.

**A06 — Vulnerable & Outdated Components (PASS with gap note)**
`npm audit` (371 packages): 0 Critical, 0 High, 0 Moderate, 0 Low.
`dotnet list package --vulnerable` (6 projects): 0 vulnerabilities.
Snyk static analysis could not run (CLI not installed) — this is a gap; see Snyk Results section.

**A08 — Software & Data Integrity Failures (MEDIUM)**
No Azure DevOps pipeline YAML committed to the repository (F7). PLAN.md SC14 requires pipeline-only deployments, but without a pipeline definition this control is unenforceable. Integration test suite has no 401/403 test coverage (F8), meaning auth bypass would not be detected by CI even after auth is implemented.

**A09 — Security Logging & Monitoring Failures (MEDIUM × 2)**
No audit trail logging for admin mutations (F5). No actor UPN, entity ID, or correlation ID recorded for any write operation. Log Analytics workspace retention is set to 30 days (F6), below the 90-day minimum security standard.

**A10 — SSRF (PASS)**
No unvalidated external URL parameters observed. All external service calls (Fabric REST API) target fixed, configuration-driven endpoints. No user-controlled URL inputs found.

---

## Snyk Scan Results

| Scan | Tool Used | Result |
|------|-----------|--------|
| Frontend dependency scan | `npm audit` (fallback) | ✅ 0 Critical, 0 High, 0 Moderate, 0 Low — 371 packages |
| Backend dependency scan | `dotnet list package --vulnerable` (fallback) | ✅ 0 vulnerabilities — 6 projects |
| Static analysis | Snyk CLI | ⚠️ SKIPPED — Snyk CLI not installed |

### Gap Note

The Snyk CLI (`snyk test` and `snyk code test`) was not available in this environment. Dependency
advisories were covered by platform-native fallbacks (`npm audit` and `dotnet list package --vulnerable`),
which have equivalent CVE coverage for their respective ecosystems.

Static code analysis (`snyk code test`) could not run. This represents a gap in the audit: injections,
hardcoded secrets, and insecure patterns that are not captured by OWASP manual review may go undetected.

**Required remediation for gap:** Install Snyk CLI (`npm install -g snyk`) and run `snyk code test`
on both `frontend/` and `backend/` before Phase 2 deployment. Add Snyk to the Azure DevOps pipeline
(F7 remediation) so it runs automatically on every push.

---

## Findings Log

| ID | Severity | Category | Description | File | Status |
|----|----------|----------|-------------|------|--------|
| F1 | **High** | A01 / A07 | `AddAuthentication()`, `AddAuthorization()`, `UseAuthentication()`, `UseAuthorization()` absent from `Program.cs`. All endpoints are anonymous. | `source/freight-rate-analysis/backend/src/FreightRateAnalysis.Api/Program.cs` | **Open — Must fix before Phase 2** |
| F2 | **High** | A01 / A07 | No `.RequireAuthorization()` on any `/api/admin/*` route. All 10+ admin endpoints (model settings, run trigger, schedule config, user CRUD, lumper CRUD, CSV download) lack auth enforcement. | `source/freight-rate-analysis/backend/src/FreightRateAnalysis.Api/Endpoints/AdminEndpoints.cs` | **Open — Must fix before Phase 2** |
| F3 | **High** | A01 / A07 | `X-MS-CLIENT-PRINCIPAL-ID` header consumed as identity without validation middleware. Spoofable via direct HTTP request. Hardcoded fallback `"user-001"` bypasses self-removal guard. | `source/freight-rate-analysis/backend/src/FreightRateAnalysis.Api/Endpoints/AdminEndpoints.cs` ~L162 | **Open — Must fix before Phase 2** |
| F4 | Medium | A05 | Both `staticwebapp.config.json` files missing `globalHeaders`. Required headers absent: CSP, X-Frame-Options, X-Content-Type-Options, HSTS, Referrer-Policy, Permissions-Policy. | `source/freight-rate-analysis/frontend/public/staticwebapp.config.json`, `source/freight-rate-analysis/frontend/staticwebapp.config.json` | Open — Fix in Phase 2 |
| F5 | Medium | A09 | No audit log entries for any admin mutations. Actor UPN, entity ID, and correlation ID not captured for model settings save, user add/remove, lumper add/remove, or model run trigger. | `source/freight-rate-analysis/backend/src/FreightRateAnalysis.Api/Endpoints/AdminEndpoints.cs` | Open — Fix in Phase 2 |
| F6 | Medium | A09 | Log Analytics workspace retention configured at 30 days. Minimum security standard is 90 days. | `source/freight-rate-analysis/infra/modules/monitoring.bicep` L32 | Open — Fix in Phase 2 |
| F7 | Medium | A08 | No Azure DevOps pipeline YAML in repository. PLAN.md SC14 requires pipeline-only deployments; the control is unenforceable without a pipeline definition. | Repo root (missing `azure-pipelines.yml`) | Open — Fix in Phase 2 |
| F8 | Medium | A08 | Integration test suite has zero 401/403 coverage. Auth bypass would not be detected by CI even after auth middleware is implemented. | `source/freight-rate-analysis/backend/tests/FreightRateAnalysis.IntegrationTests/AdminEndpointsTests.cs` | Open — Fix in Phase 2 |
| F9 | Low | A04 | Download token scheme uses predictable format `"token-{runId}"`. Token is not validated by the download endpoint — any caller who guesses the pattern can download any run's CSV. | `source/freight-rate-analysis/backend/src/FreightRateAnalysis.Api/Endpoints/AdminEndpoints.cs` ~L55 | Open — Fix in Phase 2 |
| F10 | Low | A05 | `AllowedHosts: "*"` in shared `appsettings.json`. Should be locked to known hostnames before production. | `source/freight-rate-analysis/backend/src/FreightRateAnalysis.Api/appsettings.json` L6 | Open — Fix in Phase 2 |

---

## Remediation Plan — Required Before Phase 2

The following items are **blocking** and must be implemented and re-audited before Phase 2 development begins.

### R1 — Implement Authentication Middleware (resolves F1, F3)

In `Program.cs`:

```csharp
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddMicrosoftIdentityWebApi(builder.Configuration.GetSection("AzureAd"));
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("RequireAdminRole", policy =>
        policy.RequireRole("FreightRateAnalysis.Admin"));
});

// In app pipeline (after UseRouting, before UseEndpoints):
app.UseAuthentication();
app.UseAuthorization();
```

Validate claims from the Entra ID token instead of trusting the `X-MS-CLIENT-PRINCIPAL-ID` header directly. The SWA Easy Auth middleware provides validated claims via the `/.auth/me` endpoint; the App Service must validate the token from `Authorization: Bearer` on all API calls.

### R2 — Apply `.RequireAuthorization()` to All Admin Endpoints (resolves F2)

Every `/api/admin/*` endpoint must call `.RequireAuthorization("RequireAdminRole")`. Non-admin read endpoints (rate lookup, customer data) must call `.RequireAuthorization()` at minimum (authenticated user). Review all endpoint registrations in `AdminEndpoints.cs` and `UserEndpoints.cs`.

### R3 — Replace Predictable Download Token (resolves F9, partially addresses F1)

Replace `"token-{runId}"` with a cryptographically random token (`Guid.NewGuid()` or `RandomNumberGenerator` derived bytes). Store the token server-side (in-memory for Phase 1, DB for Phase 2) with an expiry. Validate the token server-side on the download endpoint rather than accepting any value.

### R4 — Add Security Headers to `staticwebapp.config.json` (resolves F4)

Add the following to both `staticwebapp.config.json` files under a `globalHeaders` section:

```json
"globalHeaders": {
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://*.azure.com;",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
}
```

HSTS is enforced automatically by Azure SWA for custom domains; include `Strict-Transport-Security: max-age=31536000; includeSubDomains` for non-SWA deployments.

### R5 — Add Audit Logging for Admin Mutations (resolves F5)

For every admin write operation, log a structured audit entry containing: actor UPN (from validated token claim), operation type, entity ID affected, timestamp, and correlation ID. Use `ILogger` with structured logging. Example:

```csharp
logger.LogInformation("AUDIT {Operation} by {Actor} on {EntityId} at {Timestamp} [{CorrelationId}]",
    "ModelSettingsSave", user.Upn, settingId, DateTimeOffset.UtcNow, correlationId);
```

### R6 — Increase Log Analytics Retention to 90 Days (resolves F6)

In `monitoring.bicep`, update the `retentionInDays` property from `30` to `90` (minimum) or `365` (recommended for enterprise).

### R7 — Add Azure DevOps Pipeline YAML (resolves F7)

Commit an `azure-pipelines.yml` file to the repository root. The pipeline must include: build, test (unit + integration), Snyk dependency scan, Snyk code scan, and deploy gates. Manual deployments to dev must be disabled once the pipeline is active. Reference the `fabric-cicd-deploy` skill for pipeline structure guidance.

### R8 — Add 401/403 Integration Test Coverage (resolves F8)

Add test cases to `AdminEndpointsTests.cs` that verify:
- Unauthenticated requests to all `/api/admin/*` endpoints return `401 Unauthorized`
- Authenticated non-admin requests return `403 Forbidden`
- Authenticated admin requests succeed

These tests should use `WebApplicationFactory` with configurable auth mocking.

### R9 — Lock `AllowedHosts` (resolves F10)

Replace `AllowedHosts: "*"` in `appsettings.json` with the explicit production hostname. Use `appsettings.Development.json` to override to `localhost` for local dev only.

---

## Re-Audit Conditions

🛡️ Auditor must be re-invoked before Phase 2 begins. The re-audit will:

1. Verify R1–R3 are implemented (auth middleware, auth on all admin routes, secure download token)
2. Re-run `snyk test` and `snyk code test` (with Snyk CLI installed — install before re-audit)
3. Re-validate A01, A07 against the new auth implementation
4. Confirm F8 (401/403 tests) is resolved before the auth implementation is considered verifiable
5. Update this AUDIT.md with resolved status on each finding

Phase 2 development (live Fabric SQL Database, real Entra ID tokens, production user data) **cannot begin
until the re-audit clears F1, F2, and F3 as resolved.**

---

## Auditor Sign-Off

| | |
|---|---|
| **Auditor** | GitHub Copilot 🛡️ Auditor |
| **Audit Date** | 2026-04-16 |
| **OWASP Web Coverage** | 10/10 categories validated |
| **OWASP LLM Coverage** | N/A (not an AI/GenAI application) |
| **Dependency Scan** | ✅ 0 Critical, 0 High (npm audit + dotnet list package) |
| **Static Analysis** | ⚠️ Gap — Snyk CLI not available; manual review performed |
| **Blocking Findings** | 3 High (F1, F2, F3) |
| **Non-Blocking Findings** | 5 Medium (F4–F8), 2 Low (F9–F10) |
| **Phase 1 Push Verdict** | ✅ Conditionally acceptable — mock data only, no production exposure |
| **Phase 2 Gate** | ⛔ BLOCKED — re-audit required after R1–R3 remediation |

---

*This document is a living artifact. Update it each time findings are remediated and re-audited.*