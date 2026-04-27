# PLATFORM.md — Canada KG → LBS Order Management PoC

**Version:** 1.0  
**Date:** April 13, 2026  
**Status:** Pending User Approval  
**Author:** 🏛️ Architect

---

## 1. Work Category

| Classification | Value |
|---------------|-------|
| **Category** | Application |
| **Domain** | Sales |
| **Capability** | Order Management |
| **Delivery Type** | Proof of Concept (PoC) |
| **Multi-category?** | No — single category |

**Rationale:** All SPEC.md user journeys describe human interaction with a browser-based UI: selecting items, entering quantities, reviewing an order, generating exports and EDI files. No data integration between systems, no analytical notebooks, no standalone BI dashboard. This is a single-category Application project.

The PoC delivery type does not override the domain classification — it constraints the infrastructure tier and scopes out auth and persistence, but the work is still an Application.

---

## 2. Platform & Hosting

| Layer | Decision | Rationale |
|-------|----------|-----------|
| **Frontend** | Azure Static Web Apps — React + TypeScript | Default pro-code web application platform. All logic (conversion, export, EDI generation) runs client-side. |
| **Build Tooling** | Vite | Modern React build tool. Fast HMR for PoC development iteration. Standard for new React projects. |
| **Backend** | **None** | NF7 explicitly scopes out production integration and authentication. All computation (conversion math, file generation, EDI string formatting) is executable in the browser. No API, no server process. |
| **SWA APIs** | **None** | Not required. No server-side endpoints are needed — the backend routing decision (`< 5 endpoints, no DB → SWA Built-in APIs`) does not apply because there are zero endpoints. |

### Why No Backend?

The backend routing decision tree asks: *"Is the API trivial (< 5 endpoints, no DB)?"* The answer here is stronger than trivial — there are **zero** endpoints. Every capability in the SPEC maps entirely to client-side computation:

| Capability | Implementation | Server needed? |
|-----------|---------------|----------------|
| kg → lbs conversion | `kg × 2.20462262185` (pure math) | No |
| Order state management | React state (useState / useReducer) | No |
| Excel export | SheetJS (`xlsx`) NPM library | No |
| Word export | `docx` NPM library | No |
| PDF export | `jsPDF` NPM library | No |
| EDI 855 / 810 generation | Custom string formatter (X12 segments) | No |
| Audit logging | In-memory array + `console.log` | No |

Adding a backend for this PoC would be over-engineering. If this project is promoted to production, a backend (Azure App Service .NET) will be required for authentication, persistence, and EDI transmission.

---

## 3. Persistence

| Tier | Decision |
|------|----------|
| **Persistence Tier** | **None — in-memory session state only** |

**Rationale:** NF7 explicitly states: *"The application does not need to authenticate users, persist data between sessions, or integrate with production systems."* All application state lives in React component state for the duration of the browser session. If the user refreshes, state resets — this is the accepted PoC behavior (OQ-4 is a low-priority open question; NF7 governs for now).

**Persistence signal evaluation:**

| Signal | Answer | Implication |
|--------|--------|-------------|
| P1 — User count | 1 (single CSR session at a time) | Browser tier |
| P2 — Data complexity | No relational joins; seed catalog is static | In-memory |
| P3 — Multi-device | Not required | In-memory |
| P4 — Shared data | No multi-user concurrent writes | In-memory |
| P5 — Data volume | 6 seed items, 1 order in progress | In-memory |
| P6 — Compliance | None for PoC | N/A |
| P7 — Integration | None (explicitly out of scope per NF7) | N/A |

**Seed catalog** (6 items, per SPEC Section 7) is bundled as a TypeScript constant in the application code per F23 and NF5. The conversion factor is a named constant per NF5.

**If OQ-4 is resolved to require within-session persistence across refreshes**, `localStorage` (Browser tier) may be added without changing any other platform decision. This does not require a PLATFORM.md revision — it is within the same Browser tier boundary.

---

## 4. Frontend Technology Stack

All of the following are approved technologies within the React + TypeScript (Azure SWA) platform selection. The client-side export and EDI libraries are NPM packages (implementation details), not platform technologies, and do not require exception requests.

| Technology | Version Guidance | Purpose |
|-----------|-----------------|---------|
| **React** | 18+ | UI component model |
| **TypeScript** | 5+ | Type safety — mandatory for all new frontend code |
| **Vite** | Latest stable | Build tooling, dev server, HMR |
| **SheetJS (`xlsx`)** | Latest stable | Excel (.xlsx) export — F11, F14 |
| **jsPDF** | Latest stable | PDF (.pdf) export — F13, F14 |
| **`docx`** (docx.js) | Latest stable | Word (.docx) export — F12, F14 |
| **Custom X12 formatter** | N/A (bespoke) | EDI 855 / 810 string generation — F15–F19 |
| **React Router** | v6+ | Multi-screen navigation (6 screens per PROTOTYPE.md) |

**No external UI component library is prescribed here** — Designer will specify component choices in PLAN.md consistent with the design system.

---

## 5. Infrastructure

