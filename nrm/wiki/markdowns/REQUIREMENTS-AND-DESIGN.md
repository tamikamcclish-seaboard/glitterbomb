# Requirements & Design Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-18  
> **Version:** 2.0

---

## Purpose

This document defines standards for requirements gathering, application assessments, and Technical Design Documents (TDDs). It consolidates the requirements template, CARD methodology, application assessment checklist, and full TDD structure.

### Agent Usage Note

Agents involved in the intake or architecture review phase of the agentic pipeline should use this document to structure requirements output and design proposals. Agents must follow the Given/When/Then format for requirements, must include CARD items, and must populate all applicable TDD sections when generating design artifacts.

---

## 1. Requirements Template — Given / When / Then

### Format

| Column | Description |
|--------|-------------|
| Requirement ID | e.g., `1.01`, `2.01` |
| Given (initial state) | The precondition or context |
| When (trigger/action) | The event or user action |
| Then (expected behavior) | The system response |
| Data Needs | What data is required |
| Source | Where the requirement came from |
| Priority (MoSCoW) | Must / Should / Could / Won't (this release) |
| Impact | Application / Integration affected |
| Additional Notes | Clarifications |
| Status | Current state (Proposed, Approved, etc.) |
| Date of Change | When last updated |
| Description of Change | What changed |
| User Story (DevOps link) | Link to Azure DevOps item |

### Example

> **REQ UI 01:** Given a new user on first login, When they open the dashboard, Then show the onboarding tour.
> - Data Needs: none
> - Priority: Should
> - Impact: Application
> - Status: Proposed
> - Story: [DevOps link]

---

## 2. CARD Items

Each requirement should have associated Constraints, Assumptions, Risks, and Dependencies documented as sub-items:

| Type | Code | Description |
|------|------|-------------|
| **C**onstraint | C | Limitations on the solution |
| **A**ssumption | A | Things assumed to be true |
| **R**isk | R | Potential problems or unknowns |
| **D**ependency | D | External prerequisites |

Document CARD items beneath each related requirement or grouped by category/feature.

---

## 3. Priority & Classification Codes

### MoSCoW Priority

| Code | Meaning |
|------|---------|
| **M**ust | Required for this release |
| **S**hould | Important but not critical |
| **C**ould | Desirable if time/budget permits |
| **W**on't | Explicitly excluded from this release |

### Requirement Type Codes

| Code | Type | Description |
|------|------|-------------|
| COM | Compliance | SEC, SOX, or Legal |
| FUN | Functional | Business functions |
| OPR | Operational | Device/usage context (mobile, desktop, scanner) |
| PER | Performance | High volume, fast response |
| SEC | Security | Security requirements |
| SYS | System Availability | Offline/maintenance windows |
| USE | Usability | Intuitive, easy to use |
| MSC | Miscellaneous | Other |

### Priority Codes

| Code | Meaning |
|------|---------|
| H | High |
| M | Medium |
| L | Low |

---

## 4. Out of Scope Tracking

Track items explicitly excluded during requirements gathering:

| Description | Source | Date Determined |
|-------------|--------|----------------|
| *e.g., Agris uploads will remain a manual process* | *Stakeholder meeting* | *2026-01-15* |

---

## 5. Design Principles

These principles govern all design decisions documented in the TDD. Agents must apply these principles when generating architecture proposals, code scaffolding, or design artifacts.

### DRY — Don’t Repeat Yourself

Every piece of knowledge — business rules, validation logic, configuration, transformation — must have a single, authoritative representation in the system. When the same logic appears in multiple places, a change to that logic requires updating every copy, which is error-prone and creates inconsistency over time. Extract shared logic into reusable services, utility functions, or shared libraries. If an agent generates similar code in multiple locations, it must refactor the duplication into a shared module before submitting for review.

### KISS — Keep It Simple

The simplest solution that meets the requirements is the correct solution. Complexity is not a feature — it is a cost. Every layer of abstraction, every indirection, every framework dependency must justify its existence. Agents must prefer straightforward implementations over clever ones. If a junior developer cannot read the code and understand what it does within a few minutes, the code is too complex. Simplify before shipping.

### Dependency Injection

