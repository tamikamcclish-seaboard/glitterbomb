# Security Audit — Claude API Spend Dashboard

**Date:** April 17, 2026
**Auditor:** 🛡️ Auditor Agent
**Version:** v1.0.0-pre-release
**Scope:** Local-only single-user prototype (no cloud deployment)

---

## Summary

| Category | Status | Notes |
|----------|--------|-------|
| OWASP Top 10 (Web) | ⚠️ 2 Medium | All Critical/High: none |
| npm audit — backend | ✅ 0 vulnerabilities | 119 prod deps, 15 dev deps |
| npm audit — frontend | ✅ 0 vulnerabilities | 70 prod deps, 317 dev deps |
| Snyk dependency scan | ⚠️ Not run | Snyk CLI not installed — see A06 |
| Snyk code scan | ⚠️ Not run | Snyk CLI not installed — see A06 |
| Release Gate | ✅ **PASS** | No Critical or High findings |

---

## OWASP Top 10 Findings

### A01 Broken Access Control — ⚠️ MEDIUM

**Status:** Conditional pass — Medium finding documented below.

**What passes:**
- `authGuard` middleware applied on all spend and key-read routes: `GET /api/spend`, `GET /api/spend/keys`, `POST /api/spend/refresh`, `GET /api/keys`
- `DEMO_MODE` bypass in `authGuard` is intentional design (local single-user, no multi-user context)
- No IDOR risk — key IDs are Anthropic-assigned, not sequential integers
- No directory traversal — file paths constructed from `__dirname` constants only

**Finding M1 — Missing `authGuard` on groups and key-assignment mutation routes**

| Attribute | Value |
|-----------|-------|
| Severity | **Medium** |
| File | `backend/src/routes/groups.ts`, `backend/src/routes/keys.ts` |
| Routes affected | `POST /api/groups`, `PATCH /api/groups/:id`, `DELETE /api/groups/:id`, `PATCH /api/keys/:id/group` |

**Detail:** These four routes lack `authGuard` middleware. Any HTTP client that can reach the server can create, rename, or delete group labels and reassign API key groupings without an authenticated session. The actual API key and spend data remain protected. However, combined with the `0.0.0.0` binding issue (see A05/M2), these routes are reachable by any host on the local network — not just localhost.

**Evidence:**
```typescript
// groups.ts — no authGuard on any route
groupsRouter.get('/', (_req, res) => { ... });
groupsRouter.post('/', (req, res, next) => { ... });       // ← unprotected write
groupsRouter.patch('/:id', (req, res, next) => { ... });   // ← unprotected write
groupsRouter.delete('/:id', (req, res, next) => { ... });  // ← unprotected write

// keys.ts — GET has authGuard, PATCH does not
keysRouter.get('/', authGuard, ...);          // ← protected ✓
keysRouter.patch('/:id/group', (req, ...) => { ... });  // ← unprotected write
```

**Remediation:** Add `authGuard` to `POST /api/groups`, `PATCH /api/groups/:id`, `DELETE /api/groups/:id`, and `PATCH /api/keys/:id/group`. Also apply `authGuard` to `GET /api/groups` (group names could assist network mapping of key assignments).

---

### A02 Cryptographic Failures — ✅ PASS

- API key stored in Windows Credential Manager via `keytar` — OS-level AES-256 encryption
- `sanitize()` middleware applied in `AuthService.validate()`, `SpendService.fetchFromAnthropic()`, and `errorHandler` before any log write or HTTP response
- Masked key (`••••xxxx`) is the only form returned to the frontend — raw key never leaves the backend process
- No TLS — localhost-only use case; HTTPS on loopback would require a self-signed cert, which is out of scope for this prototype. If ever network-exposed, TLS is required
- `autoComplete="off"` and `spellCheck={false}` on the `ApiKeyInput` component — prevents browser autofill / credential suggestion

---

### A03 Injection — ✅ PASS (with Low finding)

**What passes:**
- `CacheService` uses `better-sqlite3` prepared statements exclusively — `.prepare('... WHERE cache_key = ?').get(cacheKey)` — no string concatenation SQL
- No `eval()` or `Function()` calls found in any backend or frontend file
- Date/timezone query params (`start`, `end`, `tz`) are consumed by Luxon for bucketing — never interpolated into SQL or shell commands
- React renders all values as text nodes — no `dangerouslySetInnerHTML`

**Finding L1 — Group name lacks length and character validation**

