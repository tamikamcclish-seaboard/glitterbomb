# AI-Assisted Development (AID) Onboarding — Workstation Persona

> **Audience:** New developers, citizen developers, IT provisioning, engineering leadership  
> **Owner:** Ryan Mitchell / Engineering Leadership  
> **Last Updated:** 2026-02-20  
> **Version:** 3.0

---

## Purpose

This document defines the complete software, tooling, access, and configuration requirements for onboarding a developer or citizen developer into Seaboard Foods' AI-assisted development (AID) environment. The onboarding process is divided into three tiers that separate IT-provisioned access from automated software installation and developer self-service configuration.

### Agent Usage Note

Agents may reference this document when scaffolding new projects or verifying that a developer's environment meets the minimum requirements for a given technology stack. Agents should not modify provisioning or access configurations directly.

---

## Onboarding Flow Overview

```
┌─────────────────────────────────┐
│  Step 1: Submit Ivanti Ticket   │  Developer or manager submits
│  "AID Developer Onboarding"     │  a single service request
└──────────────┬──────────────────┘
               ▼
┌─────────────────────────────────┐
│  TIER 1 — IT Provisioning       │  IT team processes the ticket:
│  (requires admin rights)        │  accounts, licenses, access
│  Target: 1–3 business days      │
└──────────────┬──────────────────┘
               ▼
┌─────────────────────────────────┐
│  Step 2: IT notifies developer  │  "Your access is ready —
│  that Tier 1 is complete        │  run the setup script."
└──────────────┬──────────────────┘
               ▼
┌─────────────────────────────────┐
│  TIER 2 — Automated Install     │  Developer runs bootstrap script:
│  (setup-aid-workstation.ps1)    │  installs all software + extensions
│  Target: ~15 minutes            │
└──────────────┬──────────────────┘
               ▼
┌─────────────────────────────────┐
│  TIER 3 — Developer Config      │  Script continues with guided
│  (setup-aid-workstation.ps1)    │  config: Git, repos, verification
│  Target: ~10 minutes            │
└──────────────┬──────────────────┘
               ▼
┌─────────────────────────────────┐
│  Ready to develop               │  Developer reads key standards
│                                 │  docs and begins first project
└─────────────────────────────────┘
```

**Total onboarding time:** ~25 minutes of developer effort + 1–3 days for IT provisioning (submitted in advance).

---

## Tier 1 — IT Provisioning (Admin Action Required)

These items require IT administrator action — license assignment, security enrollment, or elevated access. They cannot be self-service and must be completed **before** the developer runs the setup script.

### How to Request

Submit a **single Ivanti service request** using the **"AID Developer Onboarding"** template. Include the developer's name, role, manager, and start date. IT processes all items below as a single workflow.

### Provisioning Checklist (IT Use)

| # | Item | Action Required | Responsible Team |
|---|------|----------------|-----------------|
| 1 | **Active Directory account** | Create AD account with appropriate group memberships | Identity & Access |
| 2 | **OneLogin SSO enrollment** | Enroll user in OneLogin; assign app integrations | Identity & Access |
| 3 | **Azure DevOps access** | Add user to `seaboardfoods` org; assign to project(s) | DevOps Admin |
| 4 | **GitHub Copilot license** | Assign license under the **secure tenant only** | DevOps Admin |
| 5 | **SQL Server dev/test credentials** | Provision read/write access to DEV/TST databases | DBA |
| 6 | **Ivanti access** | Grant access to application catalog and service requests | Service Management |
| 7 | **Config Server / Security Vault access** | Grant access for runtime secrets (project-specific) | Security |
| 8 | **Polaris platform access** | Provision user in Polaris; assign to appropriate enrollment(s) and project(s) | Polaris Admin / Engineering Leadership |

### Completion Notification

When all items are provisioned, IT completes the following before notifying the developer:

