# The Agentic Software Development Strategy

> **Audience:** IT Leadership, Engineering Teams, Internal Audit, Executive Stakeholders  
> **Owner:** Ryan Mitchell / Engineering Leadership  
> **Last Updated:** 2026-02-18  
> **Version:** 2.0  
> **Classification:** Confidential — Internal Use

---

## 1. Vision & Strategic Goals

Software development at Seaboard Foods is undergoing a fundamental shift. The traditional model — where business stakeholders submit a request, a project manager translates it into requirements, a business analyst refines it, and developers build in isolation — is being replaced by something faster, leaner, and more collaborative. In this new model, the people closest to the problem (business users) work directly with the people who build the solution (engineers and citizen developers), with AI agents accelerating every step in between.

This document defines **The Agentic Software Development Strategy**: an enterprise-grade framework for embedding AI agents into every phase of the software development lifecycle while preserving the governance, compliance, and audit controls that a SOX-regulated organization demands.

The strategy is not about replacing developers with AI. It is about empowering a smaller, faster team to deliver higher-quality solutions by offloading repetitive, mechanical work to agents — while keeping humans in control of every decision that matters.

### Strategic Goals

| # | Goal | Measure of Success |
|---|------|-------------------|
| G1 | **Reduce time-to-delivery** | 30–50% reduction in average project cycle time within 12 months of adoption |
| G2 | **Reduce development cost** | 20–40% reduction in internal labor hours per project |
| G3 | **De-risk the business** | Zero unmitigated audit findings in the first external audit cycle post-adoption |
| G4 | **Maintain compliance** | 100% SOX-relevant changes follow documented ITGC controls |
| G5 | **Enable enterprise adoption** | At least 2 additional IT teams onboarded within 18 months |

### Guiding Principles

**Standards first, agents second.** Every agent — whether it is GitHub Copilot writing code, a Power Automate flow routing an approval, or an AIP logic function in Polaris — operates within boundaries defined by documented standards. Those standards exist before the agents do, and they persist regardless of which agent is in use. This is what makes the model auditable.

**Human-in-the-loop, always.** No agent output is treated as final. Every phase in this strategy ends with a mandatory human review gate. Agents draft, suggest, scaffold, and analyze. Humans approve, reject, and decide. This principle is non-negotiable.

**Compliance by design.** SOX, ITGC, and security controls are woven into the pipeline itself — not layered on as an afterthought. An agent cannot advance work past a gate without human sign-off. A developer cannot deploy code they authored. An emergency change cannot bypass documentation. These controls exist in the workflow, not beside it.

**Incremental trust.** The organization starts with high human oversight and gradually reduces friction as confidence builds. Confidence is measured — not assumed — through audit results, delivery metrics, and gate pass rates.

**Polaris-first, platform-appropriate.** When evaluating how to build a solution, the default starting point is Polaris (Palantir Foundry/AIP). If Polaris is not the right fit — because the use case demands custom UI, deep integration with legacy systems, RPA, or citizen-developer accessibility — then the appropriate alternative platform is selected. The strategy supports multiple platforms, each with its strengths.

---

## 2. The Role of Engineering Standards in AI-Assisted Development

One of the most consequential decisions in this strategy is the treatment of the engineering standards repository as **machine-readable instructions**, not just human documentation.

When a developer opens VS Code and activates GitHub Copilot in agent mode, the agent does not inherently know Seaboard Foods' branching strategy, API naming conventions, SOX obligations, or approved tech stack. It knows nothing about our organization. Left unconstrained, it will generate code that works but does not conform to any of our standards — creating compliance risk, architectural drift, and technical debt.

The solution is straightforward: we maintain a set of markdown files in a versioned repository (`Innovation/_git/Innovation/markdowns/`) that codify every standard the organization follows. These files serve two audiences simultaneously — human developers who reference them during reviews, and AI agents that consume them as context before generating any artifact. When an agent is instructed to "build an API endpoint," it first loads [API.md](API.md) and [SECURITY.md](SECURITY.md) into its context window. When it writes a React component, it loads [REACT.md](REACT.md) and [CODING-STANDARDS.md](CODING-STANDARDS.md). The result is agent output that conforms to organizational standards from the first draft — reducing rework, accelerating reviews, and producing auditable code.

This model only works if the standards are maintained, versioned, and treated with the same rigor as production code. Changes to standards go through pull requests, require Engineering Leadership approval, and are logged in the document's revision history. The standards repo is the foundation on which the entire agentic strategy depends.

### Standards Reference

The following table summarizes each engineering standard in the repository. Agents and developers should reference the relevant standard(s) before beginning work in any phase.

