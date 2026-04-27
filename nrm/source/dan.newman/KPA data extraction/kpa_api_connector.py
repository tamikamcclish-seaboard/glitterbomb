"""
KPA API Data Extraction Script.

Pulls the following datasets from KPA:
- forms.list
- users.list
- forms.info for each form_id returned by forms.list
- responses.list for each form_id returned by forms.list

Usage:
    python kpa_api_connector.py [--output-format {csv,json,parquet}] [--output-dir ./data] [--max-forms 10]
"""

import os
import requests
import json
import csv
import logging
import shutil
import time
from pathlib import Path
from datetime import datetime
from typing import List, Dict, Any, Optional
import argparse
import sys

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# KPA API Configuration
KPA_FORMS_LIST_URL = "https://api.kpaehs.com/v1/forms.list"
KPA_USERS_LIST_URL = "https://api.kpaehs.com/v1/users.list"
KPA_FORMS_INFO_URL = "https://api.kpaehs.com/v1/forms.info"
KPA_RESPONSES_LIST_URL = "https://api.kpaehs.com/v1/responses.list"

# KPA API Token - read from environment variable
KPA_API_TOKEN = os.environ.get("KPA_API_TOKEN")
if KPA_API_TOKEN is None:
    raise ValueError(
        "KPA_API_TOKEN environment variable not set. "
        "Please set it before running: "
        "Windows: set KPA_API_TOKEN=your-token (cmd) or $env:KPA_API_TOKEN='your-token' (PowerShell); "
        "Linux/Mac: export KPA_API_TOKEN='your-token'"
    )

# Headers for API request
HEADERS = {
    "Content-Type": "application/json",
    "User-Agent": "KPA-Data-Extraction/1.0"
}

MAX_RETRIES = 5
BACKOFF_SECONDS = 2
DEFAULT_RESPONSE_PAGE_DELAY_SECONDS = 0.5
CHECKPOINT_DIR_NAME = "_checkpoint"
CHECKPOINT_FILE_NAME = "state.json"
FORMS_CACHE_FILE_NAME = "forms.json"
USERS_CACHE_FILE_NAME = "users.json"
FAILURES_FILE_NAME = "failures.json"
FORM_DETAILS_DIR_NAME = "form_details"
RESPONSES_DIR_NAME = "responses"


def load_json_file(file_path: Path, default: Any) -> Any:
    """Load JSON content or return a default value when the file does not exist."""
    if not file_path.exists():
        return default

    with open(file_path, 'r', encoding='utf-8') as handle:
        return json.load(handle)


def save_json_file(content: Any, file_path: Path) -> None:
    """Persist JSON content to disk."""
    with open(file_path, 'w', encoding='utf-8') as handle:
        json.dump(content, handle, indent=2, default=str)


def list_form_ids_from_cache(cache_dir: Path) -> set[str]:
    """Return the set of completed form IDs discovered from a cache directory."""
    if not cache_dir.exists():
        return set()

    return {file_path.stem for file_path in cache_dir.glob('*.json')}


def initialize_checkpoint_paths(output_path: Path, resume: bool) -> Dict[str, Path]:
    """Create or reset checkpoint artifacts for resumable extraction."""
    checkpoint_dir = output_path / CHECKPOINT_DIR_NAME
    form_details_dir = checkpoint_dir / FORM_DETAILS_DIR_NAME
    responses_dir = checkpoint_dir / RESPONSES_DIR_NAME

    if checkpoint_dir.exists() and not resume:
        shutil.rmtree(checkpoint_dir)

    checkpoint_dir.mkdir(parents=True, exist_ok=True)
    form_details_dir.mkdir(parents=True, exist_ok=True)
    responses_dir.mkdir(parents=True, exist_ok=True)

    return {
        "checkpoint_dir": checkpoint_dir,
        "checkpoint_file": checkpoint_dir / CHECKPOINT_FILE_NAME,
        "forms_cache_file": checkpoint_dir / FORMS_CACHE_FILE_NAME,
        "users_cache_file": checkpoint_dir / USERS_CACHE_FILE_NAME,
        "failures_file": checkpoint_dir / FAILURES_FILE_NAME,
        "form_details_dir": form_details_dir,
        "responses_dir": responses_dir,
    }


