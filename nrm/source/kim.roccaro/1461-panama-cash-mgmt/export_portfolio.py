import openpyxl, json, glob, os

project_dir = r"C:\Users\kim.roccaro\source\repos\1461 Panama Cash Mgmt"
candidates = glob.glob(os.path.join(project_dir, "query*.xlsx"))
path = max(candidates, key=os.path.getmtime)
print(f"Reading: {path}")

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
            proj[headers[i]] = str(val).strip()
    projects.append(proj)

out_path = os.path.join(project_dir, "portfolio-data.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(projects, f, indent=2, default=str)
print(f"Written {len(projects)} projects to: {out_path}")
wb.close()