| Attribute | Value |
|-----------|-------|
| Severity | **Low** |
| File | `backend/src/routes/groups.ts`, `backend/src/services/GroupService.ts` |

**Detail:** Group name input is `.trim()`-checked for emptiness and uniqueness but has no maximum length limit or character allowlist. A caller could submit a 1 MB group name or a name containing control characters. Impact is confined to the local `groups.json` file. Non-exploitable in any meaningful way for a local prototype, but worth closing before any network deployment.

**Remediation:** Add `if (name.length > 100) throw new GroupError(...)` check in `GroupService.createGroup()` and `renameGroup()`.

---

### A04 Insecure Design — ✅ PASS

- API key is never persisted in source code, `.env` files, or config committed to source control
- In-memory storage (`AuthService._key`) — cleared on `clearKey()` and `disconnect()`
- `sanitize()` applied defensively at all output boundaries — belt-and-suspenders approach
- Local-only architecture is appropriate for the single-user prototype scope documented in `SPEC.md` NF6 and NF7
- Threat model documented in `PLAN.md`

---

### A05 Security Misconfiguration — ⚠️ MEDIUM

**What passes:**
- CORS origin restricted to `http://localhost:5173` — correctly rejects cross-origin requests from other origins
- `errorHandler` sanitizes all error messages before response — no stack trace or path leakage to HTTP clients
- No debug endpoints left exposed (no `/api/debug`, no verbose introspection routes)
- `dotenv` config loaded without committing `.env` to source control

**Finding M2 — Server binds to `0.0.0.0` instead of `127.0.0.1`**

| Attribute | Value |
|-----------|-------|
| Severity | **Medium** |
| File | `backend/src/index.ts:29` |

**Detail:** `app.listen(PORT, ...)` with no host argument defaults to `0.0.0.0` — the server accepts connections on **all** network interfaces, including WiFi and Ethernet adapters. The intended design (SPEC.md NF6, PLATFORM.md exception) is a localhost-only prototype. The `0.0.0.0` binding means any host on the same LAN can reach the backend. This directly amplifies the A01/M1 finding: unauthenticated group/key-assignment mutations are now reachable from other machines, not just the local machine.

**Evidence:**
```typescript
// index.ts:29
app.listen(PORT, () => {
  console.log(`[server] Claude Spend backend running on http://localhost:${PORT}`);
