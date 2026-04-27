# SPEC.md — ADO Reporting Tools for P2P (OMS Transformation)

**Project:** ADO for P2P  
**Version:** 1.0  
**Status:** Delivered  
**Date:** April 16, 2026

---

## 1. Project Overview

The ADO for P2P project delivers a suite of Azure DevOps reporting tools that provide comprehensive visibility into the OMS Transformation program. The tools query ADO via the Azure CLI, process work item data (user stories, tasks, sprints, pull requests, and releases), and produce formatted Excel workbooks for stakeholder consumption. The project was created to support rapid onboarding as PM/Scrum Master on a large, active ADO project with 5,237+ user stories, 327 sprints, and 25 repositories.

### Problem Solved

- **Onboarding gap:** New PM/Scrum Master joining a mature project with 4+ years of history needed immediate visibility into sprint status, story lifecycle, and release tracing
- **ADO limitations:** Built-in ADO dashboards do not provide cross-cutting views that combine stories, tasks, PRs, branches, and releases in a single exportable format
- **WIQL row cap:** ADO's WIQL query language enforces a 1,000-row limit per query, making full-project reporting impossible with native tools
- **Stakeholder reporting:** Program leadership needs Excel-based summaries for steering committee and status reporting without requiring ADO access

---

## 2. Domain & Capability Classification

**Level 1 Domain:** IT Strategy, Governance & PMO  
**Level 2 Capability:** Portfolio & Project Mgmt (PMO)  
**Level 3 Sub-Capability:** Project Delivery Frameworks  

This project enables project delivery visibility by providing automated reporting tools that surface sprint progress, story lifecycle tracking, and release traceability across the OMS Transformation program.

---

## 3. Business Requirements

### 3.1 Target Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| **PM / Scrum Master** | Primary user — runs reports weekly or on-demand | Understand sprint velocity, story completion, and release pipeline at a glance |
| **Program Director** | Consumer of report outputs | Review program health, release readiness, and backlog depth in steering committee meetings |
| **Technical Leads** | Occasional consumer | Trace which stories shipped in which release, identify PRs pending promotion |

### 3.2 User Journey

1. **Launch:** User double-clicks `run-reports.bat` from File Explorer (no terminal or Python knowledge required)
2. **Select:** Interactive menu presents 5 options — Release Report, Sprint Report, Story Report, Run All, or Exit
3. **Execute:** Selected script queries ADO via Azure CLI, processes results, and writes formatted Excel workbook(s) to the project directory
4. **Review:** User opens the Excel output — data is color-coded by state, auto-filtered, and frozen for easy scanning
5. **Repeat:** Menu loops after each report; user can run multiple reports in one session
6. **Share:** User forwards the Excel file(s) to stakeholders via email or SharePoint

### 3.3 Success Outcomes

- Full project history (5,237+ stories, 327 sprints) accessible in under 5 minutes per report
- Release traceability from story → PR → branch → repo → deployment
- No ADO access required for report consumers
- Non-technical users can generate reports without command-line knowledge

---

## 4. Functional Requirements

### F1 — Sprint-Centric Report (`ado_sprint_report.py`)

The system SHALL produce two Excel workbooks that group all user stories and tasks by sprint:

| Output | Content |
|--------|---------|
| `ado_archive_report.xlsx` | Sprints with finish dates > 2 months ago |
| `ado_recent_report.xlsx` | Sprints from the last 2 months + all future sprints |

