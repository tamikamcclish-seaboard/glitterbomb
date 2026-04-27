# Vibe Platform Setup — End-to-End Developer Bootstrapping

> **Audience:** Vibe programmers, citizen developers, engineering leadership  
> **Owner:** Ryan Mitchell / Engineering Leadership  
> **Last Updated:** 2026-02-22  
> **Version:** 1.0

---

## Purpose

This document describes the end-to-end process for onboarding a vibe programmer onto the Seaboard Foods AI-Assisted Development (AID) platform. The goal is a **two-click experience**: IT sets up the workstation, then the developer **downloads one file, double-clicks it, fills in a project name**, and walks away with a fully configured AI agent team ready to build their first project. No command line knowledge required.

The process has two phases:

| Phase | What Happens | Time |
|-------|-------------|------|
| **Phase 1 — Platform Image** | Install all software, extensions, and configuration (the developer's "image") | ~25 min |
| **Phase 2 — Project Bootstrap** | Download `start-here.ps1`, double-click, enter project name — done | ~2 min |

---

## Prerequisites (Tier 1 — IT Provisioning)

Before running anything, Tier 1 provisioning must be complete. This is IT-driven and typically takes 1–3 business days. See [ONBOARDING.md](ONBOARDING.md) for the full Tier 1 checklist. Key items:

- Active Directory account created
- OneLogin SSO enrolled
- Azure DevOps access granted (added to `seaboardfoods` org)
- GitHub Copilot license assigned (secure tenant)
- SQL Server dev/test credentials provisioned
- Polaris platform access provisioned

IT notifies the developer when Tier 1 is complete: *"Your access is ready — run the setup script."*

---

## Phase 1 — Platform Image (Setup Script)

### Overview

The setup script at `tools/setup/setup-aid-workstation.ps1` in the Innovation repo automates the entire workstation build. It handles three tiers:

```
┌──────────────────────────────────────────────────┐
│  TIER 2 — Software Installation (~15 min)        │
│  VS Code, VS 2022, Node.js, .NET 8, Python,     │
│  Git, SSMS, Azure Data Studio, Azure CLI         │
├──────────────────────────────────────────────────┤
│  TIER 2b — VS Code Extensions                    │
│  16 extensions: Copilot, ESLint, Prettier,       │
│  Azure Repos, C# Dev Kit, GitLens, etc.          │
├──────────────────────────────────────────────────┤
│  TIER 3 — Developer Configuration (~10 min)      │
│  Git identity, defaults, clone Innovation repo,  │
│  global npm packages, Azure DevOps CLI,          │
│  connectivity verification                       │
└──────────────────────────────────────────────────┘
```

### Step-by-Step

**Step 1:** Open PowerShell as **Administrator**.

**Step 2:** Clone the Innovation repository:

```powershell
git clone https://seaboardfoods@dev.azure.com/seaboardfoods/Innovation/_git/Innovation "$env:USERPROFILE\Source\Repos\Innovation"
```

**Step 3:** Switch to the `development` branch (contains the latest tooling):

```powershell
cd "$env:USERPROFILE\Source\Repos\Innovation"
git checkout development
```

**Step 4:** Run the setup script:

```powershell
& "$env:USERPROFILE\Source\Repos\Innovation\source\tools\setup\setup-aid-workstation.ps1"
```

**Step 5:** Follow the prompts. The script will:

1. Install all required software via `winget` (Tier 2)
2. Install 16 VS Code extensions (Tier 2b)
3. Configure Git identity and defaults (Tier 3)
4. Install global npm packages (`typescript`, `dotenv-cli`)
5. Install Azure DevOps CLI extension
6. Verify all tools are on PATH and Azure DevOps is reachable
7. Print a summary report with PASS/FAIL/SKIP for every step

**Step 6:** If the script prompts you to restart your terminal (for PATH changes), do so and re-run with:

```powershell
& "$env:USERPROFILE\Source\Repos\Innovation\source\tools\setup\setup-aid-workstation.ps1" -SkipSoftware
```

### Script Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| `-SkipSoftware` | `false` | Skip Tier 2 software installation |
| `-SkipExtensions` | `false` | Skip VS Code extension installation |
| `-SkipConfig` | `false` | Skip Tier 3 developer configuration |
| `-ReposRoot` | `~/Source/Repos` | Root directory for cloning repositories |

### What Gets Installed

#### Software (Tier 2)

| Category | Component | Package ID |
|----------|-----------|-----------|
| IDE | VS Code | `Microsoft.VisualStudioCode` |
| IDE | Visual Studio 2022 Professional | `Microsoft.VisualStudio.2022.Professional` |
| Runtime | Node.js LTS | `OpenJS.NodeJS.LTS` |
| Runtime | .NET SDK 8.0 | `Microsoft.DotNet.SDK.8` |
| Runtime | Python 3.12 | `Python.Python.3.12` |
| Source Control | Git | `Git.Git` |
| Database | SQL Server Management Studio | `Microsoft.SQLServerManagementStudio` |
| Database | Azure Data Studio | `Microsoft.AzureDataStudio` |
| CLI | Azure CLI | `Microsoft.AzureCLI` |

#### VS Code Extensions (Tier 2b)

| Extension | Publisher ID | Purpose |
|-----------|-------------|---------|
| GitHub Copilot | `GitHub.copilot` | AI code completion |
| GitHub Copilot Chat | `GitHub.copilot-chat` | AI conversational coding |
| ESLint | `dbaeumer.vscode-eslint` | JavaScript/TypeScript linting |
| Prettier | `esbenp.prettier-vscode` | Code formatting |
| Azure Repos | `ms-vsts.team` | Azure DevOps integration |
| Azure Pipelines | `ms-azure-devops.azure-pipelines` | CI/CD pipeline editing |
| C# Dev Kit | `ms-dotnettools.csdevkit` | .NET development |
| Thunder Client | `rangav.vscode-thunder-client` | API testing |
| OpenAPI Editor | `42Crunch.vscode-openapi` | API spec editing |
| SQL Server (mssql) | `ms-mssql.mssql` | Database tooling |
| Jest Runner | `firsttris.vscode-jest-runner` | Test execution |
| GitLens | `eamodio.gitlens` | Git history/blame |
| Conventional Commits | `vivaxy.vscode-conventional-commits` | Commit message standards |
| DotENV | `mikestead.dotenv` | Environment file support |
| Markdown All in One | `yzhang.markdown-all-in-one` | Documentation editing |
| Material Icon Theme | `PKief.material-icon-theme` | Visual file icons |

---

## Phase 2 — Project Bootstrap (AI SDLC Core)

Once the workstation is set up, the developer creates a new project and wires it to the **AI SDLC Core** — the governed library of agent skills and role definitions that guide AI assistants through the full SDLC.

### What is AI SDLC Core?

The `ai-sdlc-core` project (located at `tools/ai-sdlc-core/` in the Innovation repo) contains:

- **8 Agent Definitions** — specialized AI roles that form a virtual development team
- **12 Skills** — structured runbooks that agents follow to produce SDLC deliverables
- **Copilot Instructions** — a `.github/copilot-instructions.md` file that gives GitHub Copilot full context about the skills and agents

#### Agent Team

| Agent | Role | Phase |
|-------|------|-------|
| **PM** | Orchestrator — coordinates all agents, manages handoffs | All |
| **Business Analyst** | Requirements gathering and analysis | 1 |
| **Architect** | Architecture design, platform selection, principles | 2 |
| **Developer** | Design, coding standards, code generation | 3–4 |
| **Build Manager** | CI/CD pipeline execution, Dev deployments | 4 |
| **Tester** | Test planning, validation, UAT coordination | 5 |
| **Release Manager** | Test/Production promotion, approvals, rollback | 6 |
| **Documentor** | Documentation capture across all phases | Continuous |

#### Skill Chain

```
Requirements Gathering → Architecture Design → Platform Selection → Design → Development Guidance → Deployment
```

Each skill's output feeds the next as input. The PM agent orchestrates the entire flow.

### Step-by-Step: Create a New Project

> **This is a one-click experience.** Download one file, double-click it, fill in your project name, done.

**Step 1:** Browse to the setup script in Azure DevOps:

👉 **[Download start-here.ps1](https://dev.azure.com/seaboardfoods/Innovation/_git/Innovation?path=/tools/setup/start-here.ps1&_a=contents)**

Once the page loads, click the **Download** button (top-right of the file viewer) to save the file.

> ![Screenshot: Azure DevOps file viewer showing start-here.ps1 with the Download button highlighted in the top-right corner](../.attachments/download-start-here-from-repo.png)

**Step 2:** **Unblock the downloaded file.** Windows marks files downloaded from the internet as blocked, which will prevent the script from running. You must unblock it first:

1. Open your **Downloads** folder (or wherever you saved the file)
2. **Right-click** `start-here.ps1` → select **Properties**
3. At the bottom of the **General** tab, check the box next to **Unblock**
4. Click **Apply**, then **OK**

> ![Screenshot: File Properties dialog for start-here.ps1 showing the General tab with the "Unblock" checkbox at the bottom, next to the text "This file came from another computer and might be blocked to help protect this computer"](../.attachments/unblock-start-here-properties.png)

> **PowerShell alternative:** If you prefer, you can unblock via PowerShell instead:
> ```powershell
> Unblock-File -Path "$env:USERPROFILE\Downloads\start-here.ps1"
> ```

**Step 3:** Right-click `start-here.ps1` and select **Run with PowerShell**.

> ![Screenshot: Right-click context menu on start-here.ps1 showing the "Run with PowerShell" option](../.attachments/run-with-powershell-context-menu.png)

> **If Windows SmartScreen blocks the script:** You may see a "Windows protected your PC" popup. Click **More info** → **Run anyway**. This is normal for downloaded scripts.

**Step 4:** A window will pop up asking for:
- **Project Name** — what you want to call your project (e.g., `my-new-app`)
- **Save Location** — where to create it (defaults to `~/Source/Repos`)

Click **Create My Project**.

**Step 5:** If this is your first time, a **browser window** will pop up asking you to log in to Azure DevOps — sign in with your Seaboard Foods account. This is the standard Microsoft login. (Git Credential Manager handles this automatically.)

**Step 6:** Wait about 1–2 minutes. The script will:
1. Create your project folder
2. Download the AI agent team and skills from Azure DevOps
3. Set up version control
4. Open VS Code with your project ready to go
5. Show a success popup when complete

That's it. You're done.

> **Power users / CLI alternative:** If you prefer the command line, the same thing is available as `bootstrap-project.ps1`:
> ```powershell
> & "$env:USERPROFILE\Source\Repos\Innovation\source\tools\setup\bootstrap-project.ps1" -ProjectName "my-new-project"
> ```
>
> | Parameter | Default | Description |
> |-----------|---------|-------------|
> | `-ProjectName` | *(required)* | Name of the new project directory |
> | `-ReposRoot` | `~/Source/Repos` | Root directory where the project folder will be created |
> | `-Branch` | `main` | Branch of the Innovation repo to pull ai-sdlc-core from |
> | `-NoOpen` | `false` | Skip opening the project in VS Code after creation |

This gives your project the following structure:

```
my-new-project/
├── .github/
│   └── copilot-instructions.md    ← Copilot gets full context automatically
├── agents/
│   ├── pm.md                      ← Entry point — start here
│   ├── business-analyst.md
│   ├── architect.md
│   ├── developer.md
│   ├── build-manager.md
│   ├── tester.md
│   ├── release-manager.md
│   └── documentor.md
├── skills/
│   ├── requirements-gathering/
│   ├── architecture-design/
│   ├── platform-selection/
│   ├── security-architecture/
│   ├── design-principles/
│   ├── design/
│   ├── operational-monitoring/
│   ├── development-guidance/
│   ├── development-azure-simple/
│   ├── development-azure-full/
│   ├── development-fabric/
│   └── deployment/
└── README.md
```

**Next:** Start your first project by telling GitHub Copilot:

> *"Follow the instructions in `agents/pm.md` to help me build a new application."*

The PM agent will:
1. Engage the BA to gather your requirements
2. Hand off to the Architect for architecture and platform selection
3. Route to the Developer for design and code generation
4. Coordinate Build Manager, Tester, and Release Manager through deployment
5. Have the Documentor capture everything along the way

---

## Validation Findings

During validation of the current repo state (development branch, 2026-02-22), the following items were noted:

### Confirmed Working

| Item | Status | Notes |
|------|--------|-------|
| Setup script exists | ✅ | `tools/setup/setup-aid-workstation.ps1` |
| Script installs software via winget | ✅ | 9 packages covering IDEs, runtimes, tools |
| Script installs VS Code extensions | ✅ | 16 extensions covering Copilot, linting, Azure, testing |
| Script configures Git identity | ✅ | Prompts for name/email, sets defaults |
| Script clones Innovation repo | ✅ | Clones to ReposRoot with pull-if-exists logic |
| Script verifies connectivity | ✅ | Checks tool versions and Azure DevOps reachability |
| Script produces summary report | ✅ | PASS/FAIL/SKIP for every step |
| ai-sdlc-core structure is complete | ✅ | 8 agents, 12 skills, copilot-instructions.md |
| PM agent orchestrates full SDLC | ✅ | 7-phase workflow with gates |
| Copilot instructions provide context | ✅ | 243-line instruction file in .github/ |
| Bootstrap script exists | ✅ | `tools/setup/bootstrap-project.ps1` — sparse checkout |
| One-click launcher exists | ✅ | `tools/setup/start-here.ps1` — GUI dialogs, browser auth, no CLI needed |

### Issues to Address

| # | Issue | Severity | Details |
|---|-------|----------|---------|
| 1 | **Script path mismatch in ONBOARDING.md** | Medium | ONBOARDING.md references `scripts/setup-aid-workstation.ps1` but the actual path is `tools/setup/setup-aid-workstation.ps1`. Commands in the "Step-by-Step Instructions" section will fail. |
| 2 | **Python version mismatch** | Low | The setup script installs `Python.Python.3.12` but ONBOARDING.md documents Python 3.13. These should be aligned. |
| 3 | **Branch naming** | Low | The active development branch is `development` (not `dev`). Onboarding instructions should reference the correct branch name. |
| 4 | **Clone URL missing auth prefix** | Low | The setup script uses `https://dev.azure.com/seaboardfoods/...` but authentication may require the `seaboardfoods@` prefix: `https://seaboardfoods@dev.azure.com/seaboardfoods/...`. |
| 5 | **Script clones main branch only** | Medium | Tier 3 clones the Innovation repo defaulting to `main`, but the latest tooling and ai-sdlc-core content is on the `development` branch. The script should either clone `development` or pull both branches. |
| 6 | ~~**`source/tools/tools` file is empty**~~ | ~~Low~~ | ~~Resolved — file has been removed.~~ |

### Recommended Fixes

1. **Update ONBOARDING.md** — Change script path references from `scripts/setup-aid-workstation.ps1` to `tools/setup/setup-aid-workstation.ps1`.
2. **Align Python version** — Pick either 3.12 or 3.13 and update both the script and ONBOARDING.md.
3. **Add branch checkout** — Add `git checkout development` to the setup script's clone step (Tier 3, section 3.3) so developers get the latest content.

---

## Complete Onboarding Flow (Summary)

```
┌─────────────────────────────────────────────────────────┐
│  TIER 1 — IT Provisioning (1–3 days)                    │
│  AD account, OneLogin, Azure DevOps, Copilot license,   │
│  SQL creds, Polaris access                              │
└─────────────────────┬───────────────────────────────────┘
                      ▼
┌─────────────────────────────────────────────────────────┐
│  PHASE 1 — Platform Image (~25 min)                     │
│  Clone Innovation repo → run setup-aid-workstation.ps1  │
│  → software, extensions, config, verification           │
└─────────────────────┬───────────────────────────────────┘
                      ▼
┌─────────────────────────────────────────────────────────┐
│  PHASE 2 — Project Bootstrap (~2 min)                   │
│  Download start-here.ps1 → double-click → enter name →  │
│  logs you in automatically → opens VS Code               │
└─────────────────────┬───────────────────────────────────┘
                      ▼
┌─────────────────────────────────────────────────────────┐
│  READY TO BUILD                                         │
│  PM agent orchestrates: Requirements → Architecture →   │
│  Design → Code → Build → Test → Release                 │
└─────────────────────────────────────────────────────────┘
```

**Total time from "access ready" to "building with AI agents":** ~30 minutes (one setup script + one double-click).

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-22 | Ryan Mitchell | Replaced Phase 2 CLI workflow with one-click `start-here.ps1` launcher — GUI dialogs, browser-based auth, zero command line required |
| 2026-02-22 | Ryan Mitchell | Fixed Phase 2 bootstrap instructions to pull script from Azure DevOps instead of assuming local clone; updated flow diagram and step numbering |
| 2026-02-22 | Ryan Mitchell | Converted Phase 2 to automated bootstrap-project.ps1 script with sparse checkout |
| 2026-02-22 | Ryan Mitchell | Initial creation — end-to-end vibe platform setup documentation with validation findings |
