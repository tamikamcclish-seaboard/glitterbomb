import openpyxl

path = r"C:\Users\kim.roccaro\source\repos\1461 Panama Cash Mgmt\query - 2026-04-03T104956.406.xlsx"
wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
ws = wb[wb.sheetnames[0]]

headers = []
for row in ws.iter_rows(min_row=1, max_row=1, values_only=True):
    headers = [str(h).strip() if h else f"col{i}" for i, h in enumerate(row)]

for row in ws.iter_rows(min_row=2, values_only=True):
    pid = str(row[0]).strip() if row[0] else ""
    if "1461" in pid:
        print("*** PROJECT 1461 FOUND ***")
        for i, val in enumerate(row):
            if val is not None:
                print(f"  {headers[i]}: {val}")
        break

wb.close()
