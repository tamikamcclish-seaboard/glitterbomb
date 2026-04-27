"""
ADO Sprint Report for OMS Transformation
-----------------------------------------
Produces TWO Excel reports:
  1. ado_archive_report.xlsx  — sprints finished > 2 months ago
  2. ado_recent_report.xlsx   — sprints from the last 2 months + future

Stories are matched to sprints by IterationPath and tracked through
their full lifecycle (story + child tasks + release tag).

Handles the WIQL 1000-row cap via ID-based pagination.
"""

import subprocess, json, sys
from datetime import datetime, timedelta
from collections import defaultdict

ORG = "https://dev.azure.com/seaboardfoods"
PROJECT = "OMS Transformation"
CUTOFF = datetime.now() - timedelta(days=60)  # 2 months ago


# ── helpers ──────────────────────────────────────────────────────────
def az_json(cmd: str):
    r = subprocess.run(cmd, capture_output=True, text=True, shell=True)
    if r.returncode != 0:
        return None
    return json.loads(r.stdout) if r.stdout.strip() else None


def wiql(query: str) -> list[dict]:
    """Run WIQL with ID-based pagination to bypass the 1000-row cap."""
    all_items = []
    last_id = 0
    while True:
        paged = query.replace("__ID_FILTER__",
                               f"AND [System.Id] > {last_id}" if last_id else "")
        escaped = paged.replace('"', '\\"')
        data = az_json(
            f'az boards query --wiql "{escaped}" '
            f'--org "{ORG}" -p "{PROJECT}" -o json'
        )
        if not data:
            break
        all_items.extend(data)
        if len(data) < 1000:
            break
        last_id = max(int(field(i, "System.Id")) for i in data)
    return all_items


def field(item: dict, name: str) -> str:
    val = item.get("fields", item).get(name, "")
    if isinstance(val, dict):
        return val.get("displayName", val.get("name", str(val)))
    return str(val) if val else ""


def extract_release(tags: str) -> str:
    if not tags:
        return ""
    for tag in tags.split(";"):
        t = tag.strip()
        if t.lower().startswith("release") or t.lower().startswith("rel"):
            return t
    return ""


# ── iteration tree ───────────────────────────────────────────────────
def flatten_iterations(node, depth=0) -> list[dict]:
    """Recursively flatten the iteration tree, keeping full paths and dates."""
    items = []
    if depth > 0:  # skip root node
        attrs = node.get("attributes") or {}
        # Tree API returns paths like \Project\Iteration\Sprint 1
        # Work items use IterationPath like Project\Sprint 1  (no "Iteration")
        raw_path = node["path"].lstrip("\\")
        norm_path = raw_path.replace("\\Iteration\\", "\\").replace("\\Iteration", "")
        items.append({
            "name": node["name"],
            "path": norm_path,
            "startDate": (attrs.get("startDate") or "")[:10],
            "finishDate": (attrs.get("finishDate") or "")[:10],
        })
    for child in node.get("children", []) or []:
        items.extend(flatten_iterations(child, depth + 1))
    return items


def get_iterations() -> list[dict]:
    data = az_json(
        f'az boards iteration project list --depth 10 '
        f'--org "{ORG}" -p "{PROJECT}" -o json'
    )
    if not data:
        return []
    return flatten_iterations(data)


# ── work items ───────────────────────────────────────────────────────
def get_stories() -> list[dict]:
    return wiql(
        "SELECT [System.Id], [System.Title], [System.State], "
        "[System.IterationPath], [System.Tags], [System.AssignedTo], "
        "[Microsoft.VSTS.Common.Priority], [System.CreatedDate] "
        "FROM WorkItems "
        "WHERE [System.WorkItemType] = 'User Story' "
        "AND [System.TeamProject] = 'OMS Transformation' "
        "__ID_FILTER__ "
        "ORDER BY [System.Id] ASC"
    )