| Standard | Purpose | Primary Phases |
|----------|---------|---------------|
| [README.md](README.md) | Repository index and usage guide — directs agents and developers to the appropriate standard for each task | All |
| [AGENTIC-SDLC-STRATEGY.md](AGENTIC-SDLC-STRATEGY.md) | This document — the enterprise-level strategy that wraps around all other standards with HITL gates, compliance, metrics, and adoption guidance | All |
| [AGENTIC-PLAYBOOK.md](AGENTIC-PLAYBOOK.md) | Task-level operating model for AI agents — defines the 6-phase pipeline an agent follows within a single development project, including escalation rules and standards consumption | Phases 1–6 |
| [AI-AND-AGENTS.md](AI-AND-AGENTS.md) | Copilot policy, prompting best practices, agent guardrails (hard constraints), context management, and healthy-use guidelines — the rulebook every agent must follow | Phases 4–5 |
| [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md) | Requirements templates (Given/When/Then), CARD methodology, MoSCoW prioritization, application assessment checklist, and Technical Design Document (TDD) structure | Phases 1–3, 6 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Application patterns (3-layer architecture), code organization, folder structure, data architecture (star schema), integration patterns, and Polaris platform-native guidance | Phases 3–4 |
| [STACK.md](STACK.md) | Approved technologies, frameworks, languages, and tools across frontend, backend, data, ERP, DevOps, and authentication — the authoritative list of what the organization supports | Phases 3–4 |
| [SECURITY.md](SECURITY.md) | OWASP Top 10, API security, SOX compliance controls, data classification, encryption standards, access management, and full ITGC control framework (§8) | Phases 3–7 |
| [CODING-STANDARDS.md](CODING-STANDARDS.md) | Conventional Commits, ES6+ conventions, structured logging, error handling, transaction management, and naming patterns that apply to all code regardless of language | Phases 4, 7 |
| [REACT.md](REACT.md) | React component design (functional only), hooks, Redux state management (RTK), MUI theming, naming conventions, and frontend testing expectations | Phase 4 |
| [API.md](API.md) | RESTful API design, endpoint naming, versioning, Swagger/OpenAPI documentation, rate limiting, error response format, and API security patterns | Phase 4 |
| [SQL-AND-DATABASE.md](SQL-AND-DATABASE.md) | Query optimization, indexing, batch job conventions, trigger usage, stored procedure patterns, and DB2/SQL Server specific guidance | Phase 4 |
| [EDW.md](EDW.md) | Enterprise Data Warehouse standards — naming conventions, schema mapping, DA review checklist, SOX-classified data handling, and EDW testing requirements | Phases 3–4, 6 |
| [DOTNET.md](DOTNET.md) | .NET/C# project structure, naming, dependency injection, async/await patterns, Entity Framework Core, xUnit testing, and Minimal API conventions | Phase 4 |
| [MOBILE-UIUX.md](MOBILE-UIUX.md) | Mobile-first design, accessibility (WCAG 2.1 AA), responsive breakpoints, performance budgets, theming with design tokens, and offline-first considerations | Phase 4 |
| [TESTING.md](TESTING.md) | UAT process, test plan templates, defect tracking workflow, unit testing expectations, regression testing with approval gates, and requirements traceability | Phase 5 |
| [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) | Branching strategy, PR policies, environment promotion (DEV→TST→PRD), Segregation of Duties (§7), emergency changes (§8), periodic change review (§9), and configuration change management (§10) | Phases 4–8 |
| [ENVIRONMENTS.md](ENVIRONMENTS.md) | Configuration hierarchy, secrets management, environment variable naming, feature flags, and Polaris enrollment mapping | Phases 3–4, 6 |
| [OBSERVABILITY.md](OBSERVABILITY.md) | Health check endpoints (`/health`, `/health/ready`, `/health/details`), structured logging with correlation IDs, APM integration, alerting rules, incident response, and SLO definitions | Phases 4, 7 |
| [DOCUMENTATION.md](DOCUMENTATION.md) | README standards, documentation guidelines, PMO naming conventions (project numbers, document types, file naming patterns), and AI usage disclosure requirements | Phases 1–2, 6 |
| [ONBOARDING.md](ONBOARDING.md) | AI-Assisted Development (AID) workstation persona — VS Code setup, required extensions, Copilot configuration, access provisioning checklist, and day-1 onboarding guide | Onboarding |

---

## 3. Development Platforms

A critical departure from the previous model is the recognition that not every solution should be built the same way. The traditional approach defaulted to custom code for everything — a React frontend, a Node.js API, a SQL Server database. That approach works well for complex, highly custom applications, but it introduces unnecessary overhead for simpler use cases that could be served by a low-code platform or an ontology-driven application.

This strategy defines four development platforms, each appropriate for different types of work. The platform decision is made during Phase 3 (Architecture & Security Review) and documented in the TDD.

### 3.1 Platform Hierarchy

The default evaluation order is intentional. Polaris is evaluated first because it offers the shortest path from data to application when the use case fits. If Polaris does not fit, the evaluation continues down the hierarchy.

**Polaris (Palantir Foundry / AIP)** is Seaboard's codename for the Palantir platform. It is the preferred platform for solutions that are primarily data-centric — applications built on top of the enterprise ontology, operational dashboards, workflow automation driven by data pipelines, and AI/ML workloads that leverage AIP's logic functions. Polaris should be the first option evaluated for any new solution unless the requirements clearly fall outside its strengths. Its native ontology model, integrated security, and built-in pipeline authoring eliminate much of the boilerplate that custom development requires.

**AI-Assisted Development (VS Code + GitHub Copilot)** is the platform for traditional custom software development — React frontends, Node.js or .NET APIs, database-backed web applications, mobile experiences, and complex integrations with legacy systems. Copilot in agent mode accelerates this work by scaffolding code, writing tests, drafting documentation, and suggesting architecture — all governed by the standards in this repository. This is the right choice when the solution requires a custom user experience, deep integration logic, or technologies not available on Polaris.

**UiPath** is the platform for robotic process automation (RPA). When the business need is to automate a repetitive human workflow — data entry across systems, report generation, file processing, screen-scraping from legacy applications — UiPath is the appropriate tool. It is not a general-purpose development platform, but for the specific class of problems it solves, it is far more efficient than building custom code.

**Power Platform (Power Automate, Power Apps, Power BI)** is the citizen-developer platform. It is appropriate for lightweight business applications, approval workflows, simple data capture forms, and self-service dashboards. Power Platform shines when the business user themselves can build and maintain the solution with minimal IT involvement — but it must still pass through the HITL gates defined in this strategy to ensure compliance and security.

### 3.2 Platform Selection Guide

During Phase 3, the architect (or the agent assisting the architect) evaluates the requirements against this decision framework:

| Question | If Yes → | If No → |
|----------|----------|---------|
| Is this primarily a data-centric application built on existing ontology data? | **Polaris** | Continue ↓ |
| Does it require a custom UI, complex integration logic, or technologies outside Polaris? | **VS Code + Copilot** | Continue ↓ |
| Is this automating a repetitive human workflow across one or more existing systems? | **UiPath** | Continue ↓ |
| Can a business user build and maintain this with low-code tools? | **Power Platform** | Return to VS Code + Copilot |

In some cases, a solution may span multiple platforms — for example, a Polaris data pipeline feeding a Power BI dashboard, or a custom API built in VS Code consumed by a Power App. The TDD documents each platform involved and the integration boundaries between them.

---

## 4. LLM Model Landscape

The quality of AI-assisted development depends directly on the capabilities of the underlying large language model (LLM). Not all models are created equal — they differ meaningfully in code generation accuracy, reasoning depth, context window size, and their ability to follow complex multi-step instructions. As the organization scales its use of AI agents, understanding the model landscape is essential for making informed decisions about tooling, licensing, and where to place trust.

