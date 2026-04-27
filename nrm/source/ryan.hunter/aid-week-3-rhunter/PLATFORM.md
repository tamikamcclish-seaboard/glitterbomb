# PLATFORM.md — FarmSupply Marketplace v2

**Project:** FarmSupply Marketplace v2  
**Phase:** 3 — Classify  
**Author:** 🏛️ Architect  
**Date:** 2026-04-15  

---

## Work Category

**Application** — Single-file client-side web application.

Users interact via a browser UI: browsing catalogs, placing orders, managing favorites, scheduling deliveries, and administering supplies. All 16 user journeys describe screen-based interactions by Farm Managers, Regional Managers, and Admins.

No integration, analysis, or visualization categories apply. The embedded dashboard (UJ5) and CSV export (UJ10) are coded UI features within the application — not separate BI or data platform concerns.

---

## Platform Selection

### Hosting

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | Single self-contained HTML file (file:// or static serve) | NF1 mandates a single HTML file with inline CSS + JS. No build tools, no bundler, no framework. Opened directly in the browser. |
| **Backend** | None | Spec explicitly excludes server-side backend (Out of Scope). All logic is client-side JavaScript. |
| **Infrastructure** | None | No cloud resources, no Azure services, no deployment pipeline. File is distributed directly. |

**Why not SWA/App Service?** This is an AID training week prototype — a single HTML file demo application. Cloud hosting and infrastructure would violate NF1 (single file), NF6 (no network requests), and the project's scope.

### Persistence

| Tier | Technology | Rationale |
|------|-----------|-----------|
| **Browser** | localStorage | NF2 mandates localStorage for all state (farms, supplies, orders, favorites, cart, preferences, stock levels, announcements, schedules, reservations). No multi-device sync, no shared data between users, no compliance requirements. Single-user browser-only storage is the correct tier. |

**Signal assessment (P1–P7):**
- P1 User count: 1 (single browser session) → Browser tier
- P2 Data complexity: Flat JSON objects, no relational joins → Browser tier
- P3 Multi-device: No → Browser tier
- P4 Shared data: No → Browser tier
- P5 Data volume: <1K rows (80 farms, 15 supplies, handful of orders) → Browser tier
- P6 Compliance: No → Browser tier
- P7 Integration: No external systems → Browser tier

---

## Design Approach

**DDD: No**

| Signal | Assessment |
|--------|-----------|
| Business logic complexity | UI-driven CRUD with simple discount calculation. No rich domain rules, workflows, or state machines. |
| Bounded contexts | Single concern — supply ordering within one HTML file. |
| Persistence tier | Browser (localStorage). DDD is never warranted at this tier. |
| Expected lifespan | AID training week prototype. Short-lived demo. |

Agents must NOT introduce domain-driven design patterns (aggregates, domain events, bounded contexts, repositories) into this project.

---

## Identity & Authorization

**None required.**

Per SPEC.md Out of Scope: "User authentication / login — the app uses role switching (farm-user / admin) without real auth." The app provides a UI toggle between Farm Manager and Admin roles with no identity provider. This is acceptable for a single-file demo application with no server, no shared data, and no network connectivity.

---

## Security Considerations

Despite the minimal platform footprint, these security controls apply:

| Control | Applies? | Implementation |
|---------|----------|---------------|
| **XSS Prevention** | Yes | NF7: All HTML output escaped via the existing `esc()` function. All dynamic content rendered through this function — no raw innerHTML with user-supplied data. |
| **CSV Injection** | Yes | NF8: CSV export must sanitize cell values that start with `=`, `+`, `-`, `@` to prevent formula injection when opened in Excel. |
| **localStorage Limits** | Awareness | No sensitive data in localStorage (no tokens, passwords, PII beyond farm names already in the seed data). Storage quota ~5MB is sufficient for this data volume. |
| **Zero Trust / Auth / RBAC** | No | No server, no API, no tokens. Role switching is a UI convenience, not a security boundary. |
| **Network Security** | N/A | NF6: No network requests. No CORS, no HTTPS, no API endpoints. |

---

## Constraints on Downstream Agents

| Constraint | Rationale |
|-----------|-----------|
| **Single HTML file** | NF1. All CSS inline in `<style>`, all JS inline in `<script>`. No external files, imports, or modules. |
| **No build tools** | No npm, no Vite, no Webpack, no TypeScript compiler. Vanilla HTML/CSS/JS only. |
| **No external dependencies** | NF6. No CDN links, no `<script src="">`, no fetch/XHR calls. Zero network requests. |
| **No server** | No Express, no API routes, no database connections. The `backend/` and `frontend/` directories in the repo are legacy artifacts from a prior approach — they are NOT part of this project. |
| **localStorage only** | NF2. All state read/written via `localStorage`. No IndexedDB, no cookies for data storage. |
| **Escape all output** | NF7. Use the existing `esc()` function for all dynamic HTML rendering. |
| **Responsive design** | NF4. Must function at 320px–1920px. Mobile-first patterns where appropriate. |
| **Accessibility** | NF5. Keyboard navigation, focus trapping in modals, sufficient color contrast in light and dark mode. |

---

## Agent Roster

### Plan Phase

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | Sole planning agent. Produces PLAN.md covering architecture of the single HTML file (code organization within the file, state management patterns, CSS structure, JS module pattern, feature implementation approach). |

**Why only Developer?**
- 🎨 Designer — Already completed the prototype (PROTOTYPE.md with 16 screen wireframes). Design work is done.
- 🏗️ Platform Engineer — No infrastructure to provision. No Bicep, no Azure resources.
- 🔌 Integrator — No data pipelines, no external system connections.
- 🧊 Modeler — No data modeling needed. Flat JSON in localStorage.

### Implement Phase

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | Implements all features in the single HTML file per PLAN.md. |
| 🧪 Tester | Validates features against SPEC.md success criteria. Manual testing in browser (no test framework — single HTML file has no test runner). |
| 🛡️ Auditor | Security review: XSS escaping coverage, CSV injection prevention, localStorage handling. Produces AUDIT.md. |

---

## Summary

| Dimension | Decision |
|-----------|----------|
| Category | Application |
| Hosting | Single HTML file (file:// protocol, no server) |
| Persistence | Browser tier — localStorage |
| DDD | No |
| Identity | None (UI role toggle) |
| API Style | N/A (no API) |
| Service Architecture | N/A |
| Plan Agents | ⚡ Developer |
| Implement Agents | ⚡ Developer, 🧪 Tester, 🛡️ Auditor |
