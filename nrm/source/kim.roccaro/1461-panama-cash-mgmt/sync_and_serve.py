"""
sync_and_serve.py — Single process that:
  1. Authenticates to SharePoint (device-flow, then caches token)
  2. Polls the PROJECT MASTER folder for new/changed xlsx files
  3. Downloads, parses, and generates projects/*.json automatically
  4. Serves the dashboard on http://localhost:8080

Run:  python sync_and_serve.py
       --poll-minutes 5      (default: 5 minutes between checks)
       --port 8080            (default: 8080)
       --local                (skip SharePoint, only serve local files)

Resources just drop an xlsx in the SharePoint folder and it appears
on the dashboard after the next poll cycle.
"""

import http.server
import json
import os
import re
import sys
import threading
import time
from datetime import datetime

try:
    import openpyxl
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "openpyxl", "-q"])
    import openpyxl

try:
    import requests as req_lib
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "requests", "-q"])
    import requests as req_lib

# ── Paths ─────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DOWNLOAD_DIR = os.path.join(BASE_DIR, "downloads")
PROJECTS_DIR = os.path.join(BASE_DIR, "projects")
PORTFOLIO_JSON = os.path.join(BASE_DIR, "portfolio-data.json")
os.makedirs(DOWNLOAD_DIR, exist_ok=True)
os.makedirs(PROJECTS_DIR, exist_ok=True)

# ── SharePoint config ─────────────────────────────────────────────────
SITE_URL = "https://seaboardcorp.sharepoint.com/sites/CorporateVerticalProjectDocumentation"
TENANT_ID = "cdc5aeea-15c5-4db6-b079-fcadd2505dc2"
CLIENT_ID = "31359c7f-bd7e-475c-86db-fdb8c937548e"
DOC_LIBRARY = "Project Documentation"
FOLDER_PATH = "Program Files/PROJECT MASTER"

# ══════════════════════════════════════════════════════════════════════
# AUTHENTICATION (via Azure CLI — no app registration needed)
# ══════════════════════════════════════════════════════════════════════
_headers = None
_token_expiry = None

def authenticate(silent_only=False):
    """Get a SharePoint access token using Azure CLI (az account get-access-token).
    Requires: az login has been run and the user has SharePoint access.
    The token is cached and refreshed when it expires."""
    global _headers, _token_expiry
    import subprocess as _sp

    # Return cached token if still valid (with 5-min buffer)
    if _headers and _token_expiry:
        try:
            remaining = (datetime.strptime(_token_expiry, "%Y-%m-%d %H:%M:%S") - datetime.now()).total_seconds()
            if remaining > 300:
                return _headers
        except ValueError:
            pass

    # Find az CLI — check common paths if not in PATH
    az_cmd = "az"
    az_paths = [
        r"C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin\az.cmd",
        r"C:\Program Files (x86)\Microsoft SDKs\Azure\CLI2\wbin\az.cmd",
    ]
    for p in az_paths:
        if os.path.exists(p):
            az_cmd = p
            break

    try:
        result = _sp.run(
            [az_cmd, "account", "get-access-token",
             "--resource", "https://seaboardcorp.sharepoint.com",
             "--query", "{accessToken:accessToken,expiresOn:expiresOn}",
             "-o", "json"],
            capture_output=True, text=True, timeout=30
        )
        if result.returncode != 0:
            err = result.stderr.strip()
            if not silent_only:
                print(f"  [auth] Azure CLI error: {err}")
                print("  [auth] Run 'az login' to authenticate, then restart.")
            return None

        token_data = json.loads(result.stdout)
        _headers = {
            "Authorization": "Bearer " + token_data["accessToken"],
            "Accept": "application/json;odata=verbose"
        }
        _token_expiry = token_data.get("expiresOn", "")
        return _headers

    except FileNotFoundError:
        if not silent_only:
            print("  [auth] Azure CLI (az) not found. Install it or run in --local mode.")
        return None
    except Exception as e:
        if not silent_only:
            print(f"  [auth] Error: {e}")
        return None

# ══════════════════════════════════════════════════════════════════════
# SHAREPOINT SYNC
# ══════════════════════════════════════════════════════════════════════
def list_remote_files(headers):
    """List xlsx files in the SharePoint PROJECT MASTER folder."""
    server_relative_url = (
        f"/sites/CorporateVerticalProjectDocumentation/{DOC_LIBRARY}/{FOLDER_PATH}"
    )
    api_url = (
        f"{SITE_URL}/_api/web/GetFolderByServerRelativeUrl('{server_relative_url}')"
        f"/Files?$select=Name,ServerRelativeUrl,TimeLastModified,Length"
        f"&$orderby=TimeLastModified desc"
    )
    resp = req_lib.get(api_url, headers=headers, timeout=30)
    if resp.status_code != 200:
        print(f"  [sync] Error listing files: {resp.status_code}")
        return []
    files = resp.json().get("d", {}).get("results", [])
    return [f for f in files if f["Name"].lower().endswith(".xlsx")]

