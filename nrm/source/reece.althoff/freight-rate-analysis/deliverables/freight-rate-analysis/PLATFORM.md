# Freight Rate Analysis — Platform Classification

> **Status:** Approved
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-04-13
> **Approved by:** Reece Althoff on 2026-04-13

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application |
| **Secondary Category** | Integration |
| **Frontend** | React SWA (Azure Static Web Apps) |
| **Backend** | Azure App Service (.NET) |
| **API Style** | REST |
| **Persistence Tier** | Enterprise |
| **Persistence Technology** | SQL Database in Fabric |
| **Data Characteristic** | Translytical |
| **Integration Platform** | Microsoft Fabric (Pipeline + Notebook) |
| **Analysis Platform** | N/A |
| **Visualization Platform** | React coded dashboard (in-app, SWA) |
| **Design Approach (DDD)** | No |
| **Identity Provider** | Entra ID |
| **Authorization Mode** | Stub (Roles Config) |
| **AI/GenAI Application** | No |

---

## Category 1 — Application

### Classification Rationale

The spec defines a multi-user internal web application with clear user journeys involving forms, data display, interactive charts, and admin CRUD screens. Signals driving the Application classification:

- **User journeys** (Journey 0–3) describe clicking, typing, viewing, and navigating screens — all human-facing UI interaction
- **Personas** are Operations Staff, Sales Staff, and Admin Users operating a web browser
- **F1–F34** specify a rich set of interactive features: rate lookup, what-if recalculation, model settings management, and model run administration
- **NF4** specifies 50 concurrent users — Multi-user, Enterprise persistence tier required
- **NF7** requires the Seaboard Foods design system — a branded, styled React SWA applies

The embedded TL Rate History Chart (F-H2) and Weight History Bar Chart (F8a) are coded interactive charts within the application UI. They do not warrant a separate Visualization category because they are application-embedded (not standalone BI reports), custom and interactive, and built by the Developer. Per the Visualization Routing matrix, in-app simple dashboards → React coded dashboard, which remains inside Category 1.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **Frontend** | Azure Static Web Apps (React + TypeScript) | Pro-code web app with complex, interactive UX (rate cards, dynamic recalculation, charts, admin forms). Default for all pro-code web frontends. |
| **Backend** | Azure App Service (.NET) | Server-side auth (Entra ID EasyAuth), Fabric data access, on-demand rate computation for individual customers, model run orchestration via Fabric REST API, CRON schedule management. Default backend runtime. |
| **API Style** | REST | Single frontend consumer with straightforward resource-based endpoints. No multi-consumer field selection complexity that would justify GraphQL. |
| **Persistence** | SQL Database in Fabric | Enterprise tier — data already lives in Fabric (source lane history, customer records). App-managed state (model settings, model run history, schedule configuration) should co-locate in Fabric to avoid cross-platform joins and to leverage the Translytical (transactional + analytical) capability of Fabric SQL Database. |
| **Visualization** | React coded dashboard (in-app) | Two interactive charts (TL Rate History, Weight History) are application-embedded, custom, and real-time. Simple enough to be built by ⚡ Developer as React components using D3.js per F-H2 and F8b. Not standalone BI — no Power BI warranted. |
| **Infrastructure** | Azure landing zone (NF5) — Bicep IaC | Deployment to existing landing zone; SWA + App Service require Bicep templates per NF5 and Azure standards. |
| **Authentication** | Entra ID SSO via SWA built-in auth + App Service EasyAuth | F1, NF1: All users authenticate via Entra ID. No local username/password. |

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| P1 — User count | 50 concurrent (NF4) | → Enterprise tier (≥50 concurrent exceeds Departmental ceiling) |
| P2 — Data complexity | Multi-table relational: lane history, customer profiles, accessorial charges, model settings, run history. σ-filtered aggregations and multi-join queries. | → Relational DB required; Enterprise preferred |
| P3 — Multi-device | Yes — internal browser on corporate network, any workstation | → Server-side persistence required |
| P4 — Shared data | Yes — model settings, run history, and rate results shared across all users | → Server-side persistence required |
| P5 — Data volume | Lane history rows: potentially millions (3 years × 3 origins × full customer base). Rate results: 1 row per customer × origin per run cycle. | → Enterprise tier warranted |
| P6 — Compliance | Internal operational tool; no regulatory requirement cited, but NF8 mandates service principal / managed identity access | → Enterprise controls preferred (Key Vault, managed identity) |
| P7 — Integration | F27, F30: App reads Fabric source data and writes model settings + results back to Fabric. Data already lives in Fabric. | → SQL Database in Fabric — co-locate app state with the source data ecosystem |

