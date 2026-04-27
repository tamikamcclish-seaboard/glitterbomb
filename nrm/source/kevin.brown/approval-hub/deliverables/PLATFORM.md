# Approval Hub — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-04-09
> **Approved by:** —

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application |
| **Secondary Category** | None |
| **Frontend** | Azure Static Web Apps (React + TypeScript) |
| **Backend** | Azure App Service (.NET) |
| **API Style** | REST |
| **Persistence Tier** | Departmental |
| **Persistence Technology** | MySQL (Azure Database for MySQL Flexible Server) |
| **Data Characteristic** | Relational — structured approval requests, steps, comments, audit events, document types, tracking cells |
| **Integration Platform** | N/A |
| **Analysis Platform** | N/A |
| **Visualization Platform** | N/A |
| **Design Approach (DDD)** | No |
| **Identity Provider** | None (MVP exception — see E1) |
| **Authorization Mode** | None (MVP exception — name-based identification per F7) |
| **AI/GenAI Application** | No |

---

## Category 1 — Application

### Classification Rationale

SPEC.md describes an internal-only web application where ~10 BA users interact via a UI to submit approval requests, review documents, approve/reject with mandatory reasoning, post comments, manage document types, and track delivery progress on a matrix grid. All seven user journeys (J1 submit, J2 approve/reject, J3 comments, J4 audit trail, J5 admin doc types, J6 notifications, J7 delivery tracking) are direct UI interactions with forms, workflows, and dashboards. PROTOTYPE.md defines 9 screens (S1–S9) with 24 components and 18 interaction patterns.

This is unambiguously an **Application**:
- No data movement between external systems → not Integration
- No exploratory data analysis, notebooks, or ML → not Analysis
- No Power BI, Tableau, or standalone reporting → not Visualization

The spec describes a **multi-user, server-backed application** requiring: file upload/storage on the server (F37–F40, NF8), shared relational data (requests, approvals, comments accessed by multiple users), in-app notifications, and a complete immutable audit trail (F41–F43, NF7). This cannot be built as a client-only or browser-storage application.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Frontend | React + TypeScript on Azure SWA | Pro-code web app with 9 screens, complex interactive UI (wizard, matrix grid, modals, slide-out panels, tabs). Default platform per classification matrix. |
| Backend | Azure App Service (.NET) | Server-side logic required: file upload/storage (F37–F40), relational data access, audit trail writes, notification generation. .NET is the default backend per platform matrix. |
| API Style | REST | Resource-based CRUD operations — requests, steps, comments, notifications, document types, tracking cells. No complex data graphs requiring GraphQL. |
| Hosting | Azure SWA (frontend) + App Service (backend) | Internal only (NF9). SWA serves React app and proxies API calls to App Service. |
| Persistence | MySQL (Azure Database for MySQL Flexible Server) | Departmental tier — ~10 concurrent users, structured relational data, shared read/write. See tier signals below. |
| File Storage | App Service local storage or Azure Blob Storage | Attachments up to 25MB (F40). For MVP with ~10 users, App Service local storage is sufficient. Azure Blob Storage is the natural upgrade path if volume grows. |

### Persistence Tier Signals

| # | Signal | Value | Implication |
|---|--------|-------|-------------|
| P1 | User count | ~10 concurrent users (NF2 headroom: 50) | → Departmental (MySQL). Well below Enterprise threshold. |
| P2 | Data complexity | Structured relational data — requests, approval steps, approver assignments, comments, audit events, document types with configurable fields, tracking matrix cells with progressive flags | → MySQL. Clear entity relationships with foreign keys. |
| P3 | Multi-device | Yes — multiple users access from different machines | → MySQL. Requires server-side persistence. |
| P4 | Shared data | Yes — submitters and approvers read/write the same request data, comments, and tracking cells | → MySQL. Shared mutable state requires a server-side database. |
| P5 | Data volume | <10K rows initially. ~10 users, maybe 50–100 requests/month, each with a handful of steps, comments, and audit events | → MySQL sufficient. |
| P6 | Compliance | None — spec explicitly states no SOX, HIPAA, or regulatory requirements | → No Enterprise requirement. |
| P7 | Integration | None — no connection to enterprise data systems | → No Enterprise requirement. |

**Tier result: Departmental → MySQL.** Every signal aligns with the departmental tier. No signal pushes toward Enterprise.

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester |
| **Implement** | ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester, 📋 Documentor |

