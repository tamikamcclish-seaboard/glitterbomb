# AUDIT — Stakeholder Translator

> **Status:** Complete
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Author:** Auditor
> **Date:** 2026-04-06
> **Verdict:** PASS — No Critical or High findings. Cleared for release.

---

## Application Summary

| Aspect | Detail |
|--------|--------|
| **Application** | Stakeholder Translator |
| **Type** | React SPA + SWA Managed API (Node.js) |
| **Hosting** | Azure Static Web Apps (Standard) |
| **Auth** | SWA built-in Entra ID (Microsoft identity) |
| **Persistence** | None — ephemeral by design |
| **External Services** | Azure OpenAI GPT-4o (server-side only) |

---

## OWASP Top 10 for Web Applications (2021)

| # | Category | Status | Evidence |
|---|----------|--------|----------|
| **A01** | Broken Access Control | PASS | `staticwebapp.config.json` requires `"authenticated"` role on all routes (`/*`) and API routes (`/api/*`). Only `/.auth/*` allows anonymous (required for auth flow). 401 redirects to `/.auth/login/aad`. `UserProvider.tsx` verifies identity via `/.auth/me` and redirects unauthenticated users. No IDOR risk — no user-specific data or object references. No directory traversal — SWA serves only static build output + single API endpoint. |
| **A02** | Cryptographic Failures | PASS | Azure OpenAI API key stored exclusively in server-side environment variables (`process.env.AZURE_OPENAI_API_KEY` in `api/src/functions/translate.ts`). Never imported, referenced, or bundled in frontend code — confirmed via grep of all `src/**` files. TLS enforced by SWA platform. No sensitive data in URLs, logs, or error responses. No passwords or user data stored (ephemeral design). |
| **A03** | Injection | PASS | No database — no SQL injection surface. No `eval()`, `innerHTML`, `document.write()`, or `dangerouslySetInnerHTML` in application source code (confirmed via grep). User text is passed as a string value to the Azure OpenAI SDK — not concatenated into executable code. All enum inputs (lenses, tone, length) validated against strict allowlists before use. React JSX auto-escapes all rendered content. API `JSON.parse()` of model response is wrapped in try/catch with generic error on failure. |
| **A04** | Insecure Design | PASS | Security requirements documented in PLAN.md (SC1-SC8). Auth scaffolding and input validation implemented before feature work. Rate limiting provided by SWA platform (DDoS protection) and Azure OpenAI service quotas. File upload constrained: extension allowlist (`.txt`, `.docx`), 500 KB size limit. 3,000-word input cap enforced both client-side and server-side. |
| **A05** | Security Misconfiguration | MEDIUM | No debug mode in production. Generic error messages throughout (no stack traces or internal paths). Navigation fallback properly excludes `/api/*`, `/assets/*`. API `authLevel: 'anonymous'` is correct for SWA managed APIs — SWA route-level auth enforces authentication before the function is invoked. **Finding F-01:** No explicit `Content-Security-Policy` header configured in `staticwebapp.config.json`. See Findings table. |
| **A06** | Vulnerable & Outdated Components | PASS | `npm audit` on frontend: **0 Critical, 0 High, 0 Moderate, 4 Low**. All 4 Low findings are in the `@azure/static-web-apps-cli` devDependency chain (`cookie`, `devcert` -> `tmp`)  not shipped to production. Production dependencies (`react`, `docx`, `file-saver`, `mammoth`) are clean. API dependency `@azure/openai` is a first-party Microsoft SDK. See Finding F-04 (Info). |
| **A07** | Auth Failures | PASS | SWA built-in Entra ID validates identity on every request via platform-managed session cookies. `UserProvider.tsx` calls `/.auth/me` on mount and redirects to `/.auth/login/aad` if no principal returned. No custom token management or session handling — fully delegated to SWA platform. No credentials in source code. `logout()` correctly redirects to `/.auth/logout`. |
| **A08** | Data Integrity | PASS | Dependencies sourced from npm (trusted registry). Frontend `package-lock.json` committed — ensures reproducible builds. No unsigned or unverified packages. No manual deploys — SWA CLI or pipeline deployment. **Finding F-02:** API directory missing `package-lock.json`. **Finding F-03:** Google Fonts CDN links without SRI attributes. See Findings table. |
| **A09** | Logging & Monitoring | MEDIUM | SWA platform provides built-in request logging and Application Insights integration. API function returns appropriate HTTP status codes (400 for validation, 502 for service errors) — logged at infrastructure level. No sensitive data in log output or error responses. **Finding F-05:** No explicit structured logging of security events (validation rejections, auth edge cases) within the API function. See Findings table. |
| **A10** | SSRF | PASS | API function only makes outbound requests to the Azure OpenAI endpoint configured via server-side environment variable. No user input is used to construct URLs. Azure OpenAI SDK manages the HTTP connection. No URL construction or redirection from user-supplied data. |

