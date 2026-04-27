"""
ADO Story-Centric Report for OMS Transformation
-------------------------------------------------
Produces TWO Excel reports organized BY STORY:
  1. ado_stories_archive.xlsx  — stories in sprints finished > 2 months ago
  2. ado_stories_recent.xlsx   — stories in recent/future sprints + backlog

Each story shows: sprint info, state, tasks, and linked PRs with
branch/repo/status/merge-date so you can trace the release path.

Handles the WIQL 1000-row cap via ID-based pagination.
"""

import subprocess, json, sys, re
from datetime import datetime, timedelta
from collections import defaultdict
from urllib.parse import unquote

ORG = "https://dev.azure.com/seaboardfoods"
PROJECT = "OMS Transformation"
CUTOFF = datetime.now() - timedelta(days=60)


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
    items = []
    if depth > 0:
        attrs = node.get("attributes") or {}
        raw_path = node["path"].lstrip("\\")
        norm_path = raw_path.replace("\\Iteration\\", "\\").replace("\\Iteration", "")
        items.append({
            "name": node["name"],
            "path": norm_path,
            "startDate": (attrs.get("startDate") or "")[:10],
            "finishDate": (attrs.get("finishDate") or "")[:10],
        })
    for child in node.get("children") or []:
        items.extend(flatten_iterations(child, depth + 1))
    return items


def get_iterations() -> dict[str, dict]:
    """Return dict keyed by normalized iteration path."""
    data = az_json(
        f'az boards iteration project list --depth 10 '
        f'--org "{ORG}" -p "{PROJECT}" -o json'
    )
    if not data:
        return {}
    sprints = flatten_iterations(data)
    return {s["path"]: s for s in sprints}