Components must not create their own dependencies. Instead, dependencies are provided (injected) at construction time — through constructor parameters, factory functions, or a DI container. This principle decouples the component from the specific implementation of its dependencies, making the system testable (dependencies can be mocked), flexible (implementations can be swapped), and maintainable (changes to a dependency do not cascade through the system). In Node.js, this typically means passing services as parameters rather than importing them directly. In .NET, this means using the built-in DI container (see [DOTNET.md](DOTNET.md)).

### Loosely Coupled, Layered Design

Systems must be organized into layers — presentation, business logic, data access — where each layer depends only on the layer immediately below it, never on layers above or beside it. Coupling between layers is minimized through well-defined interfaces (APIs, contracts, abstractions). A change to the database layer must not require a change to the presentation layer. A change to the UI framework must not require a change to the business logic. This principle enables independent development, testing, and deployment of each layer, and it is what makes the platform-selection flexibility described in [AGENTIC-SDLC-STRATEGY.md](AGENTIC-SDLC-STRATEGY.md) §3 possible.

---

## 6. API Design Patterns

### REST — Resource-Oriented Design

REST remains the standard pattern for CRUD-centric APIs where the primary operations are creating, reading, updating, and deleting well-defined entities. In REST, every endpoint represents a resource (noun), and HTTP verbs (GET, POST, PUT, DELETE) define the operation. REST is the right choice when the API surface maps cleanly to entity operations — configure the entity, retrieve the entity, update the entity. See [API.md](API.md) for detailed REST conventions, naming patterns, and versioning rules.

### GraphQL — Preferred for Complex Data Access

Where REST exposes fixed endpoints that return fixed shapes of data, GraphQL allows the client to request exactly the data it needs — no more, no less. For applications with complex, nested data requirements, multiple consumer types (web, mobile, Polaris), or frequently changing frontend needs, **GraphQL is the preferred pattern** over REST. GraphQL reduces over-fetching, eliminates the need for multiple round-trip requests, and gives frontend developers autonomy over their data requirements without backend changes.

| Consideration | REST | GraphQL |
|--------------|------|--------|
| **Use when** | CRUD operations on well-defined entities; simple, stable data shapes | Complex queries across related entities; multiple consumers with different data needs |
| **Strengths** | Simplicity, cacheability, broad tooling support, Swagger/OpenAPI documentation | Flexible queries, single endpoint, strong typing, client-driven data selection |
| **Prefer for** | Public APIs, simple internal services, entity-centric CRUD | Frontend-heavy applications, dashboards, mobile apps, Polaris integrations |
| **Avoid when** | Data requirements are highly variable across consumers | The API surface is simple CRUD with a single consumer |

When both patterns are viable, **prefer GraphQL**. New projects should evaluate GraphQL as the default and justify a REST-only approach in the TDD if selected.

---

## 7. Application Assessment Checklist

Use this checklist when assessing an existing application or evaluating a new solution.

### Current Functionality

- [ ] URL(s)
- [ ] Network drives
- [ ] Local install requirements
- [ ] Application users
- [ ] Business areas served
- [ ] Frequency of use
- [ ] Data sources (internal / external)
- [ ] Data fields / types
- [ ] Data refresh frequency
- [ ] Data retention specifics and frequency
- [ ] Reporting needs (data source, fields, filters, metrics)
- [ ] Test plans (for change control)
- [ ] Security in place
- [ ] Cost (e.g., monthly)
- [ ] External dependencies (vendor API, 3rd party data)
- [ ] Documented change management
- [ ] System incident management (errors/defects by severity/priority)
- [ ] Business Resumption Plan (BRP) — last tested
- [ ] Alternate workarounds if application unavailable
- [ ] Long-term support by creator

### Current Support

- [ ] Business SOPs for related workflows
- [ ] Knowledgebase
- [ ] Local IT resources
- [ ] Vendor support resources
- [ ] Current functionality not needed

### Desired Functionality

- [ ] Business process flow(s) to maintain
- [ ] Data sources (internal / external)
- [ ] Data fields / types
- [ ] Data refresh frequency
- [ ] Data retention specifics and frequency
- [ ] Suggested business flow improvements
- [ ] Manual processes defined
- [ ] Approval process (user access)
- [ ] Group / user rights defined
- [ ] UI layout / graphics
- [ ] Reporting needs
- [ ] Ownership of future SOPs
- [ ] Training for new processes / technology

### Risks

- [ ] SOX compliance implications
- [ ] BRP documentation — last tested
- [ ] Alternate workarounds if application unavailable