**Sub-decision:** Data exists in Fabric (Lakehouse/Warehouse). App-managed state (settings, run history, schedule config) should live in **SQL Database in Fabric** alongside the rate data. This avoids a separate Azure SQL instance and leverages Fabric's Translytical capability — the same Fabric workspace serves both the analytical source data and the transactional app state.

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester |
| **Implement** | ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester |

---

## Category 2 — Integration

### Classification Rationale

F29–F34 define a **model run** that recalculates *all* lane rates and *all* customer aggregations from current Fabric source data and persists the results back to Fabric. This is not a single-customer on-demand query — it is a bulk, batch computation across the full dataset and warrants a separate Integration classification.

**Why Integration (Fabric Notebook/Pipeline), not Application-only:**

| Factor | Application-only (.NET computes) | Integration (Fabric Notebook + Pipeline) — Selected |
|--------|----------------------------------|------------------------------------------------------|
| Data location | Reads Fabric → .NET → writes back | Reads Fabric → computes in Fabric → writes Fabric — no data roundtrip |
| Computation type | Bulk σ-filtering, rolling aggregations, multi-lane fallback across all customers | PySpark/Python better suited for batch statistical computation at scale |
| Execution isolation | Blocks or competes with the API | Runs in Fabric, isolated from the web application process |
| Job lifecycle | Status (Queued/Running/Complete/Failed) must be tracked | Fabric Pipeline provides native run-status and duration tracking |
| Long-running tasks | .NET App Service is not designed for long-running batch jobs | Fabric Pipelines designed for multi-minute/hour batch execution |
| Fabric-native writes | Requires .NET → Fabric SQL write path for all results | Notebook writes results directly to Fabric SQL — same workspace |

**Per-customer on-demand rate calculation (F5–F25) remains in .NET** — it computes rates for a single customer in real time, is lightweight, and benefits from being co-located with the API request/response lifecycle.

**Data movement classification:** The model run moves data *within* Fabric (reads source tables → computes → writes rate results). This is a Fabric-native ETL/ELT pattern. Per the Integration Routing matrix: data movement/ETL → Microsoft Fabric.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **Integration Platform** | Microsoft Fabric — Pipeline + Notebook | Default for all data integrations. Model run is an orchestrated multi-step transformation: Fabric Pipeline orchestrates execution, PySpark Notebook performs bulk lane rate and customer aggregation computation, results written to Fabric SQL Database. |
| **Trigger Mechanism** | Fabric REST API (triggered from .NET App Service backend) | F29: Admin triggers model run via UI → .NET API calls Fabric REST API to start the Pipeline → polls for job status → surfaces queued/running/complete state in run history table (F31). Schedule support (F32a/b) provided by Fabric Pipeline built-in scheduling, managed via .NET API calls to enable/disable and set trigger. |
| **Computation Engine** | Fabric Notebook (PySpark/Python) | Bulk statistical computation: σ-filtered lane RPM aggregation, lane fallback hierarchy, customer history interval selection, ACC computation, full customer-origin rate matrix write. PySpark is natural for large-DataFrame operations and is Fabric-native. |
| **Output** | SQL Database in Fabric (same instance as Category 1) | Results (CustomerNumber, OriginLocationID, Rate) written to the same Fabric SQL Database that the .NET API reads for rate card display. Avoids dual persistence systems. |

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | 🔌 Integrator |
| **Implement** | 🔌 Integrator |

---

## Platform Constraints

> Constraints that downstream agents (Plan and Implement phases) must respect.