The following table benchmarks the top 5 LLM models currently available for application development, ranked in order of preference for Seaboard's use cases. Rankings consider code generation quality, agent-mode capability, reasoning depth, context window, enterprise availability, and alignment with the platforms defined in §3.

| Rank | Model | Provider | SWE-bench Verified | HumanEval | Context Window | Strengths for Application Development | Availability |
|------|-------|----------|-------------------|-----------|----------------|---------------------------------------|-------------|
| 1 | **Claude Sonnet 4** | Anthropic | ~65% | 95%+ | 200K tokens | Best-in-class agent-mode performance; excels at multi-step coding tasks, standards compliance, and long-context reasoning; native support in VS Code via GitHub Copilot; lowest hallucination rate in code generation | GitHub Copilot, API |
| 2 | **GPT-4o** | OpenAI | ~50% | 93%+ | 128K tokens | Strong all-around capability; broad enterprise integration (Azure OpenAI, Power Platform, Copilot); reliable for document generation and code review; well-understood safety profile | GitHub Copilot, Azure OpenAI, Power Platform |
| 3 | **Gemini 2.5 Pro** | Google | ~55% | 92%+ | 1M tokens | Largest context window available; excellent for codebase-wide reasoning and large-document analysis; strong at cross-file refactoring; competitive code generation | API, Google Cloud |
| 4 | **DeepSeek-R1** | DeepSeek | ~49% | 90%+ | 128K tokens | Exceptional chain-of-thought reasoning; strong mathematical and algorithmic problem solving; competitive with top-tier models at lower cost; open-weight option available | API, self-hosted |
| 5 | **Llama 4 Maverick** | Meta | ~43% | 88%+ | 1M tokens | Best open-source option; fine-tunable for domain-specific tasks; self-hostable for sensitive workloads where data cannot leave the network; strong community ecosystem | Self-hosted, Azure ML |

**How this informs the strategy:**

GitHub Copilot (used in VS Code for AI-assisted development) supports model selection. For Seaboard's use, **Claude Sonnet 4 is the default model** for agent-mode coding tasks due to its superior performance on software engineering benchmarks and its ability to follow complex, multi-file instructions while respecting the standards loaded into its context. GPT-4o serves as the secondary model and is the default for Power Platform integrations via Azure OpenAI. Palantir's AIP (Polaris) uses its own model orchestration layer, which routes to the appropriate model based on the task.

The model landscape evolves rapidly. Engineering Leadership should revisit this table every 6 months as part of the standards review cycle defined in Phase 8.

---

## 5. Operating Model

### 5.1 From Traditional to Agentic

The traditional SDLC at Seaboard — and at most enterprises — follows a relay-race model: a business user has a need, a project manager captures it, a business analyst writes requirements, developers build, QA tests, and operations deploys. Each handoff introduces delay, context loss, and opportunities for misinterpretation.

The agentic model collapses this. Business stakeholders submit structured requests directly. AI agents draft the initial BRD, propose architecture, scaffold code, generate test cases, and prepare deployment documentation. Developers — whether software engineers writing custom code or citizen developers assembling solutions on Polaris or Power Platform — work in partnership with those agents. The layers of translation between "what the business wants" and "what gets built" are compressed from months to days.

This does not mean project management disappears. It means the role shifts. Instead of translating requirements and tracking tasks, leadership focuses on governance, gate reviews, priority decisions, and organizational adoption. The orchestration layer (Power Automate, Logic Apps, or Azure DevOps workflows) handles the routing and tracking that a PM previously managed manually.

### 5.2 Who Does What

| Role | In the Traditional Model | In the Agentic Model |
|------|------------------------|---------------------|
| **Business Stakeholder** | Submits a vague request; waits for PM to interpret | Submits a structured intake; reviews agent-drafted BRD; provides formal acceptance at Gate 5 |
| **Software Engineer** | Receives requirements late; builds in isolation | Works alongside agents from Phase 2 forward; reviews all agent output; owns code quality |
| **Citizen Developer** | Builds shadow IT solutions with no governance | Builds on Polaris or Power Platform within the governed pipeline; same HITL gates apply |
| **Architect** | Reviews designs after they are built (if at all) | Reviews agent-proposed TDD at Gate 3 before any code is written |
| **Engineering Leadership** | Manages projects, timelines, and people | Governs the pipeline; reviews metrics; owns standards; approves gates |
| **Information Security** | Reviews at the end if time allows | Reviews at Gate 3 (security attestation); embedded in the pipeline, not an afterthought |
| **AI Agent** | Does not exist | Drafts documents, generates code, writes tests, triages incidents — always subject to human review |

### 5.3 The Orchestration Layer

The orchestration layer is the connective tissue of the agentic SDLC. It ensures that work flows through the 8 phases in order, that gates cannot be bypassed, and that every approval is logged for audit purposes.

The orchestration layer handles intake routing (a business stakeholder submits a request, and the platform routes it to the appropriate queue based on type and priority), gate enforcement (the workflow blocks advancement until the designated reviewer approves), status tracking (Azure DevOps work items update automatically as work progresses), notifications and escalation (stakeholders are alerted at each gate, with escalation if reviews are overdue), and audit trail generation (every approval, rejection, and escalation is logged with a timestamp and outcome).

The specific technology — Power Automate, Azure Logic Apps, or native Azure DevOps pipelines — is an implementation detail. What matters is that the orchestration layer exists, that it enforces the gates, and that it produces the audit evidence required by internal and external auditors.

### 5.4 How It All Connects

```
                    ┌──────────────────────────────────────────────────────┐
                    │           Orchestration Layer                       │
                    │   (Power Automate / Logic Apps / Azure DevOps)      │
                    │                                                      │
                    │   Intake ──▶ Route ──▶ Gate ──▶ Advance ──▶ Gate ──▶│
                    │     ▲          │         ▲         │         ▲      │
                    │     │          │         │         │         │      │
                    └─────┼──────────┼─────────┼─────────┼─────────┼──────┘
                          │          ▼         │         ▼         │
                    ┌─────┼──────────────────────────────────────────────┐
                    │     │   Development Work                          │
                    │     │   (Platform selected per §3)                │
                    │     │                                              │
                    │  Intake ──▶ BRD/TDD ──▶ Build ──▶ Test ──▶ Deploy │
                    │  (Agent)    (Agent)     (Agent)   (Agent)  (Human) │
                    │                                                    │
                    │  Governed by: /markdowns/ standards repo           │
                    └────────────────────────────────────────────────────┘
```