def download_if_changed(file_info, headers):
    """Download an xlsx if it's new or modified. Returns local path or None."""
    name = file_info["Name"]
    remote_modified = file_info["TimeLastModified"]
    local_path = os.path.join(DOWNLOAD_DIR, name)

    if os.path.exists(local_path):
        local_mtime = datetime.fromtimestamp(os.path.getmtime(local_path))
        try:
            remote_dt = datetime.fromisoformat(
                remote_modified.replace("Z", "").replace("T", " ").split("+")[0]
            )
            if local_mtime >= remote_dt:
                return None  # Up to date
        except ValueError:
            pass  # Download if we can't parse the date

    dl_url = (
        f"{SITE_URL}/_api/web/GetFileByServerRelativeUrl"
        f"('{file_info['ServerRelativeUrl']}')/$value"
    )
    dl_resp = req_lib.get(dl_url, headers=headers, timeout=60)
    if dl_resp.status_code == 200:
        with open(local_path, "wb") as out:
            out.write(dl_resp.content)
        return local_path
    else:
        print(f"  [sync] Download failed for {name}: {dl_resp.status_code}")
        return None

def sync_from_sharepoint(first_run=False):
    """Check SharePoint for new/changed files. Returns True if any files changed."""
    headers = authenticate(silent_only=not first_run)
    if not headers:
        if first_run:
            print("  [sync] Auth failed. Running with local files only.")
            print("         Place xlsx files in the downloads/ folder manually,")
            print("         or restart to try authentication again.\n")
        return False

    remote_files = list_remote_files(headers)
    if not remote_files:
        return False

    changed = False
    for f in remote_files:
        result = download_if_changed(f, headers)
        if result:
            print(f"  [sync] Downloaded: {f['Name']}")
            changed = True

    return changed

# ══════════════════════════════════════════════════════════════════════
# IMPORT PIPELINE (from import_projects.py)
# ══════════════════════════════════════════════════════════════════════
PHASE_MAP = {
    "phase 1": "discovery", "discovery": "discovery",
    "phase 2": "requirements", "requirements": "requirements",
    "phase 3": "design", "design": "design",
    "phase 4": "build", "build": "build",
    "phase 5": "test", "test": "test",
    "phase 6": "close", "close": "close",
}

COLUMN_ALIASES = {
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
}

def detect_phase(task_name):
    lower = task_name.strip().lower()
    for key, val in PHASE_MAP.items():
        if key in lower:
            return val
    return None

def classify_task_by_indent(name_raw, milestone_col, indent_level, deliverable_id):
    if str(milestone_col or "").strip().lower() == "yes":
        return "milestone"
    if indent_level == 0:
        return "project"
    if indent_level <= 3:
        return "phase" if detect_phase(name_raw) else "milestone"
    if indent_level <= 6:
        return "summary"
    return "task"

def classify_task_by_columns(name, milestone_col, summary_col, activity_cat):
    if str(milestone_col or "").strip().lower() == "yes" or \
       str(activity_cat or "").strip().lower() in ("milestone", "kpms"):
        return "milestone"
    if str(summary_col or "").strip().lower() == "yes":
        return "phase" if detect_phase(name) else "summary"
    return "task"

def fmt_date(dt):
    if dt is None:
        return None
    if isinstance(dt, datetime):
        return dt.strftime("%Y-%m-%d")
    if isinstance(dt, str):
        return dt[:10] if len(dt) >= 10 else dt
    return str(dt)

def parse_local_date(dt):
    if dt is None:
        return None
    if isinstance(dt, datetime):
        return dt
    try:
        return datetime.strptime(str(dt)[:10], "%Y-%m-%d")
    except (ValueError, TypeError):
        return None

def resolve_columns(raw_headers):
    mapping = {}
    for canon, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            if alias in raw_headers:
                mapping[canon] = raw_headers[alias]
                break
    return mapping

def load_portfolio():
    if not os.path.exists(PORTFOLIO_JSON):
        return []
    with open(PORTFOLIO_JSON, "r", encoding="utf-8") as f:
        return json.load(f)

