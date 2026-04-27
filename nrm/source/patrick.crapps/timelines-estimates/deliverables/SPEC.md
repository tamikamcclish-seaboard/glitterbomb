# SPEC.md — TimeLines-Estimates

> **Version:** 1.0
> **Status:** Draft
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-03

---

## Overview

TimeLines-Estimates is an interactive, single-page web application that guides a user through a structured questionnaire about a software development project, then produces a round-hour effort estimate and a calendar-day timeline. The estimation model is calibrated for **AI-assisted development** using the spec-driven development workflow (7-phase gated process) and the multi-agent team defined in this workspace. The tool runs entirely client-side with no backend dependency, making it instantly deployable as a static site.

**Why:** Estimating AI-assisted software projects is difficult because traditional estimation techniques do not account for the acceleration that AI agents provide on scaffolding, boilerplate, testing, and documentation — nor the structured overhead that a gated workflow introduces. This tool codifies that knowledge into a repeatable, transparent calculator that any team member can use to produce defensible estimates.

---

## Domain & Capability

| Level | Value |
|-------|-------|
| **Level 1 — Domain** | IT Strategy, Governance & PMO |
| **Level 2 — Capability** | Portfolio & Project Mgmt (PMO) |
| **Level 3 — Sub-Capability** | Project Delivery Frameworks |

---

## Users & Personas

| Persona | Description | Goal |
|---------|-------------|------|
| **Project Manager** | Internal PM planning upcoming work | Produce a defensible hour estimate and timeline for a new project request before it enters the intake queue |
| **Technical Lead** | Developer or architect scoping effort | Validate gut-feel estimates with a structured, repeatable model; communicate effort breakdown to stakeholders |
| **Business Stakeholder** | Non-technical requester | Understand roughly how long a request will take and what drives the timeline |

---

## User Journeys

### UJ-1 — Estimate a New Project

**Actor:** Project Manager or Technical Lead

1. User opens the TimeLines-Estimates app in a browser.
2. App displays a clean single-page form organized into collapsible sections.
3. User fills in **Project Identity** (name, description).
4. User answers **Scope** questions (number of screens/features, complexity).
5. User answers **Architecture** questions (frontend, backend, database, auth).
6. User answers **Integration** questions (third-party services, data sources).
7. User answers **Quality** questions (testing depth, security audit).
8. User answers **Workflow** questions (which spec-driven phases are needed).
9. User answers **Deployment** questions (CI/CD, IaC, environments).
10. User answers **Documentation** questions (level of documentation required).
11. As the user fills in each field, the **live estimate panel** on the right (desktop) or bottom (mobile) updates in real time — showing itemized hours per category and a running total.
12. User reviews the **Estimate Summary** showing: itemized breakdown, total hours, suggested calendar-day timeline, and the assumptions used.
13. User clicks **Copy to Clipboard** or **Export as Markdown** to capture the estimate.
14. User optionally clicks **Reset** to start a new estimate.

### UJ-2 — Adjust Assumptions

**Actor:** Technical Lead

1. User opens the **Assumptions** panel (collapsible section at the bottom of the form).
2. User adjusts global parameters:
   - Hours per work day (default: 6 productive hours)
   - AI acceleration factor (default: 0.6 — meaning AI reduces effort by 40% on applicable tasks)
   - Rework buffer percentage (default: 10%)
3. Live estimate recalculates immediately.
4. Adjusted assumptions are reflected in the exported summary.

### UJ-3 — Share an Estimate

**Actor:** Project Manager

1. User completes UJ-1.
2. User clicks **Export as Markdown**.
3. App generates a formatted markdown document with:
   - Project name and date
   - All answers provided
   - Itemized hour breakdown
   - Total hours and calendar-day timeline
   - Assumptions used
4. User pastes the markdown into a wiki page, email, or project intake form.

---

## Functional Requirements

### FR-1 — Project Identity Section

| ID | Requirement |
|----|-------------|
| FR-1.1 | The form SHALL include a **Project Name** text field (required, max 100 chars). |
| FR-1.2 | The form SHALL include a **Project Description** textarea (optional, max 500 chars). |
| FR-1.3 | The form SHALL include a **Date** field, defaulting to today's date. |

### FR-2 — Scope Section