# ── work items ───────────────────────────────────────────────────────
def get_stories() -> list[dict]:
    return wiql(
        "SELECT [System.Id], [System.Title], [System.State], "
        "[System.IterationPath], [System.Tags], [System.AssignedTo], "
        "[Microsoft.VSTS.Common.Priority], [System.CreatedDate], "
        "[System.ChangedDate] "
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


# ── PR lookup ────────────────────────────────────────────────────────
def get_story_relations(story_ids: list[str]) -> dict[str, list[dict]]:
    """Batch-fetch work item relations to find linked PRs and commits.
    Returns {story_id: [pr_info, ...]}."""
    pr_map = defaultdict(list)
    total = len(story_ids)
    for i in range(0, total, 200):
        batch = story_ids[i:i + 200]
        ids_csv = ",".join(batch)
        data = az_json(
            f'az rest --method get --resource "499b84ac-1321-427f-aa17-267ca6975798" '
            f'--url "https://dev.azure.com/seaboardfoods/OMS%20Transformation/'
            f'_apis/wit/workitems?ids={ids_csv}'
            f'&$expand=relations&api-version=7.0" -o json'
        )
        if not data or "value" not in data:
            continue
        for wi in data["value"]:
            sid = str(wi["id"])
            for rel in wi.get("relations") or []:
                if rel.get("rel") == "ArtifactLink":
                    attrs = rel.get("attributes") or {}
                    name = attrs.get("name", "")
                    url = rel.get("url", "")
                    if "PullRequestId" in url:
                        # Extract PR ID from vstfs:///Git/PullRequestId/proj%2Frepo%2F8481
                        pr_id = url.rsplit("%2F", 1)[-1] if "%2F" in url else url.rsplit("/", 1)[-1]
                        pr_map[sid].append({
                            "type": "PR",
                            "id": pr_id,
                            "date": (attrs.get("resourceCreatedDate") or "")[:10],
                        })
                    elif "Commit" in url:
                        pr_map[sid].append({
                            "type": "Commit",
                            "id": url.rsplit("%2f", 1)[-1][:12] if "%2f" in url else "?",
                            "date": (attrs.get("resourceCreatedDate") or "")[:10],
                        })
        pct = min(i + 200, total)
        print(f"    Relations: {pct}/{total}", end="\r")
    print()
    return pr_map


def get_pr_details(pr_ids: set[str]) -> dict[str, dict]:
    """Bulk-fetch PR details by listing all PRs per repo (25 calls vs 1500+)."""
    # Extract unique repo IDs from the PR artifact URLs we already collected
    # We stored just the PR numeric ID, but we need the repo. So list all PRs
    # across all repos and build a lookup by PR ID.
    details = {}
    repos = az_json(
        f'az repos list --org "{ORG}" -p "{PROJECT}" '
        f'--query "[].id" -o json'
    ) or []

    print(f"  Scanning {len(repos)} repos for PRs...")
    for ridx, repo_id in enumerate(repos):
        # List all PRs (completed + active) per repo via REST (paginated)
        skip = 0
        while True:
            batch = az_json(
                f'az rest --method get --resource "499b84ac-1321-427f-aa17-267ca6975798" '
                f'--url "https://dev.azure.com/seaboardfoods/OMS%20Transformation/'
                f'_apis/git/repositories/{repo_id}/pullrequests'
                f'?searchCriteria.status=all&$top=1000&$skip={skip}'
                f'&api-version=7.0" -o json'
            )
            if not batch or "value" not in batch:
                break
            for pr in batch["value"]:
                pid = str(pr["pullRequestId"])
                if pid in pr_ids:
                    details[pid] = {
                        "title": (pr.get("title") or "")[:80],
                        "status": pr.get("status", "?"),
                        "source": (pr.get("sourceRefName") or "").replace("refs/heads/", ""),
                        "target": (pr.get("targetRefName") or "").replace("refs/heads/", ""),
                        "merged": (pr.get("closedDate") or "")[:10],
                        "repo": pr.get("repository", {}).get("name", "?"),
                    }
            if len(batch["value"]) < 1000:
                break
            skip += 1000
        print(f"    Repos scanned: {ridx + 1}/{len(repos)}, PRs matched: {len(details)}", end="\r")
    print()
    return details


# ── report builder ───────────────────────────────────────────────────
def build_story_rows(sprint_map, stories, tasks, pr_map, pr_details):
    """Build rows organized by story."""
    task_by_parent = defaultdict(list)
    for t in tasks:
        pid = field(t, "System.Parent")
        if pid:
            task_by_parent[str(pid)].append(t)

    rows = []
    for story in stories:
        sid = str(field(story, "System.Id"))
        ip = field(story, "System.IterationPath")
        sprint = sprint_map.get(ip, {})
        tags = field(story, "System.Tags")
        release_tag = extract_release(tags)

        # Build PR summary
        prs = pr_map.get(sid, [])
        pr_summaries = []
        for pr in prs:
            if pr["type"] == "PR":
                det = pr_details.get(pr["id"], {})
                if det:
                    pr_summaries.append(
                        f"PR #{pr['id']} [{det['status']}] "
                        f"{det['source']} -> {det['target']} "
                        f"({det['repo']}) {det.get('merged','')}"
                    )
                else:
                    pr_summaries.append(f"PR #{pr['id']}")
        pr_text = " | ".join(pr_summaries) if pr_summaries else ""

        # Determine release from PR target branches or tags
        release = release_tag
        if not release:
            for pr in prs:
                if pr["type"] == "PR":
                    det = pr_details.get(pr["id"], {})
                    tgt = det.get("target", "")
                    if "release" in tgt.lower() or "main" in tgt.lower() or "master" in tgt.lower():
                        release = tgt
                        break

        child_tasks = task_by_parent.get(sid, [])
        task_count = len(child_tasks)
        tasks_done = sum(1 for t in child_tasks if field(t, "System.State") in ("Closed", "Complete", "Resolved", "Done"))

        # Story row
        rows.append({
            "Type": "User Story",
            "ID": sid,
            "Title": field(story, "System.Title"),
            "State": field(story, "System.State"),
            "Sprint": ip.replace("OMS Transformation\\", "") or "(Backlog)",
            "Sprint Start": sprint.get("startDate", ""),
            "Sprint End": sprint.get("finishDate", ""),
            "Assigned To": field(story, "System.AssignedTo"),
            "Priority": field(story, "Microsoft.VSTS.Common.Priority"),
            "Tasks": f"{tasks_done}/{task_count}" if task_count else "",
            "Release (Tag)": release_tag,
            "Release (Branch)": release if release != release_tag else "",
            "Pull Requests": pr_text,
            "Tags": tags,
            "Parent Story ID": "",
        })

        # Task rows
        for task in child_tasks:
            ttags = field(task, "System.Tags")
            rows.append({
                "Type": "Task",
                "ID": field(task, "System.Id"),
                "Title": field(task, "System.Title"),
                "State": field(task, "System.State"),
                "Sprint": ip.replace("OMS Transformation\\", "") or "(Backlog)",
                "Sprint Start": sprint.get("startDate", ""),
                "Sprint End": sprint.get("finishDate", ""),
                "Assigned To": field(task, "System.AssignedTo"),
                "Priority": "",
                "Tasks": "",
                "Release (Tag)": "",
                "Release (Branch)": "",
                "Pull Requests": "",
                "Tags": ttags,
                "Parent Story ID": sid,
            })

    return rows


def split_rows(rows):
    cutoff_str = CUTOFF.strftime("%Y-%m-%d")
    archive, recent = [], []
    for r in rows:
        end = r.get("Sprint End", "")
        if end and end < cutoff_str:
            archive.append(r)
        else:
            recent.append(r)
    return archive, recent


# ── Excel writer ─────────────────────────────────────────────────────
HEADERS = [
    "Type", "ID", "Title", "State", "Sprint", "Sprint Start", "Sprint End",
    "Assigned To", "Priority", "Tasks", "Release (Tag)", "Release (Branch)",
    "Pull Requests", "Tags", "Parent Story ID",
]


def write_excel(rows, filename, sheet_title="Stories"):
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
        "Done": "C6EFCE",
    }
    task_fill = PatternFill(start_color="F2F2F2", end_color="F2F2F2", fill_type="solid")
    pr_font = Font(size=9, color="4472C4")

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
            if h == "Pull Requests" and cell.value:
                cell.font = pr_font

    for col in ws.columns:
        letter = col[0].column_letter
        width = max((len(str(c.value or "")) for c in col), default=8)
        ws.column_dimensions[letter].width = min(width + 3, 60)

    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    wb.save(filename)
    return len(rows)


