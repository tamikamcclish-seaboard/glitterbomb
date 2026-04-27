"""
ADO Release/Deployment Summary for OMS Transformation
------------------------------------------------------
Produces an Excel workbook with three sheets:
  1. By Release   - stories grouped by release (from tags + PR target branches)
  2. By Repo      - stories grouped by repo, showing PR merge timeline
  3. PR Timeline  - all PRs in chronological order with story links

Traces each story's path: feature branch -> integration -> master/main
"""

import subprocess, json, sys
from datetime import datetime, timedelta
from collections import defaultdict, Counter

ORG = "https://dev.azure.com/seaboardfoods"
PROJECT = "OMS Transformation"


def az_json(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True, shell=True)
    if r.returncode != 0:
        return None
    return json.loads(r.stdout) if r.stdout.strip() else None


def wiql(query):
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


def field(item, name):
    val = item.get("fields", item).get(name, "")
    if isinstance(val, dict):
        return val.get("displayName", val.get("name", str(val)))
    return str(val) if val else ""


# ── data fetching ────────────────────────────────────────────────────
def get_stories():
    return wiql(
        "SELECT [System.Id], [System.Title], [System.State], "
        "[System.IterationPath], [System.Tags], [System.AssignedTo], "
        "[System.ChangedDate] "
        "FROM WorkItems "
        "WHERE [System.WorkItemType] = 'User Story' "
        "AND [System.TeamProject] = 'OMS Transformation' "
        "__ID_FILTER__ "
        "ORDER BY [System.Id] ASC"
    )


def get_story_relations(story_ids):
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
            # Also grab tags from the expanded data
            tags = wi.get("fields", {}).get("System.Tags", "")
            for rel in wi.get("relations") or []:
                if rel.get("rel") == "ArtifactLink":
                    attrs = rel.get("attributes") or {}
                    url = rel.get("url", "")
                    if "PullRequestId" in url:
                        pr_id = url.rsplit("%2F", 1)[-1] if "%2F" in url else url.rsplit("/", 1)[-1]
                        pr_map[sid].append({
                            "type": "PR",
                            "id": pr_id,
                            "date": (attrs.get("resourceCreatedDate") or "")[:10],
                        })
        pct = min(i + 200, total)
        print(f"    Relations: {pct}/{total}", end="\r")
    print()
    return pr_map


def get_all_prs():
    """Fetch all PRs across all repos with full details."""
    repos = az_json(
        f'az repos list --org "{ORG}" -p "{PROJECT}" '
        f'--query "[].{{id:id,name:name}}" -o json'
    ) or []

    all_prs = {}
    for ridx, repo in enumerate(repos):
        skip = 0
        while True:
            batch = az_json(
                f'az rest --method get --resource "499b84ac-1321-427f-aa17-267ca6975798" '
                f'--url "https://dev.azure.com/seaboardfoods/OMS%20Transformation/'
                f'_apis/git/repositories/{repo["id"]}/pullrequests'
                f'?searchCriteria.status=all&$top=1000&$skip={skip}'
                f'&api-version=7.0" -o json'
            )
            if not batch or "value" not in batch:
                break
            for pr in batch["value"]:
                pid = str(pr["pullRequestId"])
                all_prs[pid] = {
                    "id": pid,
                    "title": (pr.get("title") or "")[:100],
                    "status": pr.get("status", "?"),
                    "source": (pr.get("sourceRefName") or "").replace("refs/heads/", ""),
                    "target": (pr.get("targetRefName") or "").replace("refs/heads/", ""),
                    "created": (pr.get("creationDate") or "")[:10],
                    "merged": (pr.get("closedDate") or "")[:10],
                    "repo": repo["name"],
                    "author": pr.get("createdBy", {}).get("displayName", "?"),
                }
            if len(batch["value"]) < 1000:
                break
            skip += 1000
        print(f"    Repos: {ridx + 1}/{len(repos)}, PRs: {len(all_prs)}", end="\r")
    print()
    return all_prs


def get_story_tags(story_ids):
    """Fetch tags for all stories via REST batch."""
    tags_map = {}
    total = len(story_ids)
    for i in range(0, total, 200):
        batch = story_ids[i:i + 200]
        ids_csv = ",".join(batch)
        data = az_json(
            f'az rest --method get --resource "499b84ac-1321-427f-aa17-267ca6975798" '
            f'--url "https://dev.azure.com/seaboardfoods/OMS%20Transformation/'
            f'_apis/wit/workitems?ids={ids_csv}'
            f'&fields=System.Tags&api-version=7.0" -o json'
        )
        if not data or "value" not in data:
            continue
        for wi in data["value"]:
            tags_map[str(wi["id"])] = wi.get("fields", {}).get("System.Tags", "")
        pct = min(i + 200, total)
        print(f"    Tags: {pct}/{total}", end="\r")
    print()
    return tags_map