def get_tasks() -> list[dict]:
    return wiql(
        "SELECT [System.Id], [System.Title], [System.State], "
        "[System.IterationPath], [System.Tags], [System.AssignedTo], "
        "[System.Parent] "
        "FROM WorkItems "
        "WHERE [System.WorkItemType] = 'Task' "
        "AND [System.TeamProject] = 'OMS Transformation' "
        "__ID_FILTER__ "
        "ORDER BY [System.Id] ASC"
    )


# ── report builder ───────────────────────────────────────────────────
def build_rows(sprints, stories, tasks) -> list[dict]:
    # Index tasks by parent
    task_by_parent = defaultdict(list)
    for t in tasks:
        pid = field(t, "System.Parent")
        if pid:
            task_by_parent[str(pid)].append(t)

    # Index stories by iteration path
    stories_by_path = defaultdict(list)
    for s in stories:
        ip = field(s, "System.IterationPath")
        stories_by_path[ip].append(s)

    rows = []
    matched_story_ids = set()

    for sprint in sprints:
        sprint_path = sprint["path"]
        matched = stories_by_path.get(sprint_path, [])

        for story in matched:
            sid = str(field(story, "System.Id"))
            matched_story_ids.add(sid)
            tags = field(story, "System.Tags")
            release = extract_release(tags)

            rows.append({
                "Sprint": sprint_path.replace("OMS Transformation\\", ""),
                "Sprint Start": sprint["startDate"],
                "Sprint End": sprint["finishDate"],
                "Type": "User Story",
                "ID": sid,
                "Title": field(story, "System.Title"),
                "State": field(story, "System.State"),
                "Assigned To": field(story, "System.AssignedTo"),
                "Priority": field(story, "Microsoft.VSTS.Common.Priority"),
                "Release": release,
                "Tags": tags,
                "Parent Story ID": "",
            })

            for task in task_by_parent.get(sid, []):
                ttags = field(task, "System.Tags")
                rows.append({
                    "Sprint": sprint_path.replace("OMS Transformation\\", ""),
                    "Sprint Start": sprint["startDate"],
                    "Sprint End": sprint["finishDate"],
                    "Type": "Task",
                    "ID": field(task, "System.Id"),
                    "Title": field(task, "System.Title"),
                    "State": field(task, "System.State"),
                    "Assigned To": field(task, "System.AssignedTo"),
                    "Priority": "",
                    "Release": extract_release(ttags) or release,
                    "Tags": ttags,
                    "Parent Story ID": sid,
                })

    # Add unmatched stories (sitting at root or in paths not in the tree)
    for s in stories:
        sid = str(field(s, "System.Id"))
        if sid not in matched_story_ids:
            ip = field(s, "System.IterationPath")
            tags = field(s, "System.Tags")
            release = extract_release(tags)
            rows.append({
                "Sprint": ip.replace("OMS Transformation\\", "") or "(Backlog)",
                "Sprint Start": "",
                "Sprint End": "",
                "Type": "User Story",
                "ID": sid,
                "Title": field(s, "System.Title"),
                "State": field(s, "System.State"),
                "Assigned To": field(s, "System.AssignedTo"),
                "Priority": field(s, "Microsoft.VSTS.Common.Priority"),
                "Release": release,
                "Tags": tags,
                "Parent Story ID": "",
            })
            for task in task_by_parent.get(sid, []):
                ttags = field(task, "System.Tags")
                rows.append({
                    "Sprint": ip.replace("OMS Transformation\\", "") or "(Backlog)",
                    "Sprint Start": "",
                    "Sprint End": "",
                    "Type": "Task",
                    "ID": field(task, "System.Id"),
                    "Title": field(task, "System.Title"),
                    "State": field(task, "System.State"),
                    "Assigned To": field(task, "System.AssignedTo"),
                    "Priority": "",
                    "Release": extract_release(ttags) or release,
                    "Tags": ttags,
                    "Parent Story ID": sid,
                })

    return rows


