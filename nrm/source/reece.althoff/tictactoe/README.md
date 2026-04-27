# ai-sdlc-core

The governed core of AI-assisted software development ΓÇö reusable agent skills, role definitions, and output templates that guide AI coding agents through the full SDLC to organizational standards. Tool-agnostic: works with GitHub Copilot, Claude, Cursor, or any AI coding assistant.

## What's an Agent Skill?

An agent skill is a self-contained set of instructions, question frameworks, and output templates that an AI agent follows to accomplish a specific task. Think of them as runbooks for AI assistants.

## Available Skills

| Skill | Description | Path |
|---|---|---|
| **Requirements Gathering** | Conducts a structured interview to produce a comprehensive application requirements document covering business, functional, and non-functional requirements. | `skills/requirements-gathering/` |
| **Architecture Design** | Produces a technology-agnostic architecture document organized by logical tiers (Front, Back, Persistence, Integration, Analytics, Visualization). Designed to follow requirements gathering and feed into platform selection. | `skills/architecture-design/` |
| **Platform Selection** | Takes an architecture document and applies organizational platform standards (Azure, Palantir, Power Platform) to select concrete technologies for each tier via a decision tree. | `skills/platform-selection/` |
| **Security & Architecture** | Provides 12 security principles and observability requirements that must be applied to every design decision. Referenced by the Design skill as a principle framework. | `skills/security-architecture/` |
| **Design Principles** | Provides 7 core engineering principles (DRY, KISS, YAGNI, etc.) that guide every design decision. Referenced by the Design skill as a principle framework. | `skills/design-principles/` |
| **Design** | Takes requirements, architecture, and platform selection documents to produce a comprehensive design document applying the Security & Architecture and Design Principles skills. Becomes the single reference for code generation. Only applies to Azure Simple and Azure Full selections. | `skills/design/` |
| **Operational Monitoring** | Defines the logging, monitoring, and remediation strategy for an application. Covers infrastructure and application logging, status/capacity/cost monitoring, and manual runbooks plus automated self-healing. Applies to all platforms. | `skills/operational-monitoring/` |
| **Development Guidance** | Entry-point skill for code generation. Establishes shared development standards (Git, CI/CD, environments, Azure/Fabric naming conventions, code quality) then routes to the correct platform-specific development skill. | `skills/development-guidance/` |
| **Development ΓÇö Azure Simple** | Platform-specific development playbook for React.js + Node.js + Fabric SQL + REST. Covers project structure, front-end and back-end conventions, data access, API standards, testing, and module-by-module code generation workflow. | `skills/development-azure-simple/` |
| **Development ΓÇö Azure Full** | Platform-specific development playbook for React.js (TS) + .NET Core (C#) + Azure SQL + REST/GraphQL. Covers project structure, front-end and back-end conventions, EF Core data access, REST/GraphQL standards, testing, and module-by-module code generation workflow. | `skills/development-azure-full/` |
| **Development ΓÇö Fabric** | Platform-specific development playbook for Microsoft Fabric integration and analytics. Covers workspace strategy, medallion architecture (bronze/silver/gold), pipeline orchestration, notebook standards, dataflow conventions, warehouse standards, semantic models, security/governance, and CI/CD. | `skills/development-fabric/` |
| **Deployment** | Guides the promotion workflow from local development through Dev, Test, and Production via Azure DevOps. Covers CI validation gates, auto-deployment to Azure and Fabric, PR-based promotion, release manager approval, rollback procedures, and post-deploy validation. | `skills/deployment/` |

## Agent Team

Skills are executed by an **agent team** ΓÇö a group of specialized AI agents coordinated by a Project Manager. The PM is the single point of contact for the user and orchestrates the entire SDLC.

| Agent | Role | Phase | Path |
|---|---|---|---|
| **PM** | Orchestrator ΓÇö coordinates all agents, manages handoffs, tracks status | All | `agents/pm.md` |
| **Business Analyst** | Requirements gathering and analysis | 1 | `agents/business-analyst.md` |
| **Architect** | Architecture design, platform selection, principle frameworks | 2 | `agents/architect.md` |
| **Developer** | Design, coding standards, code generation | 3ΓÇô4 | `agents/developer.md` |
| **Build Manager** | CI/CD pipeline execution, Dev environment deployments | 4 | `agents/build-manager.md` |
| **Tester** | Test planning, validation, UAT coordination, quality gate | 5 | `agents/tester.md` |
| **Release Manager** | Test/Production promotion, approvals, rollback | 6 | `agents/release-manager.md` |
| **Documentor** | Documentation capture and organization across all phases | Continuous | `agents/documentor.md` |

### Workflow

```
User ΓåÆ PM ΓåÆ BA (requirements) ΓåÆ Architect (architecture + platform)
              ΓåÆ Developer (design + code) Γåö Build Manager (CI/CD)
              ΓåÆ Tester (validation) ΓåÆ Release Manager (promote to prod)
              ΓåÆ Documentor (continuous documentation)
```

To start a project, point your AI agent at the PM:

> "Follow the instructions in `agents/pm.md` to help me build a new application."

## Skill Structure

Each skill follows a consistent layout:

```
skills/<skill-name>/
Γö£ΓöÇΓöÇ SKILL.md              # Main instructions the agent follows
Γö£ΓöÇΓöÇ templates/            # Output document templates with placeholders
Γöé   ΓööΓöÇΓöÇ *.md
ΓööΓöÇΓöÇ examples/             # Sample completed outputs for reference
    ΓööΓöÇΓöÇ *.md
```

## Usage

Point your AI agent (GitHub Copilot, Claude, Cursor, etc.) at the skill file:

> "Follow the instructions in `skills/requirements-gathering/SKILL.md` to help me gather requirements for a new application."

The agent will walk through the structured conversation, then produce a filled-in requirements document based on the template.

## Contributing a New Skill

1. Create a folder under `skills/<your-skill-name>/`
2. Add a `SKILL.md` with clear, section-by-section agent instructions
3. Add output templates in `templates/`
4. Add at least one example in `examples/`
5. Update this README's skill table