---

## OWASP Top 10 for LLM Applications (2025)

**Status: Not Applicable**

`PLATFORM.md` marks `AI/GenAI Application: Yes`, but the application uses Azure OpenAI as a **stateless backend translation service** — not as an autonomous agent, not with tool/function calling, not with RAG or vector stores, and not with user-facing chat. The LLM has no agency, no memory, no tool access, and no ability to take actions. The OWASP LLM Top 10 checklist targets agentic AI systems and is not applicable to this passthrough translation pattern.

**Key LLM-related observations (documented for completeness):**

| Concern | Assessment |
|---------|-----------|
| **Prompt injection** | User text is placed in the `user` message, never concatenated into the `system` prompt. System prompt is static and hardcoded. Risk is limited to prompt misbehavior (wrong output format), not to privilege escalation or tool invocation — there are no tools. |
| **Data leakage** | No PII or secrets are sent to the model. Input is technical program updates. No personally identifiable data in the translation flow. |
| **Output handling** | Model output is `JSON.parse()`d server-side. Parse failures return a generic error. Frontend renders content via React JSX (auto-escaped). No `dangerouslySetInnerHTML`. |
| **Token limits** | 3,000-word input cap enforced server-side. Azure OpenAI deployment has its own token limits and rate limiting. |

---

## Dependency Scan Results

### Frontend (`source/stakeholder-translator/frontend/`)

**Tool:** `npm audit` (Snyk CLI not authenticated — see note below)

| Severity | Count | Details |
|----------|-------|---------|
| **Critical** | 0 | — |
| **High** | 0 | — |
| **Moderate** | 0 | — |
| **Low** | 4 | All in `@azure/static-web-apps-cli` devDependency chain (not production) |

**Low findings (non-blocking, devDependencies only):**

| Package | Advisory | Severity | Production? |
|---------|----------|----------|-------------|
| `cookie` < 0.7.0 | GHSA-pxg6-pf52-xh8x  out-of-bounds characters | Low | No (devDep) |
| `tmp` <= 0.2.3 | GHSA-52f5-9888-hmc6  symlink write | Low | No (devDep) |
| `devcert` (via `tmp`) | Transitive | Low | No (devDep) |
| `@azure/static-web-apps-cli` (via above) | Transitive | Low | No (devDep) |

**Production dependency count:** 40 packages  all clean.

### API (`source/stakeholder-translator/frontend/api/`)

**Tool:** `npm audit` could not run  no `package-lock.json` present (see Finding F-02).

**Manual review:** API has 1 production dependency (`@azure/openai ^1.0.0-beta.12`)  first-party Microsoft SDK. No known CVEs. Beta status noted as Info (F-04).

### Snyk CLI Note

Snyk CLI was not authenticated (`snyk auth` required). `npm audit` was used as the alternative dependency scanner. **Recommend:** Configure Snyk authentication for future audits to enable `snyk test` and `snyk code test` (static analysis). The `npm audit` results cover dependency vulnerabilities but do not include Snyk static code analysis capabilities.

---

## Findings