```

**Remediation:** Bind explicitly to `127.0.0.1`:
```typescript
app.listen(PORT, '127.0.0.1', () => {
  console.log(`[server] Claude Spend backend running on http://localhost:${PORT}`);
```

**Additional low-priority note:** No HTTP security headers present (CSP, X-Frame-Options, X-Content-Type-Options). These are not applicable to a localhost prototype but should be added if the app is ever network-exposed. The `helmet` middleware package (0 deps) would cover all of these in one line.

---

### A06 Vulnerable & Outdated Components — ⚠️ NOTED (Snyk not available)

**npm audit results:**

| Package set | Critical | High | Moderate | Low | Total deps |
|-------------|----------|------|----------|-----|-----------|
| Backend | 0 | 0 | 0 | 0 | 134 |
| Frontend | 0 | 0 | 0 | 0 | 387 |

**Snyk status:** Snyk CLI is not installed on this machine. `snyk test` (dependency CVE scan) and `snyk code test` (static analysis) could not be run. npm audit is the fallback and shows a clean bill of health.

**Note for production promotion:** Snyk scans must be run before any network or production deployment. Install via `npm install -g snyk` and authenticate with `snyk auth`. This is non-blocking for the local prototype release because:
1. npm audit confirms 0 known CVEs in all dependency trees
2. The app is not network-exposed in its intended deployment model

---

### A07 Identification and Authentication Failures — ✅ PASS

- No session tokens, JWTs, or session cookies — the single API key model is appropriate for a single-user local tool
- API key validated against the live Anthropic `/v1/organizations` endpoint before acceptance — not trust-on-first-use
- No credentials hardcoded in source code — confirmed by full source review
- In-memory key cleared on `AuthService.clearKey()` and frontend `disconnect()` action
- No user registration, no password hashing — out of scope for single-user local tool

---

### A08 Software and Data Integrity Failures — ✅ PASS

- `package-lock.json` present and committed for both frontend and backend — deterministic installs
- No deserialization of untrusted external data — `CacheService` only parses data it wrote locally; `GroupService` reads/writes local `groups.json`
- No CI/CD pipeline (local prototype — out of scope per PLATFORM.md exception)
- npm packages sourced from the public npm registry with lock file integrity verification

---

### A09 Security Logging and Monitoring Failures — ✅ PASS (with Info note)

**What passes:**
- `sanitize()` applied in `errorHandler` for all error code paths — key patterns scrubbed from every HTTP error response
- `sanitize()` applied in `SpendService.fetchFromAnthropic()` before constructing error objects
- `sanitize()` applied in `AuthService.validate()` before re-throwing Anthropic errors
- No PII logged — data contains only Anthropic-assigned key IDs (already masked), spend dollar amounts, and operational timestamps

**Finding I1 — KeyringService `console.warn` leaks system capability state**

| Attribute | Value |
|-----------|-------|
| Severity | **Informational** |
| File | `backend/src/services/KeyringService.ts:14` |

**Detail:** On startup, if `keytar` fails to load, a `console.warn` is emitted: `"[KeyringService] keytar unavailable. OS keyring features disabled."` This is visible in the local terminal and reveals that keytar is not functioning. Risk is negligible for a local single-user tool — a local user already has OS-level access to this information. No action required.

---

### A10 Server-Side Request Forgery (SSRF) — ✅ PASS

- The only outbound HTTP calls originate from `AuthService` and `SpendService`, both targeting the hardcoded URL `https://api.anthropic.com` — not user-supplied
- No route accepts a URL parameter that is forwarded to an HTTP client
- axios timeout configured: 10 seconds (validate), 30 seconds (spend fetch)
- No HTTP redirect-following configuration — axios default `maxRedirects` is 5 (standard, no arbitrary redirect amplification)

---

## Dependency Audit

### Backend — `source/anthropicSpend/backend`

```
Command: node npm-cli.js audit --json
Result:  0 Critical, 0 High, 0 Moderate, 0 Low
         119 production dependencies, 15 dev dependencies
```

✅ Clean. No known CVEs across all 134 backend packages.

### Frontend — `source/anthropicSpend/frontend`

```
Command: node npm-cli.js audit --json
Result:  0 Critical, 0 High, 0 Moderate, 0 Low
         70 production dependencies, 317 dev dependencies
```

✅ Clean. No known CVEs across all 387 frontend packages.

### Snyk Scans

| Scan | Status | Reason |
|------|--------|--------|
| `snyk test` (dependency CVE) | ⚠️ Not run | Snyk CLI not installed |
| `snyk code test` (static analysis) | ⚠️ Not run | Snyk CLI not installed |

**Action before production promotion:** Install Snyk CLI and run both scans. Non-blocking for this local prototype release given clean npm audit results.

---

## Findings Summary

| Severity | Count | Findings |
|----------|-------|---------|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 2 | M1: Missing authGuard on groups/key-assignment routes; M2: Server binds to 0.0.0.0 |
| Low | 1 | L1: Group name lacks length/character validation |
| Informational | 1 | I1: KeyringService console.warn on keytar unavailability |

---

## Remediation Backlog

| ID | Severity | OWASP | Finding | Recommended Fix |
|----|----------|-------|---------|----------------|
| M1 | Medium | A01 | `authGuard` missing on `POST/PATCH/DELETE /api/groups` and `PATCH /api/keys/:id/group` | Add `authGuard` middleware to all four routes |
| M2 | Medium | A05 | Server listens on `0.0.0.0` — accessible from LAN | Change `app.listen(PORT, ...)` to `app.listen(PORT, '127.0.0.1', ...)` |
| L1 | Low | A03 | Group name has no max-length or character validation | Add `name.length > 100` guard in `GroupService.createGroup()` and `renameGroup()` |
| I1 | Info | A09 | `console.warn` on keytar unavailability | No action required for local prototype |

**Priority:** M2 is a one-character fix. M1 adds four `authGuard` references. Both recommended before any demo on a shared network.

---

## Release Decision

### ✅ APPROVED — Cleared for release as local prototype

**Reason:** No Critical or High findings were identified. All two Medium findings are confined to the unauthenticated groups/key-assignment routes and server binding — neither exposes the Anthropic API key, spend data, or any sensitive information. The spend and key-read routes that access API data are correctly guarded.

**Conditions on this approval:**
1. App must be run in the intended localhost-only configuration (no port forwarding, no network bridging)
2. Medium findings M1 and M2 should be addressed before any demo on a shared/corporate network
3. Snyk CLI must be installed and both scans run clean before promoting to any non-local deployment

---

**Signed:** 🛡️ Auditor Agent
**Date:** April 17, 2026