The orchestration layer manages **when** things happen and **who** reviews them. Agents manage **what** gets produced within each phase. The development platform (Polaris, VS Code, UiPath, or Power Platform) determines **where** the work is done. And the standards repo governs **how** everything is built.

---

## 6. End-to-End Workflow

The agentic SDLC consists of 8 phases. The first six extend the existing [AGENTIC-PLAYBOOK.md](AGENTIC-PLAYBOOK.md) with orchestration, platform selection, and agent-assisted document generation. Phases 7 and 8 are new, covering production support and continuous improvement — areas the original playbook did not address.

Each phase ends with a Human-in-the-Loop (HITL) gate. The gate is not a suggestion — it is a hard stop enforced by the orchestration layer. Work does not advance until the gate is passed. This is what makes the model auditable and compliant.

### Workflow Diagram

```
┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐
│ Phase 1  │──▶│ Phase 2  │──▶│ Phase 3  │──▶│ Phase 4  │
│ Intake & │   │ Require- │   │ Arch,    │   │ Build &  │
│ Prioriti-│   │ ments &  │   │ Security │   │ Proto-   │
│ zation   │   │ BRD      │   │ & Plat-  │   │ type     │
│          │   │          │   │ form     │   │          │
└──────────┘   └──────────┘   └──────────┘   └──────────┘
                                                    │
    ┌───────────────────────────────────────────────┘
    ▼
┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐
│ Phase 5  │──▶│ Phase 6  │──▶│ Phase 7  │──▶│ Phase 8  │
│ Quality  │   │ Deploy-  │   │ Produc-  │   │ Contin-  │
│ & UAT    │   │ ment     │   │ tion     │   │ uous     │
│          │   │          │   │ Support  │   │ Improve  │
└──────────┘   └──────────┘   └──────────┘   └──────────┘
```

### Phase Overview

| Phase | Who Drives It | What the Agent Does | HITL Gate |
|-------|--------------|-------------------|-----------|
| 1 — Intake | Business Stakeholder | Structures the request, applies MoSCoW, identifies CARD items | Engineering Leadership + Business approve |
| 2 — Requirements & BRD | Developer + Agent | Drafts BRD, expands Given/When/Then requirements, flags ambiguity | Business Stakeholder approves BRD |
| 3 — Architecture, Security & Platform | Architect + Agent | Drafts TDD, runs OWASP checklist, evaluates platform (Polaris first), documents integration boundaries | Architect + InfoSec approve TDD |
| 4 — Build & Prototype | Developer + Agent | Generates code/config on selected platform, writes tests, follows domain standards | Code reviewers approve PR / Peer review |
| 5 — Quality & UAT | Business Stakeholder + Agent | Generates test cases, regression suite, traceability matrix; business validates in UAT | Business Stakeholder formal acceptance |
| 6 — Deployment | Engineering Leadership + Human | Agent prepares DMD/cutover plan; human executes deployment per SoD | CAB + SOX owner + Environment Approver |
| 7 — Production Support | Support Lead + Agent | Triages incidents, proposes fixes, drafts knowledge articles | Support Lead validates; fixes follow change process |
| 8 — Continuous Improvement | Engineering Leadership | Analyzes metrics, identifies improvements, suggests standards updates | Leadership approves changes |

---

## 7. Phase Details

### Phase 1: Intake & Prioritization

A development effort begins when a business stakeholder has a need. In the agentic model, the stakeholder does not wait for a project manager to interpret their request. Instead, they submit a structured intake — either through a Power Automate form, a SharePoint request, or directly in Azure DevOps — that captures the business justification, urgency, desired outcomes, and initial scope.

The agent assists by structuring the request into Given / When / Then format per [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md), identifying initial CARD items (Constraints, Assumptions, Risks, Dependencies), suggesting MoSCoW priority based on the request description, and creating Azure DevOps work items with consistent naming per [DOCUMENTATION.md](DOCUMENTATION.md) PMO conventions.

The orchestration layer routes the intake to Engineering Leadership for review. Leadership evaluates the request against portfolio priorities, available capacity, and strategic alignment.

**HITL Gate 1 — Intake Approval:** Engineering Leadership and the Business Stakeholder must agree that the request is structured, justified, and prioritized before any technical work begins. The orchestration workflow blocks Phase 2 until this approval is recorded. Evidence: signed-off requirements in Azure DevOps.

---

### Phase 2: Requirements & BRD

Once the intake is approved, the agent drafts the Business Requirements Document (BRD). This is one of the highest-value agent contributions in the entire pipeline — what previously took a business analyst days of interviews and documentation, the agent produces as a first draft in minutes by consuming the structured intake and expanding it.

The agent generates a BRD following the organization's template with pre-populated fields from the intake, expands Given / When / Then requirements into detailed functional and non-functional specifications, populates requirement type codes (COM, FUN, OPR, PER, SEC, SYS, USE, MSC) per [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md) §3, generates an out-of-scope register, and cross-references existing solutions in the portfolio to identify reuse opportunities.

There are critical constraints on the agent during this phase. The agent must not fabricate requirements — every requirement must trace back to the intake or a stakeholder conversation. The agent must not classify SOX relevance — that is a business decision. If the intake is ambiguous, the agent must surface questions to the developer or stakeholder rather than assuming intent. And most importantly, everything the agent produces is a draft. It requires human review before it becomes the contract between the business and the engineering team.

**HITL Gate 2 — BRD Approval:** The Business Stakeholder must confirm that the requirements match their intent. The developer confirms the requirements are implementable and complete. No design work begins until Gate 2 is passed. Evidence: signed BRD with stakeholder sign-off.

---

### Phase 3: Architecture, Security & Platform Selection

This is the most consequential phase in the pipeline. Decisions made here — which platform to build on, how to integrate with legacy systems, what security controls to implement — shape the entire project. Getting it wrong means rework, compliance gaps, and wasted effort. The agent's role is to accelerate the analysis, but the architect makes the decisions.

#### Platform Decision

