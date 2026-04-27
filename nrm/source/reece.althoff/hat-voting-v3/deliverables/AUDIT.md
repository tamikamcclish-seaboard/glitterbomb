# Security Audit — HAT Voting V3

> **Auditor:** 🛡️ Auditor Agent
> **Date:** 2026-04-06
> **Standard:** OWASP Top 10 (2021)
> **Status:** PASS — 0 Critical, 0 High findings

> **Re-audit:** 2026-04-06 — F01 (App Service IP restriction) and F04 (session regeneration) re-validated after Developer fixes. Both findings confirmed resolved. Overall status updated from FAIL to PASS. Release approved.

> **Re-audit:** 2026-04-10 — Session audit: Socket.IO `/api/socket.io` path change, `GET /api/me` perpetual `in_hat=1` upsert, `POST /api/participants/clear-hat`, `formatDisplayName` utility, WinnersTab, DrawTab Clear Hat button, and related frontend components reviewed. 0 new Critical/High findings. 2 new Low findings (F14, F15). Release remains APPROVED.

---

## Summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High     | 0 |
| Medium   | 5 |
| Low      | 6 |
| Info     | 2 |

Release is **APPROVED** — no Critical or High findings remain.
Medium/Low/Info findings are non-blocking and may be addressed in the current or subsequent milestones.

---

## Findings

