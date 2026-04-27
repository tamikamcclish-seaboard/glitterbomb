# KPA API Data Extraction - Quick Start Guide

This repository contains tools to extract multiple datasets from KPA's API and load them into Microsoft Fabric or export them locally.

## 🚀 Quick Start

### Option 1: Standalone Python Script (Local Execution)

**Prerequisites:**
- Python 3.8 or higher
- pip

**Setup:**
```bash
# Install dependencies
pip install -r requirements.txt
```

**Run the script:**
```bash
# Default: Export all datasets as CSV files to ./data/ directory
python kpa_api_connector.py

# Export as JSON
python kpa_api_connector.py --output-format json

# Export as Parquet (optimized for analytics)
python kpa_api_connector.py --output-format parquet --output-dir ./exports

# Test only the first 10 form fan-out requests
python kpa_api_connector.py --output-format json --max-forms 10

# Slow down response pagination if KPA starts rate limiting
python kpa_api_connector.py --output-format json --response-page-delay-seconds 1.0

# Resume an interrupted run from checkpoint files in the same output directory
python kpa_api_connector.py --output-format json --output-dir ./exports --resume
```

**Output:**
- One file per dataset: `forms`, `users`, `form_details`, `responses`, and `failures`
- CSV (default): Best for Excel, SQL Server, or easy preview
- JSON: Preserves nested structure from API
- Parquet: Optimized for big data tools and Fabric import
- A checkpoint folder is also created at `output_dir/_checkpoint` for resumable runs

Note: KPA's endpoints here all use `POST` with the token in the JSON body. `forms.info` and `responses.list` also require `form_id`.

---

### Option 2: Fabric Notebook (Direct to Lakehouse — git-integrated deployment)

**Prerequisites:**
- Microsoft Fabric workspace (`live-hub-workspace-dev`) connected to this repository via Fabric git integration
- Contributor access to the Fabric workspace

**Deployment artifacts (in `source/`):**

| Artifact | Path |
|---|---|
| Lakehouse | `source/lh_live_hub_bronze_kpa_extract.Lakehouse/` |
| Notebook | `source/nb_live_hub_bronze_kpa_extract.Notebook/` |

**Steps:**

1. **Connect this repository to your Fabric workspace** via Workspace Settings → Git Integration.

2. **Sync from git** — Fabric creates `lh_live_hub_bronze_kpa_extract` and `nb_live_hub_bronze_kpa_extract` automatically.

3. **Pull from Fabric** — After the first sync, pull back into git. Fabric populates the notebook's lakehouse GUID in `notebook-content.py` (the `default_lakehouse` and `default_lakehouse_workspace_id` fields that are currently set to `00000000-0000-0000-0000-000000000000`). Commit the updated file.

4. **Set the KPA API token** in Fabric before running:
   - Use a Fabric Environment secret, or
   - Add a cell above Cell 1: `import os; os.environ['KPA_API_TOKEN'] = 'your-token'`

5. **Open `nb_live_hub_bronze_kpa_extract`** in Fabric and verify `lh_live_hub_bronze_kpa_extract` is set as the default Lakehouse.

6. **Run the notebook:**
   - Execute all cells in order (1 → 8)
   - Cell 4 validates the catalog and database before any writes; if the Lakehouse is missing or attached incorrectly, the notebook stops with a clear error
   - Data loads directly into separate Lakehouse Delta tables
   - Includes automatic metadata columns (`_extraction_timestamp`, `_source_system`, `_dataset`, `_data_domain`)
   - Checkpoint tables track completed form IDs and failures for resumable runs

**Output:**
- Delta tables in Lakehouse:
  - `bronze_kpa_forms`
  - `bronze_kpa_users`
  - `bronze_kpa_form_details`
  - `bronze_kpa_responses`
- Checkpoint tables in Lakehouse:
   - `stg_kpa_extract_progress`
   - `stg_kpa_extract_failures`
   - `stg_kpa_form_details_checkpoint`
   - `stg_kpa_responses_checkpoint`
- Ready for immediate downstream processing (Silver layer, reports, etc.)

---
## 🔐 Security: Setting the KPA API Token

**CRITICAL:** The KPA API token is NOT hardcoded in the script. You must set it as an environment variable before running.

### Option 1: Standalone Python Script (Local Execution)

#### Windows PowerShell:
```powershell
$env:KPA_API_TOKEN = "your-token-here"
python kpa_api_connector.py
```

#### Windows Command Prompt (cmd):
```cmd
set KPA_API_TOKEN=your-token-here
python kpa_api_connector.py
```

#### Linux/Mac (Bash/Zsh):
```bash
export KPA_API_TOKEN="your-token-here"
python kpa_api_connector.py
```

### Option 2: Fabric Notebook

Before running Cell 1, set the token in one of these ways:

**Method A: Using Fabric Workspace Secret Vault** (Recommended)
- Store the token in your Fabric workspace secret vault
- Reference it in Cell 1 by replacing the token setup with a secret reference

**Method B: Add a Setup Cell**
- Add a new cell BEFORE Cell 1 with this code:
```python
import os
os.environ['KPA_API_TOKEN'] = 'your-token-here'
```
- Replace `'your-token-here'` with your actual KPA API token

**Note:** Never share or commit your token to version control. Treat it like a password.

---
## 📁 File Descriptions

| File | Purpose |
|------|---------|
| `kpa_api_connector.py` | Standalone Python script for multi-endpoint KPA extraction and export |
| `source/nb_live_hub_bronze_kpa_extract.Notebook/` | Deployable Fabric git-integrated notebook artifact |
| `fabric_notebook_kpa_extract.py` | Reference copy of the notebook logic for local review and diffing |
| `requirements.txt` | Python package dependencies |
| `README.md` | This file |

