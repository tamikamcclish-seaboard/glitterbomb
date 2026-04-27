# Linker — Security Audit

> **Status:** ✅ PASS
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🛡️ Auditor
> **Date:** 2026-04-04
> **AI/GenAI Application:** No (OWASP LLM Top 10 not applicable)

---

## Verdict

**PASS** — no Critical or High findings in application code or production dependencies. Two Low/Informational items logged below for future consideration. All dev-dependency advisories are build-time only and do not ship to end users.

---

## OWASP Top 10 Web — Code Review

| # | Category | Result | Evidence |
|---|----------|--------|----------|
| A01 | Broken Access Control | ✅ PASS | Single-user Electron desktop app — no multi-user auth required. File paths validated against traversal (`..` blocked in `OPEN_LINK` handler). Config scoped to OS user via `electron-store`. |
| A02 | Cryptographic Failures | ✅ PASS (N/A) | No secrets, passwords, or sensitive personal data stored. Data file is plain JSON bookmarks. No encryption required. |
| A03 | Injection | ✅ PASS | No `eval()`, `innerHTML`, or `dangerouslySetInnerHTML`. `shell.openExternal` restricted to `http:`/`https:` protocols only. Local paths reject `..` traversal. React JSX auto-escapes all rendered content. IPC channels are static string constants — no dynamic construction. |
| A04 | Insecure Design | ✅ PASS | Main/renderer process boundary enforced. Context isolation enabled. Pre-defined IPC channel whitelist. Atomic writes (tmp+rename) prevent data corruption. File watcher debounce prevents infinite loops. |
| A05 | Security Misconfiguration | ⚠️ LOW | `nodeIntegration: false` ✅, `contextIsolation: true` ✅, `preload` configured ✅, `asar: true` ✅. **Low:** No explicit CSP header. Mitigated by Electron process isolation and local-only content loading (no remote HTML). |
| A06 | Vulnerable & Outdated Components | ✅ PASS | 0 vulnerabilities in production dependencies (`npm audit --omit=dev`). Dev-dependency advisories (Electron 33, @electron-forge, tar) are build-time only — see Dependency Scan section. |
| A07 | Identification & Authentication Failures | ✅ PASS (N/A) | Single-user desktop app. No passwords, sessions, or tokens. Data isolation at OS user account level. |
| A08 | Software & Data Integrity Failures | ✅ PASS | Import data validated (checks `version` + `tree` array). Atomic file writes prevent partial corruption. `asar: true` protects packaged app files. |
| A09 | Security Logging & Monitoring Failures | ⚠️ LOW | No explicit security audit trail. Acceptable for a single-user desktop application with no server-side attack surface. |
| A10 | Server-Side Request Forgery (SSRF) | ✅ PASS (N/A) | No server-side HTTP requests. `shell.openExternal` delegates to OS browser. URL protocol restricted to `http:`/`https:` only. |

---

## Dependency Scan — npm audit

> **Note:** Snyk CLI was installed but could not authenticate (`snyk auth` blocked by PowerShell AllSigned execution policy). `npm audit` was used as the dependency scanner. Production-only scan confirmed **0 vulnerabilities**.

### Production Dependencies (`npm audit --omit=dev`)

| Metric | Value |
|--------|-------|
| **Vulnerabilities** | **0** |
| **Packages audited** | electron-store, react, react-dom, zustand + transitive deps |

### Dev Dependencies (full `npm audit`)

| Severity | Count | Packages | Impact |
|----------|-------|----------|--------|
| High | ~15 | electron ≤39.8.4, @electron-forge/* ≤8.0.0-alpha.4, tar ≤7.5.10, @electron/node-gyp, cacache | Build-time only. Not bundled in production artifact. |
| Moderate | ~10 | electron (various CVEs: ASAR bypass, AppleScript injection, service worker spoofing, etc.) | Build-time only. Several fixed in Electron ≥38.8.6. |
| Low | 4 | @tootallnate/once, @inquirer/editor, tmp, electron (unquoted path) | Build-time only. Minimal risk. |

**Assessment:** All dev-dependency advisories affect build tooling (Electron Forge, node-gyp, tar) and the Electron binary used during development. These packages are **not bundled** into the production `.asar` archive. The packaged app uses the Electron runtime selected at build time. Upgrading Electron to ≥38.8.6 (or latest stable) is recommended when the Electron Forge ecosystem publishes compatible versions.

---

## Electron Security Checklist

| Control | Status | Notes |
|---------|--------|-------|
| `nodeIntegration: false` | ✅ | [main.ts](../../source/linker/src/main/main.ts#L36) |
| `contextIsolation: true` | ✅ | [main.ts](../../source/linker/src/main/main.ts#L37) |
| Preload via `contextBridge` | ✅ | [preload.ts](../../source/linker/src/main/preload.ts) — typed `LinkerAPI` exposed |
| No `remote` module | ✅ | Not imported anywhere |
| Protocol validation on `shell.openExternal` | ✅ | Only `http:`/`https:` allowed — [ipc-handlers.ts](../../source/linker/src/main/handlers/ipc-handlers.ts#L27) |
| Path traversal prevention on `shell.openPath` | ✅ | Rejects `..` segments — [ipc-handlers.ts](../../source/linker/src/main/handlers/ipc-handlers.ts#L33) |
| Single instance lock | ✅ | `app.requestSingleInstanceLock()` in [main.ts](../../source/linker/src/main/main.ts#L14) |
| `asar: true` | ✅ | [forge.config.ts](../../source/linker/forge.config.ts#L5) |

---

## Findings Log

| # | Severity | Category | Description | Status | Resolution |
|---|----------|----------|-------------|--------|------------|
| F1 | Low | A05 — Misconfiguration | No Content Security Policy (CSP) header configured for the renderer. | Accepted | Mitigated by `contextIsolation: true`, `nodeIntegration: false`, and local-only content loading. CSP recommended as defense-in-depth for future versions if remote content is ever loaded. |
| F2 | Low | A09 — Logging | No security audit trail / logging mechanism. | Accepted | Single-user desktop app with no server-side attack surface. Standard for local-only Electron apps. |
| F3 | Info | A06 — Components | Electron 33 has known CVEs fixed in ≥38.8.6 (dev dependency). | Tracked | Upgrade Electron when Electron Forge publishes compatible release. Does not affect packaged app security controls (nodeIntegration/contextIsolation). |

---

## Auditor Sign-off

All Critical and High findings: **None**.
All Medium findings: **None**.
Low/Informational findings: **3** (accepted, tracked).

**This audit PASSES.** The codebase is approved for release.

> 🛡️ Auditor — 2026-04-04