1. The control operator marks each provisioned access item as **"Provisioned as Approved"** in the Ivanti ticket with a timestamp.
2. The control operator verifies that the provisioned access matches exactly what was requested and approved — no more, no less.
3. The Ivanti ticket is updated to **Completed** status.

IT then notifies the developer: *"Your AID workstation access is ready. Run the setup script per ONBOARDING.md Step 2."*

The completed Ivanti ticket serves as the audit evidence trail. See [SECURITY.md](SECURITY.md) §8.6 for the full provisioning confirmation standard and delegation of authority matrix.

---

## Tier 2 — Automated Software Installation (Developer Action)

Once Tier 1 is complete, the developer runs a single PowerShell script that installs all required software and VS Code extensions automatically.

### Step-by-Step Instructions

**Step 1:** Open PowerShell as **Administrator** (required for software installation).

**Step 2:** Run the bootstrap script:

```powershell
# Clone the Innovation repo (if you haven't already)
git clone https://dev.azure.com/seaboardfoods/Innovation/_git/Innovation "$env:USERPROFILE\Source\Repos\Innovation"

# Run the setup script
& "$env:USERPROFILE\Source\Repos\Innovation\scripts\setup-aid-workstation.ps1"
```

If the Innovation repo is already cloned, navigate to it and run:

```powershell
& .\scripts\setup-aid-workstation.ps1
```

**Step 3:** The script will prompt you to confirm before proceeding. It installs:

### Software Installed (Tier 2)

| Category | Component | Version | Package ID |
|----------|-----------|---------|-----------|
| **IDE** | VS Code | Latest | `Microsoft.VisualStudioCode` |
| **IDE** | Visual Studio 2022 Professional | Latest | `Microsoft.VisualStudio.2022.Professional` |
| **Runtime** | Node.js LTS | 20.x+ | `OpenJS.NodeJS.LTS` |
| **Runtime** | .NET SDK | 8.0 | `Microsoft.DotNet.SDK.8` |
| **Runtime** | Python | 3.13 | `Python.Python.3.13` |
| **Source Control** | Git | Latest | `Git.Git` |
| **Database** | SQL Server Management Studio | Latest | `Microsoft.SQLServerManagementStudio` |
| **Database** | Azure Data Studio | Latest | `Microsoft.AzureDataStudio` |
| **CLI** | Azure CLI | Latest | `Microsoft.AzureCLI` |

### VS Code Extensions Installed (Tier 2b)

| Extension | Publisher ID | Standards Reference |
|-----------|-------------|---------------------|
| GitHub Copilot | `GitHub.copilot` | [AI-AND-AGENTS.md](AI-AND-AGENTS.md) §1 |
| GitHub Copilot Chat | `GitHub.copilot-chat` | [AI-AND-AGENTS.md](AI-AND-AGENTS.md) §1 |
| ESLint | `dbaeumer.vscode-eslint` | [CODING-STANDARDS.md](CODING-STANDARDS.md) §7 |
| Prettier | `esbenp.prettier-vscode` | [CODING-STANDARDS.md](CODING-STANDARDS.md) §7 |
| Azure Repos | `ms-vsts.team` | [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) |
| Azure Pipelines | `ms-azure-devops.azure-pipelines` | [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) §3 |
| C# Dev Kit | `ms-dotnettools.csdevkit` | [DOTNET.md](DOTNET.md) |
| Thunder Client | `rangav.vscode-thunder-client` | [API.md](API.md) |
| OpenAPI Editor | `42Crunch.vscode-openapi` | [API.md](API.md) §8 |
| SQL Server (mssql) | `ms-mssql.mssql` | [SQL-AND-DATABASE.md](SQL-AND-DATABASE.md) |
| Jest Runner | `firsttris.vscode-jest-runner` | [TESTING.md](TESTING.md) §1 |
| GitLens | `eamodio.gitlens` | [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) |
| Conventional Commits | `vivaxy.vscode-conventional-commits` | [CODING-STANDARDS.md](CODING-STANDARDS.md) §1 |
| DotENV | `mikestead.dotenv` | [ENVIRONMENTS.md](ENVIRONMENTS.md) §5 |
| Markdown All in One | `yzhang.markdown-all-in-one` | [DOCUMENTATION.md](DOCUMENTATION.md) |
| Material Icon Theme | `PKief.material-icon-theme` | Quality of life |