| ID | Requirement |
|----|-------------|
| FR-2.1 | The form SHALL ask **"How many distinct screens or views?"** with options: None (0), 1–3 (Small), 4–8 (Medium), 9–15 (Large), 16+ (Enterprise). |
| FR-2.2 | The form SHALL ask **"How many backend features or API endpoints?"** with options: None (0), 1–5 (Small), 6–15 (Medium), 16–30 (Large), 31+ (Enterprise). |
| FR-2.3 | The form SHALL ask **"Overall scope complexity"** with options: Simple (CRUD-only, no business logic), Moderate (some business rules, validation), Complex (significant business logic, workflows), Very Complex (domain-driven, multi-bounded-context). |

### FR-3 — Architecture Section

| ID | Requirement |
|----|-------------|
| FR-3.1 | The form SHALL ask **"Frontend needed?"** with options: No, Static HTML, React SPA, React SPA + Design System. |
| FR-3.2 | The form SHALL ask **"Backend/API needed?"** with options: No, .NET API, Node.js API, Both. |
| FR-3.3 | The form SHALL ask **"Database needed?"** with options: No, SQL Server, Cosmos DB, Both. |
| FR-3.4 | The form SHALL ask **"Authentication required?"** with options: No, Entra ID (SSO), OneLogin, Custom Auth. |
| FR-3.5 | The form SHALL ask **"Authorization model?"** with options: None, Role-based (stub), Role-based (full RBAC), Attribute-based (ABAC). |

### FR-4 — Integration Section

| ID | Requirement |
|----|-------------|
| FR-4.1 | The form SHALL ask **"Number of third-party API integrations"** with options: 0, 1–2, 3–5, 6+. |
| FR-4.2 | The form SHALL ask **"Data source integrations (Fabric, IBM i, SQL Server)"** with options: 0, 1–2, 3–5, 6+. |
| FR-4.3 | The form SHALL ask **"Real-time / event-driven requirements?"** with options: No, Webhooks only, Full event-driven (SignalR/WebSockets). |

### FR-5 — Quality Section

| ID | Requirement |
|----|-------------|
| FR-5.1 | The form SHALL ask **"Testing depth"** with options: Unit tests only, Unit + Integration, Unit + Integration + E2E, Full (Unit + Integration + E2E + Performance). |
| FR-5.2 | The form SHALL ask **"Security audit required?"** with options: No, OWASP Top 10 (Web), OWASP Top 10 (Web + LLM), Full audit (OWASP + Snyk + Penetration). |
| FR-5.3 | The form SHALL ask **"Accessibility compliance?"** with options: Basic (semantic HTML), WCAG 2.1 AA, WCAG 2.1 AAA. |

### FR-6 — Workflow Phases Section

| ID | Requirement |
|----|-------------|
| FR-6.1 | The form SHALL display all 7 spec-driven phases as toggleable items, each defaulting to ON: Specify, Prototype, Classify, Plan, Tasks, Implement, Release. |
| FR-6.2 | Each phase toggle SHALL show the responsible agent icon and name (e.g., "🔍 Business Analyst — Specify"). |
| FR-6.3 | The Implement phase SHALL NOT be toggleable (always ON) — it is mandatory. |
| FR-6.4 | When a phase is toggled OFF, its hours are removed from the estimate and the corresponding line item disappears from the summary. |

### FR-7 — Deployment Section

| ID | Requirement |
|----|-------------|
| FR-7.1 | The form SHALL ask **"CI/CD pipeline needed?"** with options: No, Basic (build + deploy), Full (build + test + scan + deploy). |
| FR-7.2 | The form SHALL ask **"Infrastructure-as-Code needed?"** with options: No, Bicep (Azure), Terraform, Other. |
| FR-7.3 | The form SHALL ask **"How many environments?"** with options: 1 (Dev only), 2 (Dev + Prod), 3 (Dev + Staging + Prod), 4+ (Dev + QA + Staging + Prod). |

### FR-8 — Documentation Section

| ID | Requirement |
|----|-------------|
| FR-8.1 | The form SHALL ask **"Documentation level"** with options: Minimal (README only), Standard (README + API docs), Comprehensive (README + API docs + Wiki + Data dictionary), Full (all of above + Architecture Decision Records). |