### F01 — App Service URL publicly reachable; x-ms-client-principal header forgeable
- **Severity:** High
- **OWASP:** A01 Broken Access Control
- **Location:** `infra/modules/appservice.bicep` — no `ipSecurityRestrictions` configured
- **Description:** The Azure App Service is deployed with no network access restrictions (`ipSecurityRestrictions` absent). The public URL (`https://app-hatvoting-{env}.azurewebsites.net`) is reachable from the internet. The `requireAuth` middleware trusts the `x-ms-client-principal` request header, which Azure SWA normally injects with authenticated user identity. Because the App Service is reachable directly (bypassing SWA), an attacker can craft a base64-encoded JSON object and supply it as `x-ms-client-principal`, successfully passing `requireAuth` on all non-admin endpoints. This allows: voting as any arbitrary identity, reading full application state (all votes, participants, drawn list), and auto-registering fake participants.
- **Affected endpoints:** `GET /api/state`, `GET /api/me`, `GET /api/history`, `POST /api/vote`
- **Not affected:** All `requireAdmin` endpoints — these require a valid server-side session that cannot be forged.
- **Mitigation:** Add App Service IP access restrictions in `appservice.bicep` to allow only [Azure SWA outbound IPs](https://learn.microsoft.com/en-us/azure/static-web-apps/configuration#networking) or use a private endpoint. Alternatively, add an additional shared secret header that SWA injects via its custom header feature and the backend validates before processing any request.
- **Status:** Mitigated — `ipSecurityRestrictions` added in `infra/modules/appservice.bicep`: `AzureStaticWebApps` service tag (priority 100) and `AzureFrontDoor.Backend` service tag (priority 110) are allowed; all other inbound traffic is denied by a catch-all `DenyAll` rule at priority 2147483647 and `ipSecurityRestrictionsDefaultAction: 'Deny'`. Direct access to the App Service URL from the public internet is no longer possible.

---

### F02 — SHA-256 without salt used for admin password hashing
- **Severity:** Medium
- **OWASP:** A02 Cryptographic Failures
- **Location:** `src/routes/admin.ts:24`
- **Description:** Admin password is hashed via `crypto.createHash('sha256').update(password).digest('hex')` — raw SHA-256 with no salt. SHA-256 is a fast hashing algorithm designed for data integrity, not password storage. An attacker who obtains `ADMIN_PASSWORD_HASH` can attack it with precomputed rainbow tables or high-rate brute force. `timingSafeEqual` is used correctly for comparison, preventing timing attacks, but does not compensate for the weak hashing.
- **Mitigation:** Replace SHA-256 with `bcrypt` or `argon2`. Use `bcrypt.hash(password, 12)` for hashing and `bcrypt.compare(inputPassword, storedHash)` for comparison, which is already timing-safe. Update the `.env.example` and Bicep parameter documentation accordingly. Remove the `timingSafeEqual` block as it will be handled by bcrypt.
- **Status:** Open

---

### F03 — No rate limiting on /api/admin/login
- **Severity:** Medium
- **OWASP:** A04 Insecure Design
- **Location:** `src/routes/admin.ts`, `src/index.ts` — no rate-limit middleware applied
- **Description:** The `/api/admin/login` endpoint accepts unlimited POST requests per IP per time window. An attacker can brute-force the admin password at the rate limited only by network throughput. Combined with F02 (fast SHA-256 hash), this is a meaningful attack path.
- **Mitigation:** Apply `express-rate-limit` to the admin login route: e.g., 5 requests per 15-minute window per IP. Consider an exponential backoff or lockout strategy beyond 10 attempts.
- **Status:** Open

---

### F04 — Session fixation — session ID not rotated after admin login
- **Severity:** Medium
- **OWASP:** A07 Identification & Authentication Failures
- **Location:** `src/routes/admin.ts:42` — `req.session.isAdmin = true` without calling `req.session.regenerate()`
- **Description:** After successful admin login, the existing session ID is promoted to an admin session without being rotated. This enables session fixation: an attacker who can pre-plant a known session cookie in the victim's browser (via subdomain takeover, network interception, or XSS) can wait for the admin to log in and then use the pre-set session ID with admin privileges.
- **Mitigation:** Call `req.session.regenerate()` before setting `req.session.isAdmin = true`.
- **Status:** Mitigated — `req.session.regenerate()` is now called immediately after a successful password match in `src/routes/admin.ts`. Session ID is rotated before `req.session.isAdmin = true` is set, with a proper error response if regeneration fails. Session fixation is no longer possible.

---

### F05 — SESSION_SECRET falls back to a hardcoded insecure default
- **Severity:** Medium
- **OWASP:** A07 Identification & Authentication Failures
- **Location:** `src/index.ts:29`
- **Description:** `const SESSION_SECRET = process.env.SESSION_SECRET ?? 'dev-secret-change-in-production';` — if `SESSION_SECRET` is not set in the environment, the server uses a known, hardcoded string to sign session cookies. Anyone who knows this default value can forge valid session cookies, granting themselves admin access without password authentication. The Bicep template passes `sessionSecret` as a required `@secure()` parameter, so this is safe for formal Azure deployments. However, any deployment path that does not go through Bicep (manual deploy, Docker, local-to-remote) is at risk if the env var is not set.
- **Mitigation:** Fail fast at startup if `SESSION_SECRET` is missing or shorter than 32 characters:
  ```ts
  const SESSION_SECRET = process.env.SESSION_SECRET;
  if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
    console.error('[hat-voting-v3] FATAL: SESSION_SECRET must be set and >= 32 characters.');
    process.exit(1);
  }
  ```
- **Status:** Open

---

### F06 — Missing HTTP security headers (no Helmet)
- **Severity:** Medium
- **OWASP:** A05 Security Misconfiguration
- **Location:** `src/index.ts` — no security headers middleware applied
- **Description:** The Express server does not set standard HTTP security headers. Absent headers include: `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy`. SWA adds some headers at the CDN layer for the frontend, but API responses from the Express backend (routed through SWA's linked backend proxy) do not include these headers. This exposes the API to content sniffing, clickjacking of API responses in iframes, and cross-origin information leakage.
- **Mitigation:** Add `helmet` as a dependency and apply it near the top of middleware registration: `app.use(helmet())`. This sets secure defaults for all headers with a single call.
- **Status:** Open

---

### F07 — No security or audit logging
- **Severity:** Medium
- **OWASP:** A09 Security Logging & Monitoring Failures
- **Location:** All routes — no structured logging of security-relevant events
- **Description:** The application has no logging of security events. Specifically: (1) Admin login failures are silently returned as 401 with no server-side log entry, making brute-force attempts invisible. (2) `requireAdmin` rejections (403) are not logged. (3) Destructive admin actions — week wipe, participant delete, draw operations — produce no audit trail. If the system is compromised or results are disputed, there is no forensic record.
- **Mitigation:** Add structured logging for: failed login attempts (include IP and timestamp), successful admin logins, 403 rejections on admin endpoints, and all write operations that mutate participants/categories/history. A lightweight `console.warn`/`console.error` pattern is acceptable for this project; a formal logging library (Winston, Pino) is ideal for production.
- **Status:** Open

---

### F08 — No explicit CSRF token on session-authenticated endpoints
- **Severity:** Low
- **OWASP:** A04 Insecure Design
- **Location:** `src/index.ts`, all mutation routes — no CSRF middleware applied
- **Description:** Session-authenticated state-mutating endpoints (admin draw, week close, controls) have no CSRF token validation. In theory, a malicious third-party site could trigger cross-site requests. In practice this is significantly mitigated by: (a) `sameSite: 'strict'` on the session cookie; (b) SWA requiring Entra ID authentication for all routes; and (c) the `Content-Type: application/json` requirement on all POST/PUT routes. No exploitable CSRF vector was identified given the current architecture.
- **Mitigation:** No immediate action required. If the `sameSite` cookie attribute is ever weakened or CORS is relaxed, add `csurf` or a double-submit cookie pattern.
- **Status:** Accepted (mitigated by sameSite: strict + SWA auth gate)

---

### F09 — Health endpoint discloses NODE_ENV and server timestamp without authentication
- **Severity:** Low
- **OWASP:** A05 Security Misconfiguration
- **Location:** `src/index.ts:75` — `app.get('/api/health', ...)`
- **Description:** The `/api/health` endpoint is publicly accessible (no `requireAuth`) and returns `{ status: 'ok', env: NODE_ENV, timestamp: ... }`. Leaking `NODE_ENV` confirms whether the server is running in development mode (which enables the `X-Dev-Admin` and `X-Dev-User` bypasses). Note: SWA requires authentication for all `/api/*` routes per `staticwebapp.config.json`, so this endpoint is only reachable if the App Service URL is accessed directly (see F01).
- **Mitigation:** Remove `env: NODE_ENV` from the health check response, or gate the endpoint behind `requireAuth`.
- **Status:** Open

---

### F10 — CSV injection in export endpoint
- **Severity:** Low
- **OWASP:** A03 Injection
- **Location:** `src/routes/export.ts:18-23`
- **Description:** The CSV export builds rows by string concatenation without escaping values. If a display name begins with `=`, `+`, `-`, or `@` (common CSV formula injection characters), opening the export in Microsoft Excel or Google Sheets could trigger formula execution. Exploitation requires both a user with a malicious display name to win a category and an admin to open the CSV in a vulnerable application.
- **Mitigation:** Wrap each string field in double quotes and escape internal double quotes. Prefix formula-initiating characters if the value starts with `=`, `+`, `-`, or `@`.
- **Status:** Open

---

### F11 — NODE_ENV falls back to 'development' if env var not set
- **Severity:** Low
- **OWASP:** A05 Security Misconfiguration
- **Location:** `src/index.ts:28`
- **Description:** `const NODE_ENV = process.env.NODE_ENV ?? 'development';` — if `NODE_ENV` is not set, the server operates in development mode, activating the `X-Dev-User` bypass in `requireAuth` and the `X-Dev-Admin` bypass in `requireAdmin`, effectively disabling all authentication and authorization. The Bicep template sets `NODE_ENV=production` explicitly, so this is not a risk in formal Azure deployments.
- **Mitigation:** Default to `'production'` instead of `'development'`, or fail fast if `NODE_ENV` is not set to an expected value.
- **Status:** Open

---

### F12 — SQLite on App Service persistent storage with no encryption-at-rest or backup
- **Severity:** Info
- **OWASP:** A02 Cryptographic Failures (data-at-rest)
- **Location:** `infra/modules/appservice.bicep:43` — `SQLITE_PATH=/home/data/hat-voting.db`
- **Description:** The SQLite database is stored in `/home/data/` which maps to Azure App Service persistent storage (Azure Files share). This storage is not encrypted at rest by default on the Free tier App Service Plan (`F1`), is not backed up automatically, and will be lost if the App Service resource is deleted. The data contains voting records and participant names.
- **Mitigation:** For the Free tier, no encryption-at-rest upgrade is available. Accept this risk given the low sensitivity of voting data, or upgrade to a Basic/Standard plan. Implement periodic database backup via a scheduled Azure Function or Logic App.
- **Status:** Accepted (low sensitivity data on internal tool)

---

### F13 — 5 moderate npm vulnerabilities in frontend dev dependencies
- **Severity:** Info
- **OWASP:** A06 Vulnerable & Outdated Components
- **Location:** `frontend/package-lock.json` — `@vitest/ui`, `esbuild`, `vite` (dev dependencies)
- **Description:** `npm audit` reports 5 moderate-severity vulnerabilities in dev dependencies:
  - `esbuild <=0.24.2` — GHSA-67mh-4wv8-2f99: dev server accepts cross-origin requests (development server only, CVSS 5.3)
  - `vite <=6.4.1` — GHSA-4w7w-66w2-5vf9: path traversal in optimized deps `.map` handling (dev server only)
  - `@vitest/ui` — moderate via `vitest` dependency chain
  All 3 packages are dev-only and not bundled into the production build.
- **Mitigation:** No immediate action required. Update `vite` to `^6.x` and `@vitest/ui` to `^4.x` in the next maintenance window.
- **Status:** Accepted (dev-only, not shipped to production)

---

### F14 — GET /api/me perpetually re-enters every authenticated user into the hat
- **Severity:** Low
- **OWASP:** A04 Insecure Design
- **Location:** `backend/src/routes/me.ts:31` — `UPDATE participants SET name = ?, in_hat = 1 WHERE entra_id = ?`
- **Description:** Every call to `GET /api/me` (triggered on every page load) unconditionally sets `in_hat = 1` for the authenticated user. After an admin executes `POST /api/participants/clear-hat` (which sets all `in_hat = 0`), any participant who opens or refreshes the app immediately re-enters the hat. This prevents `clear-hat` from being used as a persistent per-user exclusion mechanism. This behaviour is **intentional by design** — the DrawTab confirmation dialog explicitly states: *"They will automatically re-enter when they open the app."* The only durable per-user removal is participant deletion.
- **Mitigation:** No remediation required for the current design intent. If future requirements introduce per-user exclusion (e.g., "remove participant X from this week only"), a separate `excluded_until` or `manually_excluded` flag should be added that `GET /api/me` does not overwrite.
- **Status:** Accepted (intentional design — documented for future reference)

---

### F15 — JSON.parse without try/catch in HistoryTab render path
- **Severity:** Low
- **OWASP:** A08 Software & Data Integrity Failures
- **Location:** `frontend/src/components/admin/HistoryTab.tsx:31-32`
- **Description:** The HistoryTab component calls `JSON.parse(entry.drawn_names)` and `JSON.parse(entry.results)` directly in the render path without a try/catch block. If a history row contains malformed JSON (e.g., due to a manual DB edit, migration bug, or data corruption), the parse throws an uncaught exception and crashes the component, rendering the History tab unusable. The data is sourced from the application's own SQLite database and is not directly user-controlled. Risk is low but non-zero given SQLite is a file on filesystem storage.
- **Mitigation:** Wrap the two `JSON.parse` calls in a try/catch and render a graceful fallback for malformed rows:
  ```tsx
  let drawnNames: string[] = [];
  let results: Record<string, { winner: string | null }> = {};
  try {
    drawnNames = JSON.parse(entry.drawn_names) as string[];
    results = JSON.parse(entry.results) as Record<string, { winner: string | null }>;
  } catch {
    return <div key={entry.week} className="card" style={{ color: 'var(--color-error)' }}>Week {entry.week} — history data corrupted</div>;
  }
  ```
- **Status:** Open

---

## OWASP Top 10 Checklist

| # | Risk | Status | Notes |
|---|------|--------|-------|
| A01 | Broken Access Control | ✅ Pass | F01 mitigated: `ipSecurityRestrictions` added in `appservice.bicep`. Admin endpoints protected by server-side session. All routes in staticwebapp.config.json require authenticated role. `POST /api/participants/clear-hat` gated by `requireAuth + requireAdmin` ✅. `GET /api/me` upsert scoped to authenticated user's own `entra_id` ✅. |
| A02 | Cryptographic Failures | ⚠️ Warn | F02: SHA-256 without salt for admin password (Medium, Open). F12: SQLite not encrypted at rest on Free tier (Info, Accepted). Session cookies httpOnly + secure + sameSite:strict ✅. TLS enforced via httpsOnly:true in Bicep ✅. |
| A03 | Injection | ⚠️ Warn | All DB queries use better-sqlite3 prepared statements — no SQL injection ✅. F10: CSV injection in export endpoint (Low, Open). No eval() or dynamic code execution ✅. All new queries in me.ts and participants.ts parameterized ✅. |
| A04 | Insecure Design | ⚠️ Warn | F03: No rate limiting on admin login (Medium, Open). F08: No CSRF token — mitigated by sameSite:strict + SWA auth (Low, Accepted). F14: `in_hat=1` perpetual re-entry on `GET /api/me` — intentional design, no durable per-user hat exclusion via clear-hat (Low, Accepted). |
| A05 | Security Misconfiguration | ⚠️ Warn | F06: Missing HTTP security headers (Medium, Open). F09: /api/health leaks NODE_ENV unauthenticated (Low, Open). F11: NODE_ENV defaults to 'development' (Low, Open). CORS restricted to FRONTEND_URL ✅. Socket.IO CORS uses FRONTEND_URL ✅. Dev bypasses gated on NODE_ENV=development ✅. |
| A06 | Vulnerable Components | ⚠️ Warn | Backend: npm audit 0 Critical/High/Moderate ✅. Frontend: 5 Moderate in dev-only dependencies (Info, Accepted). Lock files committed ✅. No new packages introduced in this session ✅. |
| A07 | Identification & Authentication Failures | ⚠️ Warn | F04 mitigated: `req.session.regenerate()` called before `isAdmin = true`. F05: SESSION_SECRET insecure fallback (Medium, Open). `formatDisplayName` confirmed display-only — not used in `isSuperUser`, auth comparisons, or DB keys ✅. SWA Entra ID auth enforced ✅. No credentials in source code ✅. |
| A08 | Software & Data Integrity | ⚠️ Warn | F15: `JSON.parse` without try/catch in `HistoryTab.tsx:31-32` (Low, Open). backend/.env gitignored ✅. package-lock.json committed ✅. Bicep secrets @secure() ✅. No new external scripts or CDN imports ✅. |
| A09 | Security Logging & Monitoring | ❌ Fail | F07: No logging of auth failures, admin rejections, or destructive actions (Medium, Open). No structured logging framework. |
| A10 | Server-Side Request Forgery (SSRF) | ✅ Pass | No outbound HTTP requests from backend to user-controlled URLs. All external I/O is SQLite reads/writes. Socket.IO is inbound-only. `clearHat()` targets same-origin API only ✅. |

---

## Snyk Scan

Snyk CLI is not installed in this environment. `npm audit` was run as a substitute:

### Backend — `npm audit` Results

```
0 vulnerabilities (0 Critical, 0 High, 0 Moderate, 0 Low)
132 production dependencies audited
```

✅ No vulnerabilities found in backend production or dev dependencies.

### Frontend — `npm audit` Results

```
5 vulnerabilities (0 Critical, 0 High, 5 Moderate)
15 production dependencies audited
280 dev dependencies audited
```

| Package | Severity | Advisory | Notes |
|---------|----------|----------|-------|
| `esbuild <=0.24.2` | Moderate | GHSA-67mh-4wv8-2f99 | Dev server only. Not shipped. |
| `vite <=6.4.1` | Moderate | GHSA-4w7w-66w2-5vf9 | Dev server path traversal. Not shipped. |
| `@vitest/ui <=0.0.122` | Moderate | Via vitest dependency | Test UI. Dev only. Not shipped. |

**Production impact:** None. All 5 moderate findings are in dev-only tooling not bundled into the production build.

**Recommendation:** Install Snyk CLI (`npm install -g snyk`) and run `snyk test` and `snyk code test` in both `backend/` and `frontend/` directories before final release for a full static analysis pass.

---

## Remediation Checklist for Developer

Ordered by priority:

| # | Finding | Severity | Action |
|---|---------|----------|--------|
| 1 | F01 — App Service publicly accessible | High | ✅ Resolved — `ipSecurityRestrictions` added in `appservice.bicep` |
| 2 | F04 — Session fixation | Medium | ✅ Resolved — `req.session.regenerate()` added before `isAdmin = true` in `admin.ts` |
| 3 | F05 — SESSION_SECRET fallback | Medium | Add startup validation: fail fast if `SESSION_SECRET` is not set or < 32 chars |
| 4 | F11 — NODE_ENV defaults to development | Low | Change default from `'development'` to `'production'` in `index.ts:28` |
| 5 | F02 — SHA-256 without salt | Medium | Replace with bcrypt (next milestone acceptable — admin password is a single shared secret) |
| 6 | F03 — No rate limiting on login | Medium | Add `express-rate-limit` to `/api/admin/login` |
| 7 | F06 — Missing security headers | Medium | Add `helmet` middleware to `index.ts` |
| 8 | F07 — No security logging | Medium | Add console logging for auth failures, 403s, and destructive admin operations |
| 9 | F09 — Health endpoint info leak | Low | Remove `env: NODE_ENV` from health check response |
| 10 | F10 — CSV injection | Low | Quote and escape all CSV field values in `export.ts` |
| 11 | F15 — JSON.parse without try/catch in HistoryTab | Low | Wrap `JSON.parse` calls in try/catch with graceful fallback in `HistoryTab.tsx:31-32` |
| 12 | F14 — in_hat=1 re-entry design | Low | Accepted — document in SPEC.md that clear-hat is not a per-user exclusion mechanism; add per-user exclusion flag if future requirements demand it |

---

## Sign-Off

🛡️ **Auditor Agent** — 2026-04-06 (Re-audit)

F01 (High) and F04 (Medium) confirmed resolved. No Critical or High findings remain.

The 5 remaining Medium findings (F02, F03, F05, F06, F07) and 3 open Low findings (F09, F10, F11) are non-blocking for release. F05 and F11 carry meaningful risk if the application is deployed outside of the Bicep pipeline and should be treated as high priority within the Medium band.

---

🛡️ **Auditor Agent** — 2026-04-10 (Session Re-audit)

**Session scope:** Socket.IO path change, `GET /api/me` upsert, `POST /api/participants/clear-hat`, `formatDisplayName` utility and all consumer components (Header, DrawTab, WinnersTab, ParticipantsTab, HistoryTab, PoolPanel, DrawnPanel, VotingPanel), AdminPage tab wiring, `api/index.ts` `clearHat()`, `useSocket.ts`, `vite.config.ts` proxy.

**Result: PASS — Release remains APPROVED**

0 new Critical findings. 0 new High findings. 0 new Medium findings. 2 new Low findings (F14, F15) — both non-blocking.

- **F14** (Low, Accepted): `in_hat=1` perpetual re-entry is intentional design — documented, no fix required.
- **F15** (Low, Open): `JSON.parse` without try/catch in `HistoryTab.tsx:31-32` — fix recommended but non-blocking.
- **`formatDisplayName`** confirmed display-only at every call site — never used for auth decisions, `isSuperUser` checks, or DB keys.
- **`clear-hat`** endpoint correctly guarded by `requireAuth + requireAdmin`.
- All new DB queries are parameterized. No new packages introduced.

The 5 open Medium findings (F02, F03, F05, F06, F07) and 5 Low findings (F09, F10, F11, F14-Accepted, F15-Open) remain non-blocking.

🚀 Release Manager may proceed.
