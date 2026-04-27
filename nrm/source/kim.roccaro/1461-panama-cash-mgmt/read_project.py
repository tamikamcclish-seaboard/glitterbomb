import openpyxl, json

path = r"C:\Users\kim.roccaro\Seaboard Corporation\Corporate Vertical Project Documentation - PROJECT MASTER\ProjectMaster.xlsx"
wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
print("Sheets:", wb.sheetnames)

for sheet_name in wb.sheetnames:
    ws = wb[sheet_name]
    # Read headers from row 1
    headers = []
    for row in ws.iter_rows(min_row=1, max_row=1, values_only=True):
        headers = [str(h).strip() if h else f"col{i}" for i, h in enumerate(row)]
        break
    print(f"\n=== {sheet_name} ===")
    print(f"Headers: {headers}")
    
    # Find Project Id and Status Comments columns
    pid_col = None
    sc_col = None
    for i, h in enumerate(headers):
        hl = h.lower()
        if "project" in hl and "id" in hl:
            pid_col = i
        if "status" in hl and "comment" in hl:
            sc_col = i
    
    print(f"Project Id col: {pid_col}, Status Comments col: {sc_col}")
    
    if pid_col is not None:
        row_count = 0
        for row in ws.iter_rows(min_row=2, values_only=True):
            row_count += 1
            pid_val = str(row[pid_col]).strip() if row[pid_col] else ""
            if "1461" in pid_val:
                print(f"\n*** FOUND PROJECT 1461 (row {row_count+1}) ***")
                for i, val in enumerate(row):
                    if val is not None:
                        print(f"  {headers[i] if i < len(headers) else f'col{i}'}: {val}")
                break
        else:
            print(f"  (Searched {row_count} rows, 1461 not found)")

wb.close()
