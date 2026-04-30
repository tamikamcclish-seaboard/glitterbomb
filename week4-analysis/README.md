# Week 4 AID — Capacity Alignment Analysis

## Business Purpose

This project answers one practical question for the AID team:

> **Are we delivering at the pace we planned?**

It compares four completed weeks of actual hours logged in Clarity against the HTC capacity estimate that existed *before each week started*. The result is an honest, week-by-week view of execution variance — not a comparison to a plan that was updated after the fact.

---

## Intended Audience

- **AID PM / Analyst** — primary owner, runs the refresh, interprets results
- **Team leads** — review project and resource drill-down views to spot workload imbalance
- **Leadership** — high-level story and trend charts showing pace vs. plan

---

## Questions This Analysis Answers

| Question | Where to look |
|---|---|
| How many hours did we actually work each of the past 4 weeks? | `hours-dashboard.html` → Weekly Summary table |
| How does that compare to what we planned? | `hours-dashboard.html` → Variance column and bridge chart |
| Which projects are running over or under estimate? | `project-variance-dashboard.html` |
| Which resources have the largest gaps? | `resource-variance-dashboard.html` |
| Are we catching up or falling further behind over time? | `hours-dashboard.html` → Cumulative Trajectory section |
| What HTC file was used as the estimate for each week? | `hours-vs-htc-report.md` → Source column |

---

## Data Sources

Authoritative source files live on SharePoint:

> `https://seaboardcorp.sharepoint.com/sites/FoodsITPMO/PMO Documents/Weekly PMO Reports`

The scripts do not connect to SharePoint directly. They read from a local synced or downloaded copy of that folder. Point `PMO_REPORTS_DIR` at your local copy before running.

### Actuals workbook
- Naming: `4 Week Actuals thru YYYYMMDD.xlsx`
- The `thru` date is the Sunday that ends the most recent completed week.
- Each workbook covers four prior Monday–Sunday weeks.

### HTC workbook
- Naming: `PMO 12-Week Resource HTC YYYYMMDD.xlsm` (`.xlsx` also accepted)
- The file date is the date the report was generated.
- Each workbook forecasts the next 12 weeks from that generation date.

---

## How the Analysis Works

```
PMO_REPORTS_DIR/
├── 4 Week Actuals thru 20260414.xlsx   ← actuals source
├── PMO 12-Week Resource HTC 20260310.xlsm
├── PMO 12-Week Resource HTC 20260320.xlsm
├── PMO 12-Week Resource HTC 20260327.xlsm
└── PMO 12-Week Resource HTC 20260403.xlsm
         ↓
    pmo_reporting.py  (shared data layer)
         ↓
    For each actual week, find the latest HTC file
    dated BEFORE that week started that still
    forecasts that week → use as the estimate.
         ↓
    Build weekly, resource, and project comparisons.
         ↓
    Generate HTML dashboards, markdown reports, CSVs.
```

### Historical HTC matching rule

For each actual week (e.g., week of March 16):

1. Collect every HTC file dated before that Monday (March 16).
2. Keep only HTC files that include a forecast column for that week.
3. Pick the **latest** of those files.
4. Pull estimated hours for that week only from that file.

This ensures estimates represent what the team actually committed to, not a plan that was revised after the work happened.

Example mapping from the most recent run:

| Actual week | HTC file used |
|---|---|
| March 16 | PMO 12-Week Resource HTC 20260310.xlsm |
| March 23 | PMO 12-Week Resource HTC 20260320.xlsm |
| March 30 | PMO 12-Week Resource HTC 20260327.xlsm |
| April 6 | PMO 12-Week Resource HTC 20260403.xlsm |

---

## Outputs

| File | Description |
|---|---|
| `hours-dashboard.html` | Main view: weekly totals, variance, cumulative trajectory, story section. Links to drill-downs. |
| `project-variance-dashboard.html` | Select a project, see actual vs. historical HTC estimate per week. |
| `resource-variance-dashboard.html` | Select a resource, see actual vs. historical HTC estimate per week. |
| `hours-vs-htc-report.md` | Markdown weekly summary with HTC source file per week. |
| `hours-vs-htc-breakdown.md` | Markdown resource and project rollup table. |
| `hours-resource-breakdown.csv` | Resource totals: Actual_Hours, Estimated_Hours, Variance per week. |
| `hours-project-breakdown.csv` | Project totals: Actual_Hours, Estimated_Hours, Variance per week. |

---

## Configuration

| Variable | Required | Description |
|---|---|---|
| `PMO_REPORTS_DIR` | Yes | Local path to the synced Weekly PMO Reports folder |
| `PMO_ACTUALS_THRU_DATE` | No | Override which actuals file to use (format: `YYYYMMDD`). Defaults to newest. |

