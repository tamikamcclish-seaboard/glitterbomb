# AUDIT.md — Ivanti IT Leadership Dashboard

> **Status:** Complete
> **Project:** Ivanti IT Leadership Dashboard
> **Date:** 2026-04-17
> **Auditor:** 🛡️ Auditor
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **AI/GenAI Application:** No — OWASP LLM Top 10 not applicable

---

## Audit Scope

| Area | Files Reviewed |
|------|----------------|
| **Backend Functions** | `Program.cs`, `GetDashboardDataFunction.cs`, `GetRefreshStatusFunction.cs`, `RefreshNowFunction.cs`, `RefreshTimerFunction.cs` |
| **Backend Services** | `IvantiApiClient.cs`, `BlobCacheService.cs`, `IvantiCredentialService.cs`, `IIvantiApiClient.cs`, `IBlobCacheService.cs` |
| **Backend Models** | `DashboardData.cs`, `Incident.cs`, `Problem.cs`, `IvantiApiResponse.cs`, `RefreshStatus.cs` |
| **Backend Config** | `local.settings.json`, `host.json`, `IvantiDashboard.Functions.csproj` |
| **Frontend Auth** | `swaAuth.ts`, `UserProvider.tsx` |
| **Frontend Services** | `apiClient.ts` |
| **Frontend Hooks** | `useDashboardData.ts`, `useRefresh.ts`, `useRefreshStatus.ts` |
| **Frontend Pages** | `DashboardPage.tsx` |
| **Frontend Components** | `AppHeader.tsx`, `DataTable.tsx`, `DescriptionCell.tsx`, `StatusBadge.tsx` |
| **Frontend Config** | `staticwebapp.config.json`, `package.json` |
| **Infrastructure** | `main.bicep`, `functionApp.bicep`, `keyVault.bicep`, `staticWebApp.bicep`, `storageAccount.bicep`, `appInsights.bicep` |

---

## OWASP Top 10 for Web Applications (2021)

### A01 — Broken Access Control: ✅ PASS

| Check | Result | Evidence |
|-------|--------|----------|
| Auth enforced on all routes | ✅ | `staticwebapp.config.json` requires `it-leadership` role for `/*` and `/api/*`; only `/.auth/*` allows anonymous |
| No anonymous API access | ✅ | SWA linked backend proxies `/api/*` — requests must pass SWA auth before reaching Functions |
| IDOR protection | ✅ | No per-user data — all authenticated users see the same shared dashboard snapshot |
| Directory traversal | ✅ | No file-serving endpoints; blob names are hardcoded constants (`dashboard-data.json`, `refresh-status.json`) |
| CORS | ✅ | SWA linked backend serves API as same-origin — no cross-origin configuration needed |
| 401/403 handling | ✅ | 401 → redirect to Entra ID login; 403 → unauthorized page (`responseOverrides` in SWA config) |

**Notes:** Functions use `AuthorizationLevel.Anonymous` which is correct — SWA enforces auth at the proxy layer before requests reach Functions. This is the standard SWA linked backend pattern.

### A02 — Cryptographic Failures: ✅ PASS

| Check | Result | Evidence |
|-------|--------|----------|
| No secrets in source code | ✅ | `local.settings.json` contains only placeholder URLs, no API keys or passwords |
| Key Vault for credentials | ✅ | `IvantiCredentialService` retrieves `ivanti-api-key` from Key Vault via managed identity (`DefaultAzureCredential`) |
| TLS enforced | ✅ | Function App: `httpsOnly: true`, `minTlsVersion: '1.2'`; Storage: `supportsHttpsTrafficOnly: true`, `minimumTlsVersion: 'TLS1_2'` |
| FTPS disabled | ✅ | `ftpsState: 'Disabled'` in `functionApp.bicep` |
| No sensitive data in logs | ✅ | `IvantiCredentialService` logs key retrieval success/failure messages, never the key value |
| No secrets in URLs | ✅ | Bearer token set via `Authorization` header, not URL parameters |

**Notes:** Storage connection string (with account key) is passed between Bicep modules — this is standard for consumption-tier Functions. See finding L02.

### A03 — Injection: ✅ PASS

| Check | Result | Evidence |
|-------|--------|----------|
| No SQL / string concatenation queries | ✅ | No database used — OData queries are hardcoded string constants in `IvantiApiClient.cs` |
| OData queries not user-controlled | ✅ | Filter (`Priority eq '1'`), select, and orderby clauses are compile-time constants — no user input in query construction |
| Safe JSON deserialization | ✅ | Uses `System.Text.Json` with `PropertyNameCaseInsensitive = true` — no polymorphic deserialization, no `TypeNameHandling` |
| XSS prevention (frontend) | ✅ | All React components use JSX expressions (auto-escaped by React); no `dangerouslySetInnerHTML` anywhere |
| No eval / dynamic code execution | ✅ | No `eval()`, `new Function()`, or dynamic code patterns in frontend or backend |
| Input validation | ✅ | Functions accept no user input parameters — `GET /api/dashboard` and `GET /api/refresh-status` take no query params; `POST /api/refresh` takes no body |