def classify_release(tags, pr_targets):
    """Determine release from tags and PR target branches."""
    releases = []
    # Check tags for release references
    if tags:
        for tag in tags.split(";"):
            t = tag.strip()
            tl = t.lower()
            if ("release" in tl or "deploy" in tl or "rel " in tl
                    or tl.endswith(" release") or "go live" in tl
                    or "golive" in tl or "go-live" in tl):
                releases.append(t)
    # Check PR targets
    for tgt in pr_targets:
        if tgt in ("master", "main"):
            releases.append(f"Merged to {tgt}")
        elif tgt.startswith("releases/"):
            releases.append(tgt)
    return "; ".join(releases) if releases else ""


# ── Excel writer ─────────────────────────────────────────────────────
def write_excel(release_rows, repo_rows, pr_rows, filename):
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "openpyxl", "-q"])
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

    wb = openpyxl.Workbook()
    hdr_font = Font(bold=True, color="FFFFFF", size=11)
    hdr_fill = PatternFill(start_color="2F5496", end_color="2F5496", fill_type="solid")
    border = Border(
        left=Side(style="thin"), right=Side(style="thin"),
        top=Side(style="thin"), bottom=Side(style="thin"),
    )
    state_colors = {
        "New": "BDD7EE", "Active": "FFF2CC", "Resolved": "C6EFCE",
        "Closed": "D9E2F3", "Complete": "C6EFCE", "Done": "C6EFCE",
        "Removed": "F4CCCC",
    }
    pr_status_colors = {
        "completed": "C6EFCE", "active": "FFF2CC", "abandoned": "F4CCCC",
    }

    def make_sheet(ws, headers, rows, state_col=None, pr_status_col=None):
        for c, h in enumerate(headers, 1):
            cell = ws.cell(row=1, column=c, value=h)
            cell.font = hdr_font
            cell.fill = hdr_fill
            cell.alignment = Alignment(horizontal="center")
            cell.border = border
        for r, row in enumerate(rows, 2):
            for c, h in enumerate(headers, 1):
                cell = ws.cell(row=r, column=c, value=row.get(h, ""))
                cell.border = border
                if state_col and h == state_col:
                    color = state_colors.get(row.get(h, ""))
                    if color:
                        cell.fill = PatternFill(start_color=color, end_color=color, fill_type="solid")
                if pr_status_col and h == pr_status_col:
                    color = pr_status_colors.get(row.get(h, ""))
                    if color:
                        cell.fill = PatternFill(start_color=color, end_color=color, fill_type="solid")
        for col in ws.columns:
            letter = col[0].column_letter
            width = max((len(str(c.value or "")) for c in col), default=8)
            ws.column_dimensions[letter].width = min(width + 3, 55)
        ws.freeze_panes = "A2"
        ws.auto_filter.ref = ws.dimensions

    # Sheet 1: By Release
    ws1 = wb.active
    ws1.title = "By Release"
    release_headers = [
        "Release", "Story ID", "Story Title", "Story State",
        "Sprint", "Assigned To", "PR Count", "PRs (Target Branches)",
        "Latest PR Merge Date", "Tags",
    ]
    make_sheet(ws1, release_headers, release_rows, state_col="Story State")

    # Sheet 2: By Repo
    ws2 = wb.create_sheet("By Repo")
    repo_headers = [
        "Repo", "PR ID", "PR Title", "PR Status", "Source Branch",
        "Target Branch", "Created", "Merged", "Author",
        "Linked Story IDs",
    ]
    make_sheet(ws2, repo_headers, repo_rows, pr_status_col="PR Status")

    # Sheet 3: PR Timeline
    ws3 = wb.create_sheet("PR Timeline")
    timeline_headers = [
        "Merged/Created", "PR ID", "PR Title", "PR Status", "Repo",
        "Source Branch", "Target Branch", "Author",
        "Story ID", "Story Title", "Story State",
    ]
    make_sheet(ws3, timeline_headers, pr_rows, pr_status_col="PR Status")

    wb.save(filename)
    return len(release_rows), len(repo_rows), len(pr_rows)