### FR-9 — Assumptions Panel

| ID | Requirement |
|----|-------------|
| FR-9.1 | The form SHALL include a collapsible **Assumptions** panel with editable global parameters. |
| FR-9.2 | **Productive hours per day** — numeric input, default 6, range 1–10. |
| FR-9.3 | **AI acceleration factor** — slider 0.0–1.0, default 0.6. Display as percentage: "AI reduces applicable effort by {(1 - factor) × 100}%". At 0.6, display "AI reduces applicable effort by 40%". |
| FR-9.4 | **Rework buffer** — percentage input, default 10%, range 0–50%. |
| FR-9.5 | Changing any assumption SHALL immediately recalculate all estimates. |

### FR-10 — Estimation Algorithm

| ID | Requirement |
|----|-------------|
| FR-10.1 | The algorithm SHALL compute hours for each category independently, then sum for the total. |
| FR-10.2 | Each category's hours = **base hours × complexity multiplier × AI factor (where applicable) + rework buffer**. |
| FR-10.3 | The AI factor SHALL only be applied to tasks that AI agents accelerate (see FR-10.7). AI factor is applied as: `hours × AI_acceleration_factor`. |
| FR-10.4 | The rework buffer SHALL be applied to the post-AI-adjusted total: `total × (1 + rework_buffer_pct)`. |
| FR-10.5 | All final hour values SHALL be rounded to the nearest whole hour. |
| FR-10.6 | Calendar days = `ceil(total_hours / productive_hours_per_day)`. |
| FR-10.7 | **AI-accelerated tasks** (AI factor applies): Frontend scaffolding, Backend scaffolding, Database schema, Auth setup, Unit tests, Integration tests, E2E tests, Documentation, IaC templates, CI/CD pipelines. |
| FR-10.8 | **Human-paced tasks** (AI factor does NOT apply): Requirements gathering (Specify), Prototype review & iteration, Architecture classification (Classify), Plan review & approval, Stakeholder communication, Manual testing & UAT, Security penetration testing, Production deployment verification. |

### FR-10A — Base Hours Table

The following base hours define the starting estimate for each category at the **Small** scope level with **Simple** complexity. These are pre-AI-discount hours.

| Category | Sub-item | Base Hours (Small/Simple) | AI-Accelerated? |
|----------|----------|--------------------------|-----------------|
| **Workflow: Specify** | Requirements + SPEC.md | 4 | No |
| **Workflow: Prototype** | PROTOTYPE.md + HTML wireframe | 6 | Partial (wireframe yes, review no — use 0.8 blend) |
| **Workflow: Classify** | PLATFORM.md | 2 | No |
| **Workflow: Plan** | PLAN.md | 4 | No |
| **Workflow: Tasks** | TASKS.md | 2 | No |
| **Workflow: Release** | Git ops + deployment | 3 | Partial (0.8 blend) |
| **Frontend** | React SPA scaffold | 8 | Yes |
| **Frontend** | Design system integration | 6 | Yes |
| **Frontend** | Per-screen implementation | 4 / screen | Yes |
| **Backend** | API scaffold (.NET or Node) | 6 | Yes |
| **Backend** | Per-endpoint implementation | 2 / endpoint | Yes |
| **Database** | Schema design + migrations | 4 | Yes |
| **Auth** | Entra ID / OneLogin setup | 4 | Yes |
| **Auth** | RBAC full implementation | 8 | Partial (0.8 blend) |
| **Auth** | ABAC implementation | 12 | Partial (0.7 blend) |
| **Integration** | Per third-party API | 6 / integration | Partial (0.8 blend) |
| **Integration** | Per data source | 8 / source | Partial (0.8 blend) |
| **Integration** | Event-driven (SignalR/WS) | 10 | Partial (0.7 blend) |
| **Testing** | Unit tests | 6 | Yes |
| **Testing** | Integration tests | 8 | Yes |
| **Testing** | E2E tests | 10 | Partial (0.8 blend) |
| **Testing** | Performance tests | 8 | No |
| **Security** | OWASP Top 10 audit | 4 | Partial (0.8 blend) |
| **Security** | OWASP + LLM audit | 6 | Partial (0.8 blend) |
| **Security** | Full audit (+ Snyk + Pen) | 12 | No |
| **Deployment** | Basic CI/CD | 3 | Yes |
| **Deployment** | Full CI/CD | 6 | Yes |
| **Deployment** | IaC (Bicep/Terraform) | 6 | Yes |
| **Deployment** | Per additional environment | 2 / env | Yes |
| **Documentation** | Minimal (README) | 1 | Yes |
| **Documentation** | Standard (+ API docs) | 3 | Yes |
| **Documentation** | Comprehensive (+ Wiki + DD) | 6 | Yes |
| **Documentation** | Full (+ ADRs) | 10 | Yes |

