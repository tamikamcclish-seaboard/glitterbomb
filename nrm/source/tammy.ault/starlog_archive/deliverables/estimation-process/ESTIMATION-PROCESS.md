# AI-Assisted Development (AID) Estimation Process

> **Version:** 1.0
> **Date:** March 24, 2026
> **Fiscal Year:** January–December
> **Blended Hourly Rate:** $80/hr
> **AI Tooling Costs:** Excluded from estimates
> **Traditional Baseline:** Fully manual development with no AI assistance

---

## Table of Contents

1. [Work Category & Complexity Classification](#section-1--work-category--complexity-classification)
2. [AI-Assisted Development (AID) Estimation Model](#section-2--ai-assisted-development-aid-estimation-model)
3. [Traditional Development Estimation Model](#section-3--traditional-development-estimation-model)
4. [Comparison Matrix & Acceleration Factors](#section-4--comparison-matrix--acceleration-factors)
5. [Annual Budget & Planning Tie-In](#section-5--annual-budget--planning-tie-in)
6. [Templates & Quick-Reference Tools](#section-6--templates--quick-reference-tools)

---

## Section 1 — Work Category & Complexity Classification

### 1.1 Work Categories

Every work request is classified into one or more of four categories. These map directly to the organization's platform-classification decision matrix and determine which agents, platforms, and estimation tables apply.

| Category | Definition | Key Signals |
|----------|-----------|-------------|
| **Application** | Users interact via a UI — forms, dashboards, CRUD, workflows. Includes frontend (React SWA, Power App) and backend (App Service .NET/Node.js) components. | User journeys describe clicking, typing, viewing. Personas are humans using a screen. Requires authentication and possibly persistence. |
| **Integration** | Data moves between systems — real-time CDC, scheduled batch ETL/ELT, API-to-lakehouse pipelines. Default platform is Microsoft Fabric. | Requirements mention "import," "sync," "replicate," "feed," "pipeline," source systems (IBM i, SQL Server, REST API). |
| **Analysis** | Exploratory data work — notebooks, statistical analysis, ML models, ad-hoc queries. Runs on Fabric or Polaris. | Requirements mention "explore," "model," "predict," "correlate," "notebook," "Python," ontology, ML. |
| **Visualization** | Presenting data — dashboards, reports, charts, KPI scorecards. Power BI is the default for complex dashboards. | Requirements mention "report," "dashboard," "chart," "KPI," "self-service BI," drill-through, DAX. |

> **Multi-category projects** are common (e.g., Application + Integration, Integration + Visualization). Each segment gets its own platform selection and estimation. Sum the effort for each segment to get the total project estimate.

### 1.2 Complexity Tiers

| Tier | Label | Description |
|------|-------|-------------|
| **T1** | Simple | Single-concern deliverable. Minimal moving parts. One data source or one screen. No complex auth, no multi-system integration. |
| **T2** | Standard | Multiple components working together. Standard auth patterns. 2–3 data sources or screens. Typical departmental scope. |
| **T3** | Complex | Cross-functional scope. Multiple integrations, persistence tiers, or user roles. Custom business rules. Enterprise data volumes. |
| **T4** | Enterprise | Organization-wide impact. Multiple bounded contexts or domains. DDD patterns. Regulatory/compliance requirements. High availability. Multiple teams consuming output. |

### 1.3 Complexity Signals by Category

#### Application Complexity Signals

| Signal | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|--------|-------------|---------------|---------------|-----------------|
| **User count** | 1 (single user) | 2–50 concurrent | 50–500 concurrent | 500+ concurrent |
| **Screens** | 1–2 | 3–6 | 7–15 | 15+ |
| **Persistence tier** | Browser (localStorage) or SQLite | MySQL (departmental) | Enterprise (SQL Server / Fabric SQL) | Enterprise + multi-database |
| **Authentication** | None or basic | Entra ID single-tenant | Entra ID + role-based access | Entra ID + RBAC + external IdP |
| **API endpoints** | 0–3 | 4–12 | 13–30 | 30+ or GraphQL |
| **External integrations** | 0 | 1 | 2–4 | 5+ |
| **DDD prescribed** | No | No | Sometimes | Yes |
| **Service architecture** | SWA APIs only | Single App Service | Multiple services | Business + Data + Utility services |

#### Integration Complexity Signals

| Signal | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|--------|-------------|---------------|---------------|-----------------|
| **Source tables** | 1 | 2–5 | 6–15 | 15+ |
| **Source systems** | 1 | 1 | 2–3 | 4+ |
| **Transformation type** | Direct mirror (no transform) | Column aliasing + type casting | Business rules + joins + SCD | Multi-domain model + conformed dims |
| **Data volume** | <100K rows | 100K–1M rows | 1M–100M rows | 100M+ rows |
| **Medallion tiers** | Bronze only | Bronze + Silver shaped | Bronze + Silver + Gold star schema | Full medallion + semantic model |
| **CDC/real-time** | No | Optional | Yes (some tables) | Yes (all tables) |
| **Cross-domain** | No | No | Yes (1 additional domain) | Yes (multiple domains) |

#### Analysis Complexity Signals

| Signal | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|--------|-------------|---------------|---------------|-----------------|
| **Notebooks** | 1 | 2–3 | 4–8 | 8+ |
| **Data sources** | 1 | 2–3 | 4–6 | 6+ |
| **Statistical methods** | Descriptive (counts, averages) | Inferential (correlation, regression) | ML models (classification, prediction) | ML pipeline (train, validate, deploy, monitor) |
| **Output** | Ad-hoc result set | Reusable notebook | Published dataset or model | Production ML endpoint or ontology objects |
| **Platform** | Fabric notebook | Fabric or Polaris notebook | Polaris + Azure ML | Multi-platform ML pipeline |

#### Visualization Complexity Signals

| Signal | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|--------|-------------|---------------|---------------|-----------------|
| **Report pages** | 1 | 2–5 | 6–12 | 12+ |
| **Data sources** | 1 | 2–3 | 4–6 | 6+ with semantic model |
| **Interactivity** | Static table or chart | Filters + slicers | Drill-through + bookmarks + RLS | Row-level security + embedded + write-back |
| **DAX complexity** | None | Basic measures | Complex calculations + time intelligence | Enterprise semantic model |
| **Platform** | HTML static or coded dashboard | Power BI single report | Power BI multi-report or Tableau | Power BI + Polaris Workshop + embedded |

### 1.4 Classification Decision Matrix

```mermaid
flowchart TD
    A[New Work Request] --> B{Does it have a UI?}
    B -->|Yes| C[Application]
    B -->|No| D{Does it move data<br/>between systems?}
    D -->|Yes| E[Integration]
    D -->|No| F{Does it explore/model data?}
    F -->|Yes| G[Analysis]
    F -->|No| H[Visualization]
    
    C --> I{Also moves data?}
    I -->|Yes| J[Application + Integration]
    I -->|No| K[Application only]
    
    E --> L{Also produces reports?}
    L -->|Yes| M[Integration + Visualization]
    L -->|No| N[Integration only]
    
    G --> O{Also produces dashboards?}
    O -->|Yes| P[Analysis + Visualization]
    O -->|No| Q[Analysis only]

    J --> R[Estimate each segment separately]
    K --> R
    M --> R
    N --> R
    P --> R
    Q --> R
    H --> R

    R --> S{Evaluate complexity signals}
    S --> T1[T1 Simple]
    S --> T2[T2 Standard]
    S --> T3[T3 Complex]
    S --> T4[T4 Enterprise]
```

---

## Section 2 — AI-Assisted Development (AID) Estimation Model

### 2.1 AID Workflow Phases

The AID workflow follows seven gated phases. Each phase requires human involvement but at varying intensities. Effort is categorized as:

- **Human-primary effort** — The human is the primary actor: gathering requirements, making decisions, reviewing, approving, conducting UAT. AI assists but doesn't drive.
- **AI-accelerated effort** — AI agents perform the primary work (coding, testing, documentation, scaffolding). The human reviews, supervises, and approves output. Human time is typically 20–30% of what traditional manual effort would be.

### 2.2 Phase Effort Breakdown

| Phase | Primary Actor | Human Role | AI Role | Effort Type |
|-------|--------------|------------|---------|-------------|
| **1. Specify** | 🔍 Business Analyst (AI) | Interview stakeholders, provide requirements, approve SPEC.md | Draft spec from interview, research existing artifacts | Human-primary |
| **2. Prototype** | 🎨 Designer (AI) | Review wireframes, provide feedback, approve PROTOTYPE.md | Generate wireframes, build interactive HTML prototype | AI-accelerated |
| **3. Classify** | 🏛️ Architect (AI) | Review platform decisions, approve PLATFORM.md | Apply classification matrices, produce PLATFORM.md | AI-accelerated |
| **4. Plan** | Domain agents (AI) | Review architecture, approve PLAN.md | Design architecture, component breakdown, testing strategy | AI-accelerated |
| **5. Tasks** | 📌 PM (AI) | Review task decomposition, approve TASKS.md | Decompose plan into ordered, testable tasks | AI-accelerated |
| **6. Implement** | Assigned agents (AI) | Review code output, run UAT, approve milestones | Write code, tests, docs; scaffold infrastructure; run audits | AI-accelerated |
| **7. Release** | 🚀 Release Manager (AI) | Final approval to push | Validate audit, run pre-push checks, push to dev | AI-accelerated |

### 2.3 AID Effort Tables by Category

> **Note:** All estimates are in **human-hours** — the time a human spends reviewing, supervising, deciding, and approving. AI compute time is excluded. Estimates are calibrated from observed AI-agent-assisted projects and should be treated as planning baselines, not guarantees.

#### Application — AID Effort (Human-Hours)

| Phase | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|-------|-------------|---------------|---------------|-----------------|
| **1. Specify** | 2–3 | 4–8 | 8–16 | 16–32 |
| **2. Prototype** | 1–2 | 3–6 | 8–16 | 16–32 |
| **3. Classify** | 0.5 | 1 | 1–2 | 2–4 |
| **4. Plan** | 1–2 | 3–6 | 8–16 | 20–40 |
| **5. Tasks** | 0.5–1 | 1–2 | 2–4 | 4–8 |
| **6. Implement** | | | | |
| ↳ Coding | 4–6 | 12–24 | 40–60 | 100–160 |
| ↳ Testing | 2–3 | 6–12 | 16–30 | 50–80 |
| ↳ Audit | 1–2 | 2–4 | 4–8 | 8–16 |
| **7. Release** | 1 | 1–2 | 2–4 | 4–8 |
| **UAT & Feedback** | 2–3 | 4–8 | 16–24 | 40–60 |
| **Contingency (10%)** | 1–2 | 4–8 | 12–20 | 30–50 |
| **Total** | **16–24** | **40–80** | **120–200** | **300–500** |

#### Integration — AID Effort (Human-Hours)

| Phase | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|-------|-------------|---------------|---------------|-----------------|
| **1. Specify** | 1–2 | 3–6 | 6–12 | 12–24 |
| **2. Prototype** | — | — | — | — |
| **3. Classify** | 0.5 | 0.5–1 | 1 | 1–2 |
| **4. Plan** | 1 | 2–4 | 4–8 | 12–24 |
| **5. Tasks** | 0.5 | 1 | 1–2 | 2–4 |
| **6. Implement** | | | | |
| ↳ Coding | 2–4 | 8–16 | 20–40 | 50–100 |
| ↳ Testing | 1–2 | 4–8 | 10–20 | 30–60 |
| ↳ Audit | 0.5–1 | 1–2 | 2–4 | 4–8 |
| **7. Release** | 0.5–1 | 1 | 2–4 | 4–8 |
| **UAT & Feedback** | 1–2 | 2–4 | 8–16 | 20–40 |
| **Contingency (10%)** | 1 | 2–5 | 6–12 | 16–30 |
| **Total** | **8–16** | **24–48** | **60–120** | **160–300** |

#### Analysis — AID Effort (Human-Hours)

| Phase | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|-------|-------------|---------------|---------------|-----------------|
| **1. Specify** | 1–2 | 2–4 | 4–8 | 8–16 |
| **2. Prototype** | — | — | — | — |
| **3. Classify** | 0.5 | 0.5 | 1 | 1–2 |
| **4. Plan** | 0.5–1 | 1–2 | 3–6 | 8–16 |
| **5. Tasks** | 0.5 | 0.5–1 | 1–2 | 2–4 |
| **6. Implement** | | | | |
| ↳ Coding | 2–3 | 4–10 | 12–24 | 30–60 |
| ↳ Testing | 1–2 | 2–4 | 6–12 | 16–32 |
| ↳ Audit | 0.5 | 1 | 2–4 | 4–8 |
| **7. Release** | 0.5 | 1 | 1–2 | 2–4 |
| **UAT & Feedback** | 1–2 | 2–4 | 6–12 | 16–32 |
| **Contingency (10%)** | 1 | 2–3 | 4–8 | 10–20 |
| **Total** | **8–12** | **16–32** | **40–80** | **100–200** |

#### Visualization — AID Effort (Human-Hours)

| Phase | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|-------|-------------|---------------|---------------|-----------------|
| **1. Specify** | 0.5–1 | 1–2 | 3–6 | 6–12 |
| **2. Prototype** | — | 1–2 | 2–4 | 4–8 |
| **3. Classify** | 0.5 | 0.5 | 0.5–1 | 1 |
| **4. Plan** | 0.5 | 1–2 | 2–4 | 6–12 |
| **5. Tasks** | 0.5 | 0.5–1 | 1–2 | 2–4 |
| **6. Implement** | | | | |
| ↳ Coding/Build | 1–2 | 3–6 | 8–16 | 20–40 |
| ↳ Testing | 0.5–1 | 1–2 | 4–8 | 12–24 |
| ↳ Audit | 0 | 0.5–1 | 1–2 | 2–4 |
| **7. Release** | 0.5 | 0.5–1 | 1–2 | 2–4 |
| **UAT & Feedback** | 0.5–1 | 2–4 | 4–8 | 12–24 |
| **Contingency (10%)** | 0 | 1–2 | 3–6 | 8–16 |
| **Total** | **4–8** | **12–24** | **30–60** | **80–160** |

### 2.4 AID Effort Summary

| Category | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|----------|-------------|---------------|---------------|-----------------|
| **Application** | 16–24 hrs | 40–80 hrs | 120–200 hrs | 300–500 hrs |
| **Integration** | 8–16 hrs | 24–48 hrs | 60–120 hrs | 160–300 hrs |
| **Analysis** | 8–12 hrs | 16–32 hrs | 40–80 hrs | 100–200 hrs |
| **Visualization** | 4–8 hrs | 12–24 hrs | 30–60 hrs | 80–160 hrs |

### 2.5 AID Cost Summary (at $80/hr)

| Category | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|----------|-------------|---------------|---------------|-----------------|
| **Application** | $1,280–$1,920 | $3,200–$6,400 | $9,600–$16,000 | $24,000–$40,000 |
| **Integration** | $640–$1,280 | $1,920–$3,840 | $4,800–$9,600 | $12,800–$24,000 |
| **Analysis** | $640–$960 | $1,280–$2,560 | $3,200–$6,400 | $8,000–$16,000 |
| **Visualization** | $320–$640 | $960–$1,920 | $2,400–$4,800 | $6,400–$12,800 |

---

## Section 3 — Traditional Development Estimation Model

### 3.1 Traditional Team Composition

| Role | FTE Allocation | Responsibilities |
|------|---------------|-----------------|
| **Project Manager** | 1.0 | Planning, coordination, status reporting, stakeholder management |
| **Business Analyst** | 1.0 | Requirements gathering, documentation, UAT coordination |
| **Senior Developer** | 1.0 | Architecture, complex features, code reviews, tech lead |
| **Developer(s)** | 1–2.0 | Feature implementation, bug fixes, unit tests |
| **QA Engineer** | 1.0 | Test planning, manual testing, test automation, regression |
| **DevOps Engineer** | 0.5 (shared) | CI/CD pipelines, infrastructure, deployments, monitoring |

**Blended Rate:** $80/hr across all roles.

### 3.2 Traditional SDLC Phases

| Phase | Activities | Corresponds to AID Phases |
|-------|-----------|--------------------------|
| **Requirements** | Stakeholder interviews, BRD/FRD writing, requirements review, sign-off | Specify |
| **Design** | Architecture, technical design, UX wireframes, design review | Prototype + Classify + Plan |
| **Development** | Coding, unit testing, code reviews, integration | Tasks + Implement (coding) |
| **Testing** | Test planning, manual testing, automation, UAT, bug fixing | Implement (testing + audit) |
| **Deployment** | Infrastructure setup, CI/CD, staging, production release | Release |

### 3.3 Traditional Effort Tables by Category

#### Application — Traditional Effort (Human-Hours)

| Phase | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|-------|-------------|---------------|---------------|-----------------|
| **Requirements** | 8–16 | 24–40 | 60–100 | 120–200 |
| **Design** | 8–16 | 24–48 | 60–120 | 140–240 |
| **Development** | 24–40 | 80–160 | 200–400 | 500–1,000 |
| **Testing** | 12–20 | 40–80 | 100–200 | 250–500 |
| **Deployment** | 4–8 | 12–24 | 30–60 | 60–120 |
| **Project Management** | 8–16 | 24–48 | 60–120 | 120–240 |
| **Contingency (15%)** | 10–17 | 30–60 | 77–150 | 178–345 |
| **Total** | **74–133** | **234–460** | **587–1,150** | **1,368–2,645** |

#### Integration — Traditional Effort (Human-Hours)

| Phase | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|-------|-------------|---------------|---------------|-----------------|
| **Requirements** | 4–8 | 12–24 | 30–60 | 60–120 |
| **Design** | 4–8 | 12–24 | 30–60 | 60–120 |
| **Development** | 8–16 | 24–48 | 60–120 | 120–240 |
| **Testing** | 4–8 | 12–24 | 30–60 | 60–120 |
| **Deployment** | 2–4 | 4–8 | 10–20 | 20–40 |
| **Project Management** | 4–8 | 12–24 | 30–60 | 60–120 |
| **Contingency (15%)** | 4–8 | 11–23 | 29–57 | 57–114 |
| **Total** | **30–60** | **87–175** | **219–437** | **437–874** |

#### Analysis — Traditional Effort (Human-Hours)

| Phase | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|-------|-------------|---------------|---------------|-----------------|
| **Requirements** | 4–8 | 8–16 | 20–40 | 40–80 |
| **Design** | 2–4 | 6–12 | 16–32 | 32–64 |
| **Development** | 4–8 | 12–24 | 30–60 | 60–120 |
| **Testing** | 2–4 | 6–12 | 16–32 | 40–80 |
| **Deployment** | 1–2 | 2–4 | 4–8 | 10–20 |
| **Project Management** | 2–4 | 6–12 | 16–32 | 30–60 |
| **Contingency (15%)** | 2–5 | 6–12 | 15–31 | 32–64 |
| **Total** | **17–35** | **46–92** | **117–235** | **244–488** |

#### Visualization — Traditional Effort (Human-Hours)

| Phase | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|-------|-------------|---------------|---------------|-----------------|
| **Requirements** | 2–4 | 6–12 | 12–24 | 24–48 |
| **Design** | 2–4 | 4–8 | 12–24 | 24–48 |
| **Development** | 2–4 | 8–16 | 20–40 | 50–100 |
| **Testing** | 1–2 | 4–8 | 10–20 | 24–48 |
| **Deployment** | 1–2 | 2–4 | 4–8 | 8–16 |
| **Project Management** | 1–2 | 4–8 | 10–20 | 20–40 |
| **Contingency (15%)** | 1–3 | 4–8 | 10–20 | 23–45 |
| **Total** | **10–21** | **32–64** | **78–156** | **173–345** |

### 3.4 Traditional Cost Summary (at $80/hr)

| Category | Simple (T1) | Standard (T2) | Complex (T3) | Enterprise (T4) |
|----------|-------------|---------------|---------------|-----------------|
| **Application** | $5,920–$10,640 | $18,720–$36,800 | $46,960–$92,000 | $109,440–$211,600 |
| **Integration** | $2,400–$4,800 | $6,960–$14,000 | $17,520–$34,960 | $34,960–$69,920 |
| **Analysis** | $1,360–$2,800 | $3,680–$7,360 | $9,360–$18,800 | $19,520–$39,040 |
| **Visualization** | $800–$1,680 | $2,560–$5,120 | $6,240–$12,480 | $13,840–$27,600 |

---

## Section 4 — Comparison Matrix & Acceleration Factors

### 4.1 Side-by-Side Effort Comparison (Human-Hours)

| Category | Tier | Traditional (hrs) | AID (hrs) | Acceleration Factor |
|----------|------|-------------------|-----------|-------------------|
| **Application** | Simple | 74–133 | 16–24 | **4.6×–5.5×** |
| | Standard | 234–460 | 40–80 | **5.0×–5.8×** |
| | Complex | 587–1,150 | 120–200 | **4.9×–5.8×** |
| | Enterprise | 1,368–2,645 | 300–500 | **4.6×–5.3×** |
| **Integration** | Simple | 30–60 | 8–16 | **3.8×–3.8×** |
| | Standard | 87–175 | 24–48 | **3.6×–3.6×** |
| | Complex | 219–437 | 60–120 | **3.7×–3.6×** |
| | Enterprise | 437–874 | 160–300 | **2.7×–2.9×** |
| **Analysis** | Simple | 17–35 | 8–12 | **2.1×–2.9×** |
| | Standard | 46–92 | 16–32 | **2.9×–2.9×** |
| | Complex | 117–235 | 40–80 | **2.9×–2.9×** |
| | Enterprise | 244–488 | 100–200 | **2.4×–2.4×** |
| **Visualization** | Simple | 10–21 | 4–8 | **2.5×–2.6×** |
| | Standard | 32–64 | 12–24 | **2.7×–2.7×** |
| | Complex | 78–156 | 30–60 | **2.6×–2.6×** |
| | Enterprise | 173–345 | 80–160 | **2.2×–2.2×** |

### 4.2 Side-by-Side Cost Comparison (at $80/hr)

| Category | Tier | Traditional Cost | AID Cost | Savings |
|----------|------|-----------------|----------|---------|
| **Application** | Simple | $5,920–$10,640 | $1,280–$1,920 | $4,640–$8,720 |
| | Standard | $18,720–$36,800 | $3,200–$6,400 | $15,520–$30,400 |
| | Complex | $46,960–$92,000 | $9,600–$16,000 | $37,360–$76,000 |
| | Enterprise | $109,440–$211,600 | $24,000–$40,000 | $85,440–$171,600 |
| **Integration** | Simple | $2,400–$4,800 | $640–$1,280 | $1,760–$3,520 |
| | Standard | $6,960–$14,000 | $1,920–$3,840 | $5,040–$10,160 |
| | Complex | $17,520–$34,960 | $4,800–$9,600 | $12,720–$25,360 |
| | Enterprise | $34,960–$69,920 | $12,800–$24,000 | $22,160–$45,920 |
| **Analysis** | Simple | $1,360–$2,800 | $640–$960 | $720–$1,840 |
| | Standard | $3,680–$7,360 | $1,280–$2,560 | $2,400–$4,800 |
| | Complex | $9,360–$18,800 | $3,200–$6,400 | $6,160–$12,400 |
| | Enterprise | $19,520–$39,040 | $8,000–$16,000 | $11,520–$23,040 |
| **Visualization** | Simple | $800–$1,680 | $320–$640 | $480–$1,040 |
| | Standard | $2,560–$5,120 | $960–$1,920 | $1,600–$3,200 |
| | Complex | $6,240–$12,480 | $2,400–$4,800 | $3,840–$7,680 |
| | Enterprise | $13,840–$27,600 | $6,400–$12,800 | $7,440–$14,800 |

### 4.3 Summary Acceleration Factors by Category

| Category | Acceleration Factor Range | Midpoint |
|----------|--------------------------|----------|
| **Application** | 3.5×–5.5× | **~4.5×** |
| **Integration** | 2.5×–4.0× | **~3.2×** |
| **Analysis** | 2.0×–3.0× | **~2.5×** |
| **Visualization** | 2.0×–3.0× | **~2.5×** |

### 4.4 Where AI Accelerates Most

| Activity | Acceleration | Why |
|----------|-------------|-----|
| **Code scaffolding** | Very High (5–10×) | Boilerplate, project structure, config files, Bicep templates generated in seconds |
| **Implementation coding** | High (4–6×) | AI agents write feature code, data pipelines, API endpoints; human reviews |
| **Test writing** | High (4–6×) | AI generates test suites covering specs; human validates coverage |
| **Documentation** | High (3–5×) | AI drafts wiki pages, README, API docs from code; human reviews |
| **Technical design** | Moderate (2–3×) | AI proposes architecture and component design; human validates decisions |
| **Security audit** | Moderate (2–3×) | AI performs OWASP checklist review, runs Snyk; human reviews findings |
| **CI/CD setup** | Moderate (2–3×) | AI generates pipeline YAML, Bicep modules; human validates |
| **Task decomposition** | Moderate (2–3×) | AI decomposes plan into tasks; human reviews ordering and completeness |

### 4.5 Where AI Does NOT Accelerate

| Activity | Why No Acceleration |
|----------|-------------------|
| **Stakeholder interviews** | Requires human-to-human conversation, domain expertise, reading between the lines |
| **Executive approvals & gate reviews** | Calendar-dependent; requires human judgment and organizational authority |
| **User Acceptance Testing (UAT)** | End users must validate the system meets their real-world needs |
| **Political & organizational decisions** | Technology selection overrides, priority disputes, resource allocation |
| **Compliance reviews** | Legal, regulatory, and audit reviews require authorized human reviewers |
| **Change management** | Training, adoption, communication require human relationships |
| **Third-party coordination** | Vendor negotiations, SLA agreements, external team dependencies |
| **Data subject-matter expertise** | Understanding what data means, business rules, edge cases in source systems |

### 4.6 Acceleration by Phase

```mermaid
gantt
    title Traditional vs. AID Timeline (Standard Application)
    dateFormat  X
    axisFormat %s hrs

    section Traditional
    Requirements     :trad1, 0, 32
    Design           :trad2, after trad1, 36
    Development      :trad3, after trad2, 120
    Testing          :trad4, after trad3, 60
    Deployment       :trad5, after trad4, 18

    section AID
    Specify          :aid1, 0, 6
    Prototype+Classify :aid2, after aid1, 5
    Plan+Tasks       :aid3, after aid2, 6
    Implement        :aid4, after aid3, 30
    Release          :aid5, after aid4, 2
```

---

## Section 5 — Annual Budget & Planning Tie-In

### 5.1 T-Shirt Sizing Guide for Portfolio Intake

Use this table for rapid estimation during demand intake. Map each request to a T-shirt size based on category and complexity tier.

| T-Shirt Size | Complexity Tier | Effort Range (AID) | Cost Range (AID, $80/hr) | Effort Range (Traditional) | Cost Range (Traditional, $80/hr) |
|-------------|-----------------|--------------------|--------------------------|--------------------------|---------------------------------|
| **S** (Small) | T1 — Simple | 4–24 hrs | $320–$1,920 | 10–133 hrs | $800–$10,640 |
| **M** (Medium) | T2 — Standard | 12–80 hrs | $960–$6,400 | 32–460 hrs | $2,560–$36,800 |
| **L** (Large) | T3 — Complex | 30–200 hrs | $2,400–$16,000 | 78–1,150 hrs | $6,240–$92,000 |
| **XL** (Extra Large) | T4 — Enterprise | 80–500 hrs | $6,400–$40,000 | 173–2,645 hrs | $13,840–$211,600 |

> **How to use:** When a new request arrives, classify it by category + complexity to get the T-shirt size. Use the midpoint of the range for initial budget allocation. Refine during the Specify phase.

### 5.2 Capacity Model

#### AID Team Capacity

With AI-assisted development, a single human overseer can manage multiple concurrent AID projects because AI agents perform the bulk of implementation work.

| Role | Concurrent AID Projects | Notes |
|------|------------------------|-------|
| **AID Overseer** (reviews, approves, provides requirements) | 3–5 concurrent | Depends on complexity mix. 5× Simple or 3× Standard. Enterprise projects may require dedicated attention. |
| **Domain Expert** (provides business knowledge, UAT) | 2–3 concurrent | Limited by interview and UAT calendar availability |

**AID Annual Capacity (per overseer):**

| Complexity Mix | Projects/Year | Annual Hours | Annual Cost |
|---------------|---------------|-------------|-------------|
| All Simple (avg 20 hrs/project) | 40–50 | 800–1,000 | $64,000–$80,000 |
| All Standard (avg 50 hrs/project) | 20–30 | 1,000–1,500 | $80,000–$120,000 |
| All Complex (avg 120 hrs/project) | 8–12 | 960–1,440 | $76,800–$115,200 |
| Mixed (typical) | 15–25 | 900–1,400 | $72,000–$112,000 |

#### Traditional Team Capacity

A traditional team (PM, BA, 2–3 devs, QA, DevOps) works on 1–2 projects concurrently depending on complexity.

| Complexity Mix | Projects/Year | Annual Hours | Annual Cost |
|---------------|---------------|-------------|-------------|
| All Simple (avg 100 hrs/project) | 15–18 | 1,500–1,800 | $120,000–$144,000 |
| All Standard (avg 350 hrs/project) | 5–6 | 1,750–2,100 | $140,000–$168,000 |
| All Complex (avg 870 hrs/project) | 2–3 | 1,740–2,610 | $139,200–$208,800 |
| Mixed (typical) | 5–8 | 1,500–2,000 | $120,000–$160,000 |

#### Capacity Comparison

| Metric | Traditional Team | AID (1 Overseer) | Multiplier |
|--------|-----------------|-------------------|------------|
| **Concurrent projects** | 1–2 | 3–5 | 2.5–3× |
| **Annual project throughput (mixed)** | 5–8 | 15–25 | 2.5–3× |
| **Annual personnel cost** | $120,000–$160,000 | $72,000–$112,000 | 0.6–0.7× (30–40% savings) |

### 5.3 Annual Portfolio Planning Process

#### Planning Calendar

```mermaid
gantt
    title Annual Budget & Planning Calendar (Fiscal Year: Jan–Dec)
    dateFormat  YYYY-MM-DD
    axisFormat  %b

    section Annual Planning
    Strategic planning kickoff          :milestone, 2026-10-01, 0d
    Demand intake & scoring             :plan1, 2026-10-01, 2026-10-31
    Portfolio prioritization            :plan2, 2026-11-01, 2026-11-15
    Budget finalization                 :plan3, 2026-11-15, 2026-12-15
    Budget approval                     :milestone, 2026-12-15, 0d
    
    section Execution (Next FY)
    Q1 execution starts                 :milestone, 2027-01-01, 0d
    Q1 project execution                :q1, 2027-01-01, 2027-03-31
    Q1 review & rebalance               :q1r, 2027-03-25, 2027-03-31
    Q2 project execution                :q2, 2027-04-01, 2027-06-30
    Q2 review & mid-year rebalance      :q2r, 2027-06-25, 2027-06-30
    Q3 project execution                :q3, 2027-07-01, 2027-09-30
    Q3 review & rebalance               :q3r, 2027-09-25, 2027-09-30
    Q4 project execution + wind-down    :q4, 2027-10-01, 2027-12-31
    Annual retrospective                :milestone, 2027-12-15, 0d
```

#### Monthly & Quarterly Cadence

| Cadence | Activity | Participants | Output |
|---------|----------|-------------|--------|
| **Weekly** | Active project status review | PM, AID overseers | Status updates on TASKS.md |
| **Monthly** | Demand intake review | IT leadership, PMs | New requests scored and queued |
| **Quarterly** | Portfolio review & rebalance | IT steering committee, PMs, BAs | Adjusted priorities, capacity reallocation, budget variance report |
| **Annually** (Oct–Dec) | Strategic planning & budget cycle | Executive sponsors, IT leadership, Finance | Next-year portfolio, budget allocation, capacity plan |

### 5.4 Budget Categories

| Category | Description | Typical % of IT Budget | AID Impact |
|----------|-----------|----------------------|------------|
| **Personnel — AID Oversight** | Human hours for spec review, approval gates, UAT, supervision of AI agents | 30–40% | Primary cost with AID — reduced headcount but focused expertise required |
| **Personnel — Traditional Development** | Full team salaries for manual development work | 50–60% (if traditional) | Replaced or reduced by AID model |
| **Infrastructure — Azure** | App Service, SWA, Functions, Key Vault, API Management, Azure SQL, Monitor | 15–25% | Unchanged — AI doesn't reduce infra costs |
| **Infrastructure — Microsoft Fabric** | Fabric capacity units, workspace costs, Eventhub/Eventhouse | 10–20% (if integration-heavy) | Unchanged |
| **Licensing — Existing Tools** | GitHub Copilot, Snyk, Azure DevOps, Power BI, Polaris, UI Path | 5–10% | Excluded from project estimates per policy |
| **Contingency** | Risk buffer for scope changes, technical unknowns, vendor delays | 10–15% | AID has lower contingency (10%) vs. traditional (15%) due to faster feedback loops |

### 5.5 Fiscal Year Planning Calendar — Key Milestones

| Date | Milestone | Action |
|------|----------|--------|
| **Oct 1** | Strategic planning kickoff | IT leadership defines themes, business priorities, technology direction for next FY |
| **Oct 1–31** | Demand intake window | All departments submit project requests using the Project Estimation Worksheet (Section 6.1) |
| **Nov 1–15** | Portfolio prioritization | Requests scored, ranked, and fitted to capacity using the Demand Scoring Matrix (Section 5.6) |
| **Nov 15–Dec 15** | Budget finalization | Finance and IT finalize budget allocations per category. Contingency buffer allocated. |
| **Dec 15** | Budget approval | Executive approval of the annual portfolio and budget |
| **Jan 1** | FY start — Q1 execution begins | Top-priority projects kick off. AID overseers begin Specify phase on first wave. |
| **Mar 31** | Q1 review | Portfolio review: completed projects, active projects, budget variance, queue adjustments |
| **Jun 30** | Q2 review — Mid-year rebalance | Comprehensive review. Reprioritize based on actuals. Reallocate unspent budget. |
| **Sep 30** | Q3 review | Final rebalance before Q4. Identify projects to close by year-end. |
| **Dec 15** | Annual retrospective | Review FY outcomes: projects delivered, budget utilization, lessons learned. Feed into next planning cycle. |

### 5.6 Demand Management — Scoring & Prioritization

Score each incoming request on the following dimensions. Total score determines queue position.

| Dimension | Weight | 1 (Low) | 3 (Medium) | 5 (High) |
|-----------|--------|---------|------------|----------|
| **Business Value** | 30% | Nice to have | Improves efficiency | Revenue-generating or compliance-critical |
| **Strategic Alignment** | 25% | Tangential to strategy | Supports a strategic initiative | Directly enables a top-3 strategic priority |
| **Urgency** | 20% | Can wait 6+ months | Needed within 3–6 months | Needed within 0–3 months |
| **Feasibility** | 15% | Significant unknowns, new technology | Known patterns, moderate complexity | Well-understood, existing patterns |
| **Risk of Inaction** | 10% | Minimal impact | Moderate operational risk | Regulatory penalty or major business disruption |

**Scoring formula:** `Score = (Business Value × 0.30) + (Strategic Alignment × 0.25) + (Urgency × 0.20) + (Feasibility × 0.15) + (Risk of Inaction × 0.10)`

**Score ranges:**

| Score Range | Priority | Action |
|------------|----------|--------|
| **4.0–5.0** | P1 — Critical | Fund immediately. Start in current or next quarter. |
| **3.0–3.9** | P2 — High | Fund in next planning cycle. Queue for capacity. |
| **2.0–2.9** | P3 — Medium | Backlog. Fund if capacity allows. Revisit quarterly. |
| **1.0–1.9** | P4 — Low | Deferred. Revisit at annual planning. May be declined. |

---

## Section 6 — Templates & Quick-Reference Tools

### 6.1 Project Estimation Worksheet

Copy and fill out this template for each new project request.

```markdown
# Project Estimation Worksheet

## Request Information
| Field | Value |
|-------|-------|
| **Request Title** | |
| **Requestor** | |
| **Department** | |
| **Date Submitted** | |
| **Target Start Date** | |
| **Target Completion Date** | |

## Classification
| Field | Value |
|-------|-------|
| **Work Category** | ☐ Application ☐ Integration ☐ Analysis ☐ Visualization |
| **Multi-Category?** | ☐ No ☐ Yes → List: |
| **Enterprise Domain** (Level 1) | |
| **Capability** (Level 2) | |
| **Complexity Tier** | ☐ T1 Simple ☐ T2 Standard ☐ T3 Complex ☐ T4 Enterprise |
| **T-Shirt Size** | ☐ S ☐ M ☐ L ☐ XL |

## Complexity Signals (check applicable)
| Signal | Value |
|--------|-------|
| User count | |
| Number of screens/pages | |
| Data sources | |
| Persistence tier | |
| External integrations | |
| Auth requirements | |
| Data volume (rows) | |
| Compliance/regulatory | ☐ Yes ☐ No |

## Estimation
| Metric | AID | Traditional |
|--------|-----|-------------|
| **Effort (human-hours)** | – | – |
| **Cost (at $80/hr)** | $ | $ |
| **Duration (calendar weeks)** | | |

## Demand Score
| Dimension | Score (1–5) | Weight | Weighted |
|-----------|-------------|--------|----------|
| Business Value | | 30% | |
| Strategic Alignment | | 25% | |
| Urgency | | 20% | |
| Feasibility | | 15% | |
| Risk of Inaction | | 10% | |
| **Total** | | | **—** |

## Priority: ☐ P1 ☐ P2 ☐ P3 ☐ P4

## Approvals
| Role | Name | Date | Approved |
|------|------|------|----------|
| Requestor | | | ☐ |
| IT Manager | | | ☐ |
| Budget Owner | | | ☐ |
```

### 6.2 Portfolio Demand Tracker

Use this table to track all active, queued, and completed projects in the portfolio.

```markdown
# Portfolio Demand Tracker — FY 2027

| # | Project Title | Category | Domain | Tier | Size | Priority | Status | Quarter | AID Hrs (Est) | AID Cost (Est) | AID Hrs (Actual) | AID Cost (Actual) | Overseer | Notes |
|---|--------------|----------|--------|------|------|----------|--------|---------|---------------|----------------|------------------|-------------------|----------|-------|
| 1 | | | | | | | ⬜ Queued | | | | | | |
| 2 | | | | | | | 🔄 Active | | | | | | |
| 3 | | | | | | | ✅ Complete | | | | | | |

**Status Key:**
- ⬜ Queued — Approved but not yet started
- 🔄 Active — In progress (note current phase: Specify/Plan/Implement/Release)
- ⏸️ On Hold — Blocked or deferred
- ✅ Complete — Delivered and released
- ❌ Cancelled — Withdrawn or declined

**Quarterly Summary:**
| Quarter | Projects Started | Projects Completed | Total AID Hours | Total Cost | Budget Remaining |
|---------|-----------------|-------------------|-----------------|------------|-----------------|
| Q1 | | | | | |
| Q2 | | | | | |
| Q3 | | | | | |
| Q4 | | | | | |
| **FY Total** | | | | | |
```

### 6.3 Annual Budget Rollup Template

```markdown
# Annual Budget Rollup — FY 2027

## Budget Allocation by Category

| Budget Category | Q1 Planned | Q2 Planned | Q3 Planned | Q4 Planned | FY Total Planned | FY Actual | Variance |
|----------------|-----------|-----------|-----------|-----------|-----------------|----------|----------|
| Personnel — AID Oversight | | | | | | | |
| Personnel — Traditional Dev | | | | | | | |
| Infrastructure — Azure | | | | | | | |
| Infrastructure — Fabric | | | | | | | |
| Licensing — Tools | | | | | | | |
| Contingency | | | | | | | |
| **Total** | | | | | | | |

## Budget Allocation by Work Category

| Work Category | # Projects | Total AID Hours | Total Cost | % of Budget |
|--------------|-----------|-----------------|------------|-------------|
| Application | | | | |
| Integration | | | | |
| Analysis | | | | |
| Visualization | | | | |
| **Total** | | | | |

## Budget Allocation by T-Shirt Size

| T-Shirt Size | # Projects | Avg Hours/Project | Total Hours | Total Cost | % of Budget |
|-------------|-----------|-------------------|-------------|------------|-------------|
| S (Simple) | | | | | |
| M (Standard) | | | | | |
| L (Complex) | | | | | |
| XL (Enterprise) | | | | | |
| **Total** | | | | | |

## Budget vs. Actual Tracking (Cumulative)

| Month | Planned (Cumulative) | Actual (Cumulative) | Variance | Variance % | Forecast (EAC) |
|-------|---------------------|--------------------|---------|-----------| --------------|
| Jan | | | | | |
| Feb | | | | | |
| Mar | | | | | |
| Apr | | | | | |
| May | | | | | |
| Jun | | | | | |
| Jul | | | | | |
| Aug | | | | | |
| Sep | | | | | |
| Oct | | | | | |
| Nov | | | | | |
| Dec | | | | | |
```

### 6.4 Quick-Reference: Estimation Decision Flow

```mermaid
flowchart TD
    START[New project request arrives] --> A{Classify by category}
    A --> APP[Application]
    A --> INT[Integration]
    A --> ANA[Analysis]
    A --> VIZ[Visualization]
    
    APP --> SIG1[Evaluate complexity signals:<br/>Users, screens, persistence,<br/>auth, integrations, DDD]
    INT --> SIG2[Evaluate complexity signals:<br/>Tables, sources, transforms,<br/>volume, medallion tiers, CDC]
    ANA --> SIG3[Evaluate complexity signals:<br/>Notebooks, sources, methods,<br/>output type, platform]
    VIZ --> SIG4[Evaluate complexity signals:<br/>Pages, sources, interactivity,<br/>DAX complexity, platform]
    
    SIG1 --> TIER{Determine complexity tier}
    SIG2 --> TIER
    SIG3 --> TIER
    SIG4 --> TIER
    
    TIER --> T1[T1 Simple → Size S]
    TIER --> T2[T2 Standard → Size M]
    TIER --> T3[T3 Complex → Size L]
    TIER --> T4[T4 Enterprise → Size XL]
    
    T1 --> EST[Look up effort & cost<br/>from Section 2 tables]
    T2 --> EST
    T3 --> EST
    T4 --> EST
    
    EST --> SCORE[Score demand priority<br/>Section 5.6]
    SCORE --> QUEUE[Add to Portfolio<br/>Demand Tracker]
    QUEUE --> APPROVE{Budget approval?}
    APPROVE -->|Yes| KICK[Kick off Specify phase]
    APPROVE -->|No| BACKLOG[Add to backlog<br/>Review next quarter]
```

### 6.5 Quick-Reference: AID Phase-Gate Checklist

Use this checklist to track a project through the 7-phase AID workflow.

```markdown
# AID Phase-Gate Checklist — [Project Name]

| Phase | Gate | Artifact | Approved By | Date | Status |
|-------|------|----------|-------------|------|--------|
| 1. Specify | SPEC.md approved | SPEC.md | | | ☐ |
| 2. Prototype | PROTOTYPE.md approved (UI only) | PROTOTYPE.md | | | ☐ / N/A |
| 3. Classify | PLATFORM.md approved | PLATFORM.md | | | ☐ |
| 4. Plan | PLAN.md approved | PLAN.md | | | ☐ |
| 5. Tasks | TASKS.md approved | TASKS.md | | | ☐ |
| 6. Implement | All tasks ✅, tests 100%, audit PASS | Source code + AUDIT.md | | | ☐ |
| 7. Release | Pushed to dev | Release commit | | | ☐ |
```

---

## Appendix A — Glossary

| Term | Definition |
|------|-----------|
| **AID** | AI-Assisted Development — the spec-driven workflow where AI agents perform coding, testing, and documentation under human supervision |
| **Acceleration Factor** | Ratio of traditional effort to AID effort (e.g., 4× means traditional takes 4 times longer) |
| **Blended Rate** | Single hourly rate averaging all team roles ($80/hr for this organization) |
| **Complexity Tier** | T1 (Simple), T2 (Standard), T3 (Complex), T4 (Enterprise) — determines effort range |
| **Human-Primary Effort** | Work where the human is the primary actor (interviews, decisions, approvals, UAT) |
| **AI-Accelerated Effort** | Work where AI agents do the bulk of execution and the human supervises/reviews |
| **T-Shirt Size** | S/M/L/XL mapping to complexity tiers for quick portfolio estimation |
| **Spec-Driven Development** | 7-phase gated workflow: Specify → Prototype → Classify → Plan → Tasks → Implement → Release |
| **Phase Gate** | Human approval checkpoint between phases — no downstream work until the gate is passed |

## Appendix B — Assumptions & Calibration Notes

1. **AID effort estimates** are calibrated from observed AI-agent-assisted projects using the spec-driven development workflow with GitHub Copilot and specialized AI agents. They represent total human-hours including review and supervision time.
2. **Traditional effort estimates** assume a fully manual team with no AI assistance — standard SDLC with manual coding, manual testing, and manual documentation.
3. **Blended rate of $80/hr** covers all roles averaged. Actual rates may vary by role and geography. Adjust the rate to recalculate costs.
4. **AI tooling costs are excluded** per organizational policy. License costs for Copilot, Fabric capacity, and other tools are budgeted separately under Licensing.
5. **Calendar duration** is not estimated in this document. Calendar weeks depend on team availability, parallel project load, approval latency, and stakeholder calendar. As a rough guide: AID calendar duration is typically 30–50% of the human-hours (e.g., a 40-hour AID project may take 2–3 calendar weeks with a part-time overseer).
6. **Multi-category projects** should sum the effort for each category segment. Overlapping phases (e.g., a shared Specify phase for Application + Integration) can be estimated at 120% of the larger segment rather than the full sum.
7. **Contingency** is 10% for AID (faster feedback loops, less rework) and 15% for traditional (more unknowns, waterfall risk).
8. **Estimates should be refined** during the Specify phase. T-shirt sizing is for portfolio intake. Once SPEC.md is written, re-estimate using the phase-level tables in Section 2 or 3.