# ── main ─────────────────────────────────────────────────────────────
def main():
    print("=" * 60)
    print("  ADO Release/Deployment Summary -- OMS Transformation")
    print("=" * 60)

    print("\n[1/5] Fetching user stories...")
    stories = get_stories()
    print(f"  Found {len(stories)} user stories")

    story_ids = [str(field(s, "System.Id")) for s in stories]
    story_lookup = {}
    for s in stories:
        sid = str(field(s, "System.Id"))
        story_lookup[sid] = {
            "id": sid,
            "title": field(s, "System.Title"),
            "state": field(s, "System.State"),
            "sprint": field(s, "System.IterationPath").replace("OMS Transformation\\", ""),
            "assigned": field(s, "System.AssignedTo"),
        }

    print("\n[2/5] Fetching story tags...")
    tags_map = get_story_tags(story_ids)

    print("\n[3/5] Fetching story-PR relations...")
    pr_map = get_story_relations(story_ids)
    stories_with_prs = sum(1 for v in pr_map.values() if any(p["type"] == "PR" for p in v))
    print(f"  {stories_with_prs} stories have linked PRs")

    print("\n[4/5] Fetching all PRs across repos...")
    all_prs = get_all_prs()
    print(f"  {len(all_prs)} total PRs")

    # Build reverse map: PR -> list of story IDs
    pr_to_stories = defaultdict(list)
    for sid, prs in pr_map.items():
        for p in prs:
            if p["type"] == "PR":
                pr_to_stories[p["id"]].append(sid)

    print("\n[5/5] Building release summary...")

    # ── Sheet 1: By Release ──
    release_rows = []
    for sid in story_ids:
        story = story_lookup.get(sid, {})
        tags = tags_map.get(sid, "")
        story_prs = [p for p in pr_map.get(sid, []) if p["type"] == "PR"]
        pr_targets = []
        pr_merge_dates = []
        pr_descs = []
        for p in story_prs:
            det = all_prs.get(p["id"], {})
            if det:
                pr_targets.append(det.get("target", ""))
                if det.get("merged"):
                    pr_merge_dates.append(det["merged"])
                pr_descs.append(f"PR #{p['id']} -> {det.get('target', '?')}")
            else:
                pr_descs.append(f"PR #{p['id']}")

        release = classify_release(tags, pr_targets)
        if not release and not story_prs:
            release = "(No PR linked)"
        elif not release:
            release = "(PR to integration only)"

        latest_merge = max(pr_merge_dates) if pr_merge_dates else ""

        release_rows.append({
            "Release": release,
            "Story ID": sid,
            "Story Title": story.get("title", ""),
            "Story State": story.get("state", ""),
            "Sprint": story.get("sprint", "").replace("OMS Transformation\\", ""),
            "Assigned To": story.get("assigned", ""),
            "PR Count": str(len(story_prs)) if story_prs else "",
            "PRs (Target Branches)": " | ".join(pr_descs),
            "Latest PR Merge Date": latest_merge,
            "Tags": tags,
        })

    # Sort: released first, then by release name, then by merge date
    release_rows.sort(key=lambda r: (
        r["Release"].startswith("("),  # non-released last
        r["Release"],
        r.get("Latest PR Merge Date", "") or "9999",
    ))

    # ── Sheet 2: By Repo ──
    repo_rows = []
    for pid, pr in sorted(all_prs.items(), key=lambda x: (x[1]["repo"], x[1].get("merged") or x[1].get("created") or "")):
        linked = pr_to_stories.get(pid, [])
        repo_rows.append({
            "Repo": pr["repo"],
            "PR ID": pid,
            "PR Title": pr["title"],
            "PR Status": pr["status"],
            "Source Branch": pr["source"],
            "Target Branch": pr["target"],
            "Created": pr["created"],
            "Merged": pr["merged"],
            "Author": pr["author"],
            "Linked Story IDs": ", ".join(linked) if linked else "",
        })

    # ── Sheet 3: PR Timeline ──
    pr_rows = []
    for pid, pr in sorted(all_prs.items(), key=lambda x: x[1].get("merged") or x[1].get("created") or "", reverse=True):
        linked = pr_to_stories.get(pid, [])
        if linked:
            for sid in linked:
                story = story_lookup.get(sid, {})
                pr_rows.append({
                    "Merged/Created": pr.get("merged") or pr.get("created", ""),
                    "PR ID": pid,
                    "PR Title": pr["title"],
                    "PR Status": pr["status"],
                    "Repo": pr["repo"],
                    "Source Branch": pr["source"],
                    "Target Branch": pr["target"],
                    "Author": pr["author"],
                    "Story ID": sid,
                    "Story Title": story.get("title", ""),
                    "Story State": story.get("state", ""),
                })
        else:
            pr_rows.append({
                "Merged/Created": pr.get("merged") or pr.get("created", ""),
                "PR ID": pid,
                "PR Title": pr["title"],
                "PR Status": pr["status"],
                "Repo": pr["repo"],
                "Source Branch": pr["source"],
                "Target Branch": pr["target"],
                "Author": pr["author"],
                "Story ID": "",
                "Story Title": "",
                "Story State": "",
            })

    n1, n2, n3 = write_excel(release_rows, repo_rows, pr_rows, "ado_release_summary.xlsx")

    # Print summary
    release_counter = Counter(r["Release"] for r in release_rows)
    print(f"\n  Release breakdown:")
    for rel, cnt in release_counter.most_common(15):
        print(f"    {rel}: {cnt} stories")

    print(f"\n  Done: ado_release_summary.xlsx")
    print(f"    Sheet 'By Release':   {n1} rows")
    print(f"    Sheet 'By Repo':      {n2} rows")
    print(f"    Sheet 'PR Timeline':  {n3} rows")


if __name__ == "__main__":
    main()