| Resource | Technology | Tier |
|----------|-----------|------|
| **Frontend hosting** | Azure Static Web Apps | Free / Standard (PoC — Free tier sufficient) |
| **CI/CD** | SWA GitHub Actions (auto-generated) | N/A |
| **Backend** | None | N/A |
| **Database** | None | N/A |
| **Key Vault** | None | N/A (no secrets; no auth; no connection strings) |
| **Application Insights** | Optional | PoC — browser console logging sufficient per OQ-6 |

**Bicep scope:** Single resource — one Azure Static Web App. Minimal template. Platform Engineer will produce infrastructure-as-code even for this minimal footprint (consistent with SC14 — automation over manual click-ops).

---

## 6. Design Approach

| Decision | Value |
|----------|-------|
| **DDD** | **No** |
| **Service Architecture** | Not applicable (DDD: No) |
| **API Style** | Not applicable (no backend) |

**DDD signal evaluation:**

| Signal | Assessment |
|--------|-----------|
| Business logic complexity | Low — the core rule is deterministic math (`kg × 2.20462262185`) applied consistently. No state machines, no complex workflows, no branching domain rules. |
| Bounded contexts | One — Order Management (single concern: kg→lb orders). No distinct business areas requiring separate models. |
| Persistence tier | None — below even the Browser tier where DDD would not be warranted. |
| Expected lifespan | Short-lived PoC — not a long-lived evolving system. |

**Conclusion:** DDD would add ceremony with zero benefit here. A layered architecture is sufficient: `components → hooks → services → utils`. Agents must NOT introduce DDD patterns (aggregates, domain events, repositories, bounded contexts).

---

## 7. Identity & Authorization

| Decision | Value |
|----------|-------|
| **Identity Provider** | **N/A — PoC (NF7 explicit scope-out)** |
| **Authorization Mode** | **N/A — PoC** |

**Governing constraint:** NF7 states: *"The application does not need to authenticate users."* Authentication is explicitly out of scope for this PoC. This is an accepted business risk for an internal demonstration environment.

**Production path note:** If this application is promoted beyond PoC, authentication is mandatory per platform standards. The production identity provider would be **Entra ID** (internal enterprise users). Authorization mode would be **Stub (Roles Config)** updated to real RBAC. This must be scoped as a separate task in any production engagement — it cannot be deferred silently.

---

## 8. Security Notes

Authentication is out of scope, but the following security controls remain **mandatory** even for this PoC. These map to the OWASP Top 10 and must be addressed in PLAN.md.

| # | Control | Requirement | OWASP |
|---|---------|-------------|-------|
| **SC2** | Observability | In-memory event log for all conversion, export, and EDI generation events per NF3/F20/F21/F22. Browser console logging acceptable for PoC (OQ-6 confirmed). | — |
| **SC7** | Defense in Depth | Application layer only (no network or data layers for this PoC). React JSX's default output escaping provides XSS protection at the render layer. | A03 |
| **SC8** | Secure by Design | Input validation for weight and quantity fields must be scaffolded as part of the conversion engine (NF4, F5) — not deferred to a polish phase. | A03 |
| **SC9** | Least Exposure | SWA serves static assets only. No server-side endpoints exposed. CSP headers configured in `staticwebapp.config.json` to restrict script sources. | A05 |
| **SC11** | Auditability | Every conversion, export, and EDI event logged with timestamp, inputs, outputs, and precision level used (F20, F21, F22). Log stored in-memory; exportable for PoC validation. | — |
| **SC12** | Fail Securely | User-facing error messages are generic (e.g., "Invalid input"). Stack traces and internal error details must not be rendered to the DOM. | A05 |
| **SC13** | Data Protection | No PII is handled. Seed catalog is non-sensitive product data. No data is written to localStorage, cookies, or any external service. Session state resets on refresh. | A02 |
| **SC14** | Automation | CI pipeline (SWA GitHub Actions) must include `npm run lint` and `npm test` gates. No manual deployments to Azure. | — |
| **SC15** | App Security | Input validation on all user-supplied fields (weight, quantity). Validation logic lives in the conversion engine module (NF4/NF5). No SQL queries anywhere (no DB). No CSRF surface (no auth session, no mutations to a server). | A03 |

**N/A items for this PoC:**

| # | N/A Reason |
|---|-----------|
| SC1 — Security First (auth) | Auth explicitly scoped out per NF7. Security posture is limited by design for PoC. Documented here. |
| SC3 — Separation of Duties | N/A — single-tier browser app with no service principals, no DB credentials, no server-side roles. |
| SC4 — Least Privilege | N/A — no RBAC, no DB accounts, no API permissions. No privilege model exists for a static SPA. |
| SC5 — Zero Trust / JWT | N/A — no auth per NF7. No tokens. If promoted to production, Entra ID + MSAL required. |
| SC6 — Ownership | Documented in this PLATFORM.md. |
| SC10 — Identity Provider | N/A for PoC. Production path: Entra ID. |

---

## 9. Open Questions — Platform Impact Assessment

These carry over from SPEC.md Section 10 with platform impact ratings:

| OQ | Question | Platform Impact | Recommendation |
|----|---------|----------------|---------------|
| OQ-1 | Preferred tech stack | **Resolved** — React + TypeScript + Vite, no backend | — |
| OQ-2 | EDI full-precision field width cap | None — implementation detail for Developer | Cap at 6dp for EDI fields; document as a configurable constant |
| OQ-3 | Pricing data (EDI 810 unit price) | None — seed data / UX decision | Recommend placeholder price in seed data; CSR can override in order entry |
| OQ-4 | Session persistence on refresh | **Minor** — if required, adds `localStorage` (Browser tier, no new infrastructure) | Default: no persistence per NF7. Stakeholder decision. |
| OQ-5 | Export branding | None — implementation detail | Plain formatted documents sufficient for PoC |
| OQ-6 | Logging sink | None — browser console confirmed sufficient for PoC | In-memory log + console; no server-side sink needed |

---

## 10. Agent Roster

### Plan Phase

| Agent | Role |
|-------|------|
| ⚡ **Developer** | Architecture plan, component design, data flow, conversion engine design, export strategy, EDI structure, testing strategy (unit) |
| 🎨 **Designer** | Screen layout refinement, component specifications, mobile-first responsive design, design system tokens |
| 🏗️ **Platform Engineer** | Bicep template for Azure SWA, CI/CD pipeline (SWA GitHub Actions), CSP header configuration |
| 🧪 **Tester** | Testing strategy, unit test specifications for conversion engine (NF4), export consistency tests (SC-3/SC-7), EDI structural validation plan |

### Implement Phase

| Agent | Role |
|-------|------|
| ⚡ **Developer** | React app scaffold, conversion engine, order state management, export generation (xlsx/docx/pdf), EDI 855/810 formatter, in-memory audit log, input validation |
| 🎨 **Designer** | Component styling, responsive layouts (mobile-first), navigation, precision selector UI |
| 🏗️ **Platform Engineer** | Bicep deployment, SWA config (`staticwebapp.config.json` with CSP), CI/CD pipeline |
| 🧪 **Tester** | Unit tests for conversion engine and all precision levels, export format tests, EDI structural validation tests, input validation tests |

**Also participates:**
- 📋 **Documentor** — Documentation pass (README, usage, conversion reference)
- 🚀 **Release Manager** — Git staging, commit, push to dev after all tests pass and user local-test gate is cleared
- 🛡️ **Auditor** — OWASP Top 10 validation before release (AUDIT.md)

---

## 11. Key Constraints for Downstream Agents

The following constraints are enforced by this PLATFORM.md and must be respected in PLAN.md and all implementation decisions:

| # | Constraint |
|---|-----------|
| C1 | **No backend.** All logic is client-side. No Azure App Service, no Azure Functions, no SWA API routes. |
| C2 | **No database.** No SQLite, MySQL, SQL Server, CosmosDB, or Fabric SQL. State is in-memory React only. |
| C3 | **No authentication.** No Entra ID, no MSAL, no JWT, no SWA authentication provider — for this PoC only. |
| C4 | **No DDD patterns.** No aggregates, repositories, domain events, or bounded-context separation. Flat layered architecture only. |
| C5 | **No production system connections.** No OMS, ERP, EDI network, or external API calls. Files are generated locally and downloaded — no transmission. |
| C6 | **Conversion factor is a named constant.** `CONVERSION_FACTOR = 2.20462262185` must be defined once in a single config/constants module per NF5. It cannot be hard-coded inline. |
| C7 | **No intermediate rounding.** All calculations use the full-precision factor for intermediate steps; rounding is applied only at display/output time per NF1. |
| C8 | **React + TypeScript mandatory.** No JavaScript files for new code. No alternative frontend frameworks. |
| C9 | **Input validation is non-negotiable.** Weight and quantity inputs must be validated before any conversion is attempted (F5, SC15). This must be in the first implementation tasks, not a polish item. |
| C10 | **CSP headers required.** `staticwebapp.config.json` must include a Content Security Policy restricting script-src to `'self'` (SC9). |

---

## 12. Decision Log

| Decision | Options Considered | Choice Made | Rationale |
|----------|------------------|-------------|-----------|
| Backend | App Service (.NET), SWA APIs, None | **None** | NF7 scopes out auth, persistence, production integration. Zero server-side endpoints required. Adding a backend would be over-engineering for a PoC. |
| Persistence | MySQL, SQLite, localStorage, None | **None (in-memory)** | NF7 explicitly states no cross-session persistence. Single-user PoC. Session state in React is sufficient. |
| Build tool | CRA, Vite, Next.js | **Vite** | Modern standard for React SPAs. Fast HMR for iteration. No server-side rendering needed (SPA fits SWA perfectly). CRA is deprecated. |
| DDD | Yes, No | **No** | PoC scope. Single bounded context. Deterministic math is the "domain logic." No long-lived evolving system. Complexity is in UI interactions and file formatting, not domain models. |
| Auth | Entra ID, None | **None (PoC)** | NF7 governs. Production path identified as Entra ID if promoted. |
| EDI generation | Server-side library, client-side string formatter | **Client-side formatter** | No backend exists. X12 format is well-specified string segments. Custom formatter is 50–100 lines; no library needed. |
