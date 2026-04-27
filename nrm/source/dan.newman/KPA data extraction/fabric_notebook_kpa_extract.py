# Fabric Notebook: KPA API Multi-Dataset Extract to Lakehouse
# Purpose: Fetch multiple datasets from KPA API and load them into Fabric Lakehouse
# Runtime: Fabric Spark (PySpark)
#
# HOW TO USE IN FABRIC:
#   1. Create a new notebook in your Fabric workspace
#   2. Create or attach Lakehouse 'lh_live_hub_bronze_kpa_extract' in
#      workspace 'live-hub-workspace-dev' (or change the FABRIC_* values in Cell 1)
#   3. Set that Lakehouse as the default attachment for the notebook
#   4. Copy each CELL block below into a separate notebook cell (in order)
#   5. Adjust CONFIGURATION values in Cell 1 before running
#   6. Run cells top to bottom. On resume, just re-run from Cell 1 downward --
#      completed forms are skipped automatically when RESUME_FROM_CHECKPOINT = True
#
# NOTE:
#   This exported .py multi-cell format cannot persist Fabric Lakehouse attachment
#   metadata. Cell 4 performs runtime validation and fails fast if the expected
#   catalog/database is not available.
#
# CELLS:
#   Cell 1 - Configuration
#   Cell 2 - Imports and helpers
#   Cell 3 - KPA API functions
#   Cell 4 - Checkpoint / Lakehouse helpers
#   Cell 5 - Fetch forms and users (base datasets)
#   Cell 6 - Fan-out: fetch form details and responses per form
#   Cell 7 - Materialize final Lakehouse tables
#   Cell 8 - Verification queries

# =============================================================================
# CELL 1 -- Configuration
# =============================================================================
# Paste this block into Cell 1 of your Fabric notebook.
# Adjust values here before running any other cell.

# KPA API credentials
import os

# -- Fabric target ------------------------------------------------------------
# This .py notebook export cannot store Fabric Lakehouse attachment metadata.
# Attach the expected Lakehouse in Fabric, then keep these names aligned.
FABRIC_WORKSPACE_NAME          = "live-hub-workspace-dev"
FABRIC_LAKEHOUSE_NAME          = "lh_live_hub_bronze_kpa_extract"
FABRIC_DATABASE_NAME           = "lh_live_hub_bronze_kpa_extract"
FABRIC_CATALOG_NAME            = "spark_catalog"

KPA_FORMS_LIST_URL = "https://api.kpaehs.com/v1/forms.list"
KPA_USERS_LIST_URL = "https://api.kpaehs.com/v1/users.list"
KPA_FORMS_INFO_URL = "https://api.kpaehs.com/v1/forms.info"
KPA_RESPONSES_LIST_URL = "https://api.kpaehs.com/v1/responses.list"

# KPA API Token - read from environment variable
KPA_API_TOKEN = os.environ.get("KPA_API_TOKEN")
if KPA_API_TOKEN is None:
    raise ValueError(
        "KPA_API_TOKEN environment variable not set. "
        "In Fabric, set this in your workspace secret vault or add a cell above this one with: "
        "os.environ['KPA_API_TOKEN'] = 'your-token'"
    )

# -- Output table names -------------------------------------------------------
FORMS_TABLE_NAME               = "bronze_kpa_forms"
USERS_TABLE_NAME               = "bronze_kpa_users"
FORM_DETAILS_TABLE_NAME        = "bronze_kpa_form_details"
RESPONSES_TABLE_NAME           = "bronze_kpa_responses"

# -- Checkpoint table names (staging, safe to drop after a clean full run) ----
PROGRESS_TABLE_NAME            = "stg_kpa_extract_progress"
FAILURES_TABLE_NAME            = "stg_kpa_extract_failures"
FORM_DETAILS_CHECKPOINT_TABLE  = "stg_kpa_form_details_checkpoint"
RESPONSES_CHECKPOINT_TABLE     = "stg_kpa_responses_checkpoint"

# -- Run controls -------------------------------------------------------------
# True  -> skip already-completed form IDs (safe for retry / resume)
# False -> drop all checkpoint tables and start fresh
RESUME_FROM_CHECKPOINT         = True

# Set to an integer (e.g. 10) for a bounded test run; None = all forms
MAX_FORMS                      = None

# Seconds to pause between response pages (reduces rate-limit risk)
RESPONSE_PAGE_DELAY_SECONDS    = 0.5

# API request settings
MAX_RETRIES                    = 5
BACKOFF_SECONDS                = 2

print("Cell 1 complete -- configuration loaded")
print(f"  Workspace:  {FABRIC_WORKSPACE_NAME}")
print(f"  Lakehouse:  {FABRIC_LAKEHOUSE_NAME}")
print(f"  Database:   {FABRIC_DATABASE_NAME}")
print(f"  Catalog:    {FABRIC_CATALOG_NAME}")
print(f"  Resume mode: {RESUME_FROM_CHECKPOINT}")
print(f"  Max forms:   {MAX_FORMS if MAX_FORMS is not None else 'all'}")