The agent evaluates the approved BRD against the platform hierarchy defined in §3. Can this be built on Polaris? If the requirements are data-centric, ontology-driven, or well-served by AIP's capabilities, Polaris is the recommendation. If the requirements demand a custom UI, complex integration logic, or technologies outside the Polaris ecosystem, the agent recommends VS Code + Copilot. For RPA use cases, UiPath. For citizen-developer scenarios, Power Platform. The platform decision is documented in the TDD and approved at Gate 3.

#### Architecture

The agent drafts the TDD by consuming the approved BRD, selecting architecture patterns from [ARCHITECTURE.md](ARCHITECTURE.md), validating the proposed tech stack against [STACK.md](STACK.md), generating the Solution Delivery Impact matrix per [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md) §2.2, producing architecture diagrams, identifying integration touchpoints (including legacy systems such as AS/400, Infor M3, and third-party APIs), and generating an initial effort estimate.

#### Security

The agent runs the OWASP Top 10 checklist against the proposed design per [SECURITY.md](SECURITY.md) §3, identifies data classification implications, flags PII exposure risks, verifies authentication patterns (OneLogin SSO, JWT, IAM roles), prepares the Security Policy Compliance Attestation, and flags SOX-relevant data for business classification. The agent flags SOX relevance — it does not classify it.

#### Integration Boundaries

When the solution integrates with legacy systems, the TDD must document the integration pattern (API facade, ODBC/JDBC, flat file exchange, data queue, or ETL), which components the agent builds versus which require human expertise, the data flow direction and its risk profile, SOX implications across system boundaries, and which changes follow Azure DevOps CI/CD versus separate legacy change management.

**HITL Gate 3 — Architecture & Security Approval:** The Architect confirms the design is sound and the platform selection is appropriate. Information Security confirms the OWASP checklist is passed and the security attestation is complete. If the solution is SOX-relevant, the Business Stakeholder determines the SOX classification. No code is written until Gate 3 is passed. Evidence: signed TDD with security approval.

---

### Phase 4: Build & Prototype

With the TDD approved and the platform selected, development begins. What this looks like depends on the platform.

**On Polaris**, this means configuring data pipelines, building ontology objects, creating AIP logic functions, and assembling Foundry applications. The agent assists by generating pipeline configurations, suggesting ontology relationships, and drafting AIP logic — but all work is reviewed by the developer before publishing.

**In VS Code with Copilot**, this means writing code — React frontends, Node.js or .NET APIs, database schemas, integration middleware. The agent scaffolds the project structure per [ARCHITECTURE.md](ARCHITECTURE.md), implements features using small, reviewable commits per [CODING-STANDARDS.md](CODING-STANDARDS.md), follows domain-specific standards ([REACT.md](REACT.md), [API.md](API.md), [SQL-AND-DATABASE.md](SQL-AND-DATABASE.md), [EDW.md](EDW.md), [DOTNET.md](DOTNET.md), [MOBILE-UIUX.md](MOBILE-UIUX.md) as applicable), writes unit tests concurrently, generates Swagger documentation, includes health check endpoints per [OBSERVABILITY.md](OBSERVABILITY.md), and uses Conventional Commits.

**On UiPath**, this means designing automation workflows, configuring bot actions, and testing against target applications. The agent can assist with workflow design and documentation, but the UiPath Studio environment is the primary development tool.

**On Power Platform**, this means building Power Apps, configuring Power Automate flows, or creating Power BI reports. Citizen developers work within the platform's no-code/low-code environment, with the agent assisting via documentation, data model design, and formula suggestions.

Regardless of platform, the following agent constraints apply:

| Constraint | Enforcement |
|------------|-------------|
| Agent must not open, approve, or merge pull requests | Azure DevOps branch policies |
| Agent must not hardcode secrets or connection strings | SAST scanning + code review |
| Agent must not generate large monolithic commits | PR review process |
| Agent must not include PII in logs or prompts | Code review + logging standards |
| Agent must not bypass security scanning | CI pipeline gates |
| Agent must not modify system or security configurations | Agent guardrails per AI-AND-AGENTS.md §6.2 |

**HITL Gate 4 — Code Review:** All code enters the codebase through reviewed and approved pull requests. For custom development (VS Code), PRs require at least 1 reviewer (2 for merges to `main`) per [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) §2. For Polaris, peer review of pipeline and ontology changes is required before publishing. Evidence: PR approval history and build logs.

---

### Phase 5: Quality & UAT

Testing is where the agent's value is perhaps most underappreciated. Generating test cases from requirements is mechanical, repetitive work that agents do well — and it is exactly the kind of work that gets skipped or shortcut when teams are under pressure.

The agent generates test cases from BRD requirements (mapping each Given / When / Then to a test scenario with expected results), populates the test plan template per [TESTING.md](TESTING.md) §3, creates the traceability matrix per [TESTING.md](TESTING.md) §6 (ensuring every requirement maps to at least one test case), generates regression test cases per [TESTING.md](TESTING.md) §11 for any modified existing functionality, suggests edge cases and negative scenarios, generates test data scripts, and documents results in the standard defect log format.

However — and this is critical — the agent must not mark test cases as Passed. Only human testers with sign-off authority can approve test results. Agent-generated test documentation supports human testing; it does not replace it. The agent may execute automated tests and report results, but the human decision of whether those results constitute acceptance remains with the business stakeholder.

**HITL Gate 5 — Formal Acceptance:** The Business Stakeholder must provide formal acceptance after validating the solution in UAT. The traceability matrix must show 100% requirement coverage. Test results must be approved by an authorized stakeholder before promotion to production per [TESTING.md](TESTING.md) §11.3. Evidence: completed test plan, defect log, traceability matrix, and formal acceptance form.

---

### Phase 6: Deployment

Deployment is the most governance-heavy phase in the pipeline, and intentionally so. This is where SOX controls, Segregation of Duties, and change management converge. The agent's role is to prepare — never to execute.

The agent drafts the DMD / Cutover Plan from the TDD, generates rollback scripts and verification steps, prepares CAB request documentation, and identifies SOX-relevant deployment steps requiring data owner approval.

What the agent explicitly does not do: approve or execute deployments (SoD — Development ≠ Deployment per [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) §7), approve environment gates (separate Environment Approver required), modify pipeline permissions, bypass the CAB process, or classify emergency changes.