### Recommended Solution

- [ ] Effort / cost estimate
- [ ] Security considerations
- [ ] Alternatives evaluated
- [ ] Vendor documentation reviewed and approved internally
- [ ] Security in place
- [ ] Cost (e.g., monthly)
- [ ] External dependencies
- [ ] Documented change management
- [ ] System incident management
- [ ] Long-term supportability

---

## 8. Technical Design Document (TDD) Structure

### Document Naming

- Format: `TDD_<ProjectNumber>-<ProjectName>`
- Example: `TDD_999-Customer_Care_Portal`
- Multiple TDDs per project: append a suffix (e.g., `_XYZ`)

### Sections

#### 1. Introduction

- About this document
- References to BRD

#### 2. Scope

**2.1 Overall Scope** — Technical scope description, differences from BRD.

**2.2 Solution Delivery Impact** — Identify impacted teams:

| Team / Solution | Impacted? | Notes |
|-----------------|-----------|-------|
| IBMi – Synon (CA 2E) | ☐ | |
| IBMi – RPG | ☐ | |
| DBA / Application DB | ☐ | |
| Data Warehouse DB | ☐ | |
| Integration Tools (Informatica, Python) | ☐ | |
| Infor (MEC, ION, M3, StreamServe) | ☐ | |
| BI Tools (Tableau, Cognos) | ☐ | |
| .NET (C#, Angular, ASP.NET) | ☐ | |
| OpenText (EDI) | ☐ | |
| SharePoint | ☐ | |
| Scheduling Tools (Automate) | ☐ | |
| Polaris (ontology, pipelines, apps, AI/ML) | ☐ | See [STACK.md](STACK.md) §Enterprise Platform |

**2.3 Software Solutions Impacted** — Use official names from Ivanti CMDB.

**2.4 Integrations Impacted** — Integration name, from/to systems, technology, sensitive data flag, status.

**2.5 Constraints, Risks & Dependencies**

**2.6 Additional Costs** — Hardware, software, license needs.

**2.7 Prerequisites & Dependencies** — Module/interface dependencies and priorities.

**2.8 Assumptions**

#### 3. Design Specification

**3.1 Overall Solution Design (50K Foot View)** — High-level diagram of application/database flow.

**3.2 Team-Specific View (10K Foot View)** — Scope summary (counts of tables, dimensions, facts, APIs, reports, integrations).

**3.3 Source Control and Deployments**
- Task IDs (DevOps)
- Repositories and tools (ER/Studio, Visual Studio)
- Deployment methodology:

| Method | Tool | Environment | Description |
|--------|------|-------------|-------------|
| Manual | Visual Studio | All | Generate and execute DDL per SOP |
| Manual | Informatica | All | Follow deployment SOP |
| Manual | Tableau | All | Promote data sources per SOP |
| Platform-Managed | Polaris | All | Follow Polaris promotion workflow; see [ENVIRONMENTS.md](ENVIRONMENTS.md) §Polaris |

**3.4 Entity Relationship Diagram (ERD)** — Screenshots or links to ER/Studio models.

**3.5 User Interface** — User access method (Tableau, Power BI, Cognos), wireframes if applicable.

**3.6 Technical Requirements & Design**
- Data mapping (BRD ID, Source, Target, Transformation)
- Volume estimates (initial volume, annual growth)
- BI data sources
- Timing, schedule & frequency
- Notifications & error handling patterns
- Archiving & data retention (default: current year + 2 historical years)
- BI security (business owner, security levels, users, publishers, filters)

#### 4. Unit Testing

- Testing approach (outlined in BRD)
- Testing information (object/item details)

#### 5. Security Policy Compliance Attestation

> ☐ As of [date], I have reviewed the applicable Security Policies and Standards and confirm compliance. Exceptions documented below.

See [SECURITY.md](SECURITY.md) §SOX Compliance for guidelines.

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
| 2026-02-17 | Ryan Mitchell | Added Polaris to Solution Delivery Impact matrix and deployment methodology |
| 2026-02-18 | Ryan Mitchell | v2.0 — Added §5 Design Principles (DRY, KISS, Dependency Injection, Loosely Coupled Layered Design); added §6 API Design Patterns (REST, GraphQL with GraphQL-preferred guidance); renumbered §5→§7, §6→§8 |