# =============================================================================
# CELL 2 -- Imports and shared utilities
# =============================================================================
# Paste this block into Cell 2 of your Fabric notebook.

import requests
import json
import time
from pyspark.sql import SparkSession
from pyspark.sql.functions import lit, current_timestamp
from datetime import datetime
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

HEADERS = {
    "Content-Type": "application/json",
    "User-Agent": "KPA-Fabric-Extract/1.0",
}


def add_metadata(df, dataset_name):
    return (
        df.withColumn("_extraction_timestamp", current_timestamp())
          .withColumn("_source_system", lit("KPA"))
          .withColumn("_dataset", lit(dataset_name))
          .withColumn("_data_domain", lit("live"))
    )


print("Cell 2 complete -- imports and utilities ready")


# =============================================================================
# CELL 3 -- KPA API functions
# =============================================================================
# Paste this block into Cell 3 of your Fabric notebook.

def post_kpa(endpoint_url, payload=None):
    body = {"token": KPA_API_TOKEN}
    if payload:
        body.update(payload)

    for attempt in range(1, MAX_RETRIES + 1):
        response = requests.post(endpoint_url, headers=HEADERS, json=body, timeout=30)
        response.raise_for_status()
        data = response.json()

        if isinstance(data, dict) and data.get("ok") is False:
            error = data.get("error")
            if error == "rate_limit_exceeded" and attempt < MAX_RETRIES:
                wait_seconds = BACKOFF_SECONDS * attempt
                print(f"  Rate limit hit. Retrying in {wait_seconds}s (attempt {attempt}/{MAX_RETRIES})")
                time.sleep(wait_seconds)
                continue
            raise ValueError(f"KPA API error: {data.get('error')} -- {data.get('description')}")

        return data

    raise RuntimeError(f"Exhausted {MAX_RETRIES} retries for: {endpoint_url}")


def extract_records(data, primary_key):
    if primary_key in data and isinstance(data[primary_key], list):
        return data[primary_key]
    if primary_key in data and isinstance(data[primary_key], dict):
        return [data[primary_key]]
    if "data" in data and isinstance(data["data"], list):
        return data["data"]
    if "records" in data and isinstance(data["records"], list):
        return data["records"]
    return [data]


def fetch_forms_list():
    print("  Calling forms.list ...")
    records = extract_records(post_kpa(KPA_FORMS_LIST_URL), "forms")
    print(f"  {len(records)} forms returned")
    return records


def fetch_users_list():
    print("  Calling users.list ...")
    records = extract_records(post_kpa(KPA_USERS_LIST_URL), "users")
    print(f"  {len(records)} users returned")
    return records


def fetch_form_info(form_id):
    data = post_kpa(KPA_FORMS_INFO_URL, {"form_id": form_id})
    records = extract_records(data, "form")
    if not records:
        raise ValueError(f"No form metadata for form_id={form_id}")
    return records[0]


def fetch_responses_for_form(form_id):
    all_responses = []
    current_page = 1

    while True:
        data = post_kpa(KPA_RESPONSES_LIST_URL, {"form_id": form_id, "page": current_page})
        page_responses = extract_records(data, "responses")

        for r in page_responses:
            r["_form_id"] = form_id

        all_responses.extend(page_responses)

        paging = data.get("paging", {}) if isinstance(data, dict) else {}
        last_page = paging.get("last_page", 0) or 0
        if current_page >= last_page or last_page == 0:
            break

        if RESPONSE_PAGE_DELAY_SECONDS > 0:
            time.sleep(RESPONSE_PAGE_DELAY_SECONDS)

        current_page += 1

    return all_responses


print("Cell 3 complete -- KPA API functions defined")


# =============================================================================
# CELL 4 -- Checkpoint and Lakehouse helpers
# =============================================================================
# Paste this block into Cell 4 of your Fabric notebook.

spark = SparkSession.builder.appName("KPA_Extract").getOrCreate()


def resolve_table_name(table_name):
    if "." in table_name:
        return table_name
    return f"{FABRIC_DATABASE_NAME}.{table_name}"


