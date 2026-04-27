# Technology Stack

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-18  
> **Version:** 2.0

---

## Purpose

This document defines the approved technologies, frameworks, languages, and tools used at Seaboard Foods. All new development must use technologies listed here unless an exception is documented and approved by Engineering Leadership.

### Agent Usage Note

Agents **must** consult this document before selecting frameworks, libraries, or tools for any generated code. If a technology is not listed here, agents must escalate to a human reviewer before introducing it.

---

## Frontend

| Technology | Use Case | Notes |
|-----------|----------|-------|
| **React** | Web application UI | Primary frontend framework; includes Redux (state management), Material UI (component library), and CSS (BEM/SUIT styling) |
| **TypeScript** | Type-safe JavaScript | Required for all new frontend work; no plain JavaScript |

---

## Backend

| Technology | Use Case | Notes |
|-----------|----------|-------|
| **Node.js / Express** | API services | Primary backend runtime; RESTful and GraphQL API patterns |
| **TypeScript** | Server-side type safety | Required for all Node.js projects |
| **.NET (C#)** | Enterprise applications | Used for enterprise-grade services and integrations |

---

## Data

| Technology | Use Case | Notes |
|-----------|----------|-------|
| **SQL Server** | Relational databases | Primary on-premises RDBMS for application and reporting databases |
| **SQL Database** | Cloud relational databases | Azure SQL Database for cloud-native and hybrid workloads |

---

## Batch & Pipeline

| Technology | Use Case | Notes |
|-----------|----------|-------|
| **Microsoft Fabric** | Data pipeline orchestration | Primary pipeline platform — ingestion, transformation, and orchestration of batch data workloads |
| **Power Automate** | Workflow automation | Business process automation and event-driven workflows; part of the Power Platform ecosystem |

---

## Analytics

| Technology | Use Case | Notes |
|-----------|----------|-------|
| **Python** | Data analysis & modeling | Used for data science, statistical analysis, and ML model development |
| **Machine Learning** | Predictive & prescriptive analytics | ML model training, evaluation, and deployment — leveraging Azure ML, Fabric ML, or Polaris |
| **Polaris** | Enterprise analytics & AI | Codename for Palantir Foundry / AIP — ontology-driven analytics, operational AI, and LLM-powered workflows |

---

## Reporting

| Technology | Use Case | Notes |
|-----------|----------|-------|
| **Tableau** | Enterprise reporting | Primary reporting and visualization tool |
| **Power BI** | Self-service reporting | Business-user reporting and dashboards; integrated with Power Platform and Microsoft Fabric |

---

## Enterprise Platform — Polaris

Polaris is Seaboard Foods' codename for our enterprise data and application platform. It provides an integrated environment for data engineering, ontology-driven modeling, application development, AI/ML, and workflow automation. Polaris is a **preferred path** for many new application development efforts, particularly where data integration, operational analytics, or cross-functional workflows are central to the solution.

| Capability | Use Case | Notes |
|------------|----------|-------|
| **Data Integration** | Ingestion, transformation, and pipeline orchestration | Complement or alternative to Informatica for new pipelines |
| **Ontology Modeling** | Object-centric data model mapping business entities | Maps real-world objects (farms, orders, items) to unified data layer |
| **Application Development** | Low-code/no-code operational applications | Preferred for apps tightly coupled to Polaris data; see [ARCHITECTURE.md](ARCHITECTURE.md) §Platform-Native |
| **AI / ML** | Model training, deployment, and LLM-powered workflows | Governed by [AI-AND-AGENTS.md](AI-AND-AGENTS.md); same security rules as Copilot |
| **Workflow Automation** | Rules-based and event-driven business workflows | Triggers, actions, and scheduled pipelines within the platform |
| **Operational Analytics** | Dashboards, reports, and metrics built on the ontology | Complements Tableau / Power BI for platform-native data views |

### When to Use Polaris vs. Traditional Stack

| Scenario | Recommended Path |
|----------|-----------------|
| App is tightly coupled to Polaris ontology data | **Polaris-native** app development |
| Cross-functional workflow spanning multiple data sources already in Polaris | **Polaris** workflow automation |
| Standalone web app with custom React UI and Node.js/Express API | **Traditional** React + API stack |
| Heavy SQL Server reporting or EDW-centric work | **Traditional** SQL Server + Informatica + Tableau |
| AI/ML model trained and served against Polaris-managed datasets | **Polaris** AI/ML capabilities |
| Custom .NET enterprise service with complex domain logic | **Traditional** .NET stack |
| New data pipeline for sources already onboarded into Polaris | **Polaris** data integration |
| New data pipeline for sources not yet in Polaris | **Traditional** Informatica (or evaluate Polaris onboarding) |

### Agent Constraint

Agents must check with Engineering Leadership if a proposed solution could be built on Polaris instead of the traditional stack. If Polaris is applicable, the TDD (see [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md)) must document why one path was chosen over the other.

---

## ERP & Business Systems

| Technology | Use Case | Notes |
|-----------|----------|-------|
| **Infor M3** | ERP | Core enterprise resource planning |
| **Infor MEC** | Integration | M3 Enterprise Collaborator |
| **Infor ION** | Integration | Intelligent Open Network for M3 integrations |
| **StreamServe** | Document output | Infor document management |
| **JDE (JD Edwards)** | ERP | Legacy ERP — multiple instances (Foods, Corp, Marine) |
| **Carlisle** | Plant systems | Decentralized by company/location |
| **OpenText** | EDI | Electronic Data Interchange |

---

## Infrastructure & DevOps

| Technology | Use Case | Notes |
|-----------|----------|-------|
| **Azure DevOps** | Source control, CI/CD, work items | Primary development platform |
| **Visual Studio** | IDE / DDL management | Used for .NET development and DW DDL repository |
| **VS Code** | IDE | Primary editor for Node.js, React, Python, TypeScript |
| **GitHub Copilot** | AI-assisted coding | Secure tenant only; see [AI-AND-AGENTS.md](AI-AND-AGENTS.md) |
| **Automate (HelpSystems)** | Job scheduling | Scheduled batch jobs and automation |
| **Ivanti** | CMDB / Service management | Application catalog and integration catalog |

---

## Authentication & Security

| Technology | Use Case | Notes |
|-----------|----------|-------|
| **OneLogin** | SSO / Authentication | Web applications must register with OneLogin |
| **JWT** | API token management | Used for API authorization with IAM role encoding |
| **TLS 1.2+** | Transport security | All API and web traffic; HTTP disabled |
| **Active Directory** | Service accounts | AD service accounts for system-to-system auth (e.g., IBMi → API) |

---

## Testing

| Technology | Use Case | Notes |
|-----------|----------|-------|
| **Jest** | Unit testing (JavaScript/TypeScript) | Primary test runner for React/Node.js |
| **React Testing Library** | Component testing | Preferred over Enzyme |
| **xUnit** | Unit testing (.NET) | For C# projects |
| **Swagger / OpenAPI** | API documentation & testing | All APIs must have Swagger docs |

---

## Package & Library Selection Criteria

Before introducing any new package or library, evaluate against these criteria:

1. **Check for built-in solutions first** — native language/platform features replace many popular packages (e.g., jQuery → native JS APIs).
2. **Check with co-workers** — if a colleague already uses a package that solves the same problem, prefer it over adding a new dependency.
3. **Favor popular packages** — widespread adoption indicates community support and battle-testing.
4. **Favor actively maintained packages** — if the last update is over 1–2 years old, treat it as potentially abandoned.
5. **Evaluate security** — run dependency scanning before adoption; avoid packages with known vulnerabilities.

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
| 2026-02-17 | Ryan Mitchell | Added Enterprise Platform — Polaris (data integration, ontology, app dev, AI/ML, workflow automation) |
| 2026-02-18 | Ryan Mitchell | v2.0 — Consolidated frontend to React/TypeScript; removed Python, RPG, Synon, ASP.NET from backend; restructured Data & BI into Data, Batch & Pipeline, Analytics, and Reporting sections; added Microsoft Fabric and Power Automate |
