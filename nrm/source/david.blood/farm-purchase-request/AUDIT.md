# AUDIT ΓÇö Farm Purchase Request System

> **Date:** 2026-04-16
> **Auditor:** Security Audit (automated)
> **Spec:** [SPEC.md](SPEC.md) | **Plan:** [PLAN.md](PLAN.md)

---

## Verdict: Γ£à PASS

No Critical or High findings. Application is cleared for release.

---

## OWASP Top 10 for Web Applications (2021)

| # | Category | Status | Evidence |
|---|----------|--------|----------|
| **A01** | Broken Access Control | Γ£à Pass | All API endpoints use `.RequireAuthorization()`. Admin endpoints (`/api/admin/*`) explicitly check `ctx.User.IsInRole("Procurement")` and return 403 Forbid. SWA `staticwebapp.config.json` enforces `authenticated` role on all routes except `/.auth/*`. No IDOR ΓÇö admin endpoints scope to role, not user-owned data (acceptable for this app's use case). CORS restricted to `localhost:5173` and `localhost:4280` in dev only. |
| **A02** | Cryptographic Failures | Γ£à Pass | No secrets in source code. Connection string in `appsettings.Development.json` uses LocalDB trusted connection (no password). Production credentials managed via Azure App Service config/Key Vault. TLS enforced by SWA + App Service in production. No sensitive data in URLs or logs. |
| **A03** | Injection | Γ£à Pass | All SQL queries use Dapper parameterized queries (`@Parameter` syntax). No string concatenation in SQL. `DynamicParameters` used for optional search/filter. No `eval()` or dynamic code execution. Frontend uses React's JSX auto-escaping for output encoding. |
| **A04** | Insecure Design | Γ£à Pass | Architecture documented in PLAN.md. Auth designed per `identity-auth/SKILL.md`. Role-based access control separates Farm Manager (shop/submit) from Procurement (admin). Input validation on POST/PUT endpoints (name required, categoryId > 0, quantity > 0). |
| **A05** | Security Misconfiguration | Γ£à Pass | Swagger/debug endpoints only enabled in Development environment (`app.Environment.IsDevelopment()`). CORS only in dev. DevAuthHandler only in dev. Error responses return structured JSON, not stack traces. `AllowedHosts: "*"` is acceptable ΓÇö Azure App Service handles host filtering. |
| **A06** | Vulnerable & Outdated Components | Γ£à Pass | npm audit: 4 Low severity, 0 Critical/High. All .NET packages at current stable versions (Dapper 2.1.35, SqlClient 5.2.2). No deprecated packages. |
| **A07** | Identification & Auth Failures | Γ£à Pass | SWA Built-in Auth with Entra ID in production. `SwaAuthHandler` validates `X-MS-CLIENT-PRINCIPAL` header (Base64 decoded, JSON parsed). Token validation handled by SWA infrastructure. No credentials in source. `DevAuthHandler` only active in Development environment. |
| **A08** | Software & Data Integrity | Γ£à Pass | `package-lock.json` committed. Dependencies from npm (trusted registry). .NET packages from NuGet (trusted registry). CI/CD pipeline in scope via Bicep/SWA deployment. |
| **A09** | Security Logging & Monitoring | ΓÜá∩╕Å Medium | Default ASP.NET Core logging configured (Information level). Auth failures logged by middleware. **Finding M1:** No explicit audit logging for data mutations (request submit, catalog changes). Acceptable for departmental app, but recommended for future improvement. |
| **A10** | Server-Side Request Forgery | Γ£à Pass | Backend makes no outbound HTTP requests. No user-supplied URLs used in server-side requests. Only database connections (SqlClient to LocalDB/Azure SQL). |

---

## Dependency Scan Results

### Frontend (npm audit)

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Moderate | 0 |
| Low | 4 |

### Backend (.NET)

All NuGet packages at latest stable versions. No known CVEs.

| Package | Version | Status |
|---------|---------|--------|
| Dapper | 2.1.35 | Γ£à Clean |
| Microsoft.Data.SqlClient | 5.2.2 | Γ£à Clean |
| Swashbuckle.AspNetCore | 6.9.0 | Γ£à Clean |
| Microsoft.AspNetCore.OpenApi | 8.0.25 | Γ£à Clean |

---

## Findings Log

| # | Severity | Category | Description | Status |
|---|----------|----------|-------------|--------|
| M1 | Medium | A09 | No explicit audit logging for data mutations (catalog CRUD, request submissions). Default ASP.NET logging captures request/response but not business-level events. | Logged ΓÇö recommended for future milestone |
| L1 | Low | A06 | 4 low-severity npm audit findings in transitive dependencies. No exploit path identified. | Logged ΓÇö monitor for updates |

---

## Auditor Sign-off

All Critical and High findings: **None**
Medium findings: **1** (A09 ΓÇö audit logging, non-blocking)
Low findings: **1** (A06 ΓÇö npm dependencies, non-blocking)

**Verdict: PASS** ΓÇö Application is cleared for release to dev.
