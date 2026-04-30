from __future__ import annotations

import json
from pathlib import Path

from build_hours_report import get_dataset
from pmo_reporting import estimate_accuracy, group_total


BASE_DIR = Path(__file__).parent
OUTPUT_HTML = BASE_DIR / "project-variance-dashboard.html"


def build_project_records() -> list[dict[str, object]]:
    dataset = get_dataset()
    records: list[dict[str, object]] = []
    for project in sorted(set(dataset.actual_by_project) | set(dataset.estimated_by_project)):
        actual = dataset.actual_by_project.get(project, {})
        htc = dataset.estimated_by_project.get(project, {})
        weeks = []
        for week_key, label in dataset.week_labels:
            actual_value = actual.get(week_key, 0.0)
            htc_value = htc.get(week_key, 0.0)
            variance = actual_value - htc_value
            weeks.append(
                {
                    "label": label,
                    "actual": round(actual_value, 2),
                    "htc": round(htc_value, 2),
                    "variance": round(variance, 2),
                    "accuracy": round(estimate_accuracy(actual_value, htc_value), 2),
                }
            )

        actual_total = group_total(actual, dataset.week_labels)
        htc_total = group_total(htc, dataset.week_labels)
        total_variance = actual_total - htc_total
        records.append(
            {
                "project": project,
                "weeks": weeks,
                "actualTotal": round(actual_total, 2),
                "htcTotal": round(htc_total, 2),
                "varianceTotal": round(total_variance, 2),
                "accuracy": round(estimate_accuracy(actual_total, htc_total), 2),
                "hasActualOnly": actual_total > 0 and htc_total == 0,
                "hasHtcOnly": htc_total > 0 and actual_total == 0,
                "absVariance": round(abs(total_variance), 2),
            }
        )

    records.sort(key=lambda item: (float(item["absVariance"]), str(item["project"])), reverse=True)
    return records