def find_project_id(project_name, portfolio_data):
    clean = project_name.strip().lower().replace("\u2014", "-").replace("\u2013", "-")
    for p in portfolio_data:
        pname = (p.get("Project", "") or "").strip().lower().replace("\u2014", "-").replace("\u2013", "-")
        if pname == clean:
            return p["Project Id"].strip(), p
    for p in portfolio_data:
        pname = (p.get("Project", "") or "").strip().lower().replace("\u2014", "-").replace("\u2013", "-")
        if clean in pname or pname in clean:
            return p["Project Id"].strip(), p
    return None, None

def read_rows(filepath):
    wb = openpyxl.load_workbook(filepath, data_only=True)
    ws = wb[wb.sheetnames[0]]
    raw_headers = {}
    for cell in ws[1]:
        if cell.value:
            raw_headers[str(cell.value).strip()] = cell.column - 1
    cm = resolve_columns(raw_headers)
    if "task_name" not in cm or "start" not in cm or "finish" not in cm or "pct" not in cm:
        return None, None, None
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
        r = {
            "name_raw": name_raw, "name_clean": name_raw.strip(),
            "indent": len(name_raw) - len(name_raw.lstrip()),
            "phase_col": str(cell_val(row, "phase_col")).strip() if cell_val(row, "phase_col") else None,
            "milestone": cell_val(row, "milestone"),
            "deliverable": cell_val(row, "deliverable"),
            "responsible": resp,
            "pct_raw": cell_val(row, "pct") or 0,
            "start": cell_val(row, "start"), "end": cell_val(row, "finish"),
            "bstart": cell_val(row, "bstart"), "bend": cell_val(row, "bfinish"),
        }
        if fmt_type == "master":
            r["data_date"] = cell_val(row, "data_date")
            r["summary_col"] = cell_val(row, "summary")
            r["activity_cat"] = cell_val(row, "activity_cat")
        rows.append(r)
    return cm, rows, fmt_type

def group_by_project(rows, fmt_type):
    phase_order, seen = [], set()
    for r in rows:
        pv = r["phase_col"]
        if pv and pv not in seen:
            phase_order.append(pv)
            seen.add(pv)
    if not phase_order:
        return {"default": rows}
    if len(phase_order) == 1 and fmt_type == "panama":
        return {phase_order[0]: rows}
    all_groups = {pv: [] for pv in phase_order}
    for r in rows:
        pv = r["phase_col"] or phase_order[0]
        if pv in all_groups:
            all_groups[pv].append(r)
    if fmt_type != "master":
        return all_groups
    # Master: keep only latest Data_Date per project
    result = {}
    for pv, proj_rows in all_groups.items():
        max_date = None
        for r in proj_rows:
            dd = r.get("data_date")
            if dd is not None:
                dd_str = fmt_date(dd)
                if max_date is None or dd_str > max_date:
                    max_date = dd_str
        result[pv] = [r for r in proj_rows if fmt_date(r.get("data_date")) == max_date] if max_date else proj_rows
    return result

def build_tasks(rows, fmt_type):
    tasks, project_name, project_start, project_end = [], None, None, None
    current_phase_key, phase_counter, task_counter = "project", 0, 0
    for r in rows:
        name_raw, name_clean, indent = r["name_raw"], r["name_clean"], r["indent"]
        pct = 0
        if r["pct_raw"] is not None:
            try:
                pct_f = float(r["pct_raw"])
                pct = round(pct_f * 100) if pct_f <= 1 else round(pct_f)
            except (ValueError, TypeError):
                pct = 0
        if fmt_type == "master":
            task_type = classify_task_by_columns(name_clean, r["milestone"], r.get("summary_col"), r.get("activity_cat"))
        else:
            task_type = classify_task_by_indent(name_raw, r["milestone"], indent, r["deliverable"])
        detected = detect_phase(name_clean)
        if task_type == "phase" and detected:
            current_phase_key = detected
            phase_counter += 1
        if task_type == "project":
            tid, project_name, project_start, project_end = "project", name_clean, r["start"], r["end"]
        elif task_type == "phase":
            tid = f"p{phase_counter}"
        elif task_type == "milestone":
            tid = f"ms-{len(tasks)}"
        elif task_type == "summary" and r["deliverable"]:
            tid = str(r["deliverable"]).lower().replace(".", "")
        else:
            task_counter += 1
            tid = f"{str(r['deliverable']).lower().replace('.', '')}-t{task_counter}" if r["deliverable"] else f"t{task_counter}"
        phase_for_task = current_phase_key if task_type != "project" else "project"
        task_obj = {
            "id": tid, "name": name_clean, "type": task_type,
            "start": fmt_date(r["start"]), "end": fmt_date(r["end"]),
            "pct": pct, "responsible": str(r["responsible"] or "").strip(),
            "phase": phase_for_task,
        }
        if r["deliverable"]:
            task_obj["deliverable"] = str(r["deliverable"]).strip()
        if r["bstart"]:
            task_obj["bStart"] = fmt_date(r["bstart"])
        if r["bend"]:
            task_obj["bEnd"] = fmt_date(r["bend"])
        tasks.append(task_obj)
    return tasks, project_name, project_start, project_end