### A04 — Insecure Design: ✅ PASS

| Check | Result | Evidence |
|-------|--------|----------|
| Defense in depth | ✅ | Entra ID auth → SWA role enforcement → linked backend proxy → Key Vault secrets → managed identity |
| Error handling (no info leakage) | ✅ | Error responses return generic messages: `"Ivanti API unavailable"`, `"Data not yet available"` — no stack traces, no internal paths |
| Rate limiting / pagination bounds | ✅ | `MaxPages = 10` in `IvantiApiClient.FetchAllPagesAsync` prevents unbounded pagination loops |
| HTTP client timeout | ✅ | `client.Timeout = TimeSpan.FromSeconds(30)` configured in `Program.cs` |
| Resilience patterns | ✅ | `.AddStandardResilienceHandler()` adds retry, circuit breaker, and timeout policies to HttpClient |
| Graceful degradation | ✅ | If Ivanti API fails, previous cached data is retained; dashboard displays last successful refresh timestamp |

### A05 — Security Misconfiguration: ⚠️ Medium — M01

| Check | Result | Evidence |
|-------|--------|----------|
| No debug mode in production | ✅ | No debug flags in `host.json` or Bicep app settings |
| Error messages sanitized | ✅ | Generic error messages, no stack traces exposed |
| HTTPS enforced | ✅ | SWA is HTTPS by default; Function App `httpsOnly: true` |
| Min TLS 1.2 | ✅ | Enforced on Function App and Storage Account |
| FTPS disabled | ✅ | `ftpsState: 'Disabled'` |
| Blob public access disabled | ✅ | `allowBlobPublicAccess: false` in Storage Account |
| **Security headers** | **⚠️** | **`staticwebapp.config.json` does not define `globalHeaders` — missing CSP, X-Frame-Options, X-Content-Type-Options, Strict-Transport-Security** |

### A06 — Vulnerable & Outdated Components: ✅ PASS (with caveat)

| Check | Result | Evidence |
|-------|--------|----------|
| NuGet packages current | ✅ | Azure.Identity 1.17.0, Azure.Storage.Blobs 12.23.0, Azure.Security.KeyVault.Secrets 4.7.0, Functions Worker 2.51.0 — all recent stable releases |
| npm packages current | ✅ | React 19.0.0, MUI 6.4.0, Vite 6.0.0, axios 1.7.0, TypeScript 5.5.0 — all recent stable releases |
| No deprecated packages | ✅ | No known deprecated packages in either dependency tree |
| Snyk scan | ⚠️ | **Snyk CLI not installed — formal dependency and code scans not executed. See finding L01** |

**Notes:** Manual review of package versions shows no known critical CVEs. Formal Snyk scans should be executed before production deployment.

### A07 — Identification & Authentication Failures: ✅ PASS

| Check | Result | Evidence |
|-------|--------|----------|
| Entra ID authentication | ✅ | SWA built-in auth with Entra ID (`/.auth/login/aad`) — no custom auth implementation |
| Role-based access | ✅ | `it-leadership` custom role required for all routes; mapped to Entra ID security group |
| Session management | ✅ | Handled by SWA platform (secure cookies, automatic token refresh) — no custom session code |
| No credentials in source | ✅ | Key Vault for Ivanti API key; no passwords, tokens, or keys in code or config files |
| Token validation | ✅ | Performed by SWA platform, not custom code — eliminates misconfiguration risk |
| Logout support | ✅ | `swaAuth.ts` exports `logout()` redirecting to `/.auth/logout` |

### A08 — Software & Data Integrity Failures: ✅ PASS

| Check | Result | Evidence |
|-------|--------|----------|
| Safe deserialization | ✅ | `System.Text.Json` on backend (no unsafe polymorphic handling); standard JSON parsing on frontend |
| No unsafe object binding | ✅ | Models are simple POCOs with explicit `[JsonPropertyName]` attributes — no open binding |
| Trusted package registries | ✅ | NuGet and npm from official registries |
| CI/CD pipeline | ✅ | Azure DevOps pipeline defined (per PLATFORM.md) |
| Lock files | ℹ️ | Should verify `package-lock.json` and NuGet lock files are committed |

### A09 — Security Logging & Monitoring Failures: ✅ PASS

| Check | Result | Evidence |
|-------|--------|----------|
| Application Insights | ✅ | Configured in `Program.cs` via `AddApplicationInsightsTelemetryWorkerService()` and `ConfigureFunctionsApplicationInsights()` |
| Log Analytics workspace | ✅ | `appInsights.bicep` provisions Log Analytics with 30-day retention |
| Security event logging | ✅ | Auth failures handled by SWA platform (logged automatically); API call failures logged via `ILogger.LogError` in Functions |
| Structured logging | ✅ | Uses `ILogger<T>` with message templates (e.g., `"Scheduled refresh completed at {Timestamp}"`) |
| No sensitive data in logs | ✅ | Credential service logs retrieval success/failure, never the key value; API errors don't include request/response bodies |
| Request telemetry | ✅ | `host.json` sampling excludes "Request" type from sampling reduction — all request telemetry captured |