**Agent notes:**
- 🏗️ Platform Engineer **is needed** — Azure SWA + App Service infrastructure, Bicep templates, CI/CD pipeline setup. This is a server-backed application with real Azure infrastructure.
- 🎨 Designer participates in Plan (visual fidelity to PROTOTYPE.md — 9 screens, 24 components, design system compliance) and Implement (visual QA against the defined wireframes and component library).
- ⚡ Developer handles React frontend, .NET API, MySQL schema, file upload, notification system, and all business logic.
- 🧪 Tester covers testing strategy in Plan (unit, integration, E2E) and writes/executes tests in Implement. React + .NET stack enables standard testing frameworks.
- 📋 Documentor produces user-facing documentation and developer documentation in the Implement phase.

---

## Platform Constraints

> Constraints that downstream agents (Plan and Implement phases) must respect.

- **Frontend: React + TypeScript.** All UI built with React components. TypeScript is mandatory — no plain JavaScript.
- **Backend: .NET on App Service.** All server-side logic in .NET. REST API endpoints for all data operations.
- **Database: MySQL.** Departmental tier. Schema designed with proper foreign keys, indexes, and constraints. Standard SQL where possible.
- **File storage: Server-side.** Attachments stored on the server (NF8). Never rely on browser cache for file persistence. Max file size enforced at 25MB (F40).
- **Internal only.** No public internet exposure (NF9). Azure infrastructure configured for internal access.
- **No authentication in MVP.** Users self-register with a display name (F7). See Exception E1. The architecture must be designed so authentication (Entra ID via SWA built-in auth) can be added later without major refactoring — use a user identity abstraction layer.
- **Input sanitization.** All user input must be sanitized to prevent XSS and injection attacks (NF11). This applies to request titles, descriptions, comments, notes, document type names, and form field values.
- **Immutable audit trail.** Audit records cannot be edited or deleted (NF7, F41). Database design must enforce immutability — no UPDATE or DELETE on audit tables.
- **Immutable comments.** Comments cannot be edited or deleted once posted (F30). Same immutability enforcement as audit trail.
- **Browser support:** Latest Chrome and Edge (primary). Firefox and Safari nice-to-have (NF10).
- **Responsiveness:** Desktop (≥1024px) and tablet (≥768px). Mobile is not required for MVP (NF3).
- **Accessibility:** Keyboard navigation, form labels, WCAG AA contrast, color not sole status indicator (NF4–NF6). See PROTOTYPE.md accessibility items A1–A11.
- **Performance:** Pages interactive within 2 seconds on local network (NF1).
- **Data-driven configuration.** Document types are data-driven — adding a new type must not require code changes (NF12, F9).
- **Progressive checkboxes.** Delivery tracking flags enforce sequential order: Reviewed → Ready for Approval → Approved (F47).
- **Source organization:** Frontend in `source/approval-hub/client/`, backend in `source/approval-hub/api/`. Standard React + .NET project structure per platform skills.

---

## Design Approach

**DDD Prescribed:** No

**Rationale:** Approval Hub is a structured workflow tool with clear CRUD operations — creating requests, assigning approvers, recording decisions, posting comments, and tracking delivery status. While the approval workflow has some state-machine characteristics (Pending → Approved/Rejected, progressive step advancement), the business logic is straightforward and fits naturally in a service layer without DDD abstractions.

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Approval workflow with status transitions, mandatory reasoning, parallel approvers, progressive flags | → Moderate rules but single-concern. A service layer handles this well. DDD not warranted. |
| Bounded contexts | Single concern: manage approval requests and track delivery progress | → No distinct bounded contexts. Document types, tracking, and approvals are tightly coupled. |
| Persistence tier | Departmental (MySQL) | → Below Enterprise threshold. DDD is not prescribed below Enterprise. |
| Expected lifespan | Internal MVP for ~10 users. May evolve but starts focused. | → Short-to-medium term tool. DDD would add ceremony without proportional value. |

Agents must use a clean layered architecture (Controllers → Services → Repositories) but must NOT introduce DDD patterns (aggregates, domain events, bounded contexts, repository abstractions beyond simple data access).

---

## Security Assessment

**Security posture: Moderate** — multi-user web application with server-side data, file uploads, and user-generated content. No authentication in MVP (exception E1) but all other security controls apply.