---

## 🔐 Security Notes

**Current Setup:**
- API token is loaded from the `KPA_API_TOKEN` environment variable
- For Fabric, prefer a workspace secret or a dedicated setup cell before Cell 1
- Never hardcode the token in the notebook or script

**Production Best Practices:**
- Store token in Azure Key Vault or Fabric Secrets
- Use environment variables: `export KPA_API_TOKEN="your_token"`
- In Fabric: Use Workspace Identity or Service Principal authentication
- Never commit tokens to version control

---

## 🛠️ Customization

### Changing Output Format
Modify the output format by passing command-line arguments:
```bash
python kpa_api_connector.py --output-format csv --output-dir ./exports
```

### Resuming A Long Run
If a run is interrupted or rate-limited on a large form, rerun the same command with `--resume` and the same `--output-dir`.
The extractor reloads cached `forms` and `users`, skips completed form IDs, and continues from the next incomplete form.
```bash
python kpa_api_connector.py --output-format json --output-dir ./exports --resume --response-page-delay-seconds 1.0
```

### Filtering by Status or Date
Edit `kpa_api_connector.py` and add filtering logic in the payload passed to the endpoint you want to refine:
```python
# Example: Add request body fields for a paged responses call
payload = {
   "token": KPA_API_TOKEN,
   "form_id": 238602,
   "page": 1
}
response = requests.post(KPA_RESPONSES_LIST_URL, headers=HEADERS, json=payload, timeout=30)
```

### Scheduling in Fabric
To schedule automatic extracts in Fabric:
1. Create a Fabric pipeline with the notebook as a step
2. Use Fabric scheduler to run on a cadence (daily, weekly, etc.)
3. Store outputs in Lakehouse for downstream processing

### Resuming In Fabric
The notebook can resume from Lakehouse checkpoint tables. Leave `RESUME_FROM_CHECKPOINT = True` and rerun the notebook to skip already completed form IDs.
If you want a fresh restart, set `RESUME_FROM_CHECKPOINT = False` before running.

---

## ❌ Troubleshooting

### **Request timed out**
- Check your internet connection
- Verify KPA API is accessible: `https://api.kpaehs.com/v1/forms.list`
- Increase timeout: Edit the `requests.post(... timeout=30)` calls in `kpa_api_connector.py`

### **401 Unauthorized**
- Verify API token is correct: Check `KPA_API_TOKEN` in the script
- Token may have expired — request a new one from KPA admin

### **token_missing / request_data_invalid**
- Ensure the request is a `POST`
- Ensure the token is in the JSON body as `{"token": "..."}`
- Do not send the token only in the `Authorization` header

### **Empty records**
- Some forms may legitimately have zero responses
- `responses.list` is paged and the script already loops over `page`
- Review the `failures` output file if some form-level calls fail

### **rate_limit_exceeded**
- The updated extractor retries automatically with backoff
- Large forms with many response pages may still take significantly longer
- If needed, reduce fan-out during testing with `--max-forms`
- Increase `--response-page-delay-seconds` for a slower, more reliable `responses.list` crawl
- Use `--resume` with the same `--output-dir` so completed forms are not reprocessed after interruptions

### **Parquet export fails**
- Install required packages: `pip install pandas pyarrow`
- Check disk space for large datasets

### **Fabric notebook: "Table not found"**
- Ensure a Lakehouse is attached to the notebook (Lakehouse selector in UI)
- Verify the configured table name variables are set correctly

### **Fabric resume behavior**
- `stg_kpa_extract_progress` tracks completed form IDs
- `stg_kpa_extract_failures` captures per-form failures for later retry
- Set `RESUME_FROM_CHECKPOINT = False` when you want to drop checkpoint tables and start from scratch

---

## 📊 Expected Data Flow

### Standalone Script:
```
KPA API → Python Script → Multi-endpoint fan-out → CSV/JSON/Parquet files → Local File System → (Manual Upload to Fabric)
```

### Direct Fabric Integration:
```
KPA API → Fabric Notebook → Spark DataFrames → Delta Tables (Lakehouse) → Downstream Processing
```

---

## 📝 Example Usage

### Extract and explore locally:
```bash
# 1. Run extraction
python kpa_api_connector.py --output-format csv --output-dir ./data --max-forms 10

# 2. Check output
ls -lh ./data/
head -20 ./data/kpa_forms_*.csv
head -20 ./data/kpa_users_*.csv
```

### Load into Fabric (manual):
```bash
# 1. Extract locally
python kpa_api_connector.py --output-format csv --output-dir ./exports

# 2. In Fabric Lakehouse:
#    - Upload the CSV files to OneLake (e.g., /Files/kpa_extract/)
#    - Load each file to its matching table
#    - Or use the Fabric notebook for direct Delta writes
```

---

## 🤝 Support

For questions or issues:
- Check KPA API documentation
- Review Fabric Lakehouse best practices: https://learn.microsoft.com/fabric/onelake/
- Inspect error logs in script output

---

## ⚠️ Limits & Considerations

- **API Rate Limiting**: KPA may rate-limit requests. Add delays if needed.
- **Large Datasets**: For very large exports, consider pagination or chunking.
- **Data Freshness**: Script fetches current state. For historical tracking, maintain separate tables.
- **Cost**: Fabric compute charges apply to notebook runs. One-time extracts may be cheaper locally + manual upload.

---

**Created:** 2026-04-14  
**Status:** Ready for use  
**Primary API Endpoints:** `forms.list`, `users.list`, `forms.info`, `responses.list`
