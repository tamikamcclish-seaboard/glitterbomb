import openpyxl, json, glob, os

# Find the most recent query export file
project_dir = r"C:\Users\kim.roccaro\source\repos\1461 Panama Cash Mgmt"
candidates = glob.glob(os.path.join(project_dir, "query*.xlsx"))
if not candidates:
    print("ERROR: No query*.xlsx file found in project folder")
    exit(1)
path = max(candidates, key=os.path.getmtime)
print(f"Reading: {path}")

wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
ws = wb[wb.sheetnames[0]]

headers = []
for row in ws.iter_rows(min_row=1, max_row=1, values_only=True):
    headers = [str(h).strip() if h else f"col{i}" for i, h in enumerate(row)]

for row in ws.iter_rows(min_row=2, values_only=True):
    pid = str(row[0]).strip() if row[0] else ""
    if "1461" in pid:
        data = {}
        for i, val in enumerate(row):
            if val is not None:
                data[headers[i]] = str(val)
        out_path = os.path.join(project_dir, "project-status.json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        print(f"Written to: {out_path}")
        break

wb.close()
