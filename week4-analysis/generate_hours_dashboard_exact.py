from __future__ import annotations

import csv
import html
from pathlib import Path

from build_hours_report import get_dataset
from pmo_reporting import estimate_accuracy


BASE_DIR = Path(__file__).parent
RESOURCE_CSV = BASE_DIR / "hours-resource-breakdown.csv"
PROJECT_CSV = BASE_DIR / "hours-project-breakdown.csv"
OUTPUT_HTML = BASE_DIR / "hours-dashboard.html"
ESTIMATED_TOTAL_FIELD = "Estimated Total (Historical HTC)"


def parse_float(value: str) -> float:
    cleaned = value.strip().replace(",", "")
    if cleaned.endswith("%"):
        cleaned = cleaned[:-1]
    return float(cleaned or 0)


def load_csv(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def exact_weekly_totals() -> list[dict[str, float | str]]:
    dataset = get_dataset()
    return [
        {
            "week": label,
            "actual": dataset.actual_by_week[week_key],
            "htc": dataset.estimated_by_week[week_key],
            "accuracy": estimate_accuracy(dataset.actual_by_week[week_key], dataset.estimated_by_week[week_key]),
        }
        for week_key, label in dataset.week_labels
    ]


def overall_summary(resource_rows: list[dict[str, str]], project_rows: list[dict[str, str]]) -> dict[str, float | int]:
    weekly = exact_weekly_totals()
    actual_total = sum(float(item["actual"]) for item in weekly)
    htc_total = sum(float(item["htc"]) for item in weekly)
    matched_resources = sum(
        1 for row in resource_rows if parse_float(row["Actual Total"]) > 0 and parse_float(row[ESTIMATED_TOTAL_FIELD]) > 0
    )
    matched_projects = sum(
        1 for row in project_rows if parse_float(row["Actual Total"]) > 0 and parse_float(row[ESTIMATED_TOTAL_FIELD]) > 0
    )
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
        htc = parse_float(row[ESTIMATED_TOTAL_FIELD])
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
    parts.append("</svg>")
    return "".join(parts)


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
    polyline = " ".join(f"{x},{y}" for x, y, _, _ in points)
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
    parts.append("</svg>")
    return "".join(parts)


def svg_cumulative_lines(weeks: list[dict[str, float | str]]) -> str:
    width = 900
    height = 300
    left = 80
    bottom = 40
    top = 24
    plot_height = height - top - bottom
    plot_width = width - left - 30
    cumulative_actual = 0.0
    cumulative_htc = 0.0
    points: list[tuple[float, float, float, float, str]] = []

    for index, item in enumerate(weeks):
        cumulative_actual += float(item["actual"])
        cumulative_htc += float(item["htc"])
        x = left + (plot_width / max(1, len(weeks) - 1)) * index
        points.append((x, cumulative_actual, cumulative_htc, float(item["accuracy"]), str(item["week"])))

    max_value = max(
        [max(actual_total, htc_total) for _, actual_total, htc_total, _, _ in points],
        default=1.0,
    ) or 1.0

    actual_polyline = " ".join(
        f"{x},{top + plot_height - (actual_total / max_value) * plot_height}"
        for x, actual_total, _, _, _ in points
    )
    htc_polyline = " ".join(
        f"{x},{top + plot_height - (htc_total / max_value) * plot_height}"
        for x, _, htc_total, _, _ in points
    )

    parts = [f'<svg viewBox="0 0 {width} {height}" class="chart">']
    parts.append(f'<line x1="{left}" y1="{top}" x2="{left}" y2="{height - bottom}" class="axis"/>')
    parts.append(f'<line x1="{left}" y1="{height - bottom}" x2="{width - 20}" y2="{height - bottom}" class="axis"/>')
    for tick in range(0, 5):
        tick_value = max_value * tick / 4
        y = top + plot_height - (tick / 4) * plot_height
        parts.append(f'<line x1="{left}" y1="{y}" x2="{width - 20}" y2="{y}" class="grid"/>')
        parts.append(f'<text x="{left - 14}" y="{y + 4}" class="tick">{tick_value:,.0f}</text>')
    parts.append(f'<polyline fill="none" points="{actual_polyline}" class="line actual-line"/>')
    parts.append(f'<polyline fill="none" points="{htc_polyline}" class="line htc-line"/>')
    for x, actual_total, htc_total, _, week in points:
        actual_y = top + plot_height - (actual_total / max_value) * plot_height
        htc_y = top + plot_height - (htc_total / max_value) * plot_height
        parts.append(f'<circle cx="{x}" cy="{actual_y}" r="4.5" class="point actual-point"/>')
        parts.append(f'<circle cx="{x}" cy="{htc_y}" r="4.5" class="point htc-point"/>')
        parts.append(f'<text x="{x}" y="{height - 8}" class="week-label">{html.escape(week)}</text>')
    parts.append("</svg>")
    return "".join(parts)


def svg_weekly_variance_bridge(weeks: list[dict[str, float | str]]) -> str:
    width = 900
    height = 300
    left = 90
    right = 40
    top = 26
    bottom = 44
    center_y = (height - bottom + top) / 2
    max_abs = max((abs(float(item["actual"]) - float(item["htc"])) for item in weeks), default=1.0) or 1.0
    plot_height = (height - top - bottom) / 2 - 16
    step = (width - left - right) / max(1, len(weeks))
    parts = [f'<svg viewBox="0 0 {width} {height}" class="chart">']
    parts.append(f'<line x1="{left}" y1="{top}" x2="{left}" y2="{height - bottom}" class="axis"/>')
    parts.append(f'<line x1="{left}" y1="{center_y}" x2="{width - right}" y2="{center_y}" class="axis"/>')
    parts.append(f'<text x="{left - 14}" y="{top + 4}" class="tick">+{max_abs:,.0f}</text>')
    parts.append(f'<text x="{left - 10}" y="{center_y + 4}" class="tick">0</text>')
    parts.append(f'<text x="{left - 14}" y="{height - bottom + 4}" class="tick">-{max_abs:,.0f}</text>')
    for index, item in enumerate(weeks):
        variance = float(item["actual"]) - float(item["htc"])
        bar_height = abs(variance) / max_abs * plot_height
        x = left + index * step + 28
        y = center_y - bar_height if variance >= 0 else center_y
        css_class = "variance-positive" if variance >= 0 else "variance-negative"
        parts.append(f'<rect x="{x}" y="{y}" width="{step - 56}" height="{bar_height}" class="{css_class}"/>')
        label_y = y - 8 if variance >= 0 else y + bar_height + 16
        parts.append(f'<text x="{x + (step - 56) / 2}" y="{label_y}" class="value-label">{variance:,.0f}</text>')
        parts.append(f'<text x="{x + (step - 56) / 2}" y="{height - 8}" class="week-label">{html.escape(str(item["week"]))}</text>')
    parts.append("</svg>")
    return "".join(parts)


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
        klass = "variance-positive" if variance >= 0 else "variance-negative"
        parts.append(f'<text x="20" y="{y + 20}" class="row-label">{html.escape(str(item["label"]))}</text>')
        parts.append(f'<rect x="{x}" y="{y + 6}" width="{bar}" height="14" class="{klass}"/>')
        parts.append(f'<text x="{center + 265}" y="{y + 20}" class="value-label">{variance:.1f}h | {float(item["accuracy"]):.1f}% accurate</text>')
    parts.append("</svg>")
    return "".join(parts)


def build_leadership_story(
    summary: dict[str, float | int],
    weeks: list[dict[str, float | str]],
    top_resource: list[dict[str, float | str]],
    top_project: list[dict[str, float | str]],
) -> tuple[str, str]:
    largest_gap_week = max(weeks, key=lambda item: abs(float(item["actual"]) - float(item["htc"])))
    closest_week = max(weeks, key=lambda item: float(item["accuracy"]))
    lead_resource = top_resource[0] if top_resource else {"label": "None", "variance": 0.0}
    lead_project = top_project[0] if top_project else {"label": "None", "variance": 0.0}
    variance = float(summary["variance"])
    direction = "below" if variance < 0 else "above"
    direction_label = "under plan" if variance < 0 else "over plan"

    story_cards = f"""
    <section class=\"story-grid\">
      <article class=\"story-card\">
        <div class=\"story-label\">Largest Weekly Gap</div>
        <div class=\"story-value\">{html.escape(str(largest_gap_week['week']))}</div>
        <div class=\"story-detail\">{float(largest_gap_week['actual']) - float(largest_gap_week['htc']):,.0f} hours vs estimate</div>
      </article>
      <article class=\"story-card\">
        <div class=\"story-label\">Best Estimate Week</div>
        <div class=\"story-value\">{html.escape(str(closest_week['week']))}</div>
        <div class=\"story-detail\">{float(closest_week['accuracy']):.1f}% accuracy</div>
      </article>
      <article class=\"story-card\">
        <div class=\"story-label\">Largest Resource Driver</div>
        <div class=\"story-value\">{html.escape(str(lead_resource['label']))}</div>
        <div class=\"story-detail\">{float(lead_resource['variance']):,.0f} hours variance</div>
      </article>
      <article class=\"story-card\">
        <div class=\"story-label\">Largest Project Driver</div>
        <div class=\"story-value\">{html.escape(str(lead_project['label']))}</div>
        <div class=\"story-detail\">{float(lead_project['variance']):,.0f} hours variance</div>
      </article>
    </section>
    """

    story_text = (
        f"Leadership readout: across the four completed weeks, actual labor landed {abs(variance):,.0f} hours "
        f"{direction} the historical HTC baseline, which indicates the portfolio is running {direction_label} against the last published estimate for each week. "
        f"The biggest single-week miss occurred in {largest_gap_week['week']}, while {closest_week['week']} was the closest estimate-to-actual match. "
        f"The largest variance drivers in the current view are {lead_project['label']} at the project level and {lead_resource['label']} at the resource level."
    )
    return story_cards, story_text


def build_summary_cards(summary: dict[str, float | int]) -> str:
    return f"""
    <section class=\"cards\">
      <div class=\"card\">
        <div class=\"card-label\">Total Actual Hours</div>
        <div class=\"card-value\">{float(summary['actual_total']):,.2f}</div>
      </div>
      <div class=\"card\">
        <div class=\"card-label\">Total Historical HTC Hours</div>
        <div class=\"card-value\">{float(summary['htc_total']):,.2f}</div>
      </div>
      <div class=\"card\">
        <div class=\"card-label\">Overall Variance</div>
        <div class=\"card-value\">{float(summary['variance']):,.2f}</div>
      </div>
      <div class=\"card\">
        <div class=\"card-label\">Overall Accuracy Score</div>
        <div class=\"card-value\">{float(summary['accuracy']):.1f}%</div>
        <div class=\"card-note\">Closeness of total actual vs historical estimate</div>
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
    story_cards, story_text = build_leadership_story(summary, weekly, top_resource, top_project)
    return f"""<!DOCTYPE html>
<html lang=\"en\">
<head>
  <meta charset=\"utf-8\">
  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">
  <title>Hours vs Historical HTC Dashboard</title>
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
    .actual-line {{ stroke: var(--actual); }}
    .htc-line {{ stroke: var(--htc); stroke-dasharray: 8 6; }}
    .actual-point {{ fill: var(--actual); }}
    .htc-point {{ fill: var(--htc); }}
    .legend {{ display: flex; gap: 18px; margin-top: 10px; font-family: Arial, sans-serif; color: var(--muted); font-size: 0.92rem; }}
    .swatch {{ display: inline-block; width: 12px; height: 12px; border-radius: 2px; margin-right: 6px; }}
    .footer-note {{ margin-top: 16px; font-size: 0.92rem; color: var(--muted); }}
    .nav {{ display: flex; gap: 12px; margin-bottom: 18px; font-family: Arial, sans-serif; font-size: 0.9rem; }}
    .nav a {{ color: var(--muted); text-decoration: none; padding: 6px 14px; border: 1px solid var(--border); border-radius: 20px; background: var(--panel); }}
    .nav a:hover {{ color: var(--ink); border-color: #b0a090; }}
    .nav a.active {{ background: var(--ink); color: #fff; border-color: var(--ink); }}
    .story-grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-top: 16px; }}
    .story-card {{ background: rgba(255,253,248,0.94); border: 1px solid var(--border); border-radius: 20px; padding: 18px; }}
    .story-label {{ font-family: Arial, sans-serif; font-size: 0.82rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); margin-bottom: 8px; }}
    .story-value {{ font-size: 1.18rem; font-weight: 700; line-height: 1.25; }}
    .story-detail {{ font-family: Arial, sans-serif; font-size: 0.9rem; color: var(--muted); margin-top: 8px; }}
    .story-text {{ margin-top: 16px; font-size: 1rem; max-width: 1040px; }}
  </style>
</head>
<body>
  <main>
    <nav class="nav">
      <a href="hours-dashboard.html" class="active">Weekly Summary</a>
      <a href="project-variance-dashboard.html">By Project</a>
      <a href="resource-variance-dashboard.html">By Resource</a>
    </nav>
    <section class=\"hero\">
      <h1>Actual Hours vs Historical HTC Estimates</h1>
      <p>This dashboard compares actual logged hours against the historical HTC report that existed before each work week began. The accuracy score is a closeness measure: 100% means actual and estimated hours are equal, 50% means one is double the other, and 0% means one side is zero while the other is not.</p>
      {build_summary_cards(summary)}
    </section>

    <section class=\"panel\">
      <h2>Leadership Readout</h2>
      <p>These callouts summarize the headline narrative for the current four-week window so leaders can see where the largest gaps occurred and what drove them.</p>
      {story_cards}
      <p class=\"story-text\">{html.escape(story_text)}</p>
    </section>

    <section class=\"panel\">
      <h2>Weekly Actual vs Historical HTC</h2>
      <p>The bars use the exact weekly totals from the historical alignment logic, so they match the Markdown summary and CSV exports.</p>
      {svg_weekly_bars(weekly)}
      <div class=\"legend\">
        <span><span class=\"swatch\" style=\"background: var(--actual);\"></span>Actual</span>
        <span><span class=\"swatch\" style=\"background: var(--htc);\"></span>Historical HTC</span>
      </div>
    </section>

    <section class=\"panel\">
      <h2>Cumulative Trajectory</h2>
      <p>This view shows whether the portfolio drifted away from plan over time or whether the variance was concentrated into a single week. Solid green is cumulative actuals; dashed orange is cumulative historical estimate.</p>
      {svg_cumulative_lines(weekly)}
      <div class=\"legend\">
        <span><span class=\"swatch\" style=\"background: var(--actual);\"></span>Cumulative Actual</span>
        <span><span class=\"swatch\" style=\"background: var(--htc);\"></span>Cumulative Historical HTC</span>
      </div>
    </section>

    <section class=\"panel\">
      <h2>Weekly Variance Bridge</h2>
      <p>This bridge makes it easier to see which weeks pulled the portfolio above or below the historical estimate baseline. Green bars indicate overrun to plan; red bars indicate underrun to plan.</p>
      {svg_weekly_variance_bridge(weekly)}
    </section>

    <section class=\"panel\">
      <h2>Weekly Accuracy Score</h2>
      <p>This line graph shows estimate accuracy by week using the same bounded closeness score, so higher is better and 100% is a perfect estimate.</p>
      {svg_accuracy_line(weekly)}
    </section>

    <section class=\"panel\">
      <h2>Largest Resource Variances</h2>
      <p>The bars rank the resources with the largest gaps between actual and historical estimated hours. Green means actuals were above estimate; red means actuals were below estimate.</p>
      {svg_variance_bars(top_resource, 'Top 10 Resource Variances')}
    </section>

    <section class=\"panel\">
      <h2>Largest Project Variances</h2>
      <p>This chart highlights the projects where historical HTC estimates were furthest from actual logged time.</p>
      {svg_variance_bars(top_project, 'Top 10 Project Variances')}
      <div class=\"footer-note\">Note: some resources and projects exist only in actuals or only in historical HTC. Those mismatches reduce interpretability and should be normalized if you want a stricter accuracy readout.</div>
    </section>
    <section class="panel">
      <h2>Drill Down</h2>
      <p>Use the links below or the navigation at the top of the page to explore variance by individual project or resource.</p>
      <nav class="nav" style="margin-top:12px">
        <a href="project-variance-dashboard.html">&#8594; Compare by Project</a>
        <a href="resource-variance-dashboard.html">&#8594; Compare by Resource</a>
      </nav>
    </section>  </main>
</body>
</html>
"""


def main() -> int:
    import generate_resource_variance_dashboard
    import generate_project_variance_dashboard
    OUTPUT_HTML.write_text(build_dashboard(), encoding="utf-8")
    print(OUTPUT_HTML)
    generate_project_variance_dashboard.main()
    generate_resource_variance_dashboard.main()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())