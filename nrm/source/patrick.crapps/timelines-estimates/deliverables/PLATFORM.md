# PLATFORM.md — TimeLines-Estimates

> **Version:** 1.0
> **Status:** Draft
> **Author:** 🏛️ Architect
> **Date:** 2026-04-03

---

## Work Category

| Category | Applies? | Rationale |
|----------|----------|-----------|
| **Application** | ✅ Yes | Users interact via a single-page web form to produce effort estimates. All user journeys describe clicking, typing, and viewing results in a browser. |
| Integration | ❌ No | No data movement between systems. No pipelines, feeds, or ETL. |
| Analysis | ❌ No | No exploratory data work, notebooks, or ML. |
| Visualization | ❌ No | No dashboards, reports, or BI tooling. The estimate panel is a computed summary, not a visualization artifact. |

**Single-category project.** No multi-category sections needed.

---

## Platform Selection

### Frontend

| Decision | Selection | Rationale |
|----------|-----------|-----------|
| Framework | **React + TypeScript** | Default pro-code frontend per technology landscape. SPEC.md NFR-3 explicitly requires React SPA. |
| Build Tool | **Vite** | SPEC.md NFR-3 explicitly requires Vite. Fast dev server, optimized builds, < 500KB gzipped target (NFR-11). |
| Design System | **Seaboard** | SPEC.md NFR-7. Primary #02519B, accent #F0682E, Lato font. |

### Backend

**None.** SPEC.md NFR-1 mandates entirely client-side execution for v1. No API, no Azure App Service, no Azure Functions. All estimation logic runs in the browser.

### API Style

**N/A.** No backend, no API.

---

## Persistence Tier

| Signal | Value | Assessment |
|--------|-------|------------|
| P1 — User count | Single user per instance | → Browser tier |
| P2 — Data complexity | Simple key-value state (form fields, assumptions) | → Browser tier |
| P3 — Multi-device | No — each browser is independent | → Browser tier |
| P4 — Shared data | No — each user produces their own estimate | → Browser tier |
| P5 — Data volume | < 100 values | → Browser tier |
| P6 — Compliance | None | → Browser tier |
| P7 — Integration | None | → Browser tier |

**Tier: Browser — localStorage**

All seven persistence signals point to the browser tier. localStorage provides simple, synchronous persistence for form state survival across page refreshes (SPEC.md NFR-10). No IndexedDB needed — the data model is flat key-value.

---

## Hosting

| Decision | Selection | Rationale |
|----------|-----------|-----------|
| Platform | **Azure Static Web Apps (Free tier)** | Default hosting for React SPAs per technology landscape. SPEC.md NFR-2 requires static site deployment. Free tier supports custom domains, HTTPS, and global CDN. |
| Environments | **1 (Production only)** | Single static tool with no backend. Dev testing is localhost via Vite. No staging environment warranted for v1. |
| IaC | **None for v1** | SWA Free tier can be provisioned via Azure Portal or a single `az staticwebapp create` command. Bicep is overkill for one static resource. |

---

## Authentication

**None required.** SPEC.md explicitly scopes authentication as out of scope — no user accounts, no login, no shared data. The tool is a public/internal static page with no sensitive data.

No identity provider selection needed. No authorization model needed.

---

## Design Approach (DDD Decision)

| Signal | Assessment | Points to |
|--------|------------|-----------|
| Business logic complexity | Pure arithmetic estimation engine — no workflows, no state machines, no business rules beyond a formula | DDD: No |
| Bounded contexts | Single concern — estimation calculation | DDD: No |
| Persistence tier | Browser (localStorage) | DDD: No |
| Expected lifespan | Utility tool, may evolve but scope is narrow | DDD: No |

**DDD: No.** All four signals point away from DDD. This is a single-purpose client-side calculator. Agents MUST NOT introduce domain-driven patterns (aggregates, domain events, bounded contexts, repositories).

**Service Architecture: N/A.** No backend, no enterprise tier, no services to inventory.

---

## Technology Stack

| Layer | Technology | Version / Notes |
|-------|-----------|----------------|
| Language | **TypeScript** | Strict mode. Default for all pro-code frontend. |
| Framework | **React** | Functional components, hooks only. No class components. |
| Build | **Vite** | Dev server + production build. Target < 500KB gzipped. |
| Styling | **CSS Modules** | Scoped styles, Seaboard design tokens as CSS custom properties. No CSS-in-JS runtime overhead. |
| State | **React state (useState/useReducer)** | No external state library needed. Single-page form with derived calculations. |
| Persistence | **localStorage** | Form state auto-save on input change. |
| Testing | **Vitest + React Testing Library** | Unit tests for estimation engine. Integration tests for form ↔ estimate panel interaction. |
| Accessibility | **axe-core** | Automated WCAG 2.1 AA audit in CI. |
| Linting | **ESLint + Prettier** | TypeScript-aware rules, consistent formatting. |

### Excluded Technologies (with rationale)

| Technology | Why excluded |
|-----------|-------------|
| Redux / Zustand / Jotai | Unnecessary for single-page form state. useState + useReducer suffices. |
| Tailwind CSS | Not part of Seaboard design system. CSS Modules align better with token-based design. |
| Next.js / Remix | SSR/SSG frameworks add complexity with no benefit for a client-side SPA. |
| Backend runtime | SPEC.md NFR-1 prohibits backend for v1. |
| Database | All persistence signals point to browser tier. |

---

