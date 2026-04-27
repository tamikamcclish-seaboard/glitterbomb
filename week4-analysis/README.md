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

## Workstation Setup

Use `install-aid-tools.bat` as the single entrypoint for workstation setup. It installs the required development tools for this workspace, including Git, Azure CLI, Node.js, .NET, LocalDB, and the other standard dependencies used by AID.

If you want to choose packages interactively, run `install-aid-tools.bat /interactive`.

`install-aid-tools.bat` does **not** install VS Code under the service/admin account. Instead, it can stage the VS Code user installer at `C:\ProgramData\AID\VSCodeUserSetup-x64.exe`. The end user should run that installer while signed in with their AD account, because a VS Code install performed by the SA account will not update correctly for the actual user.

If you want the script to remind you about VS Code extensions after that user install, use `install-aid-tools.bat /extensions`.

### 1. Pick a Model
Open the Copilot chat panel (`Ctrl + Shift + I`) and select your preferred model from the model picker dropdown at the top of the chat.

### 2. Start a Project
If you copy `start-here.bat` into a new folder and run it there, it will initialize a git repository in that folder, prompt for a one-time Azure sign-in if needed, create an Azure DevOps repo in the Innovation project using the folder name plus the current username, and push the initial `main` branch for you.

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
