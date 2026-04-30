# What Could Go Wrong

This document describes realistic failure modes and data quality risks for the Week 4 AID Capacity Analysis. For each risk, it notes how the problem surfaces, what to check, and how to avoid it.

---

## 1. The actuals workbook hasn't synced yet

**Risk:** You run the refresh on Monday morning before OneDrive has pulled down this week's actuals file from SharePoint.

**How it surfaces:** The script uses last week's actuals instead of the new one, or fails with `DataDiscoveryError: no actuals file found` if no actuals file exists at all.

**Check:** Look at the `thru` date in the filename the script selects and confirm it matches the most recent Sunday. The script prints this at startup.

**Mitigation:** Run the refresh after confirming the new file appears in File Explorer, or force-sync OneDrive before running.

---

## 2. No historical HTC covers a given actual week

**Risk:** PMO generates the HTC report on Monday or Tuesday of the target week, not in the prior week. Because the script only accepts HTC files dated *before* the week started, it finds nothing.

**How it surfaces:** The run fails loudly: `DataDiscoveryError: no historical HTC file covers week YYYY-MM-DD`. It does not silently substitute a newer estimate.

**Check:** List the HTC files in the PMO folder and compare their dates to the actual week start dates. If the earliest HTC file is dated after the first actual Monday, there is a gap.

**Mitigation:** Ask PMO whether an older HTC file from the prior week exists. If not, document the gap explicitly rather than using a post-week estimate.

---

## 3. PMO renames or restructures the workbooks

**Risk:** PMO changes the file naming convention, adds a date prefix, or renames the sheet inside the workbook. The scripts match files by exact pattern and columns by exact header name.

**How it surfaces:**
- Wrong naming: `DataDiscoveryError` because no files match the pattern.
- Wrong sheet/column: `KeyError` or an empty dataset with no error.

**Check:**
- Open the file manually and compare the filename to `ACTUALS_PATTERN` and `HTC_PATTERN` in `pmo_reporting.py`.
- Confirm the sheet is named `Data` (actuals) or contains `Allocation` (HTC) and that columns `Resource`, `Project`, `Task` are present.

**Mitigation:** Patterns are defined in two constants at the top of `pmo_reporting.py`. Updating them is a one-line change.

---

## 4. The actuals workbook row hierarchy changes

**Risk:** PMO changes the three-level row structure (resource total / project subtotal / task detail). The deduplication logic relies on detecting which level each row is by checking which of Resource, Project, and Task are populated.

**How it surfaces:** Totals are wildly off — either 3× too high (all rows are now the same level) or near-zero (deduplication is too aggressive).

**Check:** Open the actuals workbook. Scroll to the first few data rows and confirm:
- Some rows have only `Resource` filled in (resource total).
- Below those, rows have `Resource` + `Project` (project subtotal).
- Below those, rows have all three columns filled (task detail).

If the structure differs, the row-classification logic in `_aggregate_actuals()` in `pmo_reporting.py` needs updating.

**Simple validation:** Total actual hours for a four-week window for a ~10-person team should be in the range of 1,000–5,000 hours. Numbers outside that range warrant a hierarchy check.

---

## 5. An HTC file is double-counted

**Risk:** An HTC workbook contains both resource-only rows (capacity totals) and resource+project rows (allocation rows). If the aggregator counts both, hours are doubled.

**How it surfaces:** Estimated hours are roughly 2× actuals across every week consistently.

**Check:** The `_aggregate_htc_file()` function in `pmo_reporting.py` counts only rows where **both** Resource and Project are non-empty. Confirm this condition is still in place.

**Mitigation:** This bug was found and fixed during Week 4 development. The fix is the `and project` condition in the row filter. Do not remove it.

---

## 6. Wrong HTC file selected for a week

**Risk:** The date-matching logic selects an HTC file that was generated after the actual week started, making the estimate a post-hoc revision rather than a genuine forecast.

**How it surfaces:** The report looks fine, but variances are suspiciously small — estimates appear to have been "revised toward actuals."

**Check:** `hours-vs-htc-report.md` lists the HTC source file for each week. Confirm the HTC file date is **before** the Monday of the actual week it was matched to.

**Mitigation:** The matching rule in `_resolve_historical_matches()` enforces `htc_file.report_date < week_start`. This is an intentional hard constraint, not a soft preference.

---

## 7. `PMO_REPORTS_DIR` set in one terminal, scripts run in another

**Risk:** Environment variables are session-scoped in PowerShell. If you set `PMO_REPORTS_DIR` in Terminal A and run the script in Terminal B, the variable is not visible.

**How it surfaces:** `DataDiscoveryError: PMO_REPORTS_DIR is not set` even though you set it moments ago.

**Check:** Run `$env:PMO_REPORTS_DIR` in the terminal where you are executing the scripts and confirm it prints the expected path.

**Mitigation:** Set the variable and run the scripts in the same terminal window. Alternatively, add the variable to your PowerShell profile for persistence.

---

## 8. SharePoint folder contains files from a different team or time period

**Risk:** The PMO folder accumulates files over time, including old actuals and HTC files from prior quarters. If naming conventions overlap, the scripts might pick up files not intended for this analysis.

**How it surfaces:** Unexpected week dates appear in the output, or actuals from months ago are used instead of the current window.

**Check:** Confirm that all `4 Week Actuals thru *.xlsx` files in the folder follow the current naming convention and that the newest one is the one being used.

**Mitigation:** The `PMO_ACTUALS_THRU_DATE` override lets you pin a specific file explicitly if auto-selection picks the wrong one.

---

## Quick validation checklist

Run through these after every refresh before sharing results:

- [ ] The actuals file `thru` date matches the most recent completed Sunday.
- [ ] Each of the four weeks shows a **different** HTC source file in `hours-vs-htc-report.md`.
- [ ] All four HTC source file dates are **before** their corresponding actual week start.
- [ ] Total actual hours are in a plausible range (thousands, not dozens or tens of thousands).
- [ ] Variance values do not show ±100% swings on every week simultaneously.
- [ ] All three HTML dashboards open in a browser without showing blank charts.