**Step 4:** After software installs, the script may prompt you to restart your terminal for PATH changes. Do so, then re-run with `-SkipSoftware` to continue:

```powershell
& .\scripts\setup-aid-workstation.ps1 -SkipSoftware
```

---

## Tier 3 — Developer Configuration (Guided by Script)

The same bootstrap script continues into Tier 3 automatically (or can be re-run with `-SkipSoftware`). It handles:

### 3.1 Git Identity & Defaults

The script prompts for your name and Seaboard email, then configures:

| Setting | Value |
|---------|-------|
| `user.name` | Your full name |
| `user.email` | Your `@seaboardfoods.com` email |
| `init.defaultBranch` | `main` |
| `pull.rebase` | `false` (merge strategy) |
| `core.autocrlf` | `true` (Windows line endings) |

### 3.2 Clone Standards Repository

The script clones the Innovation repo to `~/Source/Repos/Innovation` (or your custom `--ReposRoot` path), giving you local access to all 21 standards markdown files.

### 3.3 Global npm Packages

Installs `typescript` and `dotenv-cli` globally for use across projects.

### 3.4 Azure DevOps CLI Extension

Installs the `azure-devops` extension for the Azure CLI, enabling command-line access to work items and pipelines.

### 3.5 Connectivity Verification

The script automatically verifies:

- [ ] Git, Node.js, npm, .NET SDK, Python, and VS Code are on PATH with version info
- [ ] Azure DevOps (`dev.azure.com/seaboardfoods`) is reachable
- [ ] Standards markdown files are present in the cloned repo

### 3.6 Summary Report

The script outputs a summary showing PASS / FAIL / SKIP for each step, with specific remediation guidance for any failures.

---

## Post-Setup — Manual Verification

After the script completes, verify these items manually:

| # | Verification | How to Check |
|---|-------------|-------------|
| 1 | GitHub Copilot connects to secure tenant | Open VS Code → Copilot icon in status bar should show "Ready" |
| 2 | OneLogin SSO works | Navigate to Azure DevOps in browser → should auto-authenticate |
| 3 | SQL Server connectivity | Open SSMS or Azure Data Studio → connect to DEV server |
| 4 | Azure DevOps repos accessible | Run `git clone` on an assigned project repo |
| 5 | Polaris platform accessible | Log in to Polaris → confirm your enrollment(s) and project(s) are visible |

---

## Required Reading

Before beginning development work, read these documents. The first five are **universal** — every developer and citizen developer must read them regardless of project assignment.

| # | Document | What You'll Learn | Time |
|---|----------|-------------------|------|
| 1 | [AGENTIC-SDLC-STRATEGY.md](AGENTIC-SDLC-STRATEGY.md) | The enterprise strategy — 8-phase pipeline, HITL gates, platform hierarchy (Polaris-first), operating model, compliance integration | ~20 min |
| 2 | [AGENTIC-PLAYBOOK.md](AGENTIC-PLAYBOOK.md) | The task-level operating model — 6-phase agent pipeline within a single project, escalation rules, standards consumption | ~15 min |
| 3 | [AI-AND-AGENTS.md](AI-AND-AGENTS.md) | Copilot guardrails, prompting best practices, agent constraints, healthy use | ~10 min |
| 4 | [ARCHITECTURE.md](ARCHITECTURE.md) §Key Principles | Separation of Concerns, Zero Trust, No API Keys, Dark Deploys, Feature Flags — applies to all platforms | ~10 min |
| 5 | [CODING-STANDARDS.md](CODING-STANDARDS.md) | Commit conventions, logging, error handling, code cleanliness | ~10 min |

