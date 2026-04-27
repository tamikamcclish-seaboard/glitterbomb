# Help me with ADO for P2P

Azure DevOps reporting tools for the **OMS Transformation** project. Each script queries ADO via the Azure CLI and produces Excel workbooks.

## Reports

| Script | Output | Description |
|--------|--------|-------------|
| `ado_release_report.py` | Release/deployment summary workbook | Stories grouped by release, by repo, and a PR timeline |
| `ado_sprint_report.py` | `ado_archive_report.xlsx` + `ado_recent_report.xlsx` | Sprint-based view — archive (>2 months) and recent/future sprints |
| `ado_story_report.py` | `ado_stories_archive.xlsx` + `ado_stories_recent.xlsx` | Story-centric view with tasks, PRs, branches, and release tracing |

## Quick Start

Double-click **`run-reports.bat`** to open an interactive menu:

1. Release / Deployment Summary
2. Sprint Report
3. Story-Centric Report
4. Run All
5. Exit

The menu loops after each report so you can run multiple without relaunching.

## Prerequisites

- Python 3.10+
- [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli) with the `azure-devops` extension
- `openpyxl` — `pip install openpyxl`
- Authenticated via `az login`
