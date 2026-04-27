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

# CELL ********************

# METADATA ********************

# META {
# META   "language": "python",
# META   "language_group": "synapse_pyspark"
# META }

# Step 1: Print received parameters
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

# Step 2: Fetch data from USDA API
import requests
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

data = resp.json()
records = data.get("results", [])
print(f"Records returned: {len(records)}")

# CELL ********************

# METADATA ********************

# META {
# META   "language": "python",
# META   "language_group": "synapse_pyspark"
# META }

# Step 3: Convert to Spark DataFrame and write to Delta table
from pyspark.sql import Row
from pyspark.sql.functions import lit, current_timestamp

if len(records) > 0:
    # Add metadata columns
    ingest_time = datetime.utcnow().isoformat()
    
    # Convert records to Spark DataFrame
    df = spark.createDataFrame(records)
    
    # Add ingestion metadata
    df = df.withColumn("_ingest_timestamp", current_timestamp())
    df = df.withColumn("_report_id", lit(report_id))
    df = df.withColumn("_slug_id", lit(slug_id))
    
    # Show sample
    print("Sample data:")
    df.select("report_date", "slug_id", "_ingest_timestamp").show(5, truncate=False)
    
    # Get unique report dates
    report_dates = [row.report_date for row in df.select("report_date").distinct().collect()]
    print(f"Report dates in data: {sorted(report_dates, reverse=True)[:5]}")
    
    # Write to Delta table (append mode)
    table_path = "Tables/usda_mpr_raw"
    df.write.format("delta").mode("append").save(table_path)
    
    print(f"Written {df.count()} records to {table_path}")
else:
    print("No records to write")

# CELL ********************

# METADATA ********************

# META {
# META   "language": "python",
# META   "language_group": "synapse_pyspark"
# META }

print("=" * 50)
print("NOTEBOOK COMPLETED SUCCESSFULLY")
print("=" * 50)