**Details:**
- F1.1: Recursively flatten the full iteration tree (327 iterations, all nesting levels) using the ADO Iteration Tree API
- F1.2: Normalize iteration paths — strip `\Iteration\` segment to match work item `IterationPath` format
- F1.3: Match stories to sprints by `IterationPath` and track through full lifecycle (story + child tasks + release tag)
- F1.4: Color-code work item states: New (blue), Active (yellow), Complete/Resolved (green), Removed (red)
- F1.5: Indent tasks under their parent story for visual hierarchy
- F1.6: Apply frozen headers and auto-filters on every column
- F1.7: Handle the WIQL 1,000-row limit via ID-based pagination (query with `[System.Id] > {lastId}`, loop until batch < 1,000)
- F1.8: Extract release tags from `System.Tags` field (match `Release*` or `Rel*` prefixes)

### F2 — Story-Centric Report (`ado_story_report.py`)

The system SHALL produce two Excel workbooks organized by story:

| Output | Content |
|--------|---------|
| `ado_stories_archive.xlsx` | Stories in sprints finished > 2 months ago |
| `ado_stories_recent.xlsx` | Stories in recent/future sprints + backlog items |

**Details:**
- F2.1: Each story row shows sprint info, state, and task completion ratio (e.g., "3/5 tasks complete")
- F2.2: Linked Pull Requests with full detail: PR number, status, source → target branch, repo name, merge date
- F2.3: Release tracing from both work item tags AND PR target branch names (e.g., `releases/wim/2.5.0`)
- F2.4: Batch relation lookup via REST API — fetch work item relations in batches of 200 IDs per call
- F2.5: Bulk PR detail fetch — list all PRs per repo (25 API calls) instead of individual PR lookups (7,044 calls)
- F2.6: Same archive/recent split, color coding, and Excel formatting as the Sprint Report (F1.4–F1.6)
- F2.7: Handle WIQL 1,000-row cap via same ID-based pagination as F1.7

### F3 — Release/Deployment Summary Report (`ado_release_report.py`)

The system SHALL produce a single Excel workbook with three sheets:

| Sheet | Content |
|-------|---------|
| **By Release** | Stories grouped by release (from tags + PR target branches) |
| **By Repo** | Stories grouped by repository, showing PR merge timeline |
| **PR Timeline** | All PRs in reverse chronological order with linked story IDs |

**Details:**
- F3.1: Classify releases from work item tags (e.g., "April 26th Release", "ITM_30Sept23_Release") and PR branch names (e.g., `releases/wim/2.5.0`)
- F3.2: Identify stories with PRs to integration branches only (not yet promoted to master/main)
- F3.3: Identify stories with no PR linked (documentation, process, or architecture stories)
- F3.4: Trace each story's deployment path: feature branch → integration → master/main

### F4 — Interactive Report Launcher (`run-reports.bat`)

The system SHALL provide a Windows batch file that:
- F4.1: Presents a numbered menu (1–5) with all available reports plus "Run All" and "Exit" options
- F4.2: Loops after each report completes — user can run multiple reports without relaunching
- F4.3: Automatically sets the working directory to the script folder regardless of launch location
- F4.4: Requires no Python or command-line knowledge — double-click to launch

### F5 — WIQL Pagination

All scripts SHALL overcome the ADO WIQL 1,000-row query limit:
- F5.1: Use ID-based pagination — append `AND [System.Id] > {lastId}` to each query iteration
- F5.2: Continue fetching until a batch returns fewer than 1,000 rows
- F5.3: Merge all batches into a single result set for downstream processing

### F6 — Project Summary Documentation

The system SHALL include Word document(s) summarizing:
- F6.1: Project purpose and ADO project statistics (iterations, stories, tasks, PRs, repos)
- F6.2: Deliverables table with script names, purposes, and output files
- F6.3: Report details with bullet-point feature descriptions per script
- F6.4: Release distribution breakdown across all stories
- F6.5: Task backlog with completion status
- F6.6: Technical notes (org URL, authentication method, dependencies, API patterns)

---

## 5. Non-Functional Requirements

### NF1 — Performance

- NF1.1: Sprint and Story reports SHALL complete within 5 minutes for the full 5,237-story dataset
- NF1.2: Bulk PR fetch SHALL use per-repo listing (25 calls) rather than per-PR lookup (7,044 calls) to minimize API round-trips
- NF1.3: Relation batch size SHALL be 200 IDs per REST call to stay within URL length limits

### NF2 — Security

- NF2.1: Authentication SHALL use Azure CLI (`az login`) — no stored credentials, tokens, or secrets in source code
- NF2.2: REST API calls SHALL use the standard Azure DevOps resource ID (`499b84ac-1321-427f-aa17-267ca6975798`) via `az rest --resource`
- NF2.3: No personal access tokens (PATs) or service principals required — runs under the user's interactive session

### NF3 — Usability

- NF3.1: All Excel outputs SHALL have frozen header rows for scrolling large datasets
- NF3.2: All Excel outputs SHALL have auto-filters enabled on every column
- NF3.3: Work item states SHALL be color-coded consistently across all reports
- NF3.4: The batch launcher SHALL work with a double-click from File Explorer (no terminal setup)

### NF4 — Portability

- NF4.1: Scripts SHALL run on any Windows machine with Python 3.10+ and Azure CLI installed
- NF4.2: Only one Python dependency beyond the standard library: `openpyxl`
- NF4.3: No virtual environment or complex setup required — `pip install openpyxl` is the only prerequisite

### NF5 — Maintainability

- NF5.1: ADO organization and project name SHALL be defined as constants at the top of each script for easy reconfiguration
- NF5.2: The 2-month archive cutoff SHALL be calculated dynamically from the current date

---

## 6. Technical Specifications

### 6.1 Technology Stack

| Component | Technology |
|-----------|-----------|
| **Language** | Python 3.10+ |
| **ADO Query** | Azure CLI (`az boards query`, `az boards iteration`) |
| **REST API** | Azure CLI (`az rest`) for work item relations and PR details |
| **Excel Output** | `openpyxl` |
| **Word Output** | `python-docx` |
| **Launcher** | Windows batch file (`run-reports.bat`) |
| **Authentication** | Azure CLI interactive login (`az login`) |

### 6.2 ADO Project Context

| Attribute | Value |
|-----------|-------|
| **Organization** | `https://dev.azure.com/seaboardfoods` |
| **Project** | OMS Transformation |
| **Repositories** | 25 (seaboard-api, seaboard-api-v2, p2psuite-application, sales-center, and 21 others) |
| **Iterations** | 327 (from Sprint 1, Feb 2022 through Look Ahead sprints) |
| **User Stories** | 5,237+ |
| **Pull Requests** | 7,044+ |
| **Tenant** | Seaboard Corporation (`cd7ba155-7fcf-43d7-926a-d9dfe6e7d0f3`) |