**HITL Gate 6 — Deployment Approval:** CAB approval is required at least 2 weeks before deployment. If SOX-relevant, the data owner must approve. The Environment Approver (separate from the developer per SoD) authorizes the deployment. Deployment follows the promotion path DEV → TST → PRD. Emergency changes follow [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) §8. Evidence: CAB record, environment gate logs, SOX approval form (if applicable).

---

### Phase 7: Production Support

Production support is a new addition to the governed pipeline. In the traditional model, once an application ships, support is ad hoc — whoever built it triages issues when they arise. In the agentic model, agents assist with incident triage, root cause analysis, and knowledge management.

When an incident is reported (via Ivanti, monitoring alert, or user report), the agent reviews error logs and health check status per [OBSERVABILITY.md](OBSERVABILITY.md), examines recent deployments and changes, proposes a likely root cause, and drafts a knowledge article documenting the incident.

The agent must not make production changes directly — all fixes go through the standard or emergency change process. The agent must not access production data — it operates on logs, error messages, and sanitized information only. All triage output is advisory; the Support Lead validates conclusions before any action is taken.

**HITL Gate 7 — Support Actions:** If a code fix is needed, it follows the standard change process (or emergency change process per [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) §8). If no fix is needed, the Support Lead documents the resolution. Escalations follow the incident response process per [OBSERVABILITY.md](OBSERVABILITY.md). Evidence: Ivanti ticket, PR (if fix deployed), emergency change log (if applicable).

---

### Phase 8: Continuous Improvement

The final phase is what makes this strategy a living system rather than a static document. Without measurement and iteration, the agentic model is just a process on paper. Phase 8 ensures the organization learns from every project, every gate, and every audit cycle.

The agent supports this by aggregating delivery metrics from Azure DevOps, identifying patterns in gate rejections and rework, suggesting standards updates based on lessons learned, and drafting retrospective summaries for leadership review.

Key activities include lessons learned sessions at the end of each project, a standards review cycle every 6 months (or after significant process changes), monthly delivery metrics reviews, quarterly audit readiness assessments, and semi-annual maturity assessments.

**HITL Gate 8 — Standards Changes:** Any update to the standards repository requires a PR reviewed by the document owner and Engineering Leadership. Process changes require documented decisions with rationale. New tools require approval and addition to [STACK.md](STACK.md). Evidence: PR for standards repo, decision records.

---

## 8. HITL Gate Summary

| Gate | Phase | Approver(s) | What Blocks Advancement | Audit Evidence |
|------|-------|-------------|------------------------|----------------|
| **G1** | Intake | Engineering Leadership + Business | Unstructured or unapproved requirements | Signed requirements in Azure DevOps |
| **G2** | Requirements & BRD | Business Stakeholder + Developer | BRD not approved or incomplete | Signed BRD with stakeholder sign-off |
| **G3** | Arch, Security & Platform | Architect + InfoSec | TDD not approved; security attestation incomplete; platform not evaluated | Signed TDD; approved OWASP checklist |
| **G4** | Build | Code Reviewers / Peer Reviewers | PR not approved; CI build failing; peer review not completed (Polaris) | PR approval history; build logs |
| **G5** | Quality & UAT | Business Stakeholder | Tests not passed; formal acceptance not obtained | Test plan results; formal acceptance form |
| **G6** | Deployment | CAB + SOX owner + Env Approver | CAB not approved; SoD violation; SOX not approved | CAB record; environment gate logs; SOX form |
| **G7** | Support | Support Lead + Developer | Fix not reviewed; emergency process not followed | Ivanti ticket; PR (if fix); emergency log |
| **G8** | Improvement | Engineering Leadership | Standards change not reviewed | PR for standards repo; decision records |

Gates G1–G3 and G5–G6 are enforced by the orchestration layer (Power Automate / Logic Apps). Gates G4 and G7 are enforced by Azure DevOps branch policies and pipeline gates. Gate G8 is enforced by the PR review process for the standards repository.

---

## 9. Compliance Integration

### 9.1 SOX Controls

SOX compliance is not a separate workstream — it is embedded in the phases where SOX-relevant decisions are made.

During Phase 1, SOX relevance is flagged during intake. During Phase 3, the business determines the SOX classification (the agent flags but never classifies). During Phase 4, SOX schemas require Data Architect approval with enforced naming conventions per [EDW.md](EDW.md). During Phase 5, SOX-relevant test cases are explicitly identified in the test plan. And during Phase 6, the SOX data owner must approve before any SOX-classified data migrates to production.

### 9.2 ITGC Controls

The following controls are documented in [SECURITY.md](SECURITY.md) §8 and [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) §7–10. They operate continuously throughout the agentic SDLC:

| ITGC Control | Where It Applies | Enforcement |
|-------------|-----------------|-------------|
| **Segregation of Duties** | Phase 4 (author ≠ approver), Phase 6 (developer ≠ deployer) | Azure DevOps branch policies + environment gates |
| **Change approval** | Phase 4 (PR approval), Phase 6 (CAB + SOX) | Azure DevOps + orchestration layer |
| **Emergency changes** | Phase 7 (production fixes) | Emergency change process per CICD-AND-BRANCHING.md §8 |
| **Periodic change review** | Phase 8 (monthly) | Independent reviewer per CICD-AND-BRANCHING.md §9 |
| **Access provisioning** | ONBOARDING.md + SECURITY.md §8.6 | Ivanti workflow with delegation of authority |
| **Access de-provisioning** | SECURITY.md §8.7 | HR feed + manual process |
| **Periodic access review** | SECURITY.md §8.5 | Quarterly (privileged) / semi-annual (standard) |
| **Password policy** | SECURITY.md §8.1 | OneLogin / AD Group Policy |
| **Privileged access** | SECURITY.md §8.3 | Privileged access register; quarterly review |
| **Configuration change management** | Phase 4 (config-in-code), Phase 6 (system config) | PR review + Ivanti (CICD-AND-BRANCHING.md §10) |

### 9.3 Audit Evidence by Phase

