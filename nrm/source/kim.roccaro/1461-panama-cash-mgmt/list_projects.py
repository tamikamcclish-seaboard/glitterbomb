import openpyxl, json

path = r"C:\Users\kim.roccaro\source\repos\1461 Panama Cash Mgmt\query - 2026-04-03T104956.406.xlsx"
wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
ws = wb[wb.sheetnames[0]]

headers = []
for row in ws.iter_rows(min_row=1, max_row=1, values_only=True):
    headers = [str(h).strip() if h else f"col{i}" for i, h in enumerate(row)]

projects = []
for row in ws.iter_rows(min_row=2, values_only=True):
    if row[0] is None:
        continue
    proj = {}
    for i, val in enumerate(row):
        if i < len(headers) and val is not None:
            proj[headers[i]] = str(val)
    projects.append(proj)

print(f"Total projects: {len(projects)}\n")
for p in projects:
    pid = p.get('Project Id', '?')
    name = p.get('Project', '?')
    health = p.get('Project Health', '?')
    status = p.get('Status', '?')
    start = p.get('Planned/Actual Start', '')[:10]
    end = p.get('Planned/Actual Completion Date', '')[:10]
    phase = p.get('Current Phase', '?')
    print(f"  [{pid}] {name[:50]:50s} | Health: {health:15s} | Status: {status} | Phase: {phase} | {start} - {end}")

wb.close()