def load_checkpoint_state(checkpoint_file: Path) -> Dict[str, Any]:
    """Load persisted checkpoint state."""
    return load_json_file(
        checkpoint_file,
        {
            "completed_form_ids": [],
            "last_completed_form_id": None,
        }
    )


def save_checkpoint_state(checkpoint_file: Path, state: Dict[str, Any]) -> None:
    """Persist checkpoint state."""
    save_json_file(state, checkpoint_file)


def update_failures_file(failures_file: Path, failure_record: Dict[str, Any]) -> None:
    """Upsert a failure record for a form so resume output reflects the latest state."""
    failures = load_json_file(failures_file, [])
    filtered_failures = [
        failure for failure in failures
        if not (
            str(failure.get("form_id")) == str(failure_record.get("form_id"))
            and failure.get("endpoint") == failure_record.get("endpoint")
        )
    ]
    filtered_failures.append(failure_record)
    save_json_file(filtered_failures, failures_file)


def clear_failures_for_form(failures_file: Path, form_id: Any) -> None:
    """Remove stale failure records after a form is processed successfully."""
    failures = load_json_file(failures_file, [])
    filtered_failures = [failure for failure in failures if str(failure.get("form_id")) != str(form_id)]
    save_json_file(filtered_failures, failures_file)


def load_or_fetch_dataset(
    cache_file: Path,
    dataset_name: str,
    fetcher: Any,
    resume: bool,
) -> List[Dict[str, Any]]:
    """Load a cached dataset during resume or fetch it fresh when needed."""
    if resume and cache_file.exists():
        logger.info(f"Loading cached {dataset_name} from {cache_file}")
        return load_json_file(cache_file, [])

    records = fetcher()
    save_json_file(records, cache_file)
    return records


def load_completed_form_artifacts(cache_dir: Path) -> List[Dict[str, Any]]:
    """Load completed per-form artifacts from cache files."""
    records: List[Dict[str, Any]] = []
    for file_path in sorted(cache_dir.glob('*.json'), key=lambda path: path.stem):
        record = load_json_file(file_path, {})
        if record:
            records.append(record)
    return records


def load_completed_response_artifacts(cache_dir: Path) -> List[Dict[str, Any]]:
    """Load completed per-form response artifacts from cache files."""
    records: List[Dict[str, Any]] = []
    for file_path in sorted(cache_dir.glob('*.json'), key=lambda path: path.stem):
        records.extend(load_json_file(file_path, []))
    return records