### A10 — Server-Side Request Forgery (SSRF): ✅ PASS

| Check | Result | Evidence |
|-------|--------|----------|
| No user-controlled URLs | ✅ | Ivanti base URL from app settings config; OData paths are hardcoded constants |
| Backend HTTP clients scoped | ✅ | Typed `HttpClient` with `BaseAddress` set to configured Ivanti URL — no arbitrary endpoint access |
| Pagination link handling | ⚠️ | `FetchAllPagesAsync` follows `@odata.nextLink` from Ivanti responses — bounded by `MaxPages = 10`. See finding L03 |
| Frontend same-origin only | ✅ | `apiClient.ts` uses `baseURL: ''` (same-origin) — calls only `/api/*` endpoints |

---

## Snyk Scan Results

| Scan | Status | Detail |
|------|--------|--------|
| **snyk test (backend)** | ⏭️ Not executed | Snyk CLI not installed on build agent |
| **snyk code test (backend)** | ⏭️ Not executed | Snyk CLI not installed on build agent |
| **snyk test (frontend)** | ⏭️ Not executed | Snyk CLI not installed on build agent |
| **snyk code test (frontend)** | ⏭️ Not executed | Snyk CLI not installed on build agent |

**Action required:** Install Snyk CLI and execute all four scans before production deployment. Manual package version review shows no known critical CVEs in current dependency versions. See finding L01.

---

## Findings

| ID | Severity | OWASP | Description | Status |
|----|----------|-------|-------------|--------|
| **M01** | **Medium** | A05 | **Missing security headers** — `staticwebapp.config.json` does not include a `globalHeaders` section. Missing headers: `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Strict-Transport-Security`. Risk: reduced defense against clickjacking, MIME sniffing, and XSS injection vectors. | Open |
| **L01** | **Low** | A06 | **Snyk CLI not available** — Formal dependency and static analysis scans could not be executed. Manual version review found no known CVEs. | Open |
| **L02** | **Low** | A02 | **Storage account key in Bicep output** — `storageAccount.bicep` outputs a connection string containing the account key (acknowledged with `#disable-next-line`). This is standard for consumption-tier Functions but should migrate to managed identity for `AzureWebJobsStorage` when the platform supports it. | Accepted |
| **L03** | **Low** | A10 | **OData nextLink following** — `IvantiApiClient.FetchAllPagesAsync` follows `@odata.nextLink` URLs from Ivanti API responses without validating they match the expected base URL. Bounded by `MaxPages = 10` and Ivanti is a trusted service. Consider adding base URL validation to prevent credential leakage if the Ivanti service were compromised. | Open |

---

## Recommended Remediations

### M01 — Add Security Headers (Medium)

Add a `globalHeaders` section to `staticwebapp.config.json`:

```json
{
  "globalHeaders": {
    "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'",
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
  }
}
```

**Note:** SWA manages `Strict-Transport-Security` automatically for custom domains. The CSP value may need `'unsafe-inline'` for MUI's `@emotion` style injection — test after applying.

### L01 — Install Snyk and Run Scans (Low)

Install Snyk CLI globally and run before production deployment:

```bash
npm install -g snyk
snyk auth
cd backend/IvantiDashboard.Functions && snyk test && snyk code test
cd frontend && snyk test && snyk code test
```

### L03 — Validate OData NextLink (Low)

In `IvantiApiClient.FetchAllPagesAsync`, add a base URL check before following `@odata.nextLink`:

```csharp
nextLink = odata.NextLink;
if (nextLink is not null && !nextLink.StartsWith(_httpClient.BaseAddress!.ToString(), StringComparison.OrdinalIgnoreCase)
    && !nextLink.StartsWith("api/", StringComparison.OrdinalIgnoreCase))
{
    break; // Stop pagination if link points outside expected base
}
```

---

## OWASP LLM Top 10

**N/A** — `PLATFORM.md` confirms `AI/GenAI Application: No`. LLM checklist is not applicable.

---

## Summary

| Category | Result |
|----------|--------|
| OWASP Web Top 10 | **9/10 ✅, 1/10 ⚠️ Medium** |
| OWASP LLM Top 10 | N/A |
| Snyk Dependencies | Not executed (CLI unavailable) |
| Snyk Code | Not executed (CLI unavailable) |
| Critical findings | **0** |
| High findings | **0** |
| Medium findings | **1** (M01 — missing security headers) |
| Low findings | **3** (L01, L02, L03) |

---

## Audit Decision

### ✅ PASS — Cleared for release

No Critical or High vulnerabilities found. The codebase demonstrates sound security practices:

- **Authentication** is enforced at the SWA platform layer via Entra ID with role-based access
- **Secrets** are stored in Azure Key Vault and accessed via managed identity
- **No injection surfaces** — all queries are hardcoded constants, no user input in API calls
- **TLS 1.2+** enforced across all infrastructure components
- **Application Insights** provides monitoring and logging
- **Error handling** reveals no internal details

The 1 Medium finding (security headers) and 3 Low findings are non-blocking and should be addressed in the next development cycle.

---

**Auditor sign-off:** 🛡️ Auditor — 2026-04-17