---

## Key Assumptions

- Work weeks run **Monday through Sunday**.
- The actuals workbook stores three levels of hierarchy per row: resource total, project subtotal, and task detail. The scripts deduplicate by reading **resource-total rows only** for weekly totals and project-subtotal rows for project views. If you sum all rows in the workbook directly, you will see approximately 3× the correct total — this is expected.
- At least one HTC workbook exists that was generated before each completed actual week.
- PMO files follow the naming conventions above. The scripts match by filename pattern, not by content inspection.

---

## Limitations

- The scripts require local file access. They do not authenticate to SharePoint.
- If PMO changes workbook layout (sheet names, column order, hierarchy structure), the parsers in `pmo_reporting.py` and `extract_hours_report.py` will need updates.
- If no historical HTC file covers a given actual week, the run fails loudly rather than silently substituting a wrong estimate.
- The analysis covers exactly the weeks present in the selected actuals workbook. It does not backfill gaps or extrapolate.

---

## Handoff Notes

### What to review first

Start here, in this order:

1. **`pmo_reporting.py`** — this is the entire data layer. Everything else is output formatting. If something is wrong with the numbers, the bug is here.
2. **`extract_hours_report.py`** — the low-level workbook parser. If a file fails to parse, this is where to look.
3. **`generate_hours_dashboard_exact.py`** — regenerates all three HTML dashboards in one pass. The other generator scripts are still present but largely superseded.
4. Run the refresh once against the real PMO folder and confirm the output matches expectations before making any changes.

### What is assumed vs. documented

**Assumed (not written down anywhere until now):**
- The PMO workbook row hierarchy (resource total → project subtotal → task detail) is the deduplication mechanism. It was discovered empirically, not from PMO documentation.
- The HTC "allocation rows only" rule (rows where both Resource and Project are non-empty) was derived by inspection after finding a double-count bug. PMO does not publish a schema.
- The correct SharePoint sync path on this machine. Another user will have a different OneDrive path.

**Documented:**
- File naming conventions — in `README.md` and `pmo_reporting.py` (the regex constants).
- Historical HTC matching logic — in `README.md` and in `_resolve_historical_matches()`.
- The 3× visible-total phenomenon — in `README.md`, `QUICK_START.md`, and `WHAT_COULD_GO_WRONG.md`.
- Common failure modes — in `WHAT_COULD_GO_WRONG.md`.

### What was intentionally not automated or productionized

This was built as a weekly analyst tool, not a production pipeline. These gaps are intentional:

- **No SharePoint API integration.** Files must be synced locally first. Connecting directly to SharePoint would require service principal credentials, app registration, and Graph API calls — more complexity than the value justified for a single-analyst workflow.
- **No scheduled execution.** The refresh is a manual, deliberate step. Automating it would require a host (Azure, Task Scheduler, etc.) with access to both the OneDrive sync path and Python.
- **No persistent data store.** Output is regenerated fresh each run. There is no history beyond what the current actuals workbook covers.
- **No alerting or notifications.** There is no mechanism to flag variance thresholds automatically or push results to Teams/email.
- **No test suite.** The logic was validated against real PMO files, not automated tests. Edge cases like missing weeks or malformed files rely on the fail-loud error handling rather than test coverage.

### What enterprise-readiness would require

To hand this off to a team or run it as a recurring production process, the following would need to be addressed:

| Gap | What it takes |
|---|---|
| **Scheduled refresh** | A host with Python and access to the PMO folder (Azure Function, Logic App, or a scheduled task on a shared machine). |
| **SharePoint connectivity** | Microsoft Graph API integration with an Entra ID app registration and appropriate delegated or application permissions to the PMO document library. |
| **Persistent history** | A database or structured storage (e.g., Fabric Lakehouse, SQL) to accumulate weekly snapshots rather than regenerating from scratch each time. |
| **Workbook schema resilience** | Column detection is pattern-matched by name. A schema registry or defensive parsing with version detection would handle PMO layout changes without code edits. |
| **Automated validation** | A validation layer that checks plausibility of totals before writing outputs, rather than relying on the analyst to catch anomalies manually. |
| **Test coverage** | Unit tests for `_resolve_historical_matches()`, `_aggregate_actuals()`, and `_aggregate_htc_file()` using synthetic workbooks. |
| **Multi-analyst access** | Currently tied to one user's OneDrive path. Productionizing would require a shared network location or direct API access with no local-sync dependency. |

None of these are blockers for the current weekly analyst use case. They become relevant if the audience grows, the cadence becomes automated, or the data feeds into other systems.