def build_project_json(pid, project_name, project_start, project_end, tasks, portfolio_rec):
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
    start_str, end_str = fmt_date(project_start) or "", fmt_date(project_end) or ""
    subtitle_parts = [f"Project ID {pid}"]
    if start_str and end_str:
        try:
            s = datetime.strptime(start_str, "%Y-%m-%d")
            e = datetime.strptime(end_str, "%Y-%m-%d")
            subtitle_parts.append(f"{s.strftime('%b %Y')} \u2013 {e.strftime('%b %Y')}")
            subtitle_parts.append(f"{(e - s).days} business days")
        except ValueError:
            pass
    project_label = portfolio_rec.get("Project", project_name) if portfolio_rec else project_name
    return {
        "projectId": pid, "projectName": project_label,
        "subtitle": " \u2022 ".join(subtitle_parts),
        "projectStart": fmt_date(project_start), "projectEnd": fmt_date(project_end),
        "status": status, "tasks": tasks,
    }

def import_xlsx(filepath, portfolio_data):
    """Parse a single xlsx file. Returns list of (pid, json_data)."""
    result = read_rows(filepath)
    if result[0] is None:
        return []
    _cm, rows, fmt_type = result
    groups = group_by_project(rows, fmt_type)
    results = []
    for phase_label, proj_rows in groups.items():
        tasks, proj_name, proj_start, proj_end = build_tasks(proj_rows, fmt_type)
        if not proj_name and fmt_type == "master":
            m = re.match(r'^(\d+)\s*-\s*(.+)$', phase_label)
            proj_name = m.group(2).strip() if m else phase_label
            all_starts = [parse_local_date(r["start"]) for r in proj_rows if r["start"]]
            all_ends = [parse_local_date(r["end"]) for r in proj_rows if r["end"]]
            proj_start = min(s for s in all_starts if s) if any(all_starts) else None
            proj_end = max(e for e in all_ends if e) if any(all_ends) else None
            non_ms = [t for t in tasks if t["type"] != "milestone"]
            overall_pct = round(sum(t["pct"] for t in non_ms) / len(non_ms)) if non_ms else 0
            tasks.insert(0, {
                "id": "project", "name": proj_name, "type": "project",
                "start": fmt_date(proj_start), "end": fmt_date(proj_end),
                "pct": overall_pct, "responsible": "", "phase": "project",
            })
        if not proj_name or not tasks:
            continue
        pid, portfolio_rec = find_project_id(proj_name, portfolio_data)
        if not pid:
            m = re.match(r'^(\d+)\s*-', phase_label)
            if m:
                candidate_id = m.group(1)
                for p in portfolio_data:
                    if (p.get("Project Id", "") or "").strip() == candidate_id:
                        pid, portfolio_rec = candidate_id, p
                        break
        if not pid:
            m = re.match(r'^(\d+)', phase_label)
            pid = m.group(1) if m else re.sub(r'[^a-zA-Z0-9_-]', '_', phase_label)
            portfolio_rec = {}
        results.append((pid, build_project_json(pid, proj_name, proj_start, proj_end, tasks, portfolio_rec)))
    return results

def run_import():
    """Import all xlsx files from downloads/ and workspace root into projects/."""
    portfolio_data = load_portfolio()
    xlsx_files = []
    if os.path.isdir(DOWNLOAD_DIR):
        for f in os.listdir(DOWNLOAD_DIR):
            if f.lower().endswith(".xlsx"):
                xlsx_files.append(os.path.join(DOWNLOAD_DIR, f))
    for f in os.listdir(BASE_DIR):
        fp = os.path.join(BASE_DIR, f)
        if f.lower().endswith(".xlsx") and fp not in xlsx_files:
            xlsx_files.append(fp)
    if not xlsx_files:
        return []
    created = []
    for fp in xlsx_files:
        projects = import_xlsx(fp, portfolio_data)
        for pid, json_data in projects:
            out_path = os.path.join(PROJECTS_DIR, f"{pid}.json")
            with open(out_path, "w", encoding="utf-8") as f:
                json.dump(json_data, f, indent=2, ensure_ascii=False)
            created.append(pid)
    return created