def validate_lakehouse_connection():
    try:
        spark.sql(f"USE CATALOG {FABRIC_CATALOG_NAME}")
    except Exception as error:
        raise RuntimeError(
            f"Fabric catalog '{FABRIC_CATALOG_NAME}' is not available. "
            f"Attach Lakehouse '{FABRIC_LAKEHOUSE_NAME}' from workspace "
            f"'{FABRIC_WORKSPACE_NAME}' or update the FABRIC_* values in Cell 1."
        ) from error

    available_databases = sorted(database.name for database in spark.catalog.listDatabases())
    if FABRIC_DATABASE_NAME not in available_databases:
        visible_databases = ", ".join(available_databases[:10]) or "none"
        raise RuntimeError(
            f"Expected Lakehouse/database '{FABRIC_DATABASE_NAME}' was not found in catalog "
            f"'{FABRIC_CATALOG_NAME}'. Visible databases: {visible_databases}. "
            f"In Fabric, attach Lakehouse '{FABRIC_LAKEHOUSE_NAME}' from workspace "
            f"'{FABRIC_WORKSPACE_NAME}', set it as default, or update the FABRIC_* values in Cell 1."
        )

    spark.catalog.setCurrentDatabase(FABRIC_DATABASE_NAME)
    print(
        f"  Connected to Fabric catalog '{FABRIC_CATALOG_NAME}' and database '{FABRIC_DATABASE_NAME}'"
    )


def table_exists(table_name):
    return spark.catalog.tableExists(resolve_table_name(table_name))


def drop_table(table_name):
    resolved_name = resolve_table_name(table_name)
    if table_exists(table_name):
        spark.sql(f"DROP TABLE {resolved_name}")
        print(f"  Dropped: {resolved_name}")


def initialize_checkpoints():
    if not RESUME_FROM_CHECKPOINT:
        print("  RESUME_FROM_CHECKPOINT = False -- dropping checkpoint tables")
        drop_table(PROGRESS_TABLE_NAME)
        drop_table(FAILURES_TABLE_NAME)
        drop_table(FORM_DETAILS_CHECKPOINT_TABLE)
        drop_table(RESPONSES_CHECKPOINT_TABLE)
    else:
        print("  RESUME_FROM_CHECKPOINT = True -- checkpoint tables preserved")


def load_completed_form_ids():
    if not RESUME_FROM_CHECKPOINT or not table_exists(PROGRESS_TABLE_NAME):
        return set()
    rows = spark.table(resolve_table_name(PROGRESS_TABLE_NAME)).select("form_id").distinct().collect()
    return {str(row["form_id"]) for row in rows}


def delete_existing_form_artifacts(form_id):
    fid = int(form_id)
    if table_exists(FORM_DETAILS_CHECKPOINT_TABLE):
        spark.sql(f"DELETE FROM {resolve_table_name(FORM_DETAILS_CHECKPOINT_TABLE)} WHERE id = {fid}")
    if table_exists(RESPONSES_CHECKPOINT_TABLE):
        spark.sql(f"DELETE FROM {resolve_table_name(RESPONSES_CHECKPOINT_TABLE)} WHERE _form_id = {fid}")
    if table_exists(FAILURES_TABLE_NAME):
        spark.sql(f"DELETE FROM {resolve_table_name(FAILURES_TABLE_NAME)} WHERE form_id = {fid}")


def append_to_table(table_name, dataset_name, records):
    if not records:
        return
    df = spark.createDataFrame(records)
    df = add_metadata(df, dataset_name)
    df.write.format("delta").mode("append").option("mergeSchema", "true").saveAsTable(resolve_table_name(table_name))


def mark_form_complete(form_id):
    append_to_table(
        PROGRESS_TABLE_NAME,
        "progress",
        [{"form_id": int(form_id), "completed_at": datetime.now().isoformat()}],
    )


def record_form_failure(form_id, error_message):
    append_to_table(
        FAILURES_TABLE_NAME,
        "failures",
        [{"form_id": int(form_id), "error": error_message, "failed_at": datetime.now().isoformat()}],
    )


validate_lakehouse_connection()
print("Cell 4 complete -- checkpoint helpers defined")


# =============================================================================
# CELL 5 -- Fetch forms and users (base datasets)
# =============================================================================
# Paste this block into Cell 5 of your Fabric notebook.
# Safe to re-run to refresh the base data without affecting checkpoints.

print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] Fetching base datasets ...")

initialize_checkpoints()

forms = fetch_forms_list()
users = fetch_users_list()

form_ids = [form.get("id") for form in forms if form.get("id") is not None]
if MAX_FORMS is not None:
    form_ids = form_ids[:MAX_FORMS]

completed_form_ids = load_completed_form_ids()

print(f"\n  Total forms:     {len(forms)}")
print(f"  Total users:     {len(users)}")
print(f"  Forms to crawl:  {len(form_ids)}")
print(f"  Already done:    {len(completed_form_ids)}")
print(f"  Remaining:       {len(form_ids) - len(completed_form_ids)}")
print("\nCell 5 complete -- base data ready")


# =============================================================================
# CELL 6 -- Fan-out: fetch form details and responses per form
# =============================================================================
# Paste this block into Cell 6 of your Fabric notebook.
# If interrupted, simply rerun this cell -- completed forms are skipped.

