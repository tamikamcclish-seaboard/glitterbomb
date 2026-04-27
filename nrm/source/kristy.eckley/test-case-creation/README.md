# Test Case Creation Agent

Automates the generation of test scenarios, test cases, and traceability matrices from requirements documents into the Seaboard Foods Testing Template.

## Usage

### From the command line (Python)

```powershell
& ".venv/Scripts/python.exe" generate_test_cases.py "<requirements.xlsx>" "<template.xlsx>" "<output.xlsx>"
```

**Example:**
```powershell
& ".venv/Scripts/python.exe" generate_test_cases.py `
  "C:\Users\kristy.eckley\Downloads\1379 Price List Upload Requirements (2).xlsx" `
  "C:\Users\kristy.eckley\OneDrive - Seaboard Corporation\Documents\02 - BA Process\Testing Template.xlsx" `
  "1379_Price_List_Upload_Testing.xlsx"
```

### From VS Code Copilot (Agent mode)

Switch to the **Test Case Creator** agent in Copilot Chat and provide the requirements file path. The agent will handle the rest.

## What it generates

| Tab | Content |
|-----|---------|
| **Test Scenarios & Cases** | Test scenarios (S-001…), test cases (T-001…), descriptions, expected results, test data notes |
| **Tracability Matrix** | X marks mapping every requirement to its test case(s) |

## Rules

- **Test Scenario IDs**: `S-001`, `S-002`, … grouped by Feature; `QA` for quality-assurance-only tests
- **Test Case IDs**: `T-001`, `T-002`, … sequential across all cases
- **Req # mapping**: Column F (Test Case ID) maps to Column E (Req #)
- **Column I** (Test Case Procedure Details): intentionally left blank
- **NFR requirements**: always placed at the bottom of the test case list
- Every requirement gets at least one test case (happy path)
- QA tests added for negative paths and edge cases

## Prerequisites

- Python 3.12+ with `openpyxl` installed
- Requirements document in the standard Seaboard Foods format (Requirements sheet with Req #, Feature, User Story, Given, When, Then columns)
- Testing Template from `02 - BA Process\Testing Template.xlsx`

---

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