### FR-10B — Scope Multipliers

| Scope Level | Screens | Endpoints | Multiplier |
|-------------|---------|-----------|------------|
| None | 0 | 0 | 0.0 (category not applicable) |
| Small | 1–3 | 1–5 | 1.0 |
| Medium | 4–8 | 6–15 | 1.5 |
| Large | 9–15 | 16–30 | 2.2 |
| Enterprise | 16+ | 31+ | 3.0 |

### FR-10C — Complexity Multipliers

| Complexity | Multiplier |
|------------|------------|
| Simple | 1.0 |
| Moderate | 1.3 |
| Complex | 1.7 |
| Very Complex | 2.2 |

### FR-10D — AI Acceleration Application

For items marked **Yes** (fully AI-accelerated):
```
adjusted_hours = base_hours × AI_factor
```

For items marked **Partial** with a blend factor (e.g., 0.8):
```
adjusted_hours = base_hours × (blend × AI_factor + (1 - blend) × 1.0)
```

For items marked **No** (human-paced):
```
adjusted_hours = base_hours × 1.0
```

Where `AI_factor` is the global assumption (default 0.6).

### FR-11 — Live Estimate Panel

| ID | Requirement |
|----|-------------|
| FR-11.1 | The app SHALL display a **live estimate panel** that updates in real time as the user changes any input. |
| FR-11.2 | The panel SHALL show an **itemized breakdown** grouped by category (Workflow, Frontend, Backend, Database, Auth, Integration, Testing, Security, Deployment, Documentation). |
| FR-11.3 | Each line item SHALL show: category name, sub-item, calculated hours. |
| FR-11.4 | The panel SHALL show the **subtotal** (pre-rework-buffer hours). |
| FR-11.5 | The panel SHALL show the **rework buffer** line (hours added). |
| FR-11.6 | The panel SHALL show the **grand total** in hours (bold). |
| FR-11.7 | The panel SHALL show the **estimated calendar days** based on hours-per-day assumption. |
| FR-11.8 | The panel SHALL show the **estimated date range** (start = today, end = today + calendar days). |
| FR-11.9 | Categories with 0 hours SHALL be hidden from the breakdown. |

### FR-12 — Export & Copy

| ID | Requirement |
|----|-------------|
| FR-12.1 | The app SHALL provide a **Copy to Clipboard** button that copies the full estimate summary as plain text. |
| FR-12.2 | The app SHALL provide an **Export as Markdown** button that downloads a `.md` file with the full estimate. |
| FR-12.3 | The exported markdown SHALL include: project name, date, all form answers, itemized breakdown, totals, assumptions, and a disclaimer that the estimate is AI-generated and should be reviewed. |
| FR-12.4 | The app SHALL show a brief toast/notification confirming copy or export success. |

### FR-13 — Reset

| ID | Requirement |
|----|-------------|
| FR-13.1 | The app SHALL provide a **Reset** button that clears all form inputs to defaults and resets the estimate to 0. |
| FR-13.2 | The Reset button SHALL require a confirmation ("Are you sure? This will clear all fields.") before executing. |

---

## Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NFR-1 | The app SHALL run entirely **client-side** — no backend, no database, no API calls for v1. |
| NFR-2 | The app SHALL be deployable as a **static site** (Azure Static Web Apps, GitHub Pages, or any static host). |
| NFR-3 | The app SHALL be a **React SPA** built with Vite. |
| NFR-4 | The app SHALL be **responsive** — usable on desktop (1200px+), tablet (768px–1199px), and mobile (< 768px). |
| NFR-5 | On desktop, the form and estimate panel SHALL be displayed **side by side** (form left, estimate right). On mobile, the estimate panel SHALL appear below the form as a sticky summary bar. |
| NFR-6 | The estimate panel SHALL update within **100ms** of any input change (no perceptible lag). |
| NFR-7 | The app SHALL follow the **Seaboard design system** (primary blue #02519B, accent orange #F0682E, Lato font). |
| NFR-8 | The app SHALL meet **WCAG 2.1 AA** accessibility requirements (keyboard navigation, screen reader support, 4.5:1 contrast). |
| NFR-9 | The app SHALL have **no external runtime dependencies** — all estimation logic runs in the browser with no network calls. |
| NFR-10 | The app SHALL persist form state to **localStorage** so partially completed estimates survive page refresh. |
| NFR-11 | The app bundle size SHALL be under **500KB gzipped** (excluding development dependencies). |

---

## Seed Data

The app does not require seed data in the traditional sense, but the following defaults should be built into the estimation engine:

| Parameter | Default Value |
|-----------|--------------|
| Productive hours per day | 6 |
| AI acceleration factor | 0.6 |
| Rework buffer | 10% |
| Default complexity | Simple |
| Default scope | Small |

An example pre-filled estimate should be available as a **"Load Example"** button that populates the form with a realistic medium-complexity project (React SPA + .NET API + SQL Server + Entra ID auth + standard testing + basic CI/CD), producing approximately 80–120 total hours as a sanity-check reference.

---

## Out of Scope

| Item | Rationale |
|------|-----------|
| Backend / API | v1 is a purely client-side tool. A backend for saving/sharing estimates may come in v2. |
| User accounts / login | No auth needed for a static estimation tool. |
| Multi-user collaboration | Each user produces their own estimate independently. |
| Integration with project management tools (Azure DevOps, Jira) | Future enhancement — not v1. |
| Historical estimate tracking | No persistence beyond localStorage in v1. |
| Custom estimation models | v1 uses a single hardcoded model. Configurable models may come in v2. |
| Print-optimized layout | Export to markdown is sufficient for v1. |

---

## Success Criteria

| ID | Criterion | Measurement |
|----|-----------|-------------|
| SC-1 | A user can complete a full estimate in **under 5 minutes**. | Manual testing — stopwatch from first input to export. |
| SC-2 | The estimate output matches the documented algorithm (FR-10) with **zero calculation errors**. | Unit tests covering all estimation paths with expected outputs. |
| SC-3 | The form is **fully usable on mobile** (375px viewport) without horizontal scrolling. | Manual testing on mobile viewport. |
| SC-4 | Exported markdown renders correctly when pasted into **Azure DevOps wiki, GitHub, or any standard markdown viewer**. | Manual verification of exported .md in 2+ viewers. |
| SC-5 | The live estimate panel updates with **no perceptible delay** when changing any input. | Manual testing — no visible lag on input change. |
| SC-6 | All **WCAG 2.1 AA** checks pass. | Automated axe-core audit returns 0 violations. |
| SC-7 | The app loads in **under 2 seconds** on a standard broadband connection. | Lighthouse performance score ≥ 90. |

---

## Open Questions

| # | Question | Impact | Proposed Default |
|---|----------|--------|-----------------|
| OQ-1 | Should the base hours table be editable by the user (power-user mode), or hardcoded for v1? | If editable, adds ~8 hours of UI work for an advanced settings panel. | Hardcoded for v1; "Load Example" demonstrates the model. |
| OQ-2 | Should the app support saving multiple estimates side-by-side for comparison? | Adds state management complexity and UI for a comparison view. | Out of scope for v1; single estimate at a time. |
| OQ-3 | Should estimates include a Gantt-style visual timeline in addition to the text summary? | Adds charting library dependency and significant UI work. | Text-only timeline for v1; visual timeline in v2. |
| OQ-4 | Should the app include tooltips or info icons explaining each question for non-technical users? | Relatively low effort (~4 hours) but adds to UI density. | Yes — include contextual help tooltips. Recommend for v1. |
| OQ-5 | Should the "hours per day" assumption account for meetings/overhead separately, or is 6 hours sufficient as a blended rate? | Affects timeline accuracy. | 6 hours is a good blended default; user can adjust. |
