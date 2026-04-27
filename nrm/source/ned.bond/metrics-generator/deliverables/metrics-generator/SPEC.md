# SPEC.md — AID Quarterly Metrics Generator

| Field        | Value                                     |
|--------------|-------------------------------------------|
| **Author**   | 🔍 Business Analyst                       |
| **Status**   | Draft — Awaiting Approval                 |
| **Created**  | 2026-04-15                                |
| **Project**  | Metrics Generator (refactor of existing)  |

---

## Domain & Capability

| Level | Value |
|-------|-------|
| **Level 1 — Domain** | Operations |
| **Level 2 — Capability** | IT Service Management — Performance Reporting |

This tool supports the AID (Applications, Integration & Data) department's quarterly performance reporting process. It ingests operational data from PPM, incident, service request, escalation, and vendor health tracking systems, then produces a branded executive presentation.

---

## Overview

The **AID Quarterly Metrics Generator** is a Python CLI tool that reads Excel-based operational data and produces a branded PowerPoint presentation summarizing quarterly team performance for the AID department at Seaboard Foods.

**Current state:** A working but monolithic 900-line single-file script (`generate_metrics_ppt.py`) with hardcoded team rosters, quarter labels, date ranges, and source directory paths. Every quarter requires a developer to edit the source code before it can be run — changing the quarter label, date boundaries, and potentially the team member list.

**Goal of this refactoring:** Extract all per-quarter and per-team configuration into an external config file, modularize the codebase for maintainability and testability, add an AID-wide summary slide, and add basic error handling — so that the tool can be reused quarter-over-quarter without code changes.

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| **AID Manager / Team Lead** | Primary operator | Runs the tool each quarter to generate the metrics deck. Updates Excel source files with current quarter data, executes the script, reviews the output PowerPoint. |
| **Director / VP (Consumer)** | Presentation audience | Reviews the generated deck during quarterly reviews. Does not interact with the tool directly. Needs clear, accurate, brand-aligned visuals. |
| **Developer (Maintainer)** | Occasional maintainer | Adds new teams, adjusts KPI definitions, or extends slide layouts when business needs change. Needs clean, modular, testable code. |

---

## User Journeys

### Journey 1 — Standard Quarterly Generation

