# Actual Hours vs Historical HTC Estimates

Reporting period: March 16, 2026 through April 12, 2026

Source folder: Synthetic validation run using PMO_REPORTS_DIR
Actuals workbook: 4 Week Actuals thru 20260412.xlsx
Actuals thru date: 2026-04-12

| Week | Actual_Hours | Estimated_Hours (Historical HTC) | Variance | Variance % | Historical HTC Source |
|---|---:|---:|---:|---:|
| March 16-22, 2026 | 2591.75 | 9131.10 | -6539.35 | -71.62% | PMO 12-Week Resource HTC 20260309.xlsm |
| March 23-29, 2026 | 2660.25 | 11200.70 | -8540.45 | -76.25% | PMO 12-Week Resource HTC 20260316.xlsm |
| March 30-April 5, 2026 | 2567.25 | 10044.06 | -7476.81 | -74.44% | PMO 12-Week Resource HTC 20260323.xlsm |
| April 6-12, 2026 | 2237.50 | 8708.91 | -6471.41 | -74.31% | PMO 12-Week Resource HTC 20260330.xlsm |
| Total | 10056.75 | 39084.78 | -29028.03 | -74.27% |  |

Method notes:
- Actual hours are summed from resource-level total rows in the selected actuals workbook to avoid double-counting project and task rollups.
- Each actual week is matched to the latest HTC report dated before that Monday and still forecasting the same week.
- Estimated hours are pulled week-by-week from those historical HTC workbooks, not from the current HTC report.
- Work weeks are normalized to Monday through Sunday.
