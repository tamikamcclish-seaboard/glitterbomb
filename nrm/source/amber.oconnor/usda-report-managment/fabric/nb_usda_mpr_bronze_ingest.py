# Fabric notebook source

# METADATA ********************

# META {
# META   "kernel_info": {
# META     "name": "synapse_pyspark"
# META   },
# META   "dependencies": {
# META     "lakehouse": {
# META       "default_lakehouse": "e78dfae7-30c6-4a63-a937-e08df5eba419",
# META       "default_lakehouse_name": "lh_sales_hub_bronze_usda_mpr_raw",
# META       "default_lakehouse_workspace_id": "3432c18a-242c-4924-9a8d-4082c8a79b56",
# META       "known_lakehouses": [
# META         {
# META           "id": "e78dfae7-30c6-4a63-a937-e08df5eba419"
# META         }
# META       ]
# META     }
# META   }
# META }

# CELL ********************

# METADATA ********************

# META {
# META   "language": "python",
# META   "language_group": "synapse_pyspark",
# META   "tags": ["parameters"]
# META }

# Parameters - Fabric injects values here when triggered via Job Scheduler
report_id = ""
slug_id = ""
start_date = ""
end_date = ""
run_id = ""

# CELL ********************

# METADATA ********************

# META {
# META   "language": "python",
# META   "language_group": "synapse_pyspark"
# META }

# Step 1: Load parameters from OneLake if not injected
import json, glob

if not slug_id or slug_id.strip() == "":
    # Parameters were not injected - read from OneLake run_requests file
    run_requests_path = "/lakehouse/default/Files/run_requests"
    
    if run_id and run_id.strip() != "":
        # Specific run_id provided
        file_path = f"{run_requests_path}/{run_id}.json"
    else:
        # No run_id either - find the most recent file
        import os
        files = glob.glob(f"{run_requests_path}/*.json")
        if files:
            file_path = max(files, key=os.path.getmtime)
        else:
            file_path = None

    if file_path:
        try:
            with open(file_path, "r") as f:
                params = json.load(f)
            report_id = params.get("report_id", "")
            slug_id = params.get("slug_id", "")
            start_date = params.get("start_date", "")
            end_date = params.get("end_date", "")
            frequency = params.get("frequency", "")
            is_for_prior_day = params.get("is_for_prior_day", "")
            day_of_week = params.get("day_of_week", "")
            print(f"Loaded parameters from OneLake: {file_path}")
        except Exception as e:
            print(f"WARNING: Failed to read run request file: {e}")
    else:
        print("WARNING: No run request file found in OneLake")

print("=" * 50)
print("USDA MPR Bronze Ingest")
print("=" * 50)
print(f"report_id: '{report_id}'")
print(f"slug_id: '{slug_id}'")
print(f"start_date: '{start_date}'")
print(f"end_date: '{end_date}'")

# CELL ********************

# METADATA ********************

# META {
# META   "language": "python",
# META   "language_group": "synapse_pyspark"
# META }

# Step 2: Fetch data from USDA API and save raw JSON to lakehouse Files
import requests, os
from datetime import datetime

# Only apply date filter if dates were explicitly passed
has_date_filter = (start_date and start_date.strip()) or (end_date and end_date.strip())

if has_date_filter:
    if not start_date or start_date.strip() == "":
        start_date = end_date
    if not end_date or end_date.strip() == "":
        end_date = start_date
    print(f"Date filter: {start_date} to {end_date}")
else:
    print("No date filter - fetching ALL available data")

raw_json = None
if slug_id and slug_id.strip() != "":
    # Build API URL
    api_url = f"https://mpr.datamart.ams.usda.gov/services/v1.1/reports/{slug_id}"
    if has_date_filter:
        api_url += f"?q=report_date={start_date}:{end_date}"

    print(f"API URL: {api_url}")

    # Fetch data
    resp = requests.get(api_url, timeout=60)
    print(f"API Status: {resp.status_code}")

    if resp.status_code != 200:
        raise Exception(f"API request failed with status {resp.status_code}")

    raw_json = resp.text
    data = resp.json()
    record_count = len(data.get("results", []))
    print(f"Records in response: {record_count}")
else:
    print("No slug_id provided - skipping API fetch")

# CELL ********************

# METADATA ********************

# META {
# META   "language": "python",
# META   "language_group": "synapse_pyspark"
# META }

# Step 3: Save raw JSON to lakehouse Files
import os
from datetime import datetime

if raw_json:
    # Build file path: Files/usda_mpr_raw/{slug_id}/{YYYY-MM-DD}_{slug_id}.json
    ingest_ts = datetime.utcnow().strftime("%Y-%m-%dT%H%M%S")
    folder_path = f"/lakehouse/default/Files/usda_mpr_raw/{slug_id}"
    file_name = f"{ingest_ts}_{slug_id}.json"
    file_path = f"{folder_path}/{file_name}"

    # Create folder if needed
    os.makedirs(folder_path, exist_ok=True)

    # Write raw JSON
    with open(file_path, "w") as f:
        f.write(raw_json)

    file_size_kb = os.path.getsize(file_path) / 1024
    print(f"Saved raw JSON to: {file_path}")
    print(f"File size: {file_size_kb:.1f} KB")
else:
    print("No data to save")

# CELL ********************

# METADATA ********************

# META {
# META   "language": "python",
# META   "language_group": "synapse_pyspark"
# META }

print("=" * 50)
print("NOTEBOOK COMPLETED SUCCESSFULLY")
print("=" * 50)
