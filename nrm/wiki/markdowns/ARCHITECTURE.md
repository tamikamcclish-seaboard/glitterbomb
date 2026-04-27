# Architecture & Design Patterns

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-18  
> **Version:** 2.0

---

## Purpose

This document defines the architectural patterns, application layering, and code organization standards used at Seaboard Foods. It covers both application architecture (web/API) and data architecture (EDW star schema).

### Agent Usage Note

Agents must reference this document when generating project scaffolding, proposing system designs, or creating new services. All generated architectures must conform to these patterns unless a human reviewer approves an exception.

---

## Key Architectural Principles

These principles apply to all systems — regardless of platform (Polaris, VS Code + Copilot, UiPath, or Power Platform). They are non-negotiable and must be evaluated during Phase 3 (Architecture, Security & Platform Selection) of the agentic SDLC.

### Separation of Concerns

Every layer in the system must have a single, well-defined responsibility. Presentation logic (UI), business logic (services), and data access (repositories/models) must not bleed into each other. In a Node.js/Express application, this means controllers handle HTTP, services handle business rules, and models handle persistence (see §1 below). In Polaris, this means pipeline transformations remain separate from application logic and dashboard presentation. Separation of concerns is what makes systems testable, maintainable, and independently deployable.

### Zero Trust

No component in the architecture — internal or external — is inherently trusted. Every request must be authenticated and authorized, regardless of whether it originates inside the corporate network or from an external client. Service-to-service calls must carry verifiable credentials (JWT, managed identity, or mutual TLS). Network location alone never constitutes authorization. This principle applies equally to APIs, database connections, Polaris integrations, and Power Platform connectors.

### No API Keys in Code

API keys, connection strings, secrets, and credentials must never appear in source code, configuration files committed to the repository, or agent prompts. All secrets must be managed through environment variables, Azure Key Vault, or the platform’s native secret management (see [ENVIRONMENTS.md](ENVIRONMENTS.md) §Secrets Management). When an agent generates code that requires a secret, it must use a placeholder reference (e.g., `process.env.API_KEY`) and flag it for human configuration. Hardcoded credentials are a blocking finding in code review.

### Dark Deploys

New features and significant changes should be deployed to production in a disabled state before being activated for users. This allows the team to validate the deployment in the production environment — verifying infrastructure, configuration, and connectivity — without exposing users to the change. Activation happens separately, typically via feature flags (see below), after the deployment is confirmed stable. Dark deploys reduce rollback risk and enable zero-downtime releases.

### Feature Flags

Feature flags (also called feature toggles) are the mechanism that enables dark deploys, gradual rollouts, and A/B testing. All new features with user-facing impact should be wrapped in a feature flag that can be toggled without redeployment. Feature flags must follow the naming conventions defined in [ENVIRONMENTS.md](ENVIRONMENTS.md) §Feature Flags. Stale flags (features fully rolled out for more than 30 days) must be cleaned up — the flag and its conditional logic removed from code — to prevent technical debt accumulation.

---

## 1. Application Layering (Node.js / Express)

All Node.js applications must follow a three-layer architecture. Each layer has a clear responsibility and size guideline.

### Controllers — Thin and Focused

- Handle incoming requests and outgoing responses.
- Perform input validation, then delegate to services.
- **Must not** contain business logic, database access, or data manipulation.

| Guideline | Target |
|-----------|--------|
| Controller file | < 150 lines |
| Controller method | < 30 lines |

**Refactor when:**
- The controller does data manipulation, database access, or complex conditionals.
- A controller method has multiple nested blocks (`if`, `for`, `try/catch`).

### Services — Where Business Logic Lives

- Core application logic: calculations, decisions, database interaction coordination.
- Orchestrate calls between data access layers and external systems.

| Guideline | Target |
|-----------|--------|
| Service file | < 200 lines |
| Service function | < 40–50 lines |

**Refactor when:**
- A service function handles several unrelated scenarios or has excessive branching.
- Code is duplicated across multiple services — extract to a shared utility.
- A function requires 4+ parameters/dependencies — it's likely doing too much.

### Functions — Small and Purpose-Driven

- Simple, reusable pieces of logic that do one clear thing.
- Should be easy to test in isolation.

| Guideline | Target |
|-----------|--------|
| Function length | < 20–30 lines |
| Nesting depth | ≤ 2 levels |

**Refactor when:**
- The function handles multiple responsibilities.
- Testing becomes difficult.
- It's reused in multiple places with slight alterations.

---

## 2. API Folder Structure

API endpoints should be structured by module, then by feature:

```
Module/
├── Feature/
│   ├── controller.ts    # Input/output JSON handling
│   ├── service.ts       # Business validations and logic
│   ├── model.ts         # CRUD operations / data access
│   ├── routes.ts        # Route definitions
│   └── *.test.ts        # Tests co-located with code
```

### Separation Principles

- **Controller** — deals with input & output JSON only.
- **Service** — business validations. Keep business logic here, not in the controller.
- **Model** — CRUD operations against the database.
- **Routes** — route definitions and middleware binding.
- **Tests** — co-located alongside the code they test.

### Application-Specific vs. Pure Data CRUD

Separate application-specific endpoints (containing business logic) from pure data CRUD endpoints. Pure CRUD endpoints should be reusable across applications.

### Reusable Components

Maintain shared reusable components for frequently used cross-cutting concerns:

- Security validations
- Logging and email utilities
- Calculations (e.g., item balance computations)
- Formatter/conversion utilities (date, currency, etc.)

### Application Constants

Define constants (email addresses, SMTP hosts, DB connection strings, external resource URIs) in a centralized constants file. This allows quick updates from a single location.