def post_kpa(endpoint_url: str, payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Call a KPA endpoint with the required token in the JSON body."""
    body = {"token": KPA_API_TOKEN}
    if payload:
        body.update(payload)

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            response = requests.post(
                endpoint_url,
                headers=HEADERS,
                json=body,
                timeout=30
            )
            response.raise_for_status()
            data = response.json()

            if isinstance(data, dict) and data.get("ok") is False:
                error = data.get("error", "unknown_error")
                description = data.get("description", "No description provided")

                if error == "rate_limit_exceeded" and attempt < MAX_RETRIES:
                    wait_seconds = BACKOFF_SECONDS * attempt
                    logger.warning(
                        "KPA rate limit hit for %s. Retrying in %s seconds (attempt %s/%s)",
                        endpoint_url,
                        wait_seconds,
                        attempt,
                        MAX_RETRIES
                    )
                    time.sleep(wait_seconds)
                    continue

                raise ValueError(f"KPA API returned an error: {error} - {description}")

            return data

        except requests.exceptions.Timeout:
            logger.error(f"Request timed out after 30 seconds: {endpoint_url}")
            raise
        except requests.exceptions.ConnectionError:
            logger.error(f"Failed to connect to {endpoint_url}")
            raise
        except requests.exceptions.HTTPError as e:
            logger.error(f"HTTP error occurred calling {endpoint_url}: {e.response.status_code} - {e.response.text}")
            raise
        except json.JSONDecodeError:
            logger.error(f"Failed to parse JSON response from {endpoint_url}")
            raise

    raise RuntimeError(f"Exhausted retries for endpoint: {endpoint_url}")


def extract_records(data: Dict[str, Any], primary_key: str) -> List[Dict[str, Any]]:
    """Extract list records from KPA responses with predictable top-level keys."""
    if primary_key in data and isinstance(data[primary_key], list):
        return data[primary_key]
    if primary_key in data and isinstance(data[primary_key], dict):
        return [data[primary_key]]
    if "data" in data and isinstance(data["data"], list):
        return data["data"]
    if "records" in data and isinstance(data["records"], list):
        return data["records"]
    return [data]


def fetch_forms_list() -> List[Dict[str, Any]]:
    """Fetch all form definitions."""
    logger.info(f"Fetching forms from KPA API: {KPA_FORMS_LIST_URL}")
    data = post_kpa(KPA_FORMS_LIST_URL)
    records = extract_records(data, "forms")
    logger.info(f"Extracted {len(records)} forms")
    return records


def fetch_users_list() -> List[Dict[str, Any]]:
    """Fetch all users."""
    logger.info(f"Fetching users from KPA API: {KPA_USERS_LIST_URL}")
    data = post_kpa(KPA_USERS_LIST_URL)
    records = extract_records(data, "users")
    logger.info(f"Extracted {len(records)} users")
    return records


def fetch_form_info(form_id: Any) -> Dict[str, Any]:
    """Fetch detailed form metadata for a single form."""
    data = post_kpa(KPA_FORMS_INFO_URL, {"form_id": form_id})
    records = extract_records(data, "form")
    if not records:
        raise ValueError(f"No form metadata returned for form_id={form_id}")
    return records[0]


def fetch_responses_for_form(form_id: Any, response_page_delay_seconds: float) -> List[Dict[str, Any]]:
    """Fetch all response pages for a single form."""
    all_responses: List[Dict[str, Any]] = []
    current_page = 1

    while True:
        data = post_kpa(KPA_RESPONSES_LIST_URL, {"form_id": form_id, "page": current_page})
        page_responses = extract_records(data, "responses")

        for response in page_responses:
            response["_form_id"] = form_id

        all_responses.extend(page_responses)

        paging = data.get("paging", {}) if isinstance(data, dict) else {}
        last_page = paging.get("last_page", 0) or 0
        if current_page >= last_page or last_page == 0:
            break

        if response_page_delay_seconds > 0:
            time.sleep(response_page_delay_seconds)

        current_page += 1

    return all_responses


def fetch_kpa_data(
    output_path: Path,
    resume: bool = False,
    max_forms: Optional[int] = None,
    response_page_delay_seconds: float = DEFAULT_RESPONSE_PAGE_DELAY_SECONDS
) -> Dict[str, List[Dict[str, Any]]]:
    """Fetch all requested datasets from KPA, including per-form fan-out endpoints."""
    checkpoint_paths = initialize_checkpoint_paths(output_path, resume)
    checkpoint_state = load_checkpoint_state(checkpoint_paths["checkpoint_file"])

    forms = load_or_fetch_dataset(
        checkpoint_paths["forms_cache_file"],
        "forms",
        fetch_forms_list,
        resume,
    )
    users = load_or_fetch_dataset(
        checkpoint_paths["users_cache_file"],
        "users",
        fetch_users_list,
        resume,
    )

    form_ids = [form.get("id") for form in forms if form.get("id") is not None]
    if max_forms is not None:
        form_ids = form_ids[:max_forms]
        logger.info(f"Limiting form fan-out processing to the first {len(form_ids)} form IDs")

    completed_form_ids = {str(form_id) for form_id in checkpoint_state.get("completed_form_ids", [])}
    completed_form_ids.update(
        list_form_ids_from_cache(checkpoint_paths["form_details_dir"])
        & list_form_ids_from_cache(checkpoint_paths["responses_dir"])
    )

    if resume and completed_form_ids:
        logger.info(f"Resuming with {len(completed_form_ids)} previously completed forms")

    total_forms = len(form_ids)
    for index, form_id in enumerate(form_ids, start=1):
        normalized_form_id = str(form_id)
        if normalized_form_id in completed_form_ids:
            logger.info(f"Skipping previously completed form_id={form_id} ({index}/{total_forms})")
            continue

        logger.info(f"Processing form_id={form_id} ({index}/{total_forms})")

        try:
            form_detail = fetch_form_info(form_id)
            form_responses = fetch_responses_for_form(form_id, response_page_delay_seconds)

            save_json_file(
                form_detail,
                checkpoint_paths["form_details_dir"] / f"{normalized_form_id}.json"
            )
            save_json_file(
                form_responses,
                checkpoint_paths["responses_dir"] / f"{normalized_form_id}.json"
            )

            completed_form_ids.add(normalized_form_id)
            checkpoint_state["completed_form_ids"] = sorted(completed_form_ids)
            checkpoint_state["last_completed_form_id"] = form_id
            save_checkpoint_state(checkpoint_paths["checkpoint_file"], checkpoint_state)
            clear_failures_for_form(checkpoint_paths["failures_file"], form_id)
        except Exception as e:
            logger.error(f"Failed to fully process form_id={form_id}: {str(e)}")
            update_failures_file(
                checkpoint_paths["failures_file"],
                {"endpoint": "form_processing", "form_id": form_id, "error": str(e)}
            )

    form_details = load_completed_form_artifacts(checkpoint_paths["form_details_dir"])
    responses = load_completed_response_artifacts(checkpoint_paths["responses_dir"])
    failures = load_json_file(checkpoint_paths["failures_file"], [])

    logger.info(
        "Extraction summary: %s forms, %s users, %s form details, %s responses, %s failures",
        len(forms),
        len(users),
        len(form_details),
        len(responses),
        len(failures)
    )

    return {
        "forms": forms,
        "users": users,
        "form_details": form_details,
        "responses": responses,
        "failures": failures,
    }


def flatten_record(record: Dict[str, Any], parent_key: str = '') -> Dict[str, Any]:
    """
    Flatten nested JSON structures for CSV export.
    
    Args:
        record: Dictionary to flatten
        parent_key: Parent key for nested fields
        
    Returns:
        Flattened dictionary
    """
    items = []
    
    for k, v in record.items():
        new_key = f"{parent_key}_{k}" if parent_key else k
        
        if isinstance(v, dict):
            items.extend(flatten_record(v, new_key).items())
        elif isinstance(v, list):
            # For lists, store as JSON string for CSV compatibility
            items.append((new_key, json.dumps(v)))
        else:
            items.append((new_key, v))
    
    return dict(items)


def save_as_json(records: List[Dict[str, Any]], output_path: Path) -> None:
    """Save records as JSON file."""
    try:
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(records, f, indent=2, default=str)
        logger.info(f"Saved {len(records)} records to {output_path}")
    except Exception as e:
        logger.error(f"Error saving JSON: {str(e)}")
        raise


def save_as_csv(records: List[Dict[str, Any]], output_path: Path) -> None:
    """Save records as CSV file (flattened)."""
    if not records:
        logger.warning("No records to save")
        return
    
    try:
        # Flatten all records
        flattened_records = [flatten_record(record) for record in records]
        
        # Get all unique keys across all records
        fieldnames = set()
        for record in flattened_records:
            fieldnames.update(record.keys())
        fieldnames = sorted(list(fieldnames))
        
        with open(output_path, 'w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(flattened_records)
        
        logger.info(f"Saved {len(records)} records (flattened) to {output_path}")
    except Exception as e:
        logger.error(f"Error saving CSV: {str(e)}")
        raise


def save_as_parquet(records: List[Dict[str, Any]], output_path: Path) -> None:
    """Save records as Parquet file (optimized for analytics)."""
    try:
        import pandas as pd
        
        # Flatten records for better schema inference
        flattened_records = [flatten_record(record) for record in records]
        
        # Convert to DataFrame
        df = pd.DataFrame(flattened_records)
        
        # Save as Parquet
        df.to_parquet(output_path, index=False, compression='snappy')
        logger.info(f"Saved {len(records)} records to {output_path} (Parquet)")
        
    except ImportError:
        logger.error("Pandas and/or Pyarrow not installed. Install with: pip install pandas pyarrow")
        raise
    except Exception as e:
        logger.error(f"Error saving Parquet: {str(e)}")
        raise


def save_dataset(records: List[Dict[str, Any]], dataset_name: str, output_format: str, output_path: Path, timestamp: str) -> Optional[Path]:
    """Save one dataset in the requested output format."""
    if not records:
        logger.warning(f"No records to save for dataset: {dataset_name}")
        return None

    output_file = output_path / f"kpa_{dataset_name}_{timestamp}.{output_format}"

    if output_format == 'json':
        save_as_json(records, output_file)
    elif output_format == 'csv':
        save_as_csv(records, output_file)
    elif output_format == 'parquet':
        save_as_parquet(records, output_file)
    else:
        raise ValueError(f"Unknown output format: {output_format}")

    return output_file


def main(
    output_format: str = 'csv',
    output_dir: str = './data',
    resume: bool = False,
    max_forms: Optional[int] = None,
    response_page_delay_seconds: float = DEFAULT_RESPONSE_PAGE_DELAY_SECONDS
) -> None:
    """
    Main execution function.
    
    Args:
        output_format: Output format (csv, json, parquet)
        output_dir: Directory to save output files
    """
    try:
        # Create output directory if it doesn't exist
        output_path = Path(output_dir)
        output_path.mkdir(parents=True, exist_ok=True)
        
        logger.info(f"Output directory: {output_path.absolute()}")
        
        # Fetch data from KPA API
        datasets = fetch_kpa_data(
            output_path=output_path,
            resume=resume,
            max_forms=max_forms,
            response_page_delay_seconds=response_page_delay_seconds
        )
        
        # Generate timestamp for filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

        output_files: List[Path] = []
        for dataset_name, records in datasets.items():
            output_file = save_dataset(records, dataset_name, output_format, output_path, timestamp)
            if output_file is not None:
                output_files.append(output_file)

        if not output_files:
            logger.warning("No output files were created")
            return
        
        logger.info("Data extraction completed successfully!")
        for output_file in output_files:
            logger.info(f"Output file: {output_file.absolute()}")
        
    except Exception as e:
        logger.error(f"Data extraction failed: {str(e)}")
        sys.exit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Extract data from KPA API for Fabric ingestion"
    )
    parser.add_argument(
        "--output-format",
        choices=['csv', 'json', 'parquet'],
        default='csv',
        help="Output file format (default: csv)"
    )
    parser.add_argument(
        "--output-dir",
        default='./data',
        help="Output directory for data files (default: ./data)"
    )
    parser.add_argument(
        "--resume",
        action="store_true",
        help="Resume from checkpoint files in the output directory instead of starting over"
    )
    parser.add_argument(
        "--max-forms",
        type=int,
        default=None,
        help="Optional limit for form-level fan-out requests, useful for testing"
    )
    parser.add_argument(
        "--response-page-delay-seconds",
        type=float,
        default=DEFAULT_RESPONSE_PAGE_DELAY_SECONDS,
        help="Delay between paged responses.list calls to reduce rate limiting"
    )
    
    args = parser.parse_args()
    main(
        output_format=args.output_format,
        output_dir=args.output_dir,
        resume=args.resume,
        max_forms=args.max_forms,
        response_page_delay_seconds=args.response_page_delay_seconds
    )
