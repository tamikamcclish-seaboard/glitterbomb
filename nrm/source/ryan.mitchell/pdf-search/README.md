# Meridian

A web-based tool for indexing, searching, and previewing PDF documents. Built with Streamlit, PyMuPDF, and SQLite FTS5.

## Features

- **Full-Text Search (FTS5)** — Fast, ranked search with support for phrases (`"purchase order"`), boolean operators (`AND`, `OR`, `NOT`), prefix matching (`approv*`), and proximity search (`NEAR`).
- **Substring Search** — Simple contains-match for exact strings, with optional case sensitivity.
- **OCR Support** — Automatically extracts text from scanned/image PDFs using Tesseract OCR.
- **Page Preview** — Render any PDF page as an image with search term highlighting.
- **Contract Metadata** — Automatically extracts project name, description, location, and costs from contract PDFs.
- **Excel Export** — Export search results to styled `.xlsx` spreadsheets.
- **Dark Mode** — Toggle between light and dark themes.
- **Search History** — Recent searches are saved and persisted across sessions.
- **File Upload** — Drag-and-drop individual PDFs for indexing.

## Requirements

All prerequisites are installed automatically by `setup.bat`. If you prefer to install manually:

- **Python 3.10+** — [Download Python](https://www.python.org/downloads/)
- **Tesseract OCR** (optional, for scanned PDFs) — [Download Tesseract](https://github.com/UB-Mannheim/tesseract/wiki)

## Installation

### Quick Start (Recommended)

1. Copy the entire `meridian` folder to the target machine.
2. Double-click **`setup.bat`** — it will automatically:
   - Install Python 3.13 if not found (via winget or direct download)
   - Install Tesseract OCR if not found (via winget or direct download)
   - Create a Python virtual environment
   - Install all pip dependencies
   - Verify everything works
3. Double-click **`start.bat`** to launch the app.

> **Note:** `start.bat` will automatically run `setup.bat` first if setup has not been completed.

### Manual Installation

```bash
# Clone the repository
git clone https://seaboardfoods@dev.azure.com/seaboardfoods/Innovation/_git/Innovation
cd meridian

# Create and activate a virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Linux/macOS

# Install dependencies
pip install -r requirements.txt
```

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `MERIDIAN_DB_PATH` | `meridian.db` (project root) | Path to the SQLite database file |

### Streamlit Settings

Server configuration is in `.streamlit/config.toml`:

| Setting | Value | Description |
|---------|-------|-------------|
| `port` | `8501` | HTTP port |
| `address` | `0.0.0.0` | Bind address (all interfaces) |
| `maxUploadSize` | `200` | Max upload size in MB |
| `enableXsrfProtection` | `true` | XSRF protection |

### Tesseract OCR

If Tesseract is installed in a non-standard location, set the path:

```python
# The app auto-detects these common Windows paths:
# C:\Program Files\Tesseract-OCR\tesseract.exe
# C:\Program Files (x86)\Tesseract-OCR\tesseract.exe
# %LOCALAPPDATA%\Programs\Tesseract-OCR\tesseract.exe
```

## Usage

### Start the App

```bash
# Option 1: Use the launcher script (Windows)
start.bat

# Option 2: Run directly
venv\Scripts\activate
streamlit run app.py
```

The app opens at [http://localhost:8501](http://localhost:8501).

### Workflow

1. Enter a folder path containing PDFs in the sidebar.
2. Click **Index** to extract and index all text content.
3. Enter a search term and press **Search**.
4. Click **Preview** to view highlighted pages inline.
5. Use **Export** to download results as an Excel spreadsheet.

### FTS5 Query Syntax

| Syntax | Example | Meaning |
|--------|---------|---------|
| Simple term | `invoice` | Pages containing "invoice" |
| Phrase | `"purchase order"` | Exact phrase match |
| AND | `invoice AND approved` | Both terms must appear |
| OR | `invoice OR receipt` | Either term |
| NOT | `invoice NOT draft` | First term but not second |
| Prefix | `approv*` | Words starting with "approv" |
| NEAR | `NEAR(invoice approved, 5)` | Terms within 5 words |

## Project Structure

```
meridian/
├── app.py              # Streamlit web UI (entry point)
├── db.py               # SQLite + FTS5 database layer
├── search.py           # Query sanitization and result grouping
├── extractor.py        # PDF text extraction with OCR fallback
├── preview.py          # PDF page rendering with highlights
├── metadata.py         # Contract metadata extraction (regex/heuristics)
├── ocr.py              # Tesseract OCR wrapper
├── setup.bat           # Automated installer (Python + Tesseract + venv + deps)
├── start.bat           # Windows launcher script
├── requirements.txt    # Pinned Python dependencies
├── .streamlit/
│   └── config.toml     # Streamlit server configuration
└── tests/
    ├── conftest.py     # Shared fixtures (test PDFs, temp DBs)
    ├── test_db.py      # Database layer tests
    ├── test_search.py  # Search and query sanitization tests
    ├── test_extractor.py  # PDF extraction tests
    ├── test_preview.py # Page rendering tests
    ├── test_metadata.py   # Metadata extraction tests
    ├── test_ocr.py     # OCR tests (requires Tesseract)
    └── test_e2e.py     # End-to-end pipeline tests
```

## Testing

```bash
# Run all tests
venv\Scripts\activate
python -m pytest tests\ -v

# Run specific test file
python -m pytest tests\test_db.py -v

# Run with coverage (if pytest-cov installed)
python -m pytest tests\ --cov=. --cov-report=term-missing
```

The test suite includes **154 tests** covering database operations, search logic, PDF extraction, page rendering, metadata extraction, OCR, and end-to-end workflows.

## Logging

Meridian writes logs to `meridian.log` in the project root and to the console. Log level defaults to `INFO`. All modules (db, extractor, search, preview, metadata, ocr) feed into Python's standard logging framework.

## Database

- **Engine**: SQLite with FTS5 extension and WAL mode
- **Tables**: `pages` (extracted text), `pages_fts` (full-text index), `file_metadata` (contract metadata)
- **Change detection**: Files are hashed (SHA-256) and only re-indexed when content changes
- **Location**: Defaults to `meridian.db` in the project root; override with `MERIDIAN_DB_PATH` env var