### 6.3 API Patterns

- **WIQL queries:** `az boards query --wiql "{query}" --org "{ORG}" -p "{PROJECT}"`
- **Iteration tree:** `az boards iteration project list --depth 10`
- **Work item relations:** `az rest --method get --url "https://dev.azure.com/.../​_apis/wit/workitems?ids={csv}&$expand=relations&api-version=7.0"`
- **PR listing:** `az rest --method get --url "https://dev.azure.com/.../​_apis/git/repositories/{repo}/pullrequests?searchCriteria.status=all&$top=1000"`

---

## 7. Deliverables

| # | Artifact | Type | Status |
|---|----------|------|--------|
| 1 | `ado_sprint_report.py` | Python script | ✅ Delivered |
| 2 | `ado_story_report.py` | Python script | ✅ Delivered |
| 3 | `ado_release_report.py` | Python script | ✅ Delivered |
| 4 | `run-reports.bat` | Batch launcher | ✅ Delivered |
| 5 | `ADO_for_P2P_Project_Summary_v2.docx` | Word document | ✅ Delivered |
| 6 | `README.md` | Documentation | ✅ Delivered |
| 7 | `ado_archive_report.xlsx` | Sprint report output (archive) | ✅ Generated |
| 8 | `ado_recent_report.xlsx` | Sprint report output (recent) | ✅ Generated |
| 9 | `ado_stories_archive.xlsx` | Story report output (archive) | ✅ Generated |
| 10 | `ado_stories_recent.xlsx` | Story report output (recent) | ✅ Generated |
| 11 | `ado_release_summary.xlsx` | Release report output | ✅ Generated |

---

## 8. Out of Scope

- **Automated scheduling** — reports are run on-demand; no Windows Task Scheduler integration
- **Web dashboard** — outputs are Excel files, not a hosted web application
- **Write-back to ADO** — the tools are read-only; they do not create/update work items, tags, or PRs
- **Cross-project reporting** — scoped to OMS Transformation only; not generalized for other ADO projects
- **Historical trend analysis** — reports show current-state snapshots, not velocity charts or burndown trends
- **Email distribution** — reports are generated locally; distribution is manual

---

## 9. Success Criteria

| # | Criterion | Met? |
|---|-----------|------|
| SC1 | All 5,237+ stories are captured across sprint and story reports | ✅ Yes |
| SC2 | Release traceability from story → PR → branch → repo is available | ✅ Yes |
| SC3 | WIQL 1,000-row limit is overcome via pagination | ✅ Yes |
| SC4 | Non-technical users can run reports via double-click batch launcher | ✅ Yes |
| SC5 | Excel outputs are formatted with frozen headers, auto-filters, and color coding | ✅ Yes |
| SC6 | Reports complete within 5 minutes for the full dataset | ✅ Yes |
| SC7 | Code is committed to Innovation sandbox repo with PR review | ✅ Yes (PR #8680, #8711) |

---

## 10. Open Questions

None — all requirements have been delivered and validated.