def split_rows(rows) -> tuple[list[dict], list[dict]]:
    """Split into archive (sprint ended > 2 months ago) vs recent/future."""
    archive, recent = [], []
    cutoff_str = CUTOFF.strftime("%Y-%m-%d")
    for r in rows:
        end = r.get("Sprint End", "")
        if end and end < cutoff_str:
            archive.append(r)
        else:
            recent.append(r)
    return archive, recent


# ── Excel writer ─────────────────────────────────────────────────────
HEADERS = [
    "Sprint", "Sprint Start", "Sprint End", "Type", "ID",
    "Title", "State", "Assigned To", "Priority", "Release",
    "Tags", "Parent Story ID",
]


def write_excel(rows, filename, sheet_title="Sprint Report"):
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "openpyxl", "-q"])
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = sheet_title

    hdr_font = Font(bold=True, color="FFFFFF", size=11)
    hdr_fill = PatternFill(start_color="2F5496", end_color="2F5496", fill_type="solid")
    border = Border(
        left=Side(style="thin"), right=Side(style="thin"),
        top=Side(style="thin"), bottom=Side(style="thin"),
    )

    for c, h in enumerate(HEADERS, 1):
        cell = ws.cell(row=1, column=c, value=h)
        cell.font = hdr_font
        cell.fill = hdr_fill
        cell.alignment = Alignment(horizontal="center")
        cell.border = border

    state_colors = {
        "New": "BDD7EE", "Active": "FFF2CC", "Resolved": "C6EFCE",
        "Closed": "D9E2F3", "Removed": "F4CCCC", "Complete": "C6EFCE",
    }
    task_fill = PatternFill(start_color="F2F2F2", end_color="F2F2F2", fill_type="solid")

    for r, row in enumerate(rows, 2):
        for c, h in enumerate(HEADERS, 1):
            cell = ws.cell(row=r, column=c, value=row.get(h, ""))
            cell.border = border
            if row.get("Type") == "Task":
                cell.fill = task_fill
                if h == "Title":
                    cell.alignment = Alignment(indent=2)
            if h == "State":
                color = state_colors.get(row.get("State", ""))
                if color:
                    cell.fill = PatternFill(start_color=color, end_color=color, fill_type="solid")

    for col in ws.columns:
        letter = col[0].column_letter
        width = max((len(str(c.value or "")) for c in col), default=8)
        ws.column_dimensions[letter].width = min(width + 3, 50)

    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    wb.save(filename)
    return len(rows)


# ── main ─────────────────────────────────────────────────────────────
def main():
    print("=" * 60)
    print("  ADO Sprint Report — OMS Transformation")
    print(f"  Cutoff: sprints ending before {CUTOFF.strftime('%Y-%m-%d')} -> archive")
    print("=" * 60)

    print("\n[1/4] Fetching iteration tree...")
    sprints = get_iterations()
    print(f"  Found {len(sprints)} iterations (all levels)")

    print("\n[2/4] Fetching user stories (paginated)...")
    stories = get_stories()
    print(f"  Found {len(stories)} user stories")

    print("\n[3/4] Fetching tasks (paginated)...")
    tasks = get_tasks()
    print(f"  Found {len(tasks)} tasks")

    print("\n[4/4] Building & splitting reports...")
    rows = build_rows(sprints, stories, tasks)
    print(f"  Total matched rows: {len(rows)}")

    archive, recent = split_rows(rows)
    print(f"  Archive rows: {len(archive)}")
    print(f"  Recent/future rows: {len(recent)}")

    if archive:
        n = write_excel(archive, "ado_archive_report.xlsx", "Archive Sprints")
        print(f"\n  Done: ado_archive_report.xlsx -- {n} rows")
    else:
        print("\n  (no archive data)")

    if recent:
        n = write_excel(recent, "ado_recent_report.xlsx", "Recent & Future")
        print(f"  Done: ado_recent_report.xlsx -- {n} rows")
    else:
        print("\n  (no recent data)")

    if not archive and not recent:
        print("\n  No data found.")


if __name__ == "__main__":
    main()