1. **Frontend:** React + TypeScript on Azure Static Web Apps. No custom server hosting, no alternative frontend frameworks.
2. **Backend:** Azure App Service (.NET 8+). Node.js is not the runtime for this project. Do not propose Azure Functions as the primary backend — the API is not event-driven or short-lived.
3. **API Style:** REST only. Do not propose GraphQL — single frontend consumer with straightforward resource endpoints does not justify the overhead.
4. **Persistence:** SQL Database in Fabric (Enterprise tier). Do not propose MySQL, Azure SQL (standalone), or CosmosDB. Do not propose separate databases for app state and Fabric data — they co-locate in the same Fabric workspace.
5. **Authentication:** Entra ID SSO only (NF1). SWA built-in auth for frontend route protection + App Service EasyAuth for backend token validation. No local credentials anywhere.
6. **Authorization:** Two roles — `standard` and `admin` — mapped to Entra ID security groups (F2, NF2). Role enforcement at API middleware level; admin endpoints return HTTP 403 for non-admin tokens (F3, F28, F33).
7. **Secrets:** All credentials (Fabric service principal, connection strings) in Azure Key Vault. No hardcoded credentials in code or configuration (NF8).
8. **Model run computation:** Heavy batch recalculation (all lanes, all customers) executes in a Fabric Notebook orchestrated by a Fabric Pipeline. The .NET backend triggers via Fabric REST API and polls for status. Do not move the bulk computation into .NET — it belongs in Fabric.
9. **On-demand rate calculation:** Per-customer rate lookup (F5–F25) executes in the .NET backend via Fabric SQL queries. Do not route this through the Fabric Notebook — it is real-time and single-customer.
10. **Infrastructure:** All Azure resources provisioned via Bicep IaC targeting the existing landing zone (NF5). No manual Azure portal provisioning.
11. **Internal only:** SWA must be configured with private/internal access only (NF10). No public internet exposure.
12. **Visualization:** In-app charts (TL Rate History, Weight History) are React components using D3.js per F-H2 and F8b. Do not propose Power BI — these charts are application-embedded and custom.
13. **DDD:** DDD is NOT prescribed for this project. Agents must use standard layered architecture: Controllers → Services → Data Access. Do not introduce aggregates, domain events, bounded contexts, or event buses.

---

## Design Approach

**DDD Prescribed:** No

**Rationale:**

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Rich formula logic (LH, FSC, ACC, SOC, M, SOC lookup tables, σ filtering, rolling windows, lane fallback hierarchy) | Formulas and lookup tables — complex but not stateful workflows or state machines. Service-layer methods, not DDD aggregates. |
| Bounded contexts | Single — "Freight Rate Management." Settings management, rate lookup, and model run administration are all sub-capabilities of one domain. No distinct business areas with divergent models. | Single context. No context boundaries needed. |
| Persistence tier | Enterprise (Fabric SQL) | Leans toward DDD but does not override single-context signal. |
| Expected lifespan | Long-lived; Phase 2 (Batch Rating) already planned | Favors DDD, but Phase 2 adds one more rate surface — same bounded context, same formula engine. |
| Team/org complexity | Small team, single deployed application | No organizational reason to decompose into bounded context teams. |
| Domain language | Strong vocabulary (RPM, CWT, FSC, LH, SOC, M, lane level, ACC) | Ubiquitous language is warranted and should be used in class/method naming without requiring full DDD ceremony. |

**Conclusion:** Three of six signals favor DDD (persistence tier, lifespan, domain language); three oppose it (single bounded context, formula-not-state-machine logic, small team). The single bounded context signal is decisive — DDD's primary value is managing complexity *between* contexts. With one context, DDD adds ceremony without the core benefit. The calculation richness is best addressed by a well-organized **Calculation Service** class in the service layer, not by DDD aggregates with lifecycle management.

**Directive to agents:** Use standard layered architecture — Controllers → Services → Data Access (Repository pattern). Do not introduce DDD patterns (aggregates, domain events, bounded contexts, event buses). Use the domain's ubiquitous language in naming (e.g., `FreightRateCalculationService`, `LaneRpmResult`, `CustomerRateCard`), but this is a naming convention, not a DDD prescription.

---

## Exception Requests

| # | Requested Technology | Rationale | User Approved |
|---|---------------------|-----------|---------------|
| | None — all technologies within approved set | | |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-13 | 🏛️ Architect | Initial classification — Application + Integration, Enterprise (Fabric SQL), DDD: No |