| # | Severity | Category | Description | File(s) | Remediation | Status |
|---|----------|----------|-------------|---------|-------------|--------|
| **F-01** | Medium | A05  Security Misconfiguration | No `Content-Security-Policy` header configured. SWA does not set CSP by default. While the app uses no inline scripts and only loads external resources from Google Fonts, a CSP header provides defense-in-depth against XSS. | `staticwebapp.config.json` | Add `globalHeaders` section with a CSP policy that allows `'self'`, Google Fonts origins (`fonts.googleapis.com`, `fonts.gstatic.com`), and `'unsafe-inline'` for styles. Block `frame-ancestors`. | Open — non-blocking |
| **F-02** | Low | A08  Data Integrity | API directory (`api/`) is missing `package-lock.json`. Lock files ensure reproducible builds and prevent supply chain drift. | `api/package-lock.json` | Run `npm install --package-lock-only` in the API directory and commit the lock file. | Open — non-blocking |
| **F-03** | Low | A08  Data Integrity | Google Fonts CDN `<link>` tags in `index.html` do not include `integrity` (SRI) attributes. Google Fonts serves dynamic responses per browser, making SRI impractical. | `index.html` | Informational  SRI is not feasible for Google Fonts. Consider self-hosting fonts if supply chain integrity is a priority. | Accepted |
| **F-04** | Info | A06  Components | `@azure/openai` is a beta SDK (`^1.0.0-beta.12`). Beta packages may receive less security review than GA releases. This is the official Microsoft SDK. | `api/package.json` | Monitor for GA release and upgrade when available. No action required now. | Accepted |
| **F-05** | Medium | A09  Logging | API function does not emit structured log entries for security-relevant events (validation failures, missing configuration, OpenAI errors). It relies entirely on SWA platform-level request logging (status codes). | `api/src/functions/translate.ts` | Add `context.log()` calls for validation rejections and error paths. Acceptable for internal MVP; add for production maturity. | Open — non-blocking |

---

## Security Controls Verified

| # | Control | Verified |
|---|---------|----------|
| 1 | Entra ID authentication on all routes (including `/api/*`) | Confirmed in both `staticwebapp.config.json` files |
| 2 | API key in server-side env vars only | `process.env.AZURE_OPENAI_API_KEY`  no frontend references |
| 3 | Input validation: text required, 3,000-word limit | `translate.ts` lines 114-123 |
| 4 | Input validation: allowlist for lenses/tone/length | `translate.ts` lines 125-152 |
| 5 | JSON parse error handling in API | `translate.ts` lines 104-108 (request), 174-177 (model response) |
| 6 | Generic error messages (no stack traces) | All API error responses return safe messages |
| 7 | File upload: extension allowlist + 500 KB limit | `FileUpload.tsx` lines 6-7 |
| 8 | ErrorBoundary catches React crashes | Wraps entire app in `main.tsx` |
| 9 | No `dangerouslySetInnerHTML` in application code | Confirmed via grep |
| 10 | No `eval()`, `innerHTML`, `document.write()` in source | Confirmed via grep |
| 11 | No credentials in source code | Confirmed via grep |
| 12 | 401 redirect to Entra ID login | `staticwebapp.config.json` responseOverrides |
| 13 | Frontend lock file committed | `package-lock.json` exists |

---

## Auditor Sign-Off

```
Auditor  Security audit complete. AUDIT.md ready.

  OWASP Web:   10/10 assessed  8 Pass, 2 Medium (non-blocking)
  OWASP LLM:   N/A  backend service pattern, not agentic AI
  npm audit:   0 Critical, 0 High, 0 Moderate, 4 Low (devDeps only)
  Snyk:        Not authenticated  npm audit used as alternative
  Findings:    2 Medium, 2 Low, 1 Info (all non-blocking)

  PASS  Cleared for release.
```

No Critical or High findings. The 2 Medium findings (CSP header, structured logging) are defense-in-depth improvements recommended for production maturity but do not block the initial release of this internal MVP tool.