| Phase | Evidence Produced | Retention |
|-------|------------------|-----------|
| Phase 1 | Intake form, Azure DevOps work items, MoSCoW assignment | Project lifetime + 2 years |
| Phase 2 | Signed BRD, requirements document | Project lifetime + 2 years |
| Phase 3 | Signed TDD, OWASP checklist, SOX classification, security attestation, platform decision | Project lifetime + 2 years |
| Phase 4 | PR approval history, CI build logs, commit history, peer review records | Azure DevOps — indefinite |
| Phase 5 | Test plan, test results, defect log, traceability matrix, formal acceptance | Project lifetime + 2 years |
| Phase 6 | CAB approval, SOX approval, deployment logs, DMD/cutover plan | 2 years minimum |
| Phase 7 | Ivanti tickets, emergency change log, post-implementation reviews | 2 years minimum |
| Phase 8 | Change review reports, access review reports, metrics dashboards | 2 years minimum |

---

## 10. Metrics & KPIs

Measuring the impact of the agentic model is not optional — it is how the organization builds the confidence required to scale adoption. Without data, the strategy is an assertion. With data, it is evidence.

### Delivery Metrics

These measure whether the strategy is achieving its primary goal: delivering faster.

| Metric | Definition | Target |
|--------|-----------|--------|
| **Cycle time** | Elapsed time from Gate 1 (Intake approved) to Gate 6 (Deployed to PRD) | Reduce by 30–50% from baseline |
| **Lead time** | Elapsed time from intake request submission to deployment | Track trend — continuous reduction |
| **Gate throughput** | Average time to pass each HITL gate | Identify bottleneck gates |
| **First-pass approval rate** | Percentage of gates passed on first review | > 80% |
| **Defect escape rate** | Production defects per project | Reduce from baseline |

### Agent Effectiveness Metrics

These measure how well the agents are performing and whether the standards are working as instructions.

| Metric | Definition | Target |
|--------|-----------|--------|
| **Agent contribution ratio** | Percentage of code/docs initially drafted by agents | 50–70% (code), 60–80% (docs) |
| **Agent rework rate** | Percentage of agent output modified during human review | < 30% (code), < 40% (docs) |
| **Standards compliance rate** | Percentage of agent output passing quality gates on first attempt | > 90% |
| **Escalation frequency** | Agent escalations to humans per project | Declining trend |

### Cost & Compliance Metrics

| Metric | Definition | Target |
|--------|-----------|--------|
| **Labor hours per project** | Total human hours from intake to deployment | Reduce by 20–40% |
| **Agent tooling cost** | Copilot + Polaris + orchestration platform cost per month | ROI positive within 6 months |
| **ITGC control compliance** | Percentage of changes passing all ITGC checkpoints | 100% |
| **SoD violation count** | Violations detected in change reviews | 0 |
| **Emergency change ratio** | Emergency changes as % of total | < 5% |

---

## 11. Enterprise Adoption Model

This strategy is designed as an enterprise blueprint, not a single-team experiment. Innovation Engineering is the reference implementation — the team that builds the foundation, proves the model, and documents the lessons. But the goal is organization-wide adoption.

### Adoption Tiers

| Tier | Scope | Timeline |
|------|-------|----------|
| **Tier 1 — Pilot** | Innovation Engineering | Months 1–6 |
| **Tier 2 — Early Adopters** | 1–2 additional IT teams (e.g., IBMi, DBA, BI) | Months 6–12 |
| **Tier 3 — Broad Adoption** | All IT development teams | Months 12–18 |
| **Tier 4 — Enterprise Standard** | Mandatory for all new IT development projects | Months 18–24 |

### Team Onboarding

When a new team joins the agentic SDLC, the process follows a structured path. Engineering Leadership and the adopting team lead assess the team's current development process against the 8-phase model. If the team uses technologies not covered by existing standards (RPG for IBMi, for example), they create a team-specific standards extension in the repo. Team members receive Copilot licenses and complete the [AI-AND-AGENTS.md](AI-AND-AGENTS.md) and [ONBOARDING.md](ONBOARDING.md) onboarding. The orchestration layer is configured with the new team's intake queue, gates, and approver groups. The team runs one project through the full pipeline with extra oversight, conducts a retrospective, and then operates independently with metrics tracked alongside Tier 1.

### What Stays Consistent vs. What Adapts

The HITL gate structure, SOX/ITGC controls, SoD principles, security standards, change management process, and audit evidence requirements are enterprise-wide and non-negotiable. What adapts per team: domain-specific coding standards, tech stack extensions, team-specific approval groups, integration patterns, deployment methodology for non-Azure DevOps platforms, and document templates (as long as required fields are present).

---

## 12. Maturity Model

| Level | Name | What It Looks Like |
|-------|------|--------------------|
| **L1 — Initial** | Standards exist; agents used ad hoc | Standards are documented but not consistently followed. Agent use is informal — some developers use Copilot, others don't. No orchestration layer. Manual gate tracking. |
| **L2 — Managed** | Gates enforced; orchestration operational | HITL gates are enforced by the orchestration layer. Agent contribution is tracked. Basic metrics are collected. The first audit cycle is completed. |
| **L3 — Defined** | Full pipeline operational; metrics drive decisions | All 8 phases and gates are operational. Metrics are reviewed monthly and drive standards updates. Agent rework rate is declining. Two or more teams are onboarded. |
| **L4 — Quantitatively Managed** | Predictable delivery; continuous optimization | Delivery metrics are stable and predictable. Gate durations are benchmarked. Agent contribution ratio has stabilized. Compliance is routine, not effortful. |
| **L5 — Optimizing** | Self-improving system | Standards evolve proactively. Agent capabilities expand with reduced human intervention at low-risk gates. Enterprise-wide adoption. Continuous improvement is measurable quarter-over-quarter. |

### Current State Assessment

| Dimension | Current State | 12-Month Target |
|-----------|--------------|-----------------|
| Standards documentation | **L3** — 21 comprehensive standards in versioned repo | L3 (maintain) |
| ITGC controls | **L2** — controls documented; first operating cycle pending | L3 (operating effectiveness demonstrated) |
| Agent-assisted development | **L2** — Copilot in use; playbook defined; not yet measured | L3 (metrics collected and reviewed monthly) |
| Orchestration layer | **L1** — not yet built | L2 (gates enforced for Innovation team) |
| Enterprise adoption | **L1** — Innovation Engineering only | L2 (1+ additional team onboarded) |
| Metrics & KPIs | **L1** — not yet established | L2 (baseline collected; monthly reporting) |

