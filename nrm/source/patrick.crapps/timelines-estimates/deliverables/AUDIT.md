# AUDIT.md — TimeLines-Estimates

> **Version:** 1.0
> **Author:** 🛡️ Auditor
> **Date:** 2026-04-09
> **Scope:** OWASP Top 10 (Web) 2021

---

## Overall Verdict

**✅ PASS** — No Critical or High severity findings. Application is cleared for release.

---

## Findings Summary

| # | OWASP Cat | Severity | Description | Status |
|---|-----------|----------|-------------|--------|
| 1 | A01 | N/A | No auth required — internal estimation tool with no sensitive data or APIs | ✅ PASS |
| 2 | A02 | N/A | No secrets, API keys, PII, or credentials stored anywhere | ✅ PASS |
| 3 | A03 | Info | No injection vectors — zero `innerHTML`, `dangerouslySetInnerHTML`, `eval()`, or dynamic code execution in production code | ✅ PASS |
| 4 | A04 | Info | Input validation present — `maxLength`, `min`/`max` constraints on all inputs | ✅ PASS |
| 5 | A05 | Low | CSP present but uses `'unsafe-inline'` for `style-src`. Missing `Strict-Transport-Security` header in config (mitigated: Azure SWA adds HSTS automatically) | ✅ PASS |
| 6 | A06 | Info | `npm audit`: 0 vulnerabilities across 304 dependencies | ✅ PASS |
| 7 | A07 | N/A | No authentication in v1 (by design — internal tool) | ✅ PASS |
| 8 | A08 | Info | All assets self-hosted. No CDN scripts. `package-lock.json` committed. Dependencies from npm registry only | ✅ PASS |
| 9 | A09 | Info | Zero `console.log` statements in production code. No sensitive data logging | ✅ PASS |
| 10 | A10 | N/A | No server-side component — pure client-side SPA | ✅ PASS |

---

## npm audit Summary

```
found 0 vulnerabilities

  info: 0     low: 0     moderate: 0     high: 0     critical: 0
  total dependencies: 304 (4 prod, 301 dev)
```

---

## Detailed Assessment

### A01 — Broken Access Control

**Status: ✅ PASS (N/A)**

This is a client-side-only estimation calculator with no authentication, no API endpoints, no sensitive routes, and no backend. `staticwebapp.config.json` has `X-Frame-Options: DENY` to prevent clickjacking. `connect-src: 'none'` in CSP prevents any outbound network requests. There is no data to protect with access controls — the tool generates estimation reports from user-provided form inputs.

### A02 — Cryptographic Failures

**Status: ✅ PASS (N/A)**

No secrets, API keys, passwords, or PII are stored or transmitted. localStorage contains only form state (project name, dropdown selections, numeric sliders) — no sensitive data. No TLS configuration needed in application code; Azure SWA enforces HTTPS at the platform level.

### A03 — Injection

**Status: ✅ PASS**

Codebase search results:
- `innerHTML`: 0 matches in production code (7 matches in test files only — assertions and comments)
- `dangerouslySetInnerHTML`: 0 matches in production code (2 matches in test comments only)
- `eval()`: 0 matches anywhere
- `new Function()`: 0 matches
- `document.write()`: 0 matches

The `export.ts` module uses template literals to build markdown strings — no DOM injection. The clipboard fallback (`document.execCommand('copy')`) uses `textarea.textContent` (not `innerHTML`), which is safe against XSS. React's JSX automatically escapes interpolated values.

### A04 — Insecure Design

**Status: ✅ PASS**

Input validation is present on all user inputs:
- `ProjectIdentitySection`: `maxLength={100}` on project name, `maxLength={500}` on description
- `AssumptionsSection`: `min={1} max={12}` on hours/day, `min={0} max={1}` on AI factor, `min={0} max={0.5}` on rework buffer
- All dropdown selectors use predefined enum values via React controlled components — no freeform input reaches the calculation engine

### A05 — Security Misconfiguration

**Status: ✅ PASS (1 Low finding)**

**Security headers in `staticwebapp.config.json`:**
- `X-Content-Type-Options: nosniff` ✅
- `X-Frame-Options: DENY` ✅ (blocks clickjacking)
- `X-XSS-Protection: 1; mode=block` ✅ (legacy browser protection)
- `Referrer-Policy: strict-origin-when-cross-origin` ✅
- `Content-Security-Policy` ✅:
  - `default-src 'self'` — restricts all sources to same origin
  - `script-src 'self'` — no inline scripts, no eval
  - `connect-src 'none'` — no outbound network requests
  - `img-src 'self' data:` — images from self + data URIs only

**Low finding:** `style-src 'self' 'unsafe-inline'` allows inline styles. This is common and necessary for CSS-in-JS patterns and React's style prop. Risk is minimal — an attacker would need script execution first (blocked by `script-src 'self'`).

**Note:** `Strict-Transport-Security` (HSTS) header is not in `staticwebapp.config.json`. **Mitigated:** Azure Static Web Apps automatically enforces HTTPS and injects HSTS headers at the platform level. No action required.

**Console output:** Zero `console.log`, `console.warn`, or `console.error` statements in any production `src/` file (excluding `__tests__/`).

### A06 — Vulnerable & Outdated Components

**Status: ✅ PASS**

`npm audit` reports **0 vulnerabilities** across 304 total dependencies (4 production, 301 dev). Only 2 production dependencies: `react@^19.2.4` and `react-dom@^19.2.4` — both current. `package-lock.json` is committed to source control.

### A07 — Identification & Authentication Failures

**Status: ✅ PASS (N/A)**

No authentication implemented — by design per PLATFORM.md. This is an internal estimation tool that stores no sensitive data. Authentication is scoped out of v1.

### A08 — Software & Data Integrity Failures

**Status: ✅ PASS**

- No CDN-loaded scripts or stylesheets — all assets are self-hosted
- `index.html` references only `/favicon.svg` and `/src/main.tsx` (local paths)
- `package-lock.json` is committed — deterministic installs
- All dependencies sourced from npm public registry
- No `<script>` tags loading external resources

### A09 — Security Logging & Monitoring Failures

**Status: ✅ PASS (N/A)**

Zero `console.log` statements in production source code. No sensitive data logging. This is a client-side SPA with no server-side logging infrastructure. No security events to log (no auth, no APIs, no data mutations).

### A10 — Server-Side Request Forgery (SSRF)

**Status: ✅ PASS (N/A)**

No server-side component exists. `connect-src: 'none'` in CSP explicitly blocks all outbound network requests from the client, preventing even client-side request forgery via fetch/XHR.

---

## OWASP LLM Top 10

**N/A** — Not an AI/GenAI application per PLATFORM.md.

---

## Snyk Scan Results

> **Note:** Snyk CLI is not installed in this environment. `npm audit` was used as the dependency vulnerability scanner. For formal CI/CD gates, Snyk should be integrated into the deployment pipeline.

| Scan | Result |
|------|--------|
| Dependency scan (`npm audit`) | 0 Critical, 0 High, 0 Medium, 0 Low ✅ |
| Static analysis (Snyk Code) | Not available — Snyk CLI not installed |

---

## Auditor Sign-Off

| Item | Status |
|------|--------|
| OWASP Web Top 10 | 10/10 ✅ |
| OWASP LLM Top 10 | N/A |
| npm audit | 0 vulnerabilities ✅ |
| Blocking findings | 0 Critical, 0 High |
| Non-blocking findings | 1 Low (`'unsafe-inline'` in `style-src` CSP) |

**✅ PASS — Cleared for release.**

---

*Audit performed by 🛡️ Auditor on 2026-04-09.*
