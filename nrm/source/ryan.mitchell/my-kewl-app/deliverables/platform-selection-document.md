# Platform Selection Document

> **Project:** My Kewl Todo App
> **Date:** February 22, 2026
> **Architect:** AI-Assisted Platform Selection
> **Architecture Source:** deliverables/architecture-document.md
> **Status:** Draft — Pending Review

---

## 1. Platform Selection Summary

### 1.1 Primary Platform

**Azure (Simple/Stove-Pipe)**

**Rationale:** This is a small, self-contained, single-user CRUD web application with no external integrations, no complex business logic, and low data volume. It fits all the "stove-pipe" signals: standalone, straightforward CRUD, limited integrations, low user count, no heavy write loads.

### 1.2 Tier-to-Technology Map

| Tier | Technology | Hosting / Service | Notes |
|---|---|---|---|
| Front Tier | React.js (TypeScript) | Azure Static Web Apps (SWA) | SPA with responsive layout |
| Back Tier | Node.js | Azure App Service | REST API |
| API Style | REST | — | Simple resource-oriented CRUD — REST is the natural fit |
| Persistence Tier | Fabric SQL Database | Microsoft Fabric | Lightweight, zero-touch, part of the ecosystem |
| Integration Tier | N/A | N/A | No external integrations |
| Analytics Tier | N/A | N/A | No analytics requirements |
| Visualization Tier | N/A | N/A | All views built into the Front Tier |

---

## 2. Platform Decision Walkthrough

### 2.1 Decision Path

| Decision | Answer | Reasoning |
|---|---|---|
| Power Platform app? | No | This is not a spreadsheet replacement or citizen-developer app — it needs custom authentication restriction (single-user gate) and a purpose-built web UI |
| Ontology application? | No | No ontology creation or consumption |
| Simple stove-pipe? | **Yes** | Small standalone app, straightforward CRUD, single user, no integrations, low volume, no heavy write loads |
| Full Azure application? | N/A | Resolved at Decision 3 |

### 2.2 Hybrid Considerations

None. This is a pure Azure Simple application. No Palantir, no Fabric integration tier, no cross-platform concerns.

---

## 3. Front Tier

### 3.1 Technology Selection

| Attribute | Value |
|---|---|
| Framework | React.js (TypeScript) |
| Hosting | Azure Static Web Apps (SWA) |
| Key Libraries / Features | React Router for navigation, responsive CSS, Entra ID MSAL for authentication |

### 3.2 Rationale

React.js with TypeScript is the organizational standard for Azure Simple applications. Azure SWA provides integrated hosting with built-in CI/CD support, custom domains, and SSL. MSAL.js handles Entra ID authentication in the browser.

---

## 4. Back Tier

### 4.1 Technology Selection

| Attribute | Value |
|---|---|
| Runtime / Framework | Node.js (JavaScript/TypeScript) |
| Hosting | Azure App Service |
| API Style | REST |

### 4.2 API Style Rationale

REST is the correct choice for this application. The domain is simple, resource-oriented CRUD (tasks, projects, tags). There's no need for GraphQL's flexible querying — the data model is small and the access patterns are predictable. REST endpoints map naturally to the resources.

### 4.3 Rationale

Node.js is the organizational standard for Azure Simple (stove-pipe) applications. The business logic is straightforward CRUD with simple validation — no need for .NET Core's richer ecosystem. Azure App Service provides managed hosting with auto-restart, deployment slots, and platform monitoring.

---

## 5. Persistence Tier

### 5.1 Data Store Mapping

| Data Type | Store | Platform / Service | Rationale |
|---|---|---|---|
| Operational (OLTP) | Fabric SQL Database | Microsoft Fabric | Low volume, single user, lightweight — Fabric SQL is zero-touch and cost-effective for stove-pipe apps |
| Transanalytical | N/A | N/A | No analytical queries beyond standard filtering |
| Historical / Data Lake | N/A | N/A | No archival or lake requirements |
| File / Binary | N/A | N/A | No file uploads |
| Cache | N/A | N/A | Data volume too small to benefit from caching |

### 5.2 Rationale

Fabric SQL Database is the standard persistence choice for Azure Simple applications. It's easy to provision, zero-touch maintenance, and part of the Fabric ecosystem. The data volume (hundreds of tasks) is trivially small — Fabric SQL handles this with no performance concerns. Azure SQL Database would be overkill for this use case.

---

## 6. Integration Tier

Not applicable. No external system integrations.

---

## 7. Analytics Tier

Not applicable. No BI, ML, or analytical processing needed.

---

## 8. Visualization Tier

Not applicable. All data presentation is handled in the React.js Front Tier.

---

## 9. Technology Stack Summary

### 9.1 Languages & Frameworks

| Layer | Technology | Version / Notes |
|---|---|---|
| Front-end language | TypeScript | Strict mode |
| Front-end framework | React.js | Latest stable |
| Back-end language | TypeScript (Node.js) | Strict mode |
| Back-end framework | Node.js + Express (or similar) | Latest LTS |
| API protocol | REST | JSON payloads |

### 9.2 Hosting & Infrastructure

| Component | Service | Notes |
|---|---|---|
| Front-end hosting | Azure Static Web Apps (SWA) | Built-in SSL, custom domains, global CDN |
| Back-end hosting | Azure App Service | Linux, Node.js runtime |
| Database | Fabric SQL Database | Relational, T-SQL compatible |
| File storage | N/A | No file uploads |
| Cache | N/A | Not needed |
| Integration | N/A | No integrations |
| Analytics | N/A | Not needed |
| Visualization | N/A | Built into Front Tier |

### 9.3 DevOps & Environments

| Attribute | Value |
|---|---|
| CI/CD | Azure DevOps |
| IaC | Bicep (per org standards) |
| Environments | Dev, Test, Prod |

---

## 10. Implications & Considerations

### 10.1 Team Skills

Single developer (user) building with AI assistance. React.js and Node.js are widely documented with strong AI coding support. No training or hiring needed.

### 10.2 Licensing & Cost

- **Azure Static Web Apps:** Free tier available (sufficient for single user)
- **Azure App Service:** Basic/Free tier likely sufficient for single-user load
- **Fabric SQL Database:** Minimal cost for low-volume workload
- **Entra ID:** Included with existing Azure tenant
- **Estimated monthly cost:** Very low — likely under $20/month

### 10.3 Risks

| # | Risk | Impact | Mitigation |
|---|---|---|---|
| 1 | Fabric SQL Database is relatively new — potential for service changes | Low | Standard T-SQL — easy to migrate to Azure SQL Database if needed |
| 2 | Single-user restriction must be correctly implemented in the API | Med | Validate Entra ID token object ID on every request |

---

## 11. Approval

| Stakeholder | Role | Date | Signature |
|---|---|---|---|
| User | Owner / Sole Stakeholder | Pending | ☐ |

---

*This document was generated using the Platform Selection agent skill. Selections are based on organizational platform standards and the application's architecture document.*