## Agent Roster

### Planning Phase (Plan)

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | React component architecture, estimation engine design, state management approach, build configuration |
| 🧪 Tester | Testing strategy — unit test plan for estimation engine, integration test plan for form behavior, accessibility audit plan |
| 🛡️ Auditor | OWASP Top 10 (Web) checklist scoped to client-side (XSS, CSP, dependency vulnerabilities) |

### Implementation Phase (Implement)

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | React components, estimation engine, styling, localStorage integration, export/copy features |
| 🧪 Tester | Unit tests (Vitest), integration tests (React Testing Library), accessibility audit (axe-core) |
| 🛡️ Auditor | OWASP validation, dependency audit, AUDIT.md |
| 📋 Documentor | README.md, usage documentation |
| 🚀 Release Manager | Git operations, SWA deployment |

### Agents NOT Needed

| Agent | Why excluded |
|-------|-------------|
| 🎨 Designer | Prototype is approved (PROTOTYPE.md). No new design work needed — Developer implements the approved prototype. |
| 🏗️ Platform Engineer | No IaC for v1. SWA provisioning is trivial. |
| 🔌 Integrator | No integrations, no data pipelines. |
| 🧊 Modeler | No data modeling — no database, no semantic layer. |
| 📊 Analyst | No analytical work. |
| 📈 Visualizer | No BI dashboards or reports. |

---

## Constraints & Architectural Decisions

### AD-1 — Client-Side Only (v1)

**Decision:** No backend, no API, no server-side processing.
**Rationale:** The estimation engine is pure arithmetic. There is no data to protect, no shared state, no server-side computation needed. Client-side execution eliminates hosting cost, latency, and operational complexity.
**Trade-off:** No ability to save/share estimates across users or devices. Acceptable for v1 — export to markdown is the sharing mechanism.

### AD-2 — localStorage for Persistence

**Decision:** Use localStorage to persist form state across page refreshes.
**Rationale:** Simplest persistence mechanism for the browser tier. Synchronous API, no async complexity, works offline. Data is a small key-value map (< 10KB).
**Trade-off:** Data is browser-local and cleared if the user clears browser data. No cross-device sync. Acceptable for v1.

### AD-3 — No External State Management Library

**Decision:** Use React's built-in useState/useReducer for all state.
**Rationale:** The app has a single page with a form and a derived estimate panel. State flows one direction: form inputs → estimation engine → display. No complex state graphs, no async data fetching, no shared state across routes.
**Trade-off:** If v2 adds multiple pages or complex state interactions, may need to introduce a state library. That's a v2 concern.

### AD-4 — CSS Modules for Styling

**Decision:** Use CSS Modules with Seaboard design tokens as CSS custom properties.
**Rationale:** Scoped styles without runtime overhead. Design tokens (`--color-primary: #02519B`, `--color-accent: #F0682E`, `--font-family: 'Lato'`) are defined once and consumed throughout. Aligns with the Seaboard design system without adding a CSS framework dependency.
**Trade-off:** More verbose than utility-class approaches (Tailwind). Acceptable — design token consistency matters more than brevity.

### AD-5 — Static Deployment (Azure SWA Free Tier)

**Decision:** Deploy to Azure Static Web Apps Free tier.
**Rationale:** Zero-cost hosting with HTTPS, CDN, and custom domain support. GitHub Actions integration for CI/CD. No backend to manage.
**Trade-off:** Free tier has limited bandwidth (100GB/month) and 2 staging environments. Sufficient for an internal tool.

### AD-6 — Estimation Engine as Pure Functions

**Decision:** The estimation algorithm (FR-10) must be implemented as pure functions with no side effects, separate from React components.
**Rationale:** Pure functions are trivially testable — input → output with no mocking. Enables comprehensive unit test coverage of all estimation paths. Separates business logic from UI concerns.
**Constraint for Developer:** The estimation engine module must have zero React imports and zero DOM dependencies.

---

## Security Posture (Client-Side)

| OWASP Category | Applicability | Mitigation |
|----------------|---------------|------------|
| A03 — Injection | Low (no backend) | Sanitize any user input rendered as HTML (project name in export). Use React's default JSX escaping. |
| A05 — Security Misconfiguration | Medium | SWA security headers (CSP, X-Frame-Options) configured in `staticwebapp.config.json`. |
| A06 — Vulnerable Components | Medium | Dependency audit in CI (npm audit). Minimal dependency tree. |
| A07 — XSS | Low-Medium | React's JSX escaping handles most vectors. Clipboard/export logic must not use `innerHTML`. |

Full OWASP audit will be performed by 🛡️ Auditor during implementation.

---

## CI/CD

| Stage | Tool | Notes |
|-------|------|-------|
| Build | Vite (`npm run build`) | Produces static assets in `dist/`. |
| Test | Vitest (`npm run test`) | Unit + integration tests. Must pass 100% before deploy. |
| Lint | ESLint + Prettier | Enforced in CI. |
| Accessibility | axe-core | Automated a11y audit in CI. |
| Deploy | GitHub Actions → Azure SWA | Triggered on push to main. |

---

## Future Considerations (v2 — Not In Scope)

These are noted for awareness but explicitly **out of scope** for v1:

- Backend API for saving/sharing estimates
- User accounts and authentication
- Comparison view for multiple estimates
- Gantt-style visual timeline
- Editable base hours table (power-user mode)
- Integration with Azure DevOps / Jira for estimate import
