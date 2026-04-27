# KPA Data Extractor

A Python tool for extracting forms, users, form details, and responses from the KPA API. Deploy locally as a standalone CLI script or directly to Microsoft Fabric Lakehouse for batch data ingestion.

## Overview

**KPA Data Extractor** enables data engineers and analysts to:

- **Extract multi-dataset KPA API data** — Pull forms, users, form details (forms.info), and responses from KPA in a single run
- **Choose your deployment** — Run locally as a Python script exporting CSV/JSON/Parquet files, or run as a Fabric notebook for direct Lakehouse ingestion
- **Automate rate-limit resilience** — Automatic retry with exponential backoff on rate-limit errors; manual delay tuning available
- **Resume long-running extracts** — Checkpoint support lets you pause and resume from the last completed form without reprocessing
- **Metadata enrichment** — Fabric deployment adds `_extraction_timestamp`, `_source_system`, `_dataset`, and `_data_domain` columns automatically

**Use cases:** Bulk data synchronization to Fabric, local data export for analysis, scheduled Lakehouse refresh, or one-time API audit.

## Repository Structure

| File/Folder | Purpose |
|---|---|
| `kpa_api_connector.py` | Standalone Python CLI for local extraction; outputs CSV/JSON/Parquet to `data/` or custom directory |
| `fabric_notebook_kpa_extract.py` | Reference copy of the 8-cell PySpark logic (local reference only; not the deployment artifact) |
| `source/nb_live_hub_bronze_kpa_extract.Notebook/` | **Fabric git-integrated notebook artifact** — deploy this via Fabric workspace git sync |
| `source/lh_live_hub_bronze_kpa_extract.Lakehouse/` | Fabric git-integrated Lakehouse artifact — deploy alongside the notebook |
| `QUICKSTART.md` | Comprehensive usage guide, examples, and troubleshooting reference |
| `requirements.txt` | Python dependencies: requests, pandas, pyarrow |
| `data/` | Default output folder (created on first run); contains extracted CSV/JSON/Parquet files and `_checkpoint/` subdirectory |

## Prerequisites

**Local Execution:**
- Python 3.8 or higher
- pip

**Fabric Notebook Execution (git-integrated):**
- Microsoft Fabric workspace (`live-hub-workspace-dev`) connected to this repository
- Sync the `source/` folder via Fabric git integration — Fabric creates the Lakehouse and Notebook automatically
- After first sync: pull from Fabric to populate the notebook's lakehouse GUID (see QUICKSTART.md)

**Both Modes:**
- KPA API credentials (token obtained from KPA admin)

## Setup

### Local Installation

Clone or download this repository, then install dependencies:

```bash
pip install -r requirements.txt
```

Set your KPA API token as an environment variable (do NOT hardcode it in scripts or commit it to version control):

**Windows PowerShell:**
```powershell
$env:KPA_API_TOKEN = "your-token-here"
```

**Windows Command Prompt:**
```cmd
set KPA_API_TOKEN=your-token-here
```

**Linux/Mac:**
```bash
export KPA_API_TOKEN="your-token-here"
```

## Running Locally

Run the extraction script with sensible defaults (outputs CSV to `./data/`):

```bash
python kpa_api_connector.py
```

### Common Usage Examples

**Test run (small dataset):**
```bash
python kpa_api_connector.py --max-forms 5 --output-format json
```

**Full extraction as Parquet (optimized for analytics):**
```bash
python kpa_api_connector.py --output-format parquet --output-dir ./exports
```

**Large extraction with rate-limit tuning:**
```bash
python kpa_api_connector.py --output-format csv --response-page-delay-seconds 1.0
```

**Resume an interrupted run:**
```bash
python kpa_api_connector.py --output-format json --output-dir ./exports --resume
```

### Output

By default, extraction creates:
- One file per dataset: `kpa_forms_*.{csv|json|parquet}`, `kpa_users_*.{csv|json|parquet}`, `kpa_form_details_*.{csv|json|parquet}`, `kpa_responses_*.{csv|json|parquet}`, `kpa_failures_*.{csv|json|parquet}`
- A checkpoint folder at `output_dir/_checkpoint/` for resumable runs

## Deployment to Fabric

For direct Lakehouse integration:

1. **Sync artifacts to Fabric:** Sync both `source/lh_live_hub_bronze_kpa_extract.Lakehouse` and `source/nb_live_hub_bronze_kpa_extract.Notebook` into workspace `live-hub-workspace-dev`
2. **Complete first-sync binding:** After the first sync, pull the notebook artifact back from Fabric so the placeholder Lakehouse GUIDs in `notebook-content.py` are replaced with real values
3. **Open the notebook in Fabric:** Verify `lh_live_hub_bronze_kpa_extract` is the default Lakehouse attachment for `nb_live_hub_bronze_kpa_extract`
4. **Configure:** Set `KPA_API_TOKEN` (via Fabric workspace secret vault or inline), `RESUME_FROM_CHECKPOINT`, and `MAX_FORMS` parameters in Cell 1
5. **Run:** Execute the notebook cells in sequence inside Fabric

The notebook validates that the expected catalog and database exist before it writes any tables, so a missing or wrong Lakehouse attachment fails immediately with a clear message.

**Output (Fabric):**
- Delta bronze tables: `bronze_kpa_forms`, `bronze_kpa_users`, `bronze_kpa_form_details`, `bronze_kpa_responses`
- Checkpoint staging tables: `stg_kpa_extract_progress`, `stg_kpa_extract_failures`, `stg_kpa_form_details_checkpoint`, `stg_kpa_responses_checkpoint`

See [QUICKSTART.md → Option 2: Fabric Notebook](./QUICKSTART.md#option-2-fabric-notebook-direct-to-lakehouse) for full setup and Fabric-specific configuration.

## Testing

Validate your setup by running a quick test extraction:

```bash
python kpa_api_connector.py --max-forms 5 --output-format json --output-dir ./test_output
```

Verify output:
```bash
ls -lh ./test_output/
```

You should see `kpa_forms_*.json`, `kpa_users_*.json`, and related files. Check row counts to ensure data was returned.

For detailed validation and troubleshooting, see [QUICKSTART.md → Troubleshooting](./QUICKSTART.md#troubleshooting).

## Rate Limiting & Resumability

**Rate Limit Handling:**
- The script implements automatic retry with exponential backoff (2-second base, 5 max retries) when encountering `rate_limit_exceeded` errors
- For large form datasets with many response pages, increase `--response-page-delay-seconds` to 1.0+ to slow pagination

**Checkpoint/Resume:**
- Extraction creates checkpoint state in `_checkpoint/` subdirectory
- Resume with `--resume` flag to skip already-completed forms and continue from the next incomplete form
- Useful for long-running or intermittently failing extracts

Example:
```bash
# First run: large dataset, interrupted at form 500
python kpa_api_connector.py --output-format json --output-dir ./exports

# Resume: skip completed forms, continue from next
python kpa_api_connector.py --output-format json --output-dir ./exports --resume
```

## Contributing

**Token Security:**
- Always use environment variables (`KPA_API_TOKEN`) — never embed tokens in code or configuration files
- Never commit `.env` files or token values to version control

**Testing During Development:**
- Use `--max-forms 5` to reduce API calls and rate-limit risk during development and testing
- Test locally before pushing changes

**Versioning:**
- Refer to git history for API contract changes and breaking updates

## Troubleshooting

### Quick Reference

| Error | Cause | Resolution |
|-------|-------|-----------|
| `KPA_API_TOKEN not set` | Environment variable missing | Set `$env:KPA_API_TOKEN` or `export KPA_API_TOKEN` before running |
| `401 Unauthorized` | Invalid or expired token | Verify token is correct; request a new token from KPA admin |
| `token_missing / request_data_invalid` | Request format incorrect | Ensure POST request with token in JSON body, not header |
| `rate_limit_exceeded` | API throttling | Increase `--response-page-delay-seconds` or use `--resume` to retry later |
| `Empty records` | Forms have no responses or data | Check `kpa_failures_*.{csv|json}` for per-form errors; some responses may legitimately be empty |
| `Request timed out` | Network or API connectivity issue | Check internet connection; verify API endpoint is reachable |

**For detailed troubleshooting, examples, and advanced configurations, see [QUICKSTART.md](./QUICKSTART.md).**

## Related Documentation

- [QUICKSTART.md](./QUICKSTART.md) — Comprehensive guide, step-by-step examples, API endpoint reference, and full troubleshooting matrix
- [KPA API Docs](https://kpa.com/api) — Contact KPA support for API endpoint documentation and rate-limit policies