# ══════════════════════════════════════════════════════════════════════
# HTTP SERVER
# ══════════════════════════════════════════════════════════════════════
class DashboardHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()

    def do_GET(self):
        if self.path == '/api/project-pages':
            project_ids = []
            if os.path.isdir(PROJECTS_DIR):
                for f in sorted(os.listdir(PROJECTS_DIR)):
                    if f.endswith('.json') and re.match(r'^[\w.\-]+\.json$', f):
                        project_ids.append(f[:-5])
            body = json.dumps(project_ids).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path == '/api/sync-status':
            body = json.dumps({
                "lastSync": _last_sync_time,
                "projectCount": len(os.listdir(PROJECTS_DIR)) if os.path.isdir(PROJECTS_DIR) else 0,
                "pollMinutes": _poll_minutes,
                "sharePointConnected": _headers is not None,
            }).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def log_message(self, format, *args):
        # Suppress routine request logs to keep console clean
        if '/api/' not in str(args[0]):
            return
        super().log_message(format, *args)

# ══════════════════════════════════════════════════════════════════════
# BACKGROUND POLLER
# ══════════════════════════════════════════════════════════════════════
_last_sync_time = None
_poll_minutes = 5

def poll_loop(interval_minutes, local_mode):
    """Background thread: poll SharePoint and re-import periodically."""
    global _last_sync_time
    while True:
        try:
            changed = False
            if not local_mode:
                changed = sync_from_sharepoint(first_run=False)
            if changed:
                print(f"  [poll] New files detected. Re-importing...")
                created = run_import()
                if created:
                    print(f"  [poll] Updated projects: {', '.join(created)}")
            _last_sync_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        except Exception as e:
            print(f"  [poll] Error: {e}")
        time.sleep(interval_minutes * 60)

# ══════════════════════════════════════════════════════════════════════
# MAIN
# ══════════════════════════════════════════════════════════════════════
def main():
    global _poll_minutes
    import argparse
    parser = argparse.ArgumentParser(description="SharePoint sync + dashboard server")
    parser.add_argument("--poll-minutes", type=int, default=5, help="Minutes between SharePoint checks (default: 5)")
    parser.add_argument("--port", type=int, default=8080, help="HTTP port (default: 8080)")
    parser.add_argument("--local", action="store_true", help="Skip SharePoint, serve local files only")
    args = parser.parse_args()
    _poll_minutes = args.poll_minutes

    print("=" * 60)
    print("  Project Dashboard — Sync & Serve")
    print("=" * 60)
    print(f"  Port:            {args.port}")
    print(f"  Poll interval:   {args.poll_minutes} min")
    print(f"  SharePoint sync: {'OFF (local mode)' if args.local else 'ON'}")
    print(f"  Dashboard URL:   http://localhost:{args.port}/portfolio.html")
    print("=" * 60 + "\n")

    # Step 1: Initial SharePoint sync (with interactive auth if needed)
    if not args.local:
        print("[startup] Connecting to SharePoint...")
        changed = sync_from_sharepoint(first_run=True)
        if changed:
            print("[startup] New files downloaded from SharePoint.")

    # Step 2: Import all xlsx files
    print("[startup] Importing project files...")
    created = run_import()
    if created:
        print(f"[startup] Loaded {len(created)} project(s): {', '.join(created)}")
    else:
        print("[startup] No project files found. Place xlsx files in downloads/ or connect SharePoint.")

    _last_sync_time_val = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    global _last_sync_time
    _last_sync_time = _last_sync_time_val

    # Step 3: Start background poller
    if not args.local:
        poller = threading.Thread(
            target=poll_loop,
            args=(args.poll_minutes, args.local),
            daemon=True
        )
        poller.start()
        print(f"[startup] Background poller started (every {args.poll_minutes} min)\n")

    # Step 4: Start HTTP server
    os.chdir(BASE_DIR)
    server = http.server.HTTPServer(('', args.port), DashboardHandler)
    print(f"[ready] Serving at http://localhost:{args.port}/portfolio.html")
    print(f"        Press Ctrl+C to stop.\n")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[shutdown] Server stopped.")
        server.server_close()

if __name__ == "__main__":
    main()