1. AID Manager exports or refreshes the five Excel source files into the configured source directory (`L:\EDW\ETL_Metrics\Spreadsheet_Sources\AID Metrics Testing\` by default):
   - `Team_PPM.xlsx`
   - `Incident_Team.xlsx`
   - `SR_Team.xlsx`
   - `After Hours Support Escalation Tracker.xlsx`
   - `Services.xlsx`
2. Manager opens/edits the configuration file (`config.yaml` or equivalent) to set the quarter label (e.g., "Q2 2026"), date range, and verify team rosters.
3. Manager runs: `python generate_metrics_ppt.py`
4. Tool loads data, prints summary statistics to the console, builds the PowerPoint, and saves it to the output path.
5. Manager opens the generated `Quarterly_Metrics.pptx`, reviews slides, and distributes to leadership.

### Journey 2 — Team Roster Change

1. A team member joins or leaves the AID department mid-year.
2. Maintainer updates the team roster in the configuration file (not in source code).
3. Next quarterly run automatically reflects the updated roster.

### Journey 3 — First-Time Setup / New Machine

1. Developer clones the repository.
2. Installs dependencies: `pip install -r requirements.txt`
3. Copies/confirms `config.yaml` with correct source directory path for their environment.
4. Runs the tool. No code edits needed.

---

## Functional Requirements

### Configuration Externalization

| ID | Requirement |
|----|-------------|
| **F1** | All per-quarter values SHALL be configurable via an external config file (YAML or similar): quarter label (e.g., "Q2 2026"), report period text (e.g., "April – June 2026"), quarter start date, quarter end date, and the date of the first week boundary. |
| **F2** | Team rosters SHALL be configurable: team key, display label, PPM member names (as they appear in `Team_PPM.xlsx`), incident team filter names, SR team filter names, owner filter (if applicable), and which extra KPI series the team uses (after-hours escalations, trade partner implementations, or none). |
| **F3** | The source directory path SHALL be configurable and not hardcoded anywhere in the codebase. The current duplicate hardcoded path inside `aggregate_team_hours()` SHALL be eliminated. |
| **F4** | The output file path and template path SHALL be configurable, with sensible defaults relative to the script location. |
| **F5** | Color tokens (theme colors) and font names MAY remain as code constants — they change rarely and are design-system-level values. |

### Slide Generation

| ID | Requirement |
|----|-------------|
| **F6** | The tool SHALL generate a title slide with the configured quarter label, report period, data source list, and generation timestamp. |
| **F7** | The tool SHALL generate one slide per configured team containing: (a) KPI cards for incident hours avg/week, ME hours avg/week, SR hours avg/week, total incidents, total MEs, and total SRs; (b) a clustered column chart of hours by week; (c) a clustered column chart of ticket volume by week. |
| **F8** | For teams configured with after-hours escalation tracking (currently ETL only), the team slide SHALL include an additional after-hours KPI card and chart series. |
| **F9** | For teams configured with trade partner implementation tracking (currently EDI only), the team slide SHALL include an additional TPI KPI card and chart series. |
| **F10** | The tool SHALL generate an AID-wide summary slide (currently `build_summary_slide()` exists but is not called in `main()`) that aggregates all teams' metrics into a single overview. This slide SHALL appear before the per-team slides. |
| **F11** | The tool SHALL generate a Services / Vendor Health Scorecard slide with the G/Y/R dot matrix and legend. |

### Data Loading

| ID | Requirement |
|----|-------------|
| **F12** | The tool SHALL load weekly resource hours from `Team_PPM.xlsx`, bucketing into Incidents, Minor Enhancements, and Service Requests task categories from 14 weekly columns (columns 4–17). |
| **F13** | The tool SHALL load and bucket incidents from `Incident_Team.xlsx` by "Resolved On" date (column 16), filtering by team (column 7) and optionally by owner (column 9). |
| **F14** | The tool SHALL load and bucket service requests from `SR_Team.xlsx` by "Fulfilled On" date (column 12), filtering by team (column 9), owner (column 10), and ticket markers in Summary (column 1) and Description (column 15). Recognized markers: `[ME]` (Minor Enhancement), `[TPI]` (Trade Partner Implementation). |
| **F15** | The tool SHALL load after-hours escalations from `After Hours Support Escalation Tracker.xlsx` by date (column 0), filtering to the configured quarter. |
| **F16** | The tool SHALL load vendor/service health data from `Services.xlsx` with G/Y/R ratings across six dimensions: Skilled, Commitments, Touchpoints, Responsive, Overall, Cost. |

### Error Handling

| ID | Requirement |
|----|-------------|
| **F17** | The tool SHALL print a clear error message and exit gracefully if a required source file is missing or unreadable, identifying which file failed. |
| **F18** | The tool SHALL handle the case where the output file is locked (currently implemented via `PermissionError` fallback to a copy path — this behavior SHALL be preserved). |

### Console Output

| ID | Requirement |
|----|-------------|
| **F19** | The tool SHALL print summary statistics during execution: week count, total hours, hours by task category, counts by ticket type, resource list, and vendor count. This existing behavior SHALL be preserved. |

---

## Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| **NF1** | **Modularity:** The monolithic single-file structure SHALL be refactored into logical modules: configuration loading, data loading, slide building, presentation helpers, and main orchestration. The exact module boundaries are a Plan-phase decision — this spec requires separation of concerns, not a specific file layout. |
| **NF2** | **Testability:** Data-loading functions and aggregation logic SHALL be independently testable. Functions SHALL not depend on hardcoded global state; they SHALL accept their dependencies as parameters. |
| **NF3** | **No Regression:** The refactored tool SHALL produce output visually identical to the current tool for the same input data. Existing slide layouts, KPI card styling, chart formatting, and brand colors SHALL be preserved. |
| **NF4** | **Dependencies:** The tool SHALL continue using `openpyxl` and `python-pptx`. No new heavyweight dependencies unless justified. A YAML parser (e.g., `PyYAML`) is acceptable for config loading. |
| **NF5** | **Python Compatibility:** The tool SHALL run on Python 3.10+. |
| **NF6** | **Execution Time:** The tool SHALL complete in under 60 seconds for typical quarter data volumes (5 Excel files, ~14 weeks, ~10 team members, ~15 vendors). Current performance is acceptable; refactoring SHALL not degrade it. |
| **NF7** | **Branding Compliance:** All slides SHALL use Calibri font, Seaboard brand color palette, and the existing `template.pptx` as the base presentation. |

---

## Data Sources & Schemas

All source files are Excel workbooks located in a configurable directory (default: `L:\EDW\ETL_Metrics\Spreadsheet_Sources\AID Metrics Testing\`).

### Team_PPM.xlsx

| Detail | Value |
|--------|-------|
| **Sheet** | `Data` |
| **Row layout** | 2 header rows, then data rows. Resource (col 0), Project (col 1), Task (col 2), columns 4–17 are 14 weekly actual hours, column 18 is total. |
| **Key tasks** | `Incidents`, `Minor Enhancements`, `Service Requests` |
| **Resource total rows** | Identified by: resource is non-empty, project and task are both empty. |

### Incident_Team.xlsx

| Detail | Value |
|--------|-------|
| **Sheet** | `Data` |
| **Key columns** | Team (col 7), Owner (col 9), Resolved On (col 16, datetime) |
| **Bucketing** | By "Resolved On" date into weekly buckets derived from `Team_PPM.xlsx` week labels. Final week boundary extends to quarter end. |

### SR_Team.xlsx

| Detail | Value |
|--------|-------|
| **Sheet** | `Data` |
| **Key columns** | Summary (col 1), Team (col 9), Owner (col 10), Fulfilled On (col 12, datetime), Description (col 15) |
| **Markers** | `[ME]` = Minor Enhancement, `[TPI]` = Trade Partner Implementation — found in Summary or Description text |
| **Default exclusions** | SRs containing `[ME]` or `[TPI]` markers are excluded from base SR counts unless explicitly included. |

### After Hours Support Escalation Tracker.xlsx

| Detail | Value |
|--------|-------|
| **Sheet** | `Escalations` |
| **Key columns** | Date (col 0, datetime) |
| **Filter** | Only rows within the configured quarter year. |

### Services.xlsx

| Detail | Value |
|--------|-------|
| **Sheet** | `Services` |
| **Key columns** | Vendor (col 0), Notes (col 1), Skilled (col 2), Commitments (col 3), Touchpoints (col 4), Responsive (col 5), Overall (col 6), Cost (col 7) |
| **Ratings** | `G` (Green / Meeting Expectations), `Y` (Yellow / Needs Attention), `R` (Red / Not Meeting Expectations) |

---

## Constraints & Assumptions

| # | Item |
|---|------|
| C1 | This is a **refactoring project** — functionality is being reorganized and made configurable, not redesigned. The visual output must remain identical for the same input data. |
| C2 | Source data will continue to come from Excel files in the same formats. There is no plan to migrate to a database or API source. |
| C3 | The tool will remain a **CLI script** executed on-demand. No web UI, scheduling service, or CI/CD automation is in scope. |
| C4 | The `template.pptx` base file is an externally managed asset (Seaboard brand template). The tool must continue to use it as-is. |
| C5 | Power Platform and SharePoint teams share the same PPM member (`Hood, Alex`) and are distinguished by incident team name and SR team filter — this dual-team-single-person pattern must be preserved in the config model. |
| C6 | Week labels (column headers in `Team_PPM.xlsx`) are formatted as `MM/DD/YYYY` date strings representing week-ending dates. |
| C7 | The first week boundary defaults to one week before the quarter start (e.g., 12/22/2025 for Q1 2026). This must be configurable. |
| A1 | The current 14-column week structure (columns 4–17) is stable and will not change between quarters. |
| A2 | Ticket markers (`[ME]`, `[TPI]`) will continue to appear in the Summary or Description text columns with the bracket syntax. |
| A3 | Team count will remain small (4–6 teams) — the tool does not need to scale to dozens of teams. |

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| SC1 | **Zero code changes for quarterly reuse** | A new quarter can be generated by editing only the config file — no Python file edits required. |
| SC2 | **Team roster changes without code edits** | Adding or removing a team member requires only a config file update. |
| SC3 | **Visual parity** | Running the refactored tool against Q1 2026 source data produces a PowerPoint visually identical to the current output. |
| SC4 | **Summary slide active** | The AID-wide summary slide is generated and appears in the output deck before per-team slides. |
| SC5 | **No hardcoded source directory** | `grep -r "L:\\\\EDW" *.py` returns zero matches in all Python source files. |
| SC6 | **Modular structure** | The codebase is split into multiple modules with clear separation of concerns (config, data, slides, main). |
| SC7 | **Unit tests exist** | Data-loading and aggregation functions have unit tests. Tests pass with `pytest`. |
| SC8 | **Graceful error on missing file** | Running the tool with a missing source file prints a user-friendly error message and exits with a non-zero code — no stack trace. |

---

## Out of Scope

| # | Item | Rationale |
|---|------|-----------|
| OS1 | Web UI or dashboard | This is a batch CLI tool; a web frontend adds unnecessary complexity for a quarterly-run utility. |
| OS2 | Automated scheduling (cron, Task Scheduler) | The tool runs quarterly and is triggered manually by a manager. |
| OS3 | Database or API data sources | Source data comes from Excel exports from existing systems. Migration to direct API integration is a separate initiative. |
| OS4 | Multi-format output (PDF, HTML) | PowerPoint is the required output format for executive presentations. |
| OS5 | Historical trend analysis across quarters | Each run produces a single-quarter deck. Cross-quarter trending is a separate analytical need. |
| OS6 | Automated email distribution | The manager reviews the deck before distributing; automated send is not desired. |
| OS7 | Internationalization / localization | This is an internal Seaboard Foods tool used in English only. |
| OS8 | Chart type redesign | Existing clustered column charts and KPI card layouts are established and approved. Visual redesign is out of scope. |

---

## Open Questions

| # | Question | Owner | Status |
|---|----------|-------|--------|
| OQ1 | Should the config file format be YAML, TOML, or JSON? YAML is assumed but should be confirmed during Plan. | Architect | Open |
| OQ2 | Should the summary slide aggregate all teams' hours, or only display ticket counts? The existing `build_summary_slide()` code accepts both — need to confirm desired behavior. | AID Manager | Open |
| OQ3 | Are there plans to add new teams beyond the current four (ETL, EDI, Power Platform, SharePoint) in the near term? This affects how extensible the config model needs to be. | AID Manager | Open |
