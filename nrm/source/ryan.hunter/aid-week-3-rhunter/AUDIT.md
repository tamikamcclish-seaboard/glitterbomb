# AUDIT.md — FarmSupply Marketplace v2

**Audit Date:** 2026-04-16  
**Auditor:** Automated OWASP Review  
**Scope:** Single-file HTML application `index.html` (~5,500 lines, inline CSS + JS)

---

## T36 — Pre-release Verification

### Success Criteria (S1–S17): 17/17 PASS

| # | Criterion | Verdict |
|---|-----------|---------|
| S1 | Product detail modal with recommendations | PASS |
| S2 | Reorder items from past orders with one click | PASS |
| S3 | Order statuses visually progress through 4 stages | PASS |
| S4 | Favorites persist per farm and accessible from nav | PASS |
| S5 | Switching farms preserves previous farm's cart items | PASS |
| S6 | Usable on 375px mobile viewport | PASS |
| S7 | Dark mode toggles and persists | PASS |
| S8 | Toast notifications for specified actions | PASS |
| S9 | Admin order management + CSV export | PASS |
| S10 | Stock levels on cards + admin edit | PASS |
| S11 | Announcement banner appears and is dismissible | PASS |
| S12 | Tutorial guide with spotlight highlights | PASS |
| S13 | Single HTML file, no server | PASS |
| S14 | Schedule with frequency + regular price | PASS |
| S15 | Bulk discount tiers 2%–10% with strikethrough | PASS |
| S16 | Reserve button for out-of-stock + reservations list | PASS |
| S17 | Admin restock updates reservation status | PASS |

### User Journeys (UJ1–UJ16): 16/16 PASS

| UJ | Journey | Verdict |
|----|---------|---------|
| UJ1 | Browse & View Product Detail | PASS |
| UJ2 | Quick Reorder from History | PASS |
| UJ3 | Order Status Tracking | PASS |
| UJ4 | Favorites / Save for Later | PASS |
| UJ5 | Farm Dashboard Landing | PASS |
| UJ6 | Multi-Farm Cart | PASS |
| UJ7 | Responsive Mobile | PASS |
| UJ8 | Dark Mode | PASS |
| UJ9 | Toast Notifications | PASS |
| UJ10 | Admin Order Management | PASS |
| UJ11 | Inventory / Stock Levels | PASS |
| UJ12 | Announcement Banner | PASS |
| UJ13 | How-To Tutorial Guide | PASS |
| UJ14 | Quantity Presets | PASS |
| UJ15 | Product Scheduling | PASS |
| UJ16 | Bulk Quantity Discount | PASS |

---

## T38 — OWASP Top 10 Web Application Security (2021)

### A01 — Broken Access Control
- **Severity:** Info
- **Finding:** Admin functions are globally callable from browser console. Role check is UI-only.
- **Status:** Accepted — client-side prototype; no server auth per SPEC Out of Scope.

### A02 — Cryptographic Failures
- **Severity:** N/A
- **Finding:** No sensitive data stored. localStorage holds only UI state (cart, favorites, preferences).

### A03 — Injection
- **Severity:** Pass (remediated)
- **Findings:**
  1. **XSS — PASS.** `esc()` function uses safe `textContent→innerHTML` pattern. All 70+ `innerHTML` assignments pass user content through `esc()`. No `eval()`, `Function()`, or dynamic code execution.
  2. **CSV Injection — REMEDIATED.** `csvSanitize()` now checks `=`, `+`, `-`, `@`, `\t`, and `\r` at position 0. Prefix character changed from tab to single-quote per OWASP guidance.
  3. **DOM-based XSS — PASS.** No `location.hash`, URL parameters, or URL-derived input used anywhere.

### A04 — Insecure Design
- **Severity:** Info
- **Finding:** Prototype by design has no auth, no server, no encryption. Appropriate for stated scope.

### A05 — Security Misconfiguration
- **Severity:** Remediated
- **Finding:** CSP meta tag added: `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:`. Restricts resource loading to inline scripts/styles and data URIs only.

### A06 — Vulnerable and Outdated Components
- **Severity:** N/A
- **Finding:** Zero external dependencies. No CDN links, npm packages, or third-party libraries.

### A07 — Identification and Authentication Failures
- **Severity:** Info
- **Finding:** No authentication implemented (by design). `prompt()` input in `adminAddUser()` is `.trim()`'d and always `esc()`'d when rendered.

### A08 — Software and Data Integrity Failures
- **Severity:** Info
- **Finding:** `loadData()` uses try/catch with fallback to defaults. `Object.assign` used safely with empty object target. No prototype pollution vectors.

### A09 — Security Logging and Monitoring Failures
- **Severity:** N/A
- **Finding:** Client-side prototype with no server. No logging expected.

### A10 — Server-Side Request Forgery (SSRF)
- **Severity:** N/A
- **Finding:** Zero network requests. No `fetch`, `XMLHttpRequest`, or external URLs.

---

## Risk Summary

| Severity | Count | Details |
|----------|-------|---------|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 0 | CSP meta tag added (was 1, remediated) |
| Low | 0 | CSV sanitize hardened (was 1, remediated) |
| Info | 4 | Auth by design, console access, localStorage, insecure design accepted |
| N/A | 4 | No crypto, no components, no logging, no SSRF |

## Verdict

**PASS** — No Critical or High findings. Both actionable items (Medium CSP + Low CSV) have been remediated in this audit cycle. All 17 success criteria and 16 user journeys verified.