def build_html(records: list[dict[str, object]]) -> str:
    data_json = json.dumps(records)
    first_project = records[0]["project"] if records else ""
    return f"""<!DOCTYPE html>
<html lang=\"en\">
<head>
  <meta charset=\"utf-8\">
  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">
  <title>Project Variance Dashboard</title>
  <style>
    :root {{
      --bg: #f5f1e8;
      --panel: #fffdf8;
      --ink: #1b2328;
      --muted: #5f6b73;
      --actual: #156f56;
      --htc: #d48b29;
      --positive: #2d7a2d;
      --negative: #c0463c;
      --line: #1d5c99;
      --grid: #ddd4c8;
      --border: #d8cfc2;
    }}
    * {{ box-sizing: border-box; }}
    body {{ margin: 0; background: linear-gradient(180deg, #f9f4e8 0%, var(--bg) 100%); color: var(--ink); font-family: Georgia, 'Times New Roman', serif; }}
    main {{ max-width: 1320px; margin: 0 auto; padding: 32px 24px 48px; }}
    .hero, .panel {{ background: rgba(255, 253, 248, 0.95); border: 1px solid var(--border); border-radius: 24px; box-shadow: 0 14px 34px rgba(79, 60, 28, 0.08); }}
    .hero {{ padding: 28px; margin-bottom: 20px; }}
    .panel {{ padding: 22px; margin-top: 20px; }}
    h1, h2 {{ margin: 0 0 12px; line-height: 1.1; }}
    p {{ color: var(--muted); max-width: 940px; }}
    .controls {{ display: grid; grid-template-columns: minmax(260px, 1.2fr) minmax(280px, 2fr); gap: 14px; margin-top: 20px; align-items: end; }}
    label {{ display: block; font-family: Arial, sans-serif; font-size: 0.9rem; color: var(--muted); margin-bottom: 6px; }}
    select, input {{ width: 100%; border: 1px solid var(--border); border-radius: 14px; padding: 12px 14px; font: inherit; background: #fff; color: var(--ink); }}
    .cards {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-top: 20px; }}
    .card {{ background: var(--panel); border: 1px solid var(--border); border-radius: 18px; padding: 16px; }}
    .card-label {{ font-family: Arial, sans-serif; color: var(--muted); font-size: 0.88rem; margin-bottom: 6px; }}
    .card-value {{ font-size: 1.8rem; font-weight: 700; }}
    .card-note {{ font-family: Arial, sans-serif; color: var(--muted); font-size: 0.84rem; margin-top: 6px; }}
    .legend {{ display: flex; gap: 18px; margin-top: 10px; font-family: Arial, sans-serif; color: var(--muted); font-size: 0.92rem; }}
    .swatch {{ display: inline-block; width: 12px; height: 12px; border-radius: 2px; margin-right: 6px; }}
    .chart-wrap {{ overflow-x: auto; }}
    svg {{ width: 100%; height: auto; display: block; }}
    .axis {{ stroke: #847766; stroke-width: 1.5; }}
    .grid {{ stroke: var(--grid); stroke-width: 1; stroke-dasharray: 4 5; }}
    .actual {{ fill: var(--actual); stroke: var(--actual); }}
    .htc {{ fill: var(--htc); stroke: var(--htc); }}
    .variance-positive {{ fill: var(--positive); }}
    .variance-negative {{ fill: var(--negative); }}
    .tick, .value, .label {{ font-family: Arial, sans-serif; fill: var(--ink); }}
    .tick, .value {{ font-size: 12px; }}
    .label {{ font-size: 11px; text-anchor: middle; }}
    table {{ width: 100%; border-collapse: collapse; font-family: Arial, sans-serif; margin-top: 10px; }}
    th, td {{ padding: 10px 8px; border-bottom: 1px solid var(--border); text-align: right; }}
    th:first-child, td:first-child {{ text-align: left; }}
    .status {{ font-family: Arial, sans-serif; color: var(--muted); font-size: 0.92rem; margin-top: 10px; }}
    .nav {{ display: flex; gap: 12px; margin-bottom: 18px; font-family: Arial, sans-serif; font-size: 0.9rem; }}
    .nav a {{ color: var(--muted); text-decoration: none; padding: 6px 14px; border: 1px solid var(--border); border-radius: 20px; background: var(--panel); }}
    .nav a:hover {{ color: var(--ink); border-color: #b0a090; }}
    .nav a.active {{ background: var(--ink); color: #fff; border-color: var(--ink); }}
    @media (max-width: 800px) {{ .controls {{ grid-template-columns: 1fr; }} }}
  </style>
</head>
<body>
  <main>
    <nav class="nav">
      <a href="hours-dashboard.html">Weekly Summary</a>
      <a href="project-variance-dashboard.html" class="active">By Project</a>
      <a href="resource-variance-dashboard.html">By Resource</a>
    </nav>

    <section class=\"hero\">
      <h1>Project Variance by Week</h1>
      <p>Select a project to see its actual hours, historical HTC estimate, and weekly variance across the four-week reporting window. The variance bars show whether actual work landed above or below the estimate that existed before the week started.</p>
      <div class=\"controls\">
        <div>
          <label for=\"project-search\">Filter project list</label>
          <input id=\"project-search\" type=\"text\" placeholder=\"Type part of a project name\">
        </div>
        <div>
          <label for=\"project-select\">Choose a project</label>
          <select id=\"project-select\"></select>
        </div>
      </div>
      <div class=\"cards\" id=\"summary-cards\"></div>
      <div class=\"status\" id=\"status-note\"></div>
    </section>

    <section class=\"panel\">
      <h2>Weekly Actual vs Historical HTC</h2>
      <p>The grouped bars show actual hours against historical HTC hours for the selected project in each week.</p>
      <div class=\"chart-wrap\" id=\"bars-chart\"></div>
      <div class=\"legend\">
        <span><span class=\"swatch\" style=\"background: var(--actual);\"></span>Actual</span>
        <span><span class=\"swatch\" style=\"background: var(--htc);\"></span>Historical HTC</span>
      </div>
    </section>

    <section class=\"panel\">
      <h2>Weekly Variance</h2>
      <p>Positive variance means actual hours exceeded estimate. Negative variance means the estimate was higher than the logged time.</p>
      <div class=\"chart-wrap\" id=\"variance-chart\"></div>
    </section>

    <section class=\"panel\">
      <h2>Weekly Detail</h2>
      <p>The table below gives the exact weekly values behind the charts.</p>
      <div id=\"detail-table\"></div>
    </section>
  </main>

  <script>
    const projects = {data_json};
    const state = {{ search: '', selected: {json.dumps(first_project)} }};

    const projectSelect = document.getElementById('project-select');
    const projectSearch = document.getElementById('project-search');
    const summaryCards = document.getElementById('summary-cards');
    const statusNote = document.getElementById('status-note');
    const barsChart = document.getElementById('bars-chart');
    const varianceChart = document.getElementById('variance-chart');
    const detailTable = document.getElementById('detail-table');

    function formatHours(value) {{
      return Number(value).toFixed(2);
    }}

    function formatPercent(value) {{
      return `${{Number(value).toFixed(1)}}%`;
    }}

    function filteredProjects() {{
      const q = state.search.trim().toLowerCase();
      if (!q) return projects;
      return projects.filter(item => item.project.toLowerCase().includes(q));
    }}

    function escapeHtml(value) {{
      return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }}

    function selectedProject() {{
      return projects.find(item => item.project === state.selected) || null;
    }}

    function renderOptions() {{
      const items = filteredProjects();
      if (!items.some(item => item.project === state.selected)) {{
        state.selected = items.length ? items[0].project : '';
      }}
      projectSelect.innerHTML = items.map(item => `<option value="${{escapeHtml(item.project)}}">${{escapeHtml(item.project)}}</option>`).join('');
      projectSelect.value = state.selected;
      statusNote.textContent = items.length
        ? `${{items.length}} project${{items.length === 1 ? '' : 's'}} in the current filter. Sorted by largest total variance.`
        : 'No projects match the current filter.';
    }}

    function renderCards(project) {{
      if (!project) {{
        summaryCards.innerHTML = '';
        return;
      }}
      const flags = [];
      if (project.hasActualOnly) flags.push('Actuals only: no matching historical estimate');
      if (project.hasHtcOnly) flags.push('Historical estimate only: no matching actual hours');
      summaryCards.innerHTML = `
        <div class="card">
          <div class="card-label">Selected Project</div>
          <div class="card-value">${{escapeHtml(project.project)}}</div>
        </div>
        <div class="card">
          <div class="card-label">Actual Total</div>
          <div class="card-value">${{formatHours(project.actualTotal)}}</div>
        </div>
        <div class="card">
          <div class="card-label">Historical HTC Total</div>
          <div class="card-value">${{formatHours(project.htcTotal)}}</div>
        </div>
        <div class="card">
          <div class="card-label">Variance</div>
          <div class="card-value">${{formatHours(project.varianceTotal)}}</div>
        </div>
        <div class="card">
          <div class="card-label">Accuracy Score</div>
          <div class="card-value">${{formatPercent(project.accuracy)}}</div>
          <div class="card-note">Closeness of total actual vs historical estimate</div>
        </div>
        <div class="card">
          <div class="card-label">Data Match Status</div>
          <div class="card-value">${{flags.length ? escapeHtml(flags.join(' | ')) : 'Matched'}} </div>
        </div>`;
    }}

    function renderBars(project) {{
      if (!project) {{ barsChart.innerHTML = ''; return; }}
      const width = 920;
      const height = 340;
      const left = 80;
      const bottom = 50;
      const top = 30;
      const plotHeight = height - top - bottom;
      const maxValue = Math.max(...project.weeks.map(week => Math.max(week.actual, week.htc)), 1);
      const groupWidth = 180;
      const barWidth = 48;
      const gap = 18;
      let svg = `<svg viewBox="0 0 ${{width}} ${{height}}">`;
      svg += `<line x1="${{left}}" y1="${{top}}" x2="${{left}}" y2="${{height - bottom}}" class="axis"/>`;
      svg += `<line x1="${{left}}" y1="${{height - bottom}}" x2="${{width - 20}}" y2="${{height - bottom}}" class="axis"/>`;
      project.weeks.forEach((week, index) => {{
        const x = left + 35 + index * groupWidth;
        const actualH = week.actual / maxValue * plotHeight;
        const htcH = week.htc / maxValue * plotHeight;
        svg += `<rect x="${{x}}" y="${{height - bottom - actualH}}" width="${{barWidth}}" height="${{actualH}}" class="actual"/>`;
        svg += `<rect x="${{x + barWidth + gap}}" y="${{height - bottom - htcH}}" width="${{barWidth}}" height="${{htcH}}" class="htc"/>`;
        svg += `<text x="${{x + 18}}" y="${{height - bottom - actualH - 8}}" class="value">${{week.actual.toFixed(1)}}</text>`;
        svg += `<text x="${{x + barWidth + gap + 10}}" y="${{height - bottom - htcH - 8}}" class="value">${{week.htc.toFixed(1)}}</text>`;
        svg += `<text x="${{x + barWidth / 2}}" y="${{height - bottom + 18}}" class="tick">A</text>`;
        svg += `<text x="${{x + barWidth + gap + barWidth / 2}}" y="${{height - bottom + 18}}" class="tick">H</text>`;
        svg += `<text x="${{x + 54}}" y="${{height - 8}}" class="label">${{escapeHtml(week.label)}}</text>`;
      }});
      svg += `</svg>`;
      barsChart.innerHTML = svg;
    }}

    function renderVariance(project) {{
      if (!project) {{ varianceChart.innerHTML = ''; return; }}
      const width = 920;
      const height = 320;
      const left = 90;
      const right = 40;
      const top = 28;
      const bottom = 40;
      const centerY = (height - bottom + top) / 2;
      const maxAbs = Math.max(...project.weeks.map(week => Math.abs(week.variance)), 1);
      const plotHeight = (height - top - bottom) / 2 - 20;
      const step = (width - left - right) / project.weeks.length;
      let svg = `<svg viewBox="0 0 ${{width}} ${{height}}">`;
      svg += `<line x1="${{left}}" y1="${{top}}" x2="${{left}}" y2="${{height - bottom}}" class="axis"/>`;
      svg += `<line x1="${{left}}" y1="${{centerY}}" x2="${{width - right}}" y2="${{centerY}}" class="axis"/>`;
      svg += `<line x1="${{left}}" y1="${{top}}" x2="${{width - right}}" y2="${{top}}" class="grid"/>`;
      svg += `<line x1="${{left}}" y1="${{height - bottom}}" x2="${{width - right}}" y2="${{height - bottom}}" class="grid"/>`;
      svg += `<text x="${{left - 10}}" y="${{top + 4}}" class="tick">+${{maxAbs.toFixed(0)}}</text>`;
      svg += `<text x="${{left - 10}}" y="${{centerY + 4}}" class="tick">0</text>`;
      svg += `<text x="${{left - 10}}" y="${{height - bottom + 4}}" class="tick">-${{maxAbs.toFixed(0)}}</text>`;
      project.weeks.forEach((week, index) => {{
        const x = left + index * step + 28;
        const barHeight = Math.abs(week.variance) / maxAbs * plotHeight;
        const y = week.variance >= 0 ? centerY - barHeight : centerY;
        const klass = week.variance >= 0 ? 'variance-positive' : 'variance-negative';
        svg += `<rect x="${{x}}" y="${{y}}" width="${{step - 56}}" height="${{barHeight}}" class="${{klass}}"/>`;
        svg += `<text x="${{x + (step - 56)/2}}" y="${{week.variance >= 0 ? y - 8 : y + barHeight + 16}}" class="value">${{week.variance.toFixed(1)}}</text>`;
        svg += `<text x="${{x + (step - 56)/2}}" y="${{height - 8}}" class="label">${{escapeHtml(week.label)}}</text>`;
      }});
      svg += `</svg>`;
      varianceChart.innerHTML = svg;
    }}

    function renderTable(project) {{
      if (!project) {{ detailTable.innerHTML = ''; return; }}
      const rows = project.weeks.map(week => `
        <tr>
          <td>${{escapeHtml(week.label)}}</td>
          <td>${{formatHours(week.actual)}}</td>
          <td>${{formatHours(week.htc)}}</td>
          <td>${{formatHours(week.variance)}}</td>
          <td>${{formatPercent(week.accuracy)}}</td>
        </tr>`).join('');
      detailTable.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>Week</th>
              <th>Actual</th>
              <th>Historical HTC</th>
              <th>Variance</th>
              <th>Accuracy</th>
            </tr>
          </thead>
          <tbody>${{rows}}</tbody>
        </table>`;
    }}

    function render() {{
      renderOptions();
      const project = selectedProject();
      renderCards(project);
      renderBars(project);
      renderVariance(project);
      renderTable(project);
    }}

    projectSearch.addEventListener('input', event => {{
      state.search = event.target.value;
      render();
    }});

    projectSelect.addEventListener('change', event => {{
      state.selected = event.target.value;
      render();
    }});

    render();
  </script>
</body>
</html>
"""


def main() -> int:
    OUTPUT_HTML.write_text(build_html(build_project_records()), encoding="utf-8")
    print(OUTPUT_HTML)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())