Then reference the domain-specific standard(s) for your assigned project:

| If working on... | Read... |
|-------------------|---------|
| React / frontend | [REACT.md](REACT.md) |
| Node.js / Express APIs | [API.md](API.md), [ARCHITECTURE.md](ARCHITECTURE.md), [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md) §5–6 |
| GraphQL APIs | [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md) §6, [API.md](API.md) |
| .NET / C# | [DOTNET.md](DOTNET.md) |
| SQL / Database | [SQL-AND-DATABASE.md](SQL-AND-DATABASE.md) |
| Data warehouse / ETL | [EDW.md](EDW.md) |
| Data pipelines / Batch | [STACK.md](STACK.md) §Batch & Pipeline |
| Analytics / ML | [STACK.md](STACK.md) §Analytics |
| Reporting / BI | [STACK.md](STACK.md) §Reporting |
| Mobile | [MOBILE-UIUX.md](MOBILE-UIUX.md) |
| Polaris (ontology, apps, pipelines, AI/ML) | [STACK.md](STACK.md) §Enterprise Platform, [ARCHITECTURE.md](ARCHITECTURE.md) §7, [SECURITY.md](SECURITY.md) §Polaris |

---

## Script Reference

### Location

```
Innovation/_git/Innovation/scripts/setup-aid-workstation.ps1
```

### Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| `-SkipSoftware` | `false` | Skip Tier 2 software installation |
| `-SkipExtensions` | `false` | Skip VS Code extension installation |
| `-SkipConfig` | `false` | Skip Tier 3 developer configuration |
| `-ReposRoot` | `~/Source/Repos` | Root directory for cloning repositories |

### Usage Examples

```powershell
# Full setup (new machine, first time)
.\scripts\setup-aid-workstation.ps1

# Resume after terminal restart (skip already-installed software)
.\scripts\setup-aid-workstation.ps1 -SkipSoftware

# Only install extensions (software already installed separately)
.\scripts\setup-aid-workstation.ps1 -SkipSoftware -SkipConfig

# Custom repos location
.\scripts\setup-aid-workstation.ps1 -ReposRoot "D:\Dev\Repos"
```

---

## Estimated Cycle Times

| Phase | Manual (Before) | Automated (After) |
|-------|-----------------|-------------------|
| Tier 1 — IT provisioning | 1–3 days | 1–3 days (parallelized via single Ivanti ticket) |
| Tier 2 — Software install | 2–4 hours | ~15 minutes (one script) |
| Tier 3 — Configuration | 1–2 hours | ~10 minutes (scripted + guided) |
| Required reading | — | ~35 minutes |
| **Total developer effort** | **3–6 hours** | **~60 minutes** |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-16 | Ryan Mitchell | Initial creation — AI-Assisted Development (AID) onboarding workstation persona |
| 2026-02-17 | Ryan Mitchell | Renamed from "Vibe Coder" to "AI-Assisted Development (AID)" terminology |
| 2026-02-17 | Ryan Mitchell | v2.0 — Restructured into 3-tier model; added bootstrap script, step-by-step instructions, cycle time estimates |
| 2026-02-17 | Ryan Mitchell | Added Polaris platform access to Tier 1 provisioning, post-setup verification, and required reading |
| 2026-02-18 | Ryan Mitchell | Added provisioning confirmation steps to Completion Notification; cross-referenced SECURITY.md §8.6 — KPMG ITGC remediation |
| 2026-02-20 | Ryan Mitchell | v3.0 — Updated Python to 3.13; expanded Required Reading from 3 to 5 universal docs (added AGENTIC-SDLC-STRATEGY.md, ARCHITECTURE.md §Key Principles); added domain-specific entries for GraphQL, Data Pipelines, Analytics/ML, Reporting; updated API reading to include REQUIREMENTS-AND-DESIGN.md §5–6; corrected standards count to 21 |
