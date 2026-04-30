from __future__ import annotations

import json
from pathlib import Path

from build_hours_report import get_dataset
from pmo_reporting import estimate_accuracy, group_total


BASE_DIR = Path(__file__).parent
OUTPUT_HTML = BASE_DIR / "resource-variance-dashboard.html"


def build_resource_records() -> list[dict[str, object]]:
    dataset = get_dataset()
    records: list[dict[str, object]] = []
    for resource in sorted(set(dataset.actual_by_resource) | set(dataset.estimated_by_resource)):
        actual = dataset.actual_by_resource.get(resource, {})
        htc = dataset.estimated_by_resource.get(resource, {})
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
                "resource": resource,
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

    records.sort(key=lambda item: (float(item["absVariance"]), str(item["resource"])), reverse=True)
    return records


def build_html(records: list[dict[str, object]]) -> str:
    data_json = json.dumps(records)
    first_resource = records[0]["resource"] if records else ""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Resource Variance Dashboard</title>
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
      --grid: #ddd4c8;
      --border: #d8cfc2;
    }}
    * {{ box-sizing: border-box; }}
    body {{ margin: 0; background: linear-gradient(180deg, #f9f4e8 0%, var(--bg) 100%); color: var(--ink); font-family: Georgia, 'Times New Roman', serif; }}
    main {{ max-width: 1320px; margin: 0 auto; padding: 32px 24px 48px; }}
    .hero, .panel {{ background: rgba(255, 253, 248, 0.95); border: 1px solid var(--border); border-radius: 24px; box-shadow: 0 14px 34px rgba(79, 60, 28, 0.08); }}
    .hero {{ padding: 28px; margin-bottom: 20px; }}
    .panel {{ padding: 22px; margin-top: 20px; }}
    .nav {{ display: flex; gap: 12px; margin-bottom: 18px; font-family: Arial, sans-serif; font-size: 0.9rem; }}
    .nav a {{ color: var(--muted); text-decoration: none; padding: 6px 14px; border: 1px solid var(--border); border-radius: 20px; background: var(--panel); }}
    .nav a:hover {{ color: var(--ink); border-color: #b0a090; }}
    .nav a.active {{ background: var(--ink); color: #fff; border-color: var(--ink); }}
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
    @media (max-width: 800px) {{ .controls {{ grid-template-columns: 1fr; }} }}
  </style>
</head>
<body>
  <main>
    <nav class="nav">
      <a href="hours-dashboard.html">Weekly Summary</a>
      <a href="project-variance-dashboard.html">By Project</a>
      <a href="resource-variance-dashboard.html" class="active">By Resource</a>
    </nav>

    <section class="hero">
      <h1>Resource Variance by Week</h1>
      <p>Select a resource to compare their actual logged hours against the historical HTC estimate that existed before each week began. Estimated hours are pulled from the last HTC report published before the start of each work week — not from the current or most recent HTC file.</p>
      <div class="controls">
        <div>
          <label for="resource-search">Filter resource list</label>
          <input id="resource-search" type="text" placeholder="Type part of a name">
        </div>
        <div>
          <label for="resource-select">Choose a resource</label>
          <select id="resource-select"></select>
        </div>
      </div>
      <div class="cards" id="summary-cards"></div>
      <div class="status" id="status-note"></div>
    </section>

    <section class="panel">
      <h2>Weekly Actual vs Historical HTC</h2>
      <p>Green bars are actual hours logged. Orange bars are the estimated hours from the historical HTC file for that week.</p>
      <div class="chart-wrap" id="bars-chart"></div>
      <div class="legend">
        <span><span class="swatch" style="background: var(--actual);"></span>Actual</span>
        <span><span class="swatch" style="background: var(--htc);"></span>Historical HTC Estimate</span>
      </div>
    </section>

    <section class="panel">
      <h2>Weekly Variance</h2>
      <p>Positive variance (green) means actual hours exceeded the estimate. Negative variance (red) means the resource worked fewer hours than estimated.</p>
      <div class="chart-wrap" id="variance-chart"></div>
    </section>

    <section class="panel">
      <h2>Weekly Detail</h2>
      <p>Exact values for each week. Estimated hours come from the pre-week HTC file, not the current forecast.</p>
      <div id="detail-table"></div>
    </section>
  </main>

  <script>
    const resources = {data_json};
    const state = {{ search: '', selected: {json.dumps(first_resource)} }};

    const resourceSelect = document.getElementById('resource-select');
    const resourceSearch = document.getElementById('resource-search');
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

    function filteredResources() {{
      const q = state.search.trim().toLowerCase();
      if (!q) return resources;
      return resources.filter(item => item.resource.toLowerCase().includes(q));
    }}

    function escapeHtml(value) {{
      return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }}

    function selectedResource() {{
      return resources.find(item => item.resource === state.selected) || null;
    }}

    function renderOptions() {{
      const items = filteredResources();
      if (!items.some(item => item.resource === state.selected)) {{
        state.selected = items.length ? items[0].resource : '';
      }}
      resourceSelect.innerHTML = items.map(item => `<option value="${{escapeHtml(item.resource)}}">${{escapeHtml(item.resource)}}</option>`).join('');
      resourceSelect.value = state.selected;
      statusNote.textContent = items.length
        ? `${{items.length}} resource${{items.length === 1 ? '' : 's'}} in the current filter. Sorted by largest total variance.`
        : 'No resources match the current filter.';
    }}

    function renderCards(resource) {{
      if (!resource) {{
        summaryCards.innerHTML = '';
        return;
      }}
      const flags = [];
      if (resource.hasActualOnly) flags.push('Actuals only — no matching historical estimate');
      if (resource.hasHtcOnly) flags.push('Historical estimate only — no matching actual hours');
      summaryCards.innerHTML = `
        <div class="card">
          <div class="card-label">Resource</div>
          <div class="card-value" style="font-size:1.2rem">${{escapeHtml(resource.resource)}}</div>
        </div>
        <div class="card">
          <div class="card-label">Actual Total</div>
          <div class="card-value">${{formatHours(resource.actualTotal)}}</div>
        </div>
        <div class="card">
          <div class="card-label">Historical HTC Total</div>
          <div class="card-value">${{formatHours(resource.htcTotal)}}</div>
        </div>
        <div class="card">
          <div class="card-label">Variance</div>
          <div class="card-value">${{formatHours(resource.varianceTotal)}}</div>
        </div>
        <div class="card">
          <div class="card-label">Accuracy Score</div>
          <div class="card-value">${{formatPercent(resource.accuracy)}}</div>
          <div class="card-note">Closeness of actual vs historical estimate</div>
        </div>
        <div class="card">
          <div class="card-label">Data Match Status</div>
          <div class="card-value" style="font-size:1rem">${{flags.length ? escapeHtml(flags.join(' | ')) : 'Matched'}}</div>
        </div>`;
    }}

    function renderBars(resource) {{
      if (!resource) {{ barsChart.innerHTML = ''; return; }}
      const width = 920;
      const height = 340;
      const left = 80;
      const bottom = 50;
      const top = 30;
      const plotHeight = height - top - bottom;
      const maxValue = Math.max(...resource.weeks.map(w => Math.max(w.actual, w.htc)), 1);
      const groupWidth = 180;
      const barWidth = 48;
      const gap = 18;
      let svg = `<svg viewBox="0 0 ${{width}} ${{height}}">`;
      svg += `<line x1="${{left}}" y1="${{top}}" x2="${{left}}" y2="${{height - bottom}}" class="axis"/>`;
      svg += `<line x1="${{left}}" y1="${{height - bottom}}" x2="${{width - 20}}" y2="${{height - bottom}}" class="axis"/>`;
      resource.weeks.forEach((week, index) => {{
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

    function renderVariance(resource) {{
      if (!resource) {{ varianceChart.innerHTML = ''; return; }}
      const width = 920;
      const height = 320;
      const left = 90;
      const right = 40;
      const top = 28;
      const bottom = 40;
      const centerY = (height - bottom + top) / 2;
      const maxAbs = Math.max(...resource.weeks.map(w => Math.abs(w.variance)), 1);
      const plotHeight = (height - top - bottom) / 2 - 20;
      const step = (width - left - right) / resource.weeks.length;
      let svg = `<svg viewBox="0 0 ${{width}} ${{height}}">`;
      svg += `<line x1="${{left}}" y1="${{top}}" x2="${{left}}" y2="${{height - bottom}}" class="axis"/>`;
      svg += `<line x1="${{left}}" y1="${{centerY}}" x2="${{width - right}}" y2="${{centerY}}" class="axis"/>`;
      svg += `<line x1="${{left}}" y1="${{top}}" x2="${{width - right}}" y2="${{top}}" class="grid"/>`;
      svg += `<line x1="${{left}}" y1="${{height - bottom}}" x2="${{width - right}}" y2="${{height - bottom}}" class="grid"/>`;
      svg += `<text x="${{left - 10}}" y="${{top + 4}}" class="tick">+${{maxAbs.toFixed(0)}}</text>`;
      svg += `<text x="${{left - 10}}" y="${{centerY + 4}}" class="tick">0</text>`;
      svg += `<text x="${{left - 10}}" y="${{height - bottom + 4}}" class="tick">-${{maxAbs.toFixed(0)}}</text>`;
      resource.weeks.forEach((week, index) => {{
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

    function renderTable(resource) {{
      if (!resource) {{ detailTable.innerHTML = ''; return; }}
      const rows = resource.weeks.map(week => `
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
              <th>Actual Hours</th>
              <th>Historical HTC Estimate</th>
              <th>Variance</th>
              <th>Accuracy</th>
            </tr>
          </thead>
          <tbody>${{rows}}</tbody>
        </table>`;
    }}

    function render() {{
      renderOptions();
      const resource = selectedResource();
      renderCards(resource);
      renderBars(resource);
      renderVariance(resource);
      renderTable(resource);
    }}

    resourceSearch.addEventListener('input', event => {{
      state.search = event.target.value;
      render();
    }});

    resourceSelect.addEventListener('change', event => {{
      state.selected = event.target.value;
      render();
    }});

    render();
  </script>
</body>
</html>
"""


def main() -> int:
    OUTPUT_HTML.write_text(build_html(build_resource_records()), encoding="utf-8")
    print(OUTPUT_HTML)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
