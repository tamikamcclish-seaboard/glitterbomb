# Agentic Development Playbook

> **Audience:** AI agents, engineering leadership, and human developers  
> **Owner:** Ryan Mitchell / Engineering Leadership  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This playbook defines the end-to-end agentic development pipeline at Seaboard Foods — from work intake through deployment. It specifies the phases, gates, human checkpoints, standards references, and escalation rules that govern how AI agents and human teams collaborate to deliver software.

### Agent Usage Note

This is the **master orchestration document** for the agentic pipeline. Agents operating autonomously must reference this playbook to understand their role at each phase, which standards to load, when to escalate, and what artifacts to produce. Agents cannot skip phases or gates.

---

## Pipeline Overview

```
┌─────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Phase 1    │───▶│    Phase 2      │───▶│    Phase 3      │
│  Work       │    │  Architecture   │    │  Security       │
│  Intake     │    │  Review         │    │  Review         │
└─────────────┘    └─────────────────┘    └─────────────────┘
                                                   │
       ┌───────────────────────────────────────────┘
       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│    Phase 4      │───▶│    Phase 5      │───▶│    Phase 6      │
│  Prototype /    │    │  Quality        │    │  Deployment     │
│  MVP Build      │    │  Gates          │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

Each phase has:
- **Inputs** — what enters the phase
- **Activities** — what happens
- **Standards** — which documents govern behavior
- **Outputs** — what the phase produces
- **Gate** — what must be true to proceed
- **Human Checkpoint** — where humans must review and approve

---

## Phase 1: Work Intake

### Purpose

Capture, structure, and validate the request before any technical work begins.

### Inputs

- Business request (one-pager, work intake form, stakeholder conversation)
- Existing system context (if enhancement)

### Activities

1. **Structure the request** using the requirements template (Given / When / Then format).
2. **Identify CARD items** — Constraints, Assumptions, Risks, Dependencies.
3. **Apply MoSCoW priority** to each requirement.
4. **Run application assessment** if evaluating an existing system (use the assessment checklist).
5. **Define out-of-scope items** explicitly.
6. **Create Azure DevOps work items** for the project.

### Standards

- [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md) — requirements template, CARD, MoSCoW, assessment checklist
- [DOCUMENTATION.md](DOCUMENTATION.md) — PMO naming conventions for artifacts

### Outputs

- Structured requirements document (Given / When / Then)
- CARD log
- Out-of-scope register
- Azure DevOps work items (user stories, tasks)
- Project folder created per PMO naming conventions

### Gate

- [ ] All requirements documented in Given / When / Then format
- [ ] CARD items identified for each requirement area
- [ ] MoSCoW priority assigned
- [ ] Out-of-scope items agreed upon

### Human Checkpoint

**Business Analyst and Project Manager** review and approve the requirements document before proceeding.

---

## Phase 2: Architecture Review

### Purpose

Validate that the proposed solution aligns with Seaboard Foods' architecture patterns, approved tech stack, and organizational constraints.

### Inputs

- Approved requirements from Phase 1
- Existing system documentation (if enhancement)

### Activities

1. **Evaluate architecture** against approved patterns (controller/service/function layers, REST, star schema).
2. **Validate tech stack** — all proposed technologies must exist in STACK.md.
3. **Evaluate Polaris applicability** — determine whether the solution (or portions of it) should be built on the Polaris platform. Use the decision guide in [STACK.md](STACK.md) §Enterprise Platform. Document the rationale in the TDD.
4. **Identify integration impacts** — list all systems affected.
5. **Create TDD** (Technical Design Document) following the standard template.
6. **Produce ERD** if data model changes are required.
7. **Estimate effort** using the project estimating spreadsheet.

### Standards

- [ARCHITECTURE.md](ARCHITECTURE.md) — application layering, REST, star schema, integration patterns
- [STACK.md](STACK.md) — approved technologies
- [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md) — TDD structure
- [EDW.md](EDW.md) — if data warehouse work is involved

### Outputs

- Technical Design Document (TDD)
- Solution delivery impact matrix (which teams/solutions are affected)
- Architecture diagrams (50K and 10K foot views)
- ERD (if applicable)
- Effort estimate

### Gate

- [ ] TDD completed with all applicable sections
- [ ] All proposed technologies are in STACK.md (or exception approved)
- [ ] Polaris applicability evaluated and path documented in TDD
- [ ] Integration impacts documented
- [ ] Effort estimate documented

### Human Checkpoint

**Data Architect / Solution Architect** conducts a design review meeting (per [EDW.md](EDW.md) §DA Checklist). Design is approved before development begins.

---

## Phase 3: Security Review

### Purpose

Ensure the proposed design meets all security, compliance, and regulatory requirements before any code is written.

### Inputs

- TDD from Phase 2
- Integration list
- Data classification information

### Activities

1. **OWASP threat assessment** — walk through the Top 10 checklist against the proposed design.
2. **SOX classification check** — determine if any data is SOX-relevant (business makes this call).
3. **Authentication/authorization review** — confirm OneLogin integration, JWT patterns, role-based access.
4. **Data protection review** — encryption in transit (TLS 1.2+), sensitive data handling, PII exposure.
5. **Security attestation** — complete the TDD security compliance section.

### Standards

- [SECURITY.md](SECURITY.md) — OWASP, API security, SOX, AI security risks, attestation

### Outputs

- Completed OWASP threat checklist
- SOX classification determination (from business)
- Security attestation in TDD
- Any security exceptions documented with approval

### Gate

- [ ] OWASP checklist completed — no unmitigated critical findings
- [ ] SOX classification determined (if applicable)
- [ ] Security attestation signed in TDD
- [ ] All exceptions documented and approved by Information Security

### Human Checkpoint

**Information Security** reviews and approves the security attestation. **Business stakeholders** confirm SOX classification.

---

## Phase 4: Prototype / MVP Build

### Purpose

Build the solution using agent-assisted development, following all coding standards and producing testable, reviewable code.

### Inputs

- Approved TDD from Phase 2
- Security approval from Phase 3
- Azure DevOps work items

### Activities

1. **Scaffold the project** following architecture patterns (controller/service/function layers) — or, for Polaris-native solutions, configure ontology objects, pipelines, and application components within the platform.
2. **Implement features** per user stories, using small, reviewable commits.
3. **Follow domain-specific standards** — React, API, SQL, EDW, Mobile as applicable.
4. **Write unit tests** concurrent with code (not after).
5. **Generate Swagger docs** for all API endpoints.
6. **Log properly** — follow logging standards (levels, core info, no PII).
7. **Commit using Conventional Commits** format.

### Standards

- [CODING-STANDARDS.md](CODING-STANDARDS.md) — commits, logging, error handling, ES6, transactions
- [REACT.md](REACT.md) — if building React UI
- [API.md](API.md) — if building APIs
- [SQL-AND-DATABASE.md](SQL-AND-DATABASE.md) — if writing SQL
- [EDW.md](EDW.md) — if building ETL / data warehouse objects
- [MOBILE-UIUX.md](MOBILE-UIUX.md) — if building mobile interfaces
- [AI-AND-AGENTS.md](AI-AND-AGENTS.md) — agent guardrails during code generation

### Outputs

- Working code in feature branch(es)
- Unit tests (passing)
- Swagger documentation (for APIs)
- Small, reviewable commits following Conventional Commits

### Gate

- [ ] All unit tests pass
- [ ] Code follows applicable domain standards
- [ ] Swagger docs generated for all API endpoints
- [ ] No hardcoded credentials or secrets
- [ ] Commits are small and follow Conventional Commits format

### Human Checkpoint

**Developers** create PRs for human review. **Code reviewers** verify standards compliance, security, and correctness before merge.

---

## Phase 5: Quality Gates

### Purpose

Validate the built solution through code review, security scanning, and user acceptance testing before deployment.

### Inputs

- Feature branch(es) with passing tests
- PR(s) ready for review

### Activities

1. **Code Review** — human reviewers verify against coding standards and OWASP checklist.
2. **Security Scanning** — run linting, SAST, DAST, and dependency scanning.
3. **UAT Planning** — follow the UAT checklist to prepare test environment, test cases, and testers.
4. **UAT Execution** — testers execute test cases, log defects, retest fixes.
5. **Traceability** — verify every requirement has at least one test case (traceability matrix).
6. **Formal Acceptance** — stakeholders approve test results.

### Standards

- [TESTING.md](TESTING.md) — UAT checklist, test plan template, defect log, traceability matrix
- [SECURITY.md](SECURITY.md) — OWASP checklist for code review, security scanning
- [AI-AND-AGENTS.md](AI-AND-AGENTS.md) — agents cannot mark tests as passed

### Outputs

- Code review comments resolved
- Security scan results (clean)
- UAT testing document with results
- Defect log (all defects closed or accepted)
- Traceability matrix (100% coverage)
- Formal business acceptance

### Gate

- [ ] Code review approved
- [ ] All security scans pass (no critical/high findings)
- [ ] All test cases passed or N/A with justification
- [ ] All defects closed or accepted
- [ ] Traceability matrix shows complete requirement coverage
- [ ] Formal acceptance obtained from business stakeholders

### Human Checkpoint

**Business stakeholders** provide formal acceptance. **Engineering leadership** approves merge to main.

---

## Phase 6: Deployment

### Purpose

Deploy the solution to production through the established change management process.

### Inputs

- Approved code (merged to main)
- Formal acceptance from Phase 5
- Deployment methodology from TDD

### Activities

1. **Submit CAB request** — at least two weeks prior to deployment.
2. **Create DMD / Cutover Plan** — document deployment steps and rollback procedures.
3. **Obtain SOX approval** (if applicable) — SOX data owners must approve production migrations.
4. **Execute deployment** per the methodology defined in the TDD.
5. **Promote DDL** — if EDW, generate DDL when moving DEV → TST → PRD.
6. **Post-deployment verification** — confirm functionality in production.
7. **Update documentation** — TDD (As-Built), infrastructure diagrams, context diagrams.
8. **Close project** — lessons learned, closeout checklist, archive artifacts.

### Standards

- [SECURITY.md](SECURITY.md) — SOX approval requirements
- [TESTING.md](TESTING.md) — CAB request timing
- [DOCUMENTATION.md](DOCUMENTATION.md) — PMO naming for deployment artifacts
- [EDW.md](EDW.md) — DDL promotion procedures
- [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md) — TDD As-Built updates

### Outputs

- CAB approval
- DMD / Cutover plan
- SOX approval (if applicable)
- Deployed solution in production
- Updated As-Built documentation
- Lessons learned
- Project closeout checklist

### Gate

- [ ] CAB request approved
- [ ] SOX approval obtained (if applicable)
- [ ] All SDLC and testing completed
- [ ] Deployment executed successfully
- [ ] Post-deployment verification passed
- [ ] As-Built documentation updated
- [ ] Azure DevOps work items marked Complete

### Human Checkpoint

**SOX data owners** approve production migrations for SOX data. **CAB** approves the deployment. **Project Manager** completes closeout.

---

## Cross-Cutting Concerns

### Escalation Rules

At **any phase**, agents must escalate to humans when:

| Trigger | Escalate To |
|---------|------------|
| SOX-classified data involved | Business Data Lead / SOX data owners |
| Technology not in STACK.md needed | Engineering Leadership |
| Solution could be built on Polaris instead of traditional stack | Engineering Leadership |
| Security exception required | Information Security |
| Ambiguous requirements | Business Analyst / Product Owner |
| Context degradation suspected | Developer (reset agent context) |
| Production deployment decisions | Project Manager / Engineering Leadership |
| Conflicting standards | Document owners for the conflicting standards |

### Standards Reference Matrix

| Phase | Primary Standards |
|-------|-----------------|
| 1 — Intake | REQUIREMENTS-AND-DESIGN, DOCUMENTATION |
| 2 — Architecture | ARCHITECTURE, STACK (incl. Polaris decision guide), REQUIREMENTS-AND-DESIGN, EDW, ENVIRONMENTS |
| 3 — Security | SECURITY |
| 4 — Build | CODING-STANDARDS, REACT, API, SQL-AND-DATABASE, EDW, MOBILE-UIUX, DOTNET, AI-AND-AGENTS, ENVIRONMENTS, OBSERVABILITY |
| 5 — Quality | TESTING, SECURITY, AI-AND-AGENTS, CICD-AND-BRANCHING, OBSERVABILITY |
| 6 — Deploy | SECURITY, TESTING, DOCUMENTATION, EDW, REQUIREMENTS-AND-DESIGN, CICD-AND-BRANCHING, ENVIRONMENTS, OBSERVABILITY |

### Continuous Improvement

- After each project, conduct a **lessons learned** session.
- Update the relevant standards documents if gaps are identified.
- Log useful agent prompts and patterns in `/docs/ai_snippets/`.
- Review this playbook every **6 months** or after significant process changes.

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — high-level framework for agentic pipeline |
| 2026-02-13 | Ryan Mitchell | Added CICD-AND-BRANCHING and ENVIRONMENTS to standards reference matrix |
| 2026-02-13 | Ryan Mitchell | Added DOTNET and OBSERVABILITY to standards reference matrix |
| 2026-02-17 | Ryan Mitchell | Integrated Polaris into Phase 2/4 activities, escalation rules, and standards reference matrix |
