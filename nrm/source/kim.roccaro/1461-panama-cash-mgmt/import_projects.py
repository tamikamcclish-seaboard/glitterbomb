"""
Import project master Excel files from SharePoint's PROJECT MASTER folder,
parse each into projects/{id}.json for the dashboard.

Flow:
1. Authenticate to SharePoint (device-flow, cached token)
2. List all .xlsx files in PROJECT MASTER folder
3. Download any new/updated files to downloads/
4. For each xlsx, read the task data and match the project name
   against portfolio-data.json to get the Project Id
5. Write projects/{id}.json in the format expected by project.html

Run:  python import_projects.py
"""

import msal, requests, os, json, re, sys
from datetime import datetime

try:
    import openpyxl
except ImportError:
    print("Installing openpyxl...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "openpyxl", "-q"])
    import openpyxl

# ── Paths ─────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DOWNLOAD_DIR = os.path.join(BASE_DIR, "downloads")
PROJECTS_DIR = os.path.join(BASE_DIR, "projects")
PORTFOLIO_JSON = os.path.join(BASE_DIR, "portfolio-data.json")

os.makedirs(DOWNLOAD_DIR, exist_ok=True)
os.makedirs(PROJECTS_DIR, exist_ok=True)

# ── Configuration ─────────────────────────────────────────────────────
SITE_URL = "https://seaboardcorp.sharepoint.com/sites/CorporateVerticalProjectDocumentation"
TENANT_ID = "cdc5aeea-15c5-4db6-b079-fcadd2505dc2"
CLIENT_ID = "31359c7f-bd7e-475c-86db-fdb8c937548e"
DOC_LIBRARY = "Project Documentation"
FOLDER_PATH = "Program Files/PROJECT MASTER"

# ── Authentication ────────────────────────────────────────────────────
def authenticate():
    app = msal.PublicClientApplication(
        CLIENT_ID,
        authority=f"https://login.microsoftonline.com/{TENANT_ID}"
    )
    accounts = app.get_accounts()
    result = None
    if accounts:
        result = app.acquire_token_silent(
            ["https://seaboardcorp.sharepoint.com/AllSites.Read"],
            account=accounts[0]
        )
    if not result or "access_token" not in (result or {}):
        flow = app.initiate_device_flow(
            scopes=["https://seaboardcorp.sharepoint.com/AllSites.Read"]
        )
        if "message" not in flow:
            print("Flow error:", flow.get("error_description", flow))
            sys.exit(1)
        print(flow["message"])
        print("\n--- Waiting for you to sign in... ---\n")
        result = app.acquire_token_by_device_flow(flow)
    if "access_token" not in result:
        print("Auth error:", result.get("error_description"))
        sys.exit(1)
    return {
        "Authorization": "Bearer " + result["access_token"],
        "Accept": "application/json;odata=verbose"
    }

# ── Download xlsx files from SharePoint ───────────────────────────────
def download_files(headers):
    server_relative_url = f"/sites/CorporateVerticalProjectDocumentation/{DOC_LIBRARY}/{FOLDER_PATH}"
    api_url = (
        f"{SITE_URL}/_api/web/GetFolderByServerRelativeUrl('{server_relative_url}')"
        f"/Files?$select=Name,ServerRelativeUrl,TimeLastModified,Length&$orderby=TimeLastModified desc"
    )
    print(f"Listing files in: {DOC_LIBRARY}/{FOLDER_PATH}")
    resp = requests.get(api_url, headers=headers)
    if resp.status_code != 200:
        print(f"Error {resp.status_code}: {resp.text[:500]}")
        sys.exit(1)

    files = resp.json().get("d", {}).get("results", [])
    xlsx_files = [f for f in files if f["Name"].lower().endswith(".xlsx")]
    print(f"Found {len(xlsx_files)} Excel file(s)\n")

    downloaded = []
    for f in xlsx_files:
        name = f["Name"]
        remote_modified = f["TimeLastModified"]
        local_path = os.path.join(DOWNLOAD_DIR, name)

        # Download if file doesn't exist locally or remote is newer
        need_download = True
        if os.path.exists(local_path):
            local_mtime = datetime.fromtimestamp(os.path.getmtime(local_path))
            remote_dt = datetime.fromisoformat(remote_modified.replace("Z", "+00:00").replace("T", " ").split("+")[0])
            if local_mtime >= remote_dt:
                need_download = False
                print(f"  [skip] {name} (up to date)")

        if need_download:
            dl_url = f"{SITE_URL}/_api/web/GetFileByServerRelativeUrl('{f['ServerRelativeUrl']}')/$value"
            dl_resp = requests.get(dl_url, headers=headers)
            if dl_resp.status_code == 200:
                with open(local_path, "wb") as out:
                    out.write(dl_resp.content)
                print(f"  [downloaded] {name} ({len(dl_resp.content)//1024} KB)")
            else:
                print(f"  [ERROR] {name}: {dl_resp.status_code}")
                continue

        downloaded.append(local_path)

    return downloaded

# ── Load portfolio data for matching ──────────────────────────────────
def load_portfolio():
    with open(PORTFOLIO_JSON, "r", encoding="utf-8") as f:
        return json.load(f)

def find_project_id(project_name, portfolio_data):
    """Match an Excel project name to a portfolio Project Id."""
    clean = project_name.strip().lower().replace("\u2014", "-").replace("\u2013", "-")
    # Exact match first
    for p in portfolio_data:
        pname = (p.get("Project", "") or "").strip().lower().replace("\u2014", "-").replace("\u2013", "-")
        if pname == clean:
            return p["Project Id"].strip(), p
    # Substring match
    for p in portfolio_data:
        pname = (p.get("Project", "") or "").strip().lower().replace("\u2014", "-").replace("\u2013", "-")
        if clean in pname or pname in clean:
            return p["Project Id"].strip(), p
    return None, None

# ── Parse xlsx into project JSON ──────────────────────────────────────
PHASE_MAP = {
    "phase 1": "discovery",
    "discovery": "discovery",
    "phase 2": "requirements",
    "requirements": "requirements",
    "phase 3": "design",
    "design": "design",
    "phase 4": "build",
    "build": "build",
    "phase 5": "test",
    "test": "test",
    "phase 6": "close",
    "close": "close",
}

def detect_phase(task_name):
    """Detect which phase key a task name represents."""
    lower = task_name.strip().lower()
    for key, val in PHASE_MAP.items():
        if key in lower:
            return val
    return None

def classify_task_by_indent(name_raw, milestone_col, indent_level, deliverable_id):
    """Determine task type from indentation and milestone flag (Panama format)."""
    is_milestone = str(milestone_col or "").strip().lower() == "yes"
    if is_milestone:
        return "milestone"
    if indent_level == 0:
        return "project"
    if indent_level <= 3:
        if detect_phase(name_raw):
            return "phase"
        return "milestone"
    if indent_level <= 6:
        return "summary"
    return "task"

def classify_task_by_columns(name, milestone_col, summary_col, activity_cat):
    """Determine task type from Milestone/Summary/Activity_Categorization columns (Master format)."""
    is_milestone = str(milestone_col or "").strip().lower() == "yes"
    is_summary = str(summary_col or "").strip().lower() == "yes"
    act = str(activity_cat or "").strip().lower()

    if is_milestone or act == "milestone":
        return "milestone"
    if is_summary:
        if detect_phase(name):
            return "phase"
        return "summary"
    if act == "kpms":
        return "milestone"
    return "task"

def fmt_date(dt):
    """Format datetime or date to YYYY-MM-DD string."""
    if dt is None:
        return None
    if isinstance(dt, datetime):
        return dt.strftime("%Y-%m-%d")
    if isinstance(dt, str):
        return dt[:10] if len(dt) >= 10 else dt
    return str(dt)

# ── Column mapping ────────────────────────────────────────────────────
# Two known formats: "Panama" (single-project) and "Master" (multi-project, weekly snapshots)
#
# Panama columns:  Task Name, Start, Finish, % Complete, Phase (= project group),
#                  Milestone, Deliverable ID, Responsible, Baseline Start, Baseline Finish
#
# Master columns:  Name, Start_Date, Finish_Date, Percent_Complete, Phase (= "{id} - {name}"),
#                  Milestone, Deliverable, Responsible, Baseline_Start, Baseline_Finish,
#                  Data_Date, Summary, Activity_Categorization, Unique_ID

COLUMN_ALIASES = {
    # canonical name -> list of possible column headers (first match wins)
    "task_name":    ["Task Name", "Name"],
    "start":        ["Start", "Start_Date"],
    "finish":       ["Finish", "Finish_Date"],
    "pct":          ["% Complete", "Percent_Complete"],
    "phase_col":    ["Phase"],
    "milestone":    ["Milestone"],
    "deliverable":  ["Deliverable ID", "Deliverable"],
    "responsible":  ["Responsible"],
    "resource":     ["Resource Names", "Resource_Names"],
    "bstart":       ["Baseline Start", "Baseline_Start"],
    "bfinish":      ["Baseline Finish", "Baseline_Finish"],
    "data_date":    ["Data_Date"],
    "summary":      ["Summary"],
    "activity_cat": ["Activity_Categorization"],
    "unique_id":    ["Unique_ID", "Unique ID"],
}

def resolve_columns(raw_headers):
    """Map canonical column names to 0-based column indices."""
    mapping = {}
    for canon, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            if alias in raw_headers:
                mapping[canon] = raw_headers[alias]
                break
    return mapping

def read_rows(filepath):
    """Read an xlsx and return (col_mapping, list of row-dicts, format_type).
    Returns (None, None, None) if required columns are missing."""
    wb = openpyxl.load_workbook(filepath, data_only=True)
    ws = wb[wb.sheetnames[0]]

    raw_headers = {}
    for cell in ws[1]:
        if cell.value:
            raw_headers[str(cell.value).strip()] = cell.column - 1

    cm = resolve_columns(raw_headers)

    # Check minimum required columns
    if "task_name" not in cm or "start" not in cm or "finish" not in cm or "pct" not in cm:
        missing = [c for c in ["task_name", "start", "finish", "pct"] if c not in cm]
        print(f"  [skip] Missing columns {missing} in {os.path.basename(filepath)}")
        return None, None, None

    # Detect format: "master" if Data_Date column exists, else "panama"
    fmt_type = "master" if "data_date" in cm else "panama"

    def cell_val(row, key):
        idx = cm.get(key)
        return row[idx].value if idx is not None else None

    rows = []
    for row in ws.iter_rows(min_row=2, max_row=ws.max_row, values_only=False):
        name_cell = cell_val(row, "task_name")
        if not name_cell:
            continue
        name_raw = str(name_cell)
        resp = cell_val(row, "responsible")
        if resp is None:
            resp = cell_val(row, "resource")
        res = cell_val(row, "resource")
        r = {
            "name_raw": name_raw,
            "name_clean": name_raw.strip(),
            "indent": len(name_raw) - len(name_raw.lstrip()),
            "phase_col": str(cell_val(row, "phase_col")).strip() if cell_val(row, "phase_col") else None,
            "milestone": cell_val(row, "milestone"),
            "deliverable": cell_val(row, "deliverable"),
            "responsible": resp,
            "resource": res,
            "pct_raw": cell_val(row, "pct") or 0,
            "start": cell_val(row, "start"),
            "end": cell_val(row, "finish"),
            "bstart": cell_val(row, "bstart"),
            "bend": cell_val(row, "bfinish"),
        }
        if fmt_type == "master":
            r["data_date"] = cell_val(row, "data_date")
            r["summary_col"] = cell_val(row, "summary")
            r["activity_cat"] = cell_val(row, "activity_cat")
            r["unique_id"] = cell_val(row, "unique_id")
        rows.append(r)
    return cm, rows, fmt_type

def group_by_project(rows, fmt_type):
    """Split rows into per-project groups using the Phase column.
    For master format: Phase = "{id} - {name}", and rows are weekly snapshots,
    so we keep only the latest Data_Date snapshot per project.
    Returns dict: {phase_value: [rows]}."""
    # Collect distinct Phase values preserving first-seen order
    phase_order = []
    seen = set()
    for r in rows:
        pv = r["phase_col"]
        if pv and pv not in seen:
            phase_order.append(pv)
            seen.add(pv)

    if len(phase_order) == 0:
        return {"default": rows}

    if len(phase_order) == 1 and fmt_type == "panama":
        return {phase_order[0]: rows}

    # Group all rows by Phase
    all_groups = {pv: [] for pv in phase_order}
    for r in rows:
        pv = r["phase_col"] or phase_order[0]
        if pv in all_groups:
            all_groups[pv].append(r)

    if fmt_type != "master":
        return all_groups

    # Master format: each project has weekly snapshots.
    # Keep only the latest Data_Date per project.
    result = {}
    for pv, proj_rows in all_groups.items():
        # Find the max data_date
        max_date = None
        for r in proj_rows:
            dd = r.get("data_date")
            if dd is not None:
                dd_str = fmt_date(dd)
                if max_date is None or dd_str > max_date:
                    max_date = dd_str
        if max_date:
            result[pv] = [r for r in proj_rows if fmt_date(r.get("data_date")) == max_date]
        else:
            result[pv] = proj_rows
    return result

def build_tasks(rows, fmt_type):
    """Convert a list of row-dicts (for one project) into the tasks list."""
    tasks = []
    project_name = None
    project_start = None
    project_end = None
    current_phase_key = "project"
    phase_counter = 0
    task_counter = 0

    for r in rows:
        name_raw = r["name_raw"]
        name_clean = r["name_clean"]
        indent = r["indent"]

        pct = 0
        if r["pct_raw"] is not None:
            try:
                pct_f = float(r["pct_raw"])
                pct = round(pct_f * 100) if pct_f <= 1 else round(pct_f)
            except (ValueError, TypeError):
                pct = 0

        if fmt_type == "master":
            task_type = classify_task_by_columns(
                name_clean, r["milestone"], r.get("summary_col"), r.get("activity_cat"))
        else:
            task_type = classify_task_by_indent(name_raw, r["milestone"], indent, r["deliverable"])

        detected = detect_phase(name_clean)
        if task_type == "phase" and detected:
            current_phase_key = detected
            phase_counter += 1

        if task_type == "project":
            tid = "project"
            project_name = name_clean
            project_start = r["start"]
            project_end = r["end"]
        elif task_type == "phase":
            tid = f"p{phase_counter}"
        elif task_type == "milestone":
            tid = f"ms-{len(tasks)}"
        elif task_type == "summary" and r["deliverable"]:
            tid = str(r["deliverable"]).lower().replace(".", "")
        else:
            task_counter += 1
            if r["deliverable"]:
                tid = f"{str(r['deliverable']).lower().replace('.', '')}-t{task_counter}"
            else:
                tid = f"t{task_counter}"

        phase_for_task = current_phase_key if task_type != "project" else "project"

        task_obj = {
            "id": tid,
            "name": name_clean,
            "type": task_type,
            "start": fmt_date(r["start"]),
            "end": fmt_date(r["end"]),
            "pct": pct,
            "responsible": str(r["responsible"] or "").strip(),
            "resource": str(r.get("resource") or "").strip(),
            "phase": phase_for_task,
        }
        if r["deliverable"]:
            task_obj["deliverable"] = str(r["deliverable"]).strip()
        if r["bstart"]:
            task_obj["bStart"] = fmt_date(r["bstart"])
        if r["bend"]:
            task_obj["bEnd"] = fmt_date(r["bend"])
        if r.get("activity_cat"):
            task_obj["activityCategory"] = str(r["activity_cat"]).strip()

        tasks.append(task_obj)

    return tasks, project_name, project_start, project_end

def build_project_json(pid, project_name, project_start, project_end, tasks, portfolio_rec):
    """Assemble the final JSON structure for one project."""
    status = {}
    if portfolio_rec:
        status = {
            "statusComments": portfolio_rec.get("Status Comments", ""),
            "projectHealth": portfolio_rec.get("Project Health", ""),
            "currentPhase": portfolio_rec.get("Current Phase", ""),
            "pm": (portfolio_rec.get("PM", "") or "").split(";")[0].strip(),
            "sponsor": (portfolio_rec.get("Project Sponsor", "") or "").split(";")[0].strip(),
            "modified": portfolio_rec.get("Modified", ""),
            "modifiedBy": portfolio_rec.get("Modified By", ""),
        }

    start_str = fmt_date(project_start) or ""
    end_str = fmt_date(project_end) or ""
    subtitle_parts = [f"Project ID {pid}"]
    if start_str and end_str:
        try:
            s = datetime.strptime(start_str, "%Y-%m-%d")
            e = datetime.strptime(end_str, "%Y-%m-%d")
            days = (e - s).days
            subtitle_parts.append(f"{s.strftime('%b %Y')} \u2013 {e.strftime('%b %Y')}")
            subtitle_parts.append(f"{days} business days")
        except ValueError:
            pass

    project_label = portfolio_rec.get("Project", project_name) if portfolio_rec else project_name

    return {
        "projectId": pid,
        "projectName": project_label,
        "subtitle": " \u2022 ".join(subtitle_parts),
        "projectStart": fmt_date(project_start),
        "projectEnd": fmt_date(project_end),
        "status": status,
        "tasks": tasks,
    }

def parse_xlsx(filepath, portfolio_data):
    """Parse a project master xlsx and return a list of (pid, json_data) tuples.
    A single file may contain one or many projects, split by the Phase column."""
    result = read_rows(filepath)
    if result[0] is None:
        return []

    _cm, rows, fmt_type = result
    print(f"    Format: {fmt_type}, {len(rows)} rows")
    groups = group_by_project(rows, fmt_type)
    n_groups = len(groups)
    if n_groups > 1:
        print(f"    Found {n_groups} projects (by Phase column)")

    results = []
    for phase_label, proj_rows in groups.items():
        tasks, proj_name, proj_start, proj_end = build_tasks(proj_rows, fmt_type)

        # For master format, the Phase column is "{id} - {name}" and there is no
        # indent-0 "project" row. Synthesize the project row from Phase label + date range.
        if not proj_name and fmt_type == "master":
            # Extract project name from phase label: "1356 - UKG Planning & Implementation"
            m = re.match(r'^(\d+)\s*-\s*(.+)$', phase_label)
            if m:
                proj_name = m.group(2).strip()
            else:
                proj_name = phase_label

            # Compute start/end from min/max of all task dates
            all_starts = [parseLocal(r["start"]) for r in proj_rows if r["start"]]
            all_ends = [parseLocal(r["end"]) for r in proj_rows if r["end"]]
            proj_start = min(all_starts) if all_starts else None
            proj_end = max(all_ends) if all_ends else None

            # Compute overall pct as average of non-milestone tasks
            non_ms = [t for t in tasks if t["type"] not in ("milestone",)]
            overall_pct = round(sum(t["pct"] for t in non_ms) / len(non_ms)) if non_ms else 0

            # Insert a synthetic project-level row at the beginning
            proj_task = {
                "id": "project",
                "name": proj_name,
                "type": "project",
                "start": fmt_date(proj_start),
                "end": fmt_date(proj_end),
                "pct": overall_pct,
                "responsible": "",
                "phase": "project",
            }
            tasks.insert(0, proj_task)

        if not proj_name or not tasks:
            print(f"    [skip] No project data for Phase='{phase_label}'")
            continue

        # Try matching against portfolio. For master format, also try "{id} - {name}".
        pid, portfolio_rec = find_project_id(proj_name, portfolio_data)

        # If no match, try extracting the ID from the phase label
        if not pid:
            m = re.match(r'^(\d+)\s*-', phase_label)
            if m:
                candidate_id = m.group(1)
                for p in portfolio_data:
                    if (p.get("Project Id", "") or "").strip() == candidate_id:
                        pid = candidate_id
                        portfolio_rec = p
                        break

        if not pid:
            print(f"    [warn] No portfolio match for '{proj_name}' (Phase: {phase_label})")
            m = re.match(r'^(\d+)', phase_label)
            pid = m.group(1) if m else re.sub(r'[^a-zA-Z0-9_-]', '_', phase_label)
            portfolio_rec = {}

        json_data = build_project_json(pid, proj_name, proj_start, proj_end, tasks, portfolio_rec)
        results.append((pid, json_data))

    return results

def parseLocal(dt):
    """Parse a date value (datetime or string) into a datetime object."""
    if dt is None:
        return None
    if isinstance(dt, datetime):
        return dt
    try:
        return datetime.strptime(str(dt)[:10], "%Y-%m-%d")
    except (ValueError, TypeError):
        return None

# ── Main ──────────────────────────────────────────────────────────────
def main():
    print("=" * 60)
    print("Project Master Import Pipeline")
    print("=" * 60)

    # Check for --local flag to skip SharePoint download
    local_only = "--local" in sys.argv

    portfolio_data = load_portfolio()
    print(f"Loaded {len(portfolio_data)} projects from portfolio-data.json\n")

    if local_only:
        print("Running in local mode (--local), skipping SharePoint download.\n")
        xlsx_files = [
            os.path.join(DOWNLOAD_DIR, f)
            for f in os.listdir(DOWNLOAD_DIR)
            if f.lower().endswith(".xlsx")
        ]
        # Also check workspace root for xlsx files
        for f in os.listdir(BASE_DIR):
            fp = os.path.join(BASE_DIR, f)
            if f.lower().endswith(".xlsx") and fp not in xlsx_files:
                xlsx_files.append(fp)
    else:
        headers = authenticate()
        xlsx_files = download_files(headers)

    print(f"\nProcessing {len(xlsx_files)} Excel file(s)...\n")

    created = []
    for fp in xlsx_files:
        fname = os.path.basename(fp)
        print(f"  Parsing: {fname}")
        projects = parse_xlsx(fp, portfolio_data)
        if not projects:
            print(f"    -> skipped")
            continue
        for pid, json_data in projects:
            out_path = os.path.join(PROJECTS_DIR, f"{pid}.json")
            with open(out_path, "w", encoding="utf-8") as f:
                json.dump(json_data, f, indent=2, ensure_ascii=False)
            n_tasks = len(json_data["tasks"])
            print(f"    -> projects/{pid}.json ({n_tasks} tasks)")
            created.append(pid)

    print(f"\n{'=' * 60}")
    print(f"Done! Created/updated {len(created)} project file(s): {', '.join(created)}")
    print(f"Restart serve.py and refresh portfolio.html to see new tabs.")
    print(f"{'=' * 60}")

if __name__ == "__main__":
    main()