print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] Starting form fan-out ...")
total_forms = len(form_ids)
newly_completed = 0
newly_failed = 0

for index, form_id in enumerate(form_ids, start=1):
    normalized_id = str(form_id)

    if normalized_id in completed_form_ids:
        if index % 50 == 0:
            print(f"  [{index}/{total_forms}] Skipping completed form_id={form_id}")
        continue

    if index == 1 or index % 25 == 0 or index == total_forms:
        print(f"  [{index}/{total_forms}] Processing form_id={form_id}")

    try:
        delete_existing_form_artifacts(form_id)
        form_detail    = fetch_form_info(form_id)
        form_responses = fetch_responses_for_form(form_id)

        append_to_table(FORM_DETAILS_CHECKPOINT_TABLE, "form_details", [form_detail])
        append_to_table(RESPONSES_CHECKPOINT_TABLE,    "responses",    form_responses)
        mark_form_complete(form_id)
        completed_form_ids.add(normalized_id)
        newly_completed += 1

    except Exception as error:
        print(f"  FAILED form_id={form_id}: {str(error)}")
        record_form_failure(form_id, str(error))
        newly_failed += 1

print(f"\n  Completed this run: {newly_completed}")
print(f"  Failed this run:    {newly_failed}")
if newly_failed > 0:
    print(f"  Retry failed forms: rerun this cell with RESUME_FROM_CHECKPOINT = True")
print("\nCell 6 complete -- fan-out finished")


# =============================================================================
# CELL 7 -- Materialize final Lakehouse tables
# =============================================================================
# Paste this block into Cell 7 of your Fabric notebook.
# Run after Cell 6 finishes (or after a resume run completes all remaining forms).

print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] Writing final Lakehouse tables ...")


def write_from_checkpoint(source_table, target_table, label):
    resolved_source = resolve_table_name(source_table)
    resolved_target = resolve_table_name(target_table)
    if not table_exists(source_table):
        print(f"  SKIP {label} -- checkpoint table {resolved_source} not found")
        return
    count = spark.table(resolved_source).count()
    print(f"  Writing {label} -> {resolved_target}  ({count:,} rows)")
    spark.table(resolved_source) \
         .write.format("delta") \
         .mode("overwrite") \
         .option("overwriteSchema", "true") \
         .saveAsTable(resolved_target)


def write_from_list(records, target_table, label):
    if not records:
        print(f"  SKIP {label} -- no records")
        return
    df = spark.createDataFrame(records)
    df = add_metadata(df, label)
    count = df.count()
    resolved_target = resolve_table_name(target_table)
    print(f"  Writing {label} -> {resolved_target}  ({count:,} rows)")
    df.write.format("delta") \
       .mode("overwrite") \
       .option("overwriteSchema", "true") \
       .saveAsTable(resolved_target)


write_from_list(forms,  FORMS_TABLE_NAME,        "forms")
write_from_list(users,  USERS_TABLE_NAME,         "users")
write_from_checkpoint(FORM_DETAILS_CHECKPOINT_TABLE, FORM_DETAILS_TABLE_NAME, "form_details")
write_from_checkpoint(RESPONSES_CHECKPOINT_TABLE,    RESPONSES_TABLE_NAME,    "responses")

print("\nCell 7 complete -- final tables written")


# =============================================================================
# CELL 8 -- Verification
# =============================================================================
# Paste this block into Cell 8 of your Fabric notebook.
# Run after Cell 7 to confirm row counts and surface any form-level failures.

print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] Verifying output tables ...\n")

for label, tname in [
    ("Forms",        FORMS_TABLE_NAME),
    ("Users",        USERS_TABLE_NAME),
    ("Form details", FORM_DETAILS_TABLE_NAME),
    ("Responses",    RESPONSES_TABLE_NAME),
]:
    if table_exists(tname):
        resolved_name = resolve_table_name(tname)
        count = spark.sql(f"SELECT COUNT(*) AS n FROM {resolved_name}").collect()[0]["n"]
        print(f"  {label:<15}  {resolved_name:<42}  {count:>8,} rows")
    else:
        print(f"  {label:<15}  {resolve_table_name(tname):<42}  NOT FOUND")

print()

if table_exists(FAILURES_TABLE_NAME):
    failures_table = resolve_table_name(FAILURES_TABLE_NAME)
    n_fail = spark.sql(f"SELECT COUNT(*) AS n FROM {failures_table}").collect()[0]["n"]
    if n_fail > 0:
        print(f"  WARNING: {n_fail} failed forms in {failures_table}")
        spark.sql(
            f"SELECT form_id, error, failed_at FROM {failures_table} ORDER BY failed_at DESC LIMIT 20"
        ).show(truncate=False)
    else:
        print("  No failures recorded")
else:
    print("  No failures table (no failures occurred)")

print(f"\nCell 8 complete -- verification done")
print(f"Finished at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
