# Welcome to Your AI-Powered Workspace

**AID Framework** — AI Assisted Developer

> To check the current version, type `/aid-version` in Copilot chat, or ask any agent: *"What version is AID?"*

## Quick Start — VS Code Shortcuts

### Zen Mode (Distraction-Free Editing)
| Action | Shortcut |
|---|---|
| **Enter Zen Mode** | `Ctrl + K`, then `Z` |
| **Exit Zen Mode** | Press `Esc` twice |

### Full Screen
| Action | Shortcut |
|---|---|
| **Toggle Full Screen** | `F11` |

> **Tip:** Combine Zen Mode + Full Screen for a completely immersive experience.

---

## Getting Started with Copilot

### 1. Pick a Model
Open the Copilot chat panel (`Ctrl + Shift + I`) and select your preferred model from the model picker dropdown at the top of the chat.

### 2. Start a Project
Type a prompt like one of these in Copilot chat to kick things off:

> **@project-manager** I need to build a new application for [describe your need].

> **@project-manager** Plan a project for [describe your goal].

The **Project Manager** agent will orchestrate the full spec-driven workflow — gathering requirements, designing, planning, and coordinating the AI team to build your solution.

### 3. Available Agents
The AI team includes specialized agents that the Project Manager coordinates:

| Agent | Role |
|---|---|
| **Project Manager** | Orchestrates workflows, sequences tasks, delegates to the team |
| **Business Analyst** | Gathers requirements, authors specs |
| **Architect** | Selects platforms and technologies |
| **Designer** | Creates UI/UX prototypes |
| **Developer** | Builds application code |
| **Integrator** | Builds data pipelines and integrations |
| **Tester** | Writes and runs tests |
| **Auditor** | Security review and compliance |
| **Release Manager** | Git operations and deployment |

You can also invoke any agent directly by typing `@agent-name` in chat.

---

## Workflow Overview

```
Specify → Prototype → Classify → Plan → Tasks → Implement → Release
```

Each phase has a human approval gate — you stay in control while the AI team does the heavy lifting.

---

## CMDB Email Generator

Use [generate_cmdb_email.py](/Users/linda.wolken/source/repos/CMDB_Review_1/generate_cmdb_email.py) to create an Outlook draft for one Business Contact using only the `Application Catalog` tab in the workbook.

### What It Filters

- `IT Owner = Business Managed`
- `Lifecycle != Retired`
- `Business Contact = the value you pass in`

### What It Creates

- A new Outlook draft
- The application review questions for each matching application
- A formatted summary table with:
	`Name`, `Description`, `IT Owner`, `Primary Organization`, `Depts`, `Business Contact`, `Lifecycle`, `DR Tier`
- Your default Outlook signature appended at the bottom
- A greeting that uses `Hi` plus the contact's first name
- A response date set to 14 days from the current date by default

### Install Dependency

```powershell
pip install -r requirements.txt
```

### Run It

```powershell
python .\generate_cmdb_email.py
```

That command will prompt you for the `Business Contact` name interactively.

You can still pass the name directly if you prefer:

```powershell
python .\generate_cmdb_email.py "BillyJack Grice"
```

Optional parameters:

```powershell
python .\generate_cmdb_email.py "BillyJack Grice" --to "billyjack.grice@company.com"
python .\generate_cmdb_email.py "BillyJack Grice" --due-date "4/10/2026"
python .\generate_cmdb_email.py "BillyJack Grice" --subject "Foods IT Application Review - Custom Subject"
python .\generate_cmdb_email.py "BillyJack Grice" --workbook "H:\CMDB COTS-SaaS Review\CMDB 2-3-2026.xlsm"
```