| OWASP Category | Applicability | Controls Required |
|----------------|---------------|-------------------|
| Broken Access Control | Medium | No auth in MVP, but the architecture must isolate user data by identity. When auth is added, enforce proper access control on API endpoints. |
| Cryptographic Failures | Low | No sensitive data (no passwords, no PII beyond display names). MySQL connection uses TLS in production. |
| Injection (XSS) | **High** | User-generated content everywhere: titles, descriptions, comments, notes, document type names. All input must be sanitized/escaped on render (NF11). React's JSX escaping provides baseline protection — never use `dangerouslySetInnerHTML`. |
| Injection (SQL) | **High** | Parameterized queries or ORM mandatory for all database operations. Never concatenate user input into SQL strings. |
| Insecure Design | Low | Straightforward CRUD workflow. Mandatory reasoning enforcement (F14) prevents empty approvals. Immutable audit trail (F41) ensures accountability. |
| Security Misconfiguration | Medium | App Service and SWA must be configured for internal-only access (NF9). Default deny on network access. |
| Vulnerable Components | Medium | React, .NET, and npm dependencies must be scanned. Keep dependencies minimal. |
| Auth Failures | **N/A for MVP** (exception E1) | Name-based identification is not authentication. Architecture must support future Entra ID integration. |
| Integrity Failures | Low | Standard CI/CD pipeline with dependency scanning. |
| Logging/Monitoring | Medium | Application-level audit trail provides operational logging (F41). Server-side logging for error diagnosis. |
| SSRF | Low | No server-side URL fetching or external API calls. |

**Key security actions for Plan phase:**
1. Parameterized queries for all SQL operations (or Entity Framework / ORM)
2. React JSX escaping for all user-generated content — no `dangerouslySetInnerHTML`
3. File upload validation: type whitelist (F37), size limit enforcement (F40), content-type verification
4. Internal-only network configuration on Azure resources

---

## Open Questions Resolution

| # | Question | Decision | Rationale |
|---|----------|----------|-----------|
| Q1 | Should rejected requests be re-submittable or must a new request be created? | **New request for MVP.** Rejected = terminal state. | Keeps the status model simple: Pending → Approved or Rejected (both terminal). Revision/resubmit adds lifecycle complexity (draft states, version tracking, re-notification). PROTOTYPE.md does not include a resubmit flow. Defer to v2 if users request it. |
| Q2 | What is the maximum number of approval steps allowed per request? | **5 steps maximum for MVP.** | Aligns with PROTOTYPE.md design question Q2. 5 steps covers reasonable multi-stage approval workflows without degrading the wizard UX or step progress tracker. Show a validation message if a user attempts to add a 6th step. |
| Q3 | Should file attachments have type restrictions beyond the listed common types? | **Defer to ⚡ Developer.** Recommend sticking to F37's whitelist. | F37 lists: PDF, PNG, JPG, DOCX, XLSX, PPTX. This covers the stated use cases (BRDs, wireframes, test cases). ⚡ Developer should implement server-side MIME type validation, not just extension checking. |
| Q4 | How should user registration work in MVP? | **Open self-registration with display name.** | F7 specifies name-based identification. PROTOTYPE.md S1 shows a dropdown to select existing users or register a new name. No admin provisioning in MVP — any user can register. This is appropriate for ~10 trusted internal users. When Entra ID is added later, self-registration is replaced by SSO. |
| Q5 | Is there a retention policy for completed requests and audit trails? | **No retention policy for MVP. All data retained indefinitely.** | With ~10 users and modest data volume (<10K rows), storage is not a concern. Immutable audit trails (F41) should never be purged without a deliberate retention policy design. Revisit when/if the application scales beyond MVP. |

---

## Exception Requests

| # | Requested Technology / Deviation | Rationale | User Approved |
|---|----------------------------------|-----------|---------------|
| E1 | No authentication in MVP | SPEC.md explicitly states "no external identity provider" and lists it in Out of Scope. F7 specifies "self-registered display name" for user identification. The identity-auth skill mandates "no app ships without authentication — no exceptions." **This is a deliberate MVP trade-off:** ~10 trusted internal users on an internal-only network (NF9) with no sensitive data or compliance requirements. The architecture must be designed with an identity abstraction layer so Entra ID (via SWA built-in auth) can be added in a future version without refactoring. | Pending user approval |

---

## Future Considerations (Not V1 Decisions)

These are not platform decisions — they are noted so future versions don't require re-classification from scratch.

| Future Need | Likely Platform Impact |
|-------------|----------------------|
| Entra ID authentication | Add SWA built-in auth (Entra ID provider). Replace name-based identification with SSO. No backend changes if the identity abstraction layer is properly implemented. |
| Email / Teams notifications | Azure Functions or Logic Apps for outbound notification dispatch. Triggered by the existing notification events in the app. |
| Revision & resubmit on rejected requests | Database schema change (request versioning), new UI states, additional workflow logic. Contained to Developer scope. |
| Delegation & proxy approval | New role/permission model. May push toward Entra ID groups for delegation rules. |
| Dashboard analytics | Coded dashboard (React charts) or Power BI embedded. If Power BI → adds Visualization category. |
| File storage scale-up | Move from App Service local storage to Azure Blob Storage. API abstraction should make this a backend-only change. |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-09 | 🏛️ Architect | Initial classification from SPEC.md |