---

## 3. State Management (React)

All data operations and state management in React applications use **Redux** with a unidirectional flow pattern.

### Redux Core Principles

1. **One immutable store** — aids debugging, enables undo/redo, improves testability.
2. **Actions trigger changes** — the only way to change state is to dispatch an action.
3. **Reducers update state** — state changes are managed by pure functions (reducers).

### State Guidelines

- Store only minimal, necessary state. Derive computed data from existing state.
- Use Redux or Context API for global state; `useState` or `useReducer` for local state.
- See [REACT.md](REACT.md) for detailed implementation patterns.

---

## 4. RESTful API Architecture

APIs must follow RESTful architectural constraints:

1. **Uniform Interface** — consistent resource naming and HTTP verb usage.
2. **Client-Server** — separation of concerns between client and server.
3. **Stateless** — each request contains all information needed to process it.
4. **Cacheable** — responses must define themselves as cacheable or non-cacheable.
5. **Layered System** — intermediary servers (load balancers, proxies) are transparent.

For detailed API conventions, see [API.md](API.md).

---

## 5. Data Architecture (EDW)

### Star Schema

- Reporting tables must be modeled as a **star schema** whenever possible.
- Use **snowflake schema** only when explicitly required.
- Conversion logic belongs in ETL, not in reporting layers.

### Table Classification

| Table Type | Prefix | Description |
|-----------|--------|-------------|
| Dimension | `D_` | Descriptive data (names, categories, dates, geography) for filtering and grouping |
| Fact | `F_` | Measurable business events at a specific grain |
| Hierarchy | `H_` | Hierarchical relationships |
| Bridge | `B_` | Many-to-many resolution tables |
| View | `Vw_` | Reporting or helper views |
| Daily Stage | `Daily_` | Daily staging snapshots |

### Why Dimensions? (Kimball Methodology)

- Avoid redundancy
- Simplify maintenance and SCD handling
- Improve query performance
- Enable reuse across fact tables
- Improve BI usability
- Increase schema flexibility

**Standard:** Store text attributes in dimension tables, not facts. Exception: text fields that are part of the natural key must remain in the fact table.

For detailed naming, column ordering, data types, and testing, see [EDW.md](EDW.md).

---

## 6. Integration Patterns

### Batch Jobs

Use batch jobs for processing large volumes of data with no user interaction:
- Data synchronization between business applications
- ETL operations (e.g., CSV uploads)
- Moving large API payloads to legacy systems

### SQL Triggers

Use triggers for automatic, event-driven database actions:
- Enforcing business rules at the database level
- Audit trails (logging changes to a separate table)
- Data validation before insert/update/delete
- Maintaining referential integrity

### Decision Guide

| Scenario | Use |
|----------|-----|
| Large-volume processing (inventory, reports, data conversion) | Batch Job |
| Automatic reaction to a specific database event | Trigger |
| No user interaction required, scheduled or on-demand | Batch Job |
| Must happen immediately when data changes | Trigger |

For detailed SQL patterns, see [SQL-AND-DATABASE.md](SQL-AND-DATABASE.md).

---

## 7. Platform-Native Development (Polaris)

Some applications at Seaboard Foods are built natively on the Polaris platform rather than the traditional Node.js/Express or .NET stack. Polaris-native development follows the platform's own paradigms for data modeling, application building, and workflow automation.

### When Polaris Architecture Applies

| Criteria | Polaris-Native | Traditional (Node.js / .NET / React) |
|----------|---------------|---------------------------------------|
| Primary data source | Polaris ontology | SQL Server / DB2 / external APIs |
| UI complexity | Operational dashboards, forms, workflows | Custom UX with bespoke component design |
| Integration density | Multiple Polaris-managed sources | Standalone or limited integrations |
| AI/ML requirements | Models trained/served within Polaris | No ML or external ML services |
| Time-to-delivery priority | Rapid prototyping on existing data | Custom solution with full SDLC |

### Architectural Principles Still Apply

Even when building on Polaris, these principles carry forward:

- **Separation of concerns** — data transformations (pipeline logic) remain separate from presentation (dashboards/apps) and business rules (actions/workflows).
- **Naming conventions** — ontology objects, pipelines, and workflows must follow clear, consistent naming aligned with business terminology.
- **Data architecture standards** — star schema and dimensional modeling principles from [EDW.md](EDW.md) still govern the source data feeding Polaris.
- **Security** — data classification, PII handling, and SOX compliance rules (see [SECURITY.md](SECURITY.md)) apply to all data, regardless of platform.
- **Documentation** — Polaris-native solutions still require a TDD (see [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md)), architecture diagrams, and user documentation.
- **Testing** — UAT requirements from [TESTING.md](TESTING.md) apply to Polaris-native applications.

### Decision Process

The build-vs-platform decision must be made during **Phase 2 — Architecture Review** of the [Agentic Playbook](AGENTIC-PLAYBOOK.md). The TDD must document the chosen path and rationale. See [STACK.md](STACK.md) §Enterprise Platform for the full decision guide.

---

## 8. Signs It's Time to Refactor

Any of these signals indicate architectural cleanup is needed:

- Copying and pasting the same logic into different files.
- Adding a feature requires editing several unrelated files.
- Code is hard to test or understand.
- Developers avoid making changes because they're unsure what might break.
- Methods are longer than the screen.
- Commented-out code is being committed.

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
| 2026-02-17 | Ryan Mitchell | Added §7 Platform-Native Development (Polaris) |
| 2026-02-18 | Ryan Mitchell | v2.0 — Added Key Architectural Principles (Separation of Concerns, Zero Trust, No API Keys, Dark Deploys, Feature Flags) |
