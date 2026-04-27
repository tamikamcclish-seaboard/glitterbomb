from __future__ import annotations

import csv
import html
from pathlib import Path

from build_hours_report import WORKBOOK_PATH, WEEK_LABELS, actual_totals, htc_totals, load_workbook_rows

BASE_DIR = Path(r"C:\Users\TAMIKA.MCCLISH\source\repos\Week_4_AID")
RESOURCE_CSV = BASE_DIR / "hours-resource-breakdown.csv"
PROJECT_CSV = BASE_DIR / "hours-project-breakdown.csv"
OUTPUT_HTML = BASE_DIR / "hours-dashboard.html"

WEEK_DISPLAY = [label for _, label in WEEK_LABELS]


def parse_float(value: str) -> float:
    cleaned = value.strip().replace(",", "")
    if cleaned.endswith("%"):
        cleaned = cleaned[:-1]
    return float(cleaned or 0)


def load_csv(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def estimate_accuracy(actual: float, htc: float) -> float:
    if actual == 0 and htc == 0:
        return 100.0
    if actual <= 0 or htc <= 0:
        return 0.0
    return min(actual, htc) / max(actual, htc) * 100.0


def exact_weekly_totals() -> list[dict[str, float | str]]:
    workbook = load_workbook_rows(WORKBOOK_PATH)
    actual = actual_totals(workbook["Actuals_WeekA"])
    htc_week_a = htc_totals(
        workbook["HTC_WeekA"],
        {
            "3/16/2026": "3/16/26",
            "3/23/2026": "3/23/26",
            "3/30/2026": "3/30/26",
            "4/6/2026": "4/6/26",
        },
    )
    htc_week_b = htc_totals(
        workbook["HTC_WeekB"],
        {
            "3/23/2026": "3/23/26",
            "3/30/2026": "3/30/26",
            "4/6/2026": "4/6/26",
        },
    )
    combined_htc = {week_key: htc_week_a[week_key] + htc_week_b[week_key] for week_key, _ in WEEK_LABELS}
    return [
        {
            "week": label,
            "actual": actual[week_key],
            "htc": combined_htc[week_key],
            "accuracy": estimate_accuracy(actual[week_key], combined_htc[week_key]),
        }
        for week_key, label in WEEK_LABELS
    ]


def overall_summary(resource_rows: list[dict[str, str]], project_rows: list[dict[str, str]]) -> dict[str, float | int]:
    weekly = exact_weekly_totals()
    actual_total = sum(float(item["actual"]) for item in weekly)
    htc_total = sum(float(item["htc"]) for item in weekly)
    matched_resources = sum(1 for row in resource_rows if parse_float(row["Actual Total"]) > 0 and parse_float(row["HTC Total"]) > 0)
    matched_projects = sum(1 for row in project_rows if parse_float(row["Actual Total"]) > 0 and parse_float(row["HTC Total"]) > 0)
    return {
        "actual_total": actual_total,
        "htc_total": htc_total,
        "variance": actual_total - htc_total,
        "accuracy": estimate_accuracy(actual_total, htc_total),
        "matched_resources": matched_resources,
        "matched_projects": matched_projects,
    }


def top_variance(rows: list[dict[str, str]], label_key: str, count: int = 10) -> list[dict[str, float | str]]:
    ranked = []
    for row in rows:
        actual = parse_float(row["Actual Total"])
        htc = parse_float(row["HTC Total"])
        variance = actual - htc
        ranked.append(
            {
                "label": row[label_key],
                "actual": actual,
                "htc": htc,
                "variance": variance,
                "abs_variance": abs(variance),
                "accuracy": estimate_accuracy(actual, htc),
            }
        )
    ranked.sort(key=lambda item: item["abs_variance"], reverse=True)
    return ranked[:count]


def svg_weekly_bars(weeks: list[dict[str, float | str]]) -> str:
    width = 900
    height = 320
    left = 80
    bottom = 40
    top = 30
    max_value = max(max(float(item["actual"]), float(item["htc"])) for item in weeks) or 1.0
    plot_height = height - top - bottom
    bar_group_width = 170
    bar_width = 42
    gap = 20
    parts = [f'<svg viewBox="0 0 {width} {height}" class="chart">']
    parts.append(f'<line x1="{left}" y1="{top}" x2="{left}" y2="{height - bottom}" class="axis"/>')
    parts.append(f'<line x1="{left}" y1="{height - bottom}" x2="{width - 20}" y2="{height - bottom}" class="axis"/>')
    for index, item in enumerate(weeks):
        x = left + 35 + index * bar_group_width
        actual = float(item["actual"])
        htc = float(item["htc"])
        actual_h = 0 if max_value == 0 else actual / max_value * plot_height
        htc_h = 0 if max_value == 0 else htc / max_value * plot_height
        parts.append(f'<rect x="{x}" y="{height - bottom - actual_h}" width="{bar_width}" height="{actual_h}" class="bar actual"/>')
        parts.append(f'<rect x="{x + bar_width + gap}" y="{height - bottom - htc_h}" width="{bar_width}" height="{htc_h}" class="bar htc"/>')
        parts.append(f'<text x="{x + bar_width / 2}" y="{height - bottom + 18}" class="xlabel">A</text>')
        parts.append(f'<text x="{x + bar_width + gap + bar_width / 2}" y="{height - bottom + 18}" class="xlabel">H</text>')
        parts.append(f'<text x="{x + 45}" y="{height - 6}" class="week-label">{html.escape(str(item["week"]))}</text>')
        parts.append(f'<text x="{x + 10}" y="{height - bottom - actual_h - 8}" class="value-label">{actual:.0f}</text>')
        parts.append(f'<text x="{x + bar_width + gap + 10}" y="{height - bottom - htc_h - 8}" class="value-label">{htc:.0f}</text>')
    parts.append('</svg>')
    return ''.join(parts)


def svg_accuracy_line(weeks: list[dict[str, float | str]]) -> str:
    width = 900
    height = 280
    left = 80
    bottom = 40
    top = 20
    plot_height = height - top - bottom
    plot_width = width - left - 30
    points = []
    for index, item in enumerate(weeks):
        x = left + (plot_width / max(1, len(weeks) - 1)) * index
        accuracy = float(item["accuracy"])
        y = top + plot_height - (accuracy / 100.0) * plot_height
        points.append((x, y, accuracy, str(item["week"])))
    polyline = ' '.join(f'{x},{y}' for x, y, _, _ in points)
    parts = [f'<svg viewBox="0 0 {width} {height}" class="chart">']
    parts.append(f'<line x1="{left}" y1="{top}" x2="{left}" y2="{height - bottom}" class="axis"/>')
    parts.append(f'<line x1="{left}" y1="{height - bottom}" x2="{width - 20}" y2="{height - bottom}" class="axis"/>')
    for tick in range(0, 101, 20):
        y = top + plot_height - (tick / 100.0) * plot_height
        parts.append(f'<line x1="{left}" y1="{y}" x2="{width - 20}" y2="{y}" class="grid"/>')
        parts.append(f'<text x="{left - 14}" y="{y + 4}" class="tick">{tick}%</text>')
    parts.append(f'<polyline fill="none" points="{polyline}" class="line"/>')
    for x, y, accuracy, week in points:
        parts.append(f'<circle cx="{x}" cy="{y}" r="5" class="point"/>')
        parts.append(f'<text x="{x}" y="{height - 8}" class="week-label">{html.escape(week)}</text>')
        parts.append(f'<text x="{x + 8}" y="{y - 8}" class="value-label">{accuracy:.1f}%</text>')
    parts.append('</svg>')
    return ''.join(parts)


def svg_variance_bars(items: list[dict[str, float | str]], title: str) -> str:
    width = 960
    row_height = 34
    top = 28
    left = 280
    height = top + row_height * len(items) + 24
    max_abs = max(float(item["abs_variance"]) for item in items) or 1.0
    center = left + 290
    parts = [f'<svg viewBox="0 0 {width} {height}" class="chart">']
    parts.append(f'<text x="24" y="20" class="chart-title">{html.escape(title)}</text>')
    parts.append(f'<line x1="{center}" y1="{top}" x2="{center}" y2="{height - 20}" class="axis"/>')
    for idx, item in enumerate(items):
        y = top + idx * row_height
        variance = float(item["variance"])
        bar = abs(variance) / max_abs * 250
        x = center if variance >= 0 else center - bar
        klass = 'variance-positive' if variance >= 0 else 'variance-negative'
        parts.append(f'<text x="20" y="{y + 20}" class="row-label">{html.escape(str(item["label"]))}</text>')
        parts.append(f'<rect x="{x}" y="{y + 6}" width="{bar}" height="14" class="{klass}"/>')
        parts.append(f'<text x="{center + 265}" y="{y + 20}" class="value-label">{variance:.1f}h | {float(item["accuracy"]):.1f}% accurate</text>')
    parts.append('</svg>')
    return ''.join(parts)


def build_summary_cards(summary: dict[str, float | int]) -> str:
    return f"""
    <section class=\"cards\">
      <div class=\"card\">
        <div class=\"card-label\">Total Actual Hours</div>
        <div class=\"card-value\">{float(summary['actual_total']):,.2f}</div>
      </div>
      <div class=\"card\">
        <div class=\"card-label\">Total HTC Hours</div>
        <div class=\"card-value\">{float(summary['htc_total']):,.2f}</div>
      </div>
      <div class=\"card\">
        <div class=\"card-label\">Overall Variance</div>
        <div class=\"card-value\">{float(summary['variance']):,.2f}</div>
      </div>
      <div class=\"card\">
        <div class=\"card-label\">Overall Accuracy Score</div>
        <div class=\"card-value\">{float(summary['accuracy']):.1f}%</div>
        <div class=\"card-note\">Closeness of total actual vs total HTC</div>
      </div>
      <div class=\"card\">
        <div class=\"card-label\">Matched Resources</div>
        <div class=\"card-value\">{int(summary['matched_resources'])}</div>
      </div>
      <div class=\"card\">
        <div class=\"card-label\">Matched Projects</div>
        <div class=\"card-value\">{int(summary['matched_projects'])}</div>
      </div>
    </section>
    """


def build_dashboard() -> str:
    resource_rows = load_csv(RESOURCE_CSV)
    project_rows = load_csv(PROJECT_CSV)
    weekly = exact_weekly_totals()
    summary = overall_summary(resource_rows, project_rows)
    top_resource = top_variance(resource_rows, "Resource")
    top_project = top_variance(project_rows, "Project")
    return f"""<!DOCTYPE html>
<html lang=\"en\">
<head>
  <meta charset=\"utf-8\">
  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">
  <title>Hours vs HTC Dashboard</title>
  <style>
    :root {{
      --bg: #f7f4ed;
      --panel: #fffdf8;
      --ink: #182126;
      --muted: #58646d;
      --actual: #1c7c54;
      --htc: #d98f2b;
      --neg: #c4493d;
      --pos: #2f7d32;
      --grid: #d8d0c2;
      --line: #145da0;
      --border: #d7cfc1;
    }}
    * {{ box-sizing: border-box; }}
    body {{ margin: 0; font-family: Georgia, 'Times New Roman', serif; background: radial-gradient(circle at top left, #fff9ef 0, var(--bg) 40%, #efe8da 100%); color: var(--ink); }}
    main {{ max-width: 1280px; margin: 0 auto; padding: 32px 24px 56px; }}
    h1, h2 {{ margin: 0 0 12px; line-height: 1.1; }}
    p {{ color: var(--muted); max-width: 900px; }}
    .hero {{ background: linear-gradient(135deg, rgba(255,255,255,0.92), rgba(244,236,219,0.94)); border: 1px solid var(--border); border-radius: 24px; padding: 28px; box-shadow: 0 18px 40px rgba(71, 53, 27, 0.08); }}
    .cards {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin: 24px 0 28px; }}
    .card {{ background: var(--panel); border: 1px solid var(--border); border-radius: 18px; padding: 16px; box-shadow: 0 10px 24px rgba(71, 53, 27, 0.05); }}
    .card-label {{ font-size: 0.9rem; color: var(--muted); margin-bottom: 6px; }}
    .card-value {{ font-size: 1.8rem; font-weight: 700; }}
    .card-note {{ font-size: 0.85rem; color: var(--muted); margin-top: 6px; }}
    .panel {{ margin-top: 22px; background: rgba(255,253,248,0.92); border: 1px solid var(--border); border-radius: 24px; padding: 22px; box-shadow: 0 12px 30px rgba(71, 53, 27, 0.06); overflow-x: auto; }}
    .chart {{ width: 100%; height: auto; display: block; }}
    .axis {{ stroke: #867868; stroke-width: 1.5; }}
    .grid {{ stroke: var(--grid); stroke-width: 1; stroke-dasharray: 4 5; }}
    .bar.actual {{ fill: var(--actual); }}
    .bar.htc {{ fill: var(--htc); }}
    .line {{ stroke: var(--line); stroke-width: 3; }}
    .point {{ fill: var(--line); }}
    .variance-positive {{ fill: var(--pos); }}
    .variance-negative {{ fill: var(--neg); }}
    .xlabel, .tick, .week-label, .value-label, .row-label, .chart-title {{ font-family: Arial, sans-serif; fill: var(--ink); }}
    .xlabel, .tick, .value-label {{ font-size: 12px; }}
    .week-label {{ font-size: 11px; text-anchor: middle; }}
    .row-label {{ font-size: 12px; }}
    .chart-title {{ font-size: 15px; font-weight: 700; }}
    .legend {{ display: flex; gap: 18px; margin-top: 10px; font-family: Arial, sans-serif; color: var(--muted); font-size: 0.92rem; }}
    .swatch {{ display: inline-block; width: 12px; height: 12px; border-radius: 2px; margin-right: 6px; }}
    .footer-note {{ margin-top: 16px; font-size: 0.92rem; color: var(--muted); }}
  </style>
</head>
<body>
  <main>
    <section class=\"hero\">
      <h1>Actual Hours vs HTC Estimates</h1>
      <p>This dashboard compares actual logged hours with HTC estimates across the four-week span starting March 16, 2026. The accuracy score is a closeness measure: 100% means actual and HTC are equal, 50% means one is double the other, and 0% means one side is zero while the other is not.</p>
      {build_summary_cards(summary)}
    </section>

    <section class=\"panel\">
      <h2>Weekly Actual vs HTC</h2>
      <p>The bars use the exact weekly totals from the workbook comparison logic, so they match the weekly report you already reviewed.</p>
      {svg_weekly_bars(weekly)}
      <div class=\"legend\">
        <span><span class=\"swatch\" style=\"background: var(--actual);\"></span>Actual</span>
        <span><span class=\"swatch\" style=\"background: var(--htc);\"></span>HTC</span>
      </div>
    </section>

    <section class=\"panel\">
      <h2>Weekly Accuracy Score</h2>
      <p>This line graph shows estimate accuracy by week using the same bounded closeness score, so higher is better and 100% is a perfect estimate.</p>
      {svg_accuracy_line(weekly)}
    </section>

    <section class=\"panel\">
      <h2>Largest Resource Variances</h2>
      <p>The bars rank the resources with the largest gaps between actual and estimated hours. Green means actuals were above estimate; red means actuals were below estimate.</p>
      {svg_variance_bars(top_resource, 'Top 10 Resource Variances')}
    </section>

    <section class=\"panel\">
      <h2>Largest Project Variances</h2>
      <p>This chart highlights the projects where HTC estimates were furthest from actual logged time.</p>
      {svg_variance_bars(top_project, 'Top 10 Project Variances')}
      <div class=\"footer-note\">Note: some resources and projects exist only in actuals or only in HTC. Those mismatches reduce interpretability and should be normalized if you want a stricter accuracy readout.</div>
    </section>
  </main>
</body>
</html>
"""


def main() -> int:
    OUTPUT_HTML.write_text(build_dashboard(), encoding="utf-8")
    print(OUTPUT_HTML)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
