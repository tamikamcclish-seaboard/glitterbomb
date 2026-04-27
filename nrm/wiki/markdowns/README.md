# Seaboard Foods — Engineering Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This repository is the **single source of truth** for Seaboard Foods' software engineering standards. It serves two audiences:

1. **AI Agents** — operating within the agentic development pipeline, these documents provide guardrails, constraints, and reference material that agents **must** consult before generating code, architecture, or deployment artifacts.
2. **Human Developers & Reviewers** — these documents codify the team's agreed-upon conventions for code, design, security, testing, and delivery.

Every standard in this repo applies unless a document explicitly grants an exception.

---

## Document Index

### Foundational Standards

| Document | Description |
|----------|-------------|
| [STACK.md](STACK.md) | Approved technologies, frameworks, languages, and tools |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Application patterns, layering, code organization, data architecture |
| [SECURITY.md](SECURITY.md) | OWASP, API security, SOX compliance, encryption, authentication |
| [CODING-STANDARDS.md](CODING-STANDARDS.md) | Commits, logging, error handling, ES6, transaction management |
| [REACT.md](REACT.md) | React component design, hooks, Redux, naming, testing |
| [API.md](API.md) | RESTful API design, naming, security, versioning, documentation |
| [SQL-AND-DATABASE.md](SQL-AND-DATABASE.md) | Query optimization, batch jobs, triggers |
| [MOBILE-UIUX.md](MOBILE-UIUX.md) | Mobile-first design, accessibility, performance, theming |
| [EDW.md](EDW.md) | Enterprise Data Warehouse naming, schema mapping, DA checklist, EDW testing |
| [TESTING.md](TESTING.md) | UAT process, test plans, defect tracking, unit testing |
| [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md) | Requirements templates, application assessment, Technical Design Documents |
| [DOCUMENTATION.md](DOCUMENTATION.md) | README standards, documentation guidelines, PMO naming conventions |
| [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) | Branching strategy, pipeline patterns, merge policies, environment promotion |
| [ENVIRONMENTS.md](ENVIRONMENTS.md) | Configuration hierarchy, secrets management, env vars, feature flags |
| [DOTNET.md](DOTNET.md) | .NET/C# project structure, naming, DI, async, EF Core, xUnit testing |
| [OBSERVABILITY.md](OBSERVABILITY.md) | Health checks, structured logging, APM, alerting, incident response, SLOs |

### AI & Agentic Pipeline

| Document | Description |
|----------|-------------|
| [AGENTIC-SDLC-STRATEGY.md](AGENTIC-SDLC-STRATEGY.md) | **The Agentic Software Development Strategy** — enterprise blueprint for AI-assisted SDLC with 8 HITL gates, compliance integration, adoption model, and maturity roadmap |
| [AI-AND-AGENTS.md](AI-AND-AGENTS.md) | Copilot policy, prompting, agent guardrails, healthy AI use |
| [AGENTIC-PLAYBOOK.md](AGENTIC-PLAYBOOK.md) | Task-level agentic pipeline: intake → review → prototype → deploy (referenced by the Strategy) |

### Onboarding

| Document | Description |
|----------|-------------|
| [ONBOARDING.md](ONBOARDING.md) | AI-Assisted Development (AID) workstation persona — tooling, extensions, access, and day-1 checklist |

---

## How to Use This Repo

### For Developers

- Reference the relevant standard **before** starting work.
- Follow the conventions defined here in all PRs. Reviewers will check against these documents.
- If a standard doesn't fit your scenario, document the exception and get approval from the document owner.

### For AI Agents

- **Before generating any artifact**, load the relevant standard(s) into context.
- The [AGENTIC-SDLC-STRATEGY.md](AGENTIC-SDLC-STRATEGY.md) defines the 8-phase enterprise workflow and HITL gates.
- The [AGENTIC-PLAYBOOK.md](AGENTIC-PLAYBOOK.md) defines which documents to consult at each pipeline phase within a project.
- **Never bypass** [SECURITY.md](SECURITY.md) — it must be referenced for any code that touches data access, authentication, or external integrations.
- When in doubt, escalate to a human reviewer. Agents do not have authority to grant exceptions to these standards.

---

## Contributing

1. Each document has a designated **owner** listed in its header.
2. To propose a change, create a PR with your edits and tag the document owner for review.
3. Add a line to the document's revision log noting what changed, when, and by whom.
4. All changes require Engineering Leadership approval before merge.

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
| 2026-02-13 | Ryan Mitchell | Added CICD-AND-BRANCHING.md, ENVIRONMENTS.md; expanded SECURITY, REACT, API |
| 2026-02-13 | Ryan Mitchell | Added DOTNET.md, OBSERVABILITY.md |
| 2026-02-18 | Ryan Mitchell | Added AGENTIC-SDLC-STRATEGY.md — The Agentic Software Development Strategy |