---

## 13. Risk Management

Every new operating model introduces risk. The agentic SDLC is no exception. The value of identifying these risks now — rather than discovering them during an audit or a production incident — is that mitigation strategies can be embedded in the pipeline from day one.

| # | Risk | Likelihood | Impact | Mitigation |
|---|------|-----------|--------|------------|
| R1 | **Agent hallucination** — agent generates plausible but incorrect code or documents | High | Medium | HITL gates at every phase; all output untrusted until reviewed; automated quality gates (lint, SAST, tests) |
| R2 | **Over-reliance on agents** — team members lose skills or skip critical thinking | Medium | High | AI-AND-AGENTS.md §9 healthy use guidance; code review requirements; "Can I solve this without Copilot?" checklist |
| R3 | **Standards drift** — standards become outdated as tools and practices evolve | Medium | Medium | 6-month review cycle; lessons learned after each project; Phase 8 continuous improvement |
| R4 | **Compliance gap** — agentic process introduces uncontrolled changes | Low | High | SOX/ITGC controls embedded in pipeline; monthly change review; periodic access review |
| R5 | **Adoption resistance** — teams resist adopting the framework | Medium | Medium | Incremental adoption model; pilot projects with measurable ROI; executive sponsorship |
| R6 | **Orchestration layer failure** — workflow platform down, blocking gates | Low | High | Manual gate fallback (approvals via email/Teams with documented evidence); platform SLA monitoring |
| R7 | **Data exposure via AI prompts** — sensitive data in agent context | Medium | High | Secure tenant for Copilot; AI-AND-AGENTS.md §2.4 prohibits sensitive data in prompts; PII rules in SECURITY.md §7 |
| R8 | **Legacy integration complexity** — modern layer fails to integrate with legacy systems | Medium | Medium | Integration boundary documentation required in TDD; domain experts review legacy touchpoints; separate change management |
| R9 | **Platform sprawl** — too many platforms creating governance gaps | Medium | Medium | Platform hierarchy enforced at Gate 3; all platforms subject to same HITL gates; quarterly platform review |

Engineering Leadership reviews the risk register monthly, conducts a strategy-level risk assessment quarterly, and aligns audit-related risk reviews semi-annually with the periodic access review cycle.

---

## 14. Implementation Roadmap

### Quarter 1 (Months 1–3): Foundation

The first quarter is about laying the groundwork. The standards repository is finalized and reviewed by IT. The first ITGC operating cycle begins — the first access review, the first change review. The privileged access register is populated with named individuals. System configuration evidence (OneLogin, Azure DevOps, AD) is captured for the auditors. A delivery metrics baseline is established from 3 pre-agentic projects. And the orchestration layer architecture is designed.

### Quarter 2 (Months 4–6): Pilot

The orchestration layer comes online with intake routing and Gate 1–3 enforcement. The first project runs through the full 8-phase agentic SDLC. Metrics are collected and compared against the baseline. The first external audit cycle (KPMG) is completed. A pilot retrospective drives the first round of standards and process updates.

### Quarter 3 (Months 7–9): Scale

The orchestration layer extends to Gates 4–6 with a metrics dashboard. The first Tier 2 team is onboarded with an assessment, standards extension, and pilot project. The first quarterly metrics report is published. An ROI analysis is presented to executive leadership.

### Quarter 4 (Months 10–12): Optimize

A maturity assessment measures current state against L2/L3 targets. The orchestration layer extends to Phase 7 (support) and Phase 8 (improvement). The strategy document is updated based on 12 months of operating experience. Tier 3 adoption planning begins for Year 2.

---

## 15. Relationship to Existing Documents

This strategy document is the **top-level governance document** for the agentic SDLC. It sits above all other standards and references them as the execution-level controls.

```
                ┌──────────────────────────────────────────────┐
                │  AGENTIC-SDLC-STRATEGY.md                    │
                │  (This Document)                             │
                │  Enterprise strategy, HITL gates, adoption   │
                │  model, maturity, metrics, compliance        │
                └──────────────────────┬───────────────────────┘
                                       │
                ┌──────────────────────┴───────────────────────┐
                │  AGENTIC-PLAYBOOK.md                         │
                │  Task-level agent operating model            │
                │  6-phase pipeline within a single project    │
                └──────────────────────┬───────────────────────┘
                                       │
        ┌──────────────────────────────┼──────────────────────────────┐
        │                              │                              │
   ┌────┴─────┐                 ┌──────┴──────┐               ┌──────┴──────┐
   │ AI-AND-  │                 │ Domain      │               │ Control     │
   │ AGENTS   │                 │ Standards   │               │ Standards   │
   │          │                 │             │               │             │
   │ Agent    │                 │ CODING-STD  │               │ SECURITY    │
   │guardrails│                 │ REACT       │               │ CICD        │
   │ Copilot  │                 │ API         │               │ TESTING     │
   │ policy   │                 │ SQL         │               │ ENVIRONMENTS│
   │          │                 │ EDW         │               │ OBSERV.     │
   │          │                 │ DOTNET      │               │ ONBOARDING  │
   │          │                 │ MOBILE      │               │ DOCUMENT.   │
   │          │                 │ ARCHITECT.  │               │ REQ-DESIGN  │
   │          │                 │ STACK       │               │             │
   └──────────┘                 └─────────────┘               └─────────────┘
```

This document **is** the enterprise blueprint for adopting agentic software development, the HITL gate framework that wraps around the existing playbook, the compliance integration strategy, the metrics and maturity framework, the platform selection guide, and the enterprise adoption model.

This document **is not** a replacement for the [AGENTIC-PLAYBOOK.md](AGENTIC-PLAYBOOK.md) (which remains the task-level operating model), a replacement for domain-specific standards (which remain the execution-level controls), or a technical implementation guide for the orchestration layer (which will be a separate document).

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-18 | Ryan Mitchell | v1.0 — Initial creation |
| 2026-02-18 | Ryan Mitchell | v2.0 — Added standards reference table (§2), development platforms with Polaris-first hierarchy (§3), LLM benchmark table (§4); shifted operating model from PM/BA to business+developer (§5); increased narrative context throughout; added platform selection to Phase 3; added R9 (platform sprawl) to risk register |