# ── main ─────────────────────────────────────────────────────────────
def main():
    print("=" * 60)
    print("  ADO Story-Centric Report -- OMS Transformation")
    print(f"  Cutoff: sprints ending before {CUTOFF.strftime('%Y-%m-%d')} -> archive")
    print("=" * 60)

    print("\n[1/6] Fetching iteration tree...")
    sprint_map = get_iterations()
    print(f"  Found {len(sprint_map)} iterations")

    print("\n[2/6] Fetching user stories (paginated)...")
    stories = get_stories()
    print(f"  Found {len(stories)} user stories")

    print("\n[3/6] Fetching tasks (paginated)...")
    tasks = get_tasks()
    print(f"  Found {len(tasks)} tasks")

    print("\n[4/6] Fetching work item relations (PRs, commits)...")
    story_ids = [str(field(s, "System.Id")) for s in stories]
    pr_map = get_story_relations(story_ids)
    stories_with_prs = sum(1 for v in pr_map.values() if any(p["type"] == "PR" for p in v))
    print(f"  {stories_with_prs} stories have linked PRs")

    print("\n[5/6] Fetching PR details (branch, status, repo)...")
    all_pr_ids = set()
    for prs in pr_map.values():
        for p in prs:
            if p["type"] == "PR":
                all_pr_ids.add(p["id"])
    print(f"  {len(all_pr_ids)} unique PRs to look up")
    pr_details = get_pr_details(all_pr_ids)
    print(f"  Got details for {len(pr_details)} PRs")

    print("\n[6/6] Building & splitting reports...")
    rows = build_story_rows(sprint_map, stories, tasks, pr_map, pr_details)
    print(f"  Total rows: {len(rows)}")

    archive, recent = split_rows(rows)
    print(f"  Archive rows: {len(archive)}")
    print(f"  Recent/future rows: {len(recent)}")

    if archive:
        n = write_excel(archive, "ado_stories_archive.xlsx", "Archive Stories")
        print(f"\n  Done: ado_stories_archive.xlsx -- {n} rows")
    else:
        print("\n  (no archive data)")

    if recent:
        n = write_excel(recent, "ado_stories_recent.xlsx", "Recent Stories")
        print(f"  Done: ado_stories_recent.xlsx -- {n} rows")
    else:
        print("\n  (no recent data)")


if __name__ == "__main__":
    main()
