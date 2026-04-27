# Business Process Flow Generator

> **Phase 1 MVP** — Transform unstructured business documents into executable process flow diagrams ready for Microsoft Visio

![Status](https://img.shields.io/badge/status-alpha-yellow)
![Python](https://img.shields.io/badge/python-3.11%2B-blue)
![License](https://img.shields.io/badge/license-proprietary-red)

## Overview

The Business Process Flow Generator (BPFG) is an intelligent system that transforms unstructured business content—project charters, requirements documents, process descriptions, and meeting notes—into clear, executable process flow diagrams in seconds. Users can upload documents, paste text, or describe workflows in natural language via chat. The system analyzes content to extract process actors, triggers, sequential steps, and decision points, then generates a visual diagram ready for immediate use in Microsoft Visio.

### Key Features

- **3 Input Pathways**
  - 📄 **Upload:** DOCX, XLSX, PDF, or TXT documents
  - 📝 **Paste:** Copy and paste text directly
  - 💬 **Chat:** Describe your workflow in natural language

- **Intelligent Analysis**
  - AI-powered entity extraction (actors, steps, decisions)
  - Automatic sequence detection
  - Decision point identification and conditional branching

- **Visio-Ready Export**
  - Native .vdx (Visio XML) format
  - Fully editable in Microsoft Visio without corruption
  - Swimlane-compatible structure

- **Local & Secure**
  - Desktop-first CLI execution (Windows / macOS / Linux)
  - No cloud data uploads; everything stays local
  - SQLite audit trail with 90-day retention

## Prerequisites

Before installing, ensure you have the following:

- **Python 3.11+** — [Download Python](https://www.python.org/downloads/)
- **Microsoft Visio** — Required to open and edit generated `.vdx` files (Visio 2013 or later)
- **An LLM API key** — Either:
  - [Anthropic Claude](https://console.anthropic.com) API key (`ANTHROPIC_API_KEY`), or
  - Azure OpenAI deployment with key and endpoint (`AZURE_OPENAI_KEY`, `AZURE_OPENAI_ENDPOINT`)

## Installation

```bash
git clone <repo-url>
cd business-process-flow-generator
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS / Linux
pip install -r requirements.txt
cp .env.example .env         # Then edit .env with your API key
```

### Requirements

- Python 3.11 or higher
- pip (comes with Python)
- Virtual environment (recommended)

### Full Setup Details

```bash
# Clone or download the repository
cd business-process-flow-generator

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Optional: Install in development mode
pip install -e .
```

### Configuration

1. Copy `.env.example` to `.env`
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your credentials:
   ```ini
   LLM_PROVIDER=claude
   ANTHROPIC_API_KEY=sk-ant-...
   ```

   **Supported LLM Providers:**
   - `claude` — Anthropic Claude API
   - `azure` — Azure OpenAI (requires `AZURE_OPENAI_KEY` and `AZURE_OPENAI_ENDPOINT`)

## Quick Start

Run any of the three input methods using `python -m src.cli`:

```bash
# Upload a document
python -m src.cli --upload examples/sample_charter_input.txt --output process.vdx

# Paste text
python -m src.cli --paste "HR reviews the application. If approved, IT provisions access." --output process.vdx

# Interactive chat
python -m src.cli --chat
```

### Example Console Output

When you run BPFG against a document, you'll see progress messages like:

```
[INFO]  Reading document: examples/sample_charter_input.txt
[INFO]  Extracted 2,847 characters from TXT file
[INFO]  Sending to Claude for analysis...
[INFO]  Analysis complete — found 5 actors, 8 steps, 2 decision points
[INFO]  Building process flow diagram...
[INFO]  Exporting to Visio format...
[INFO]  Diagram saved: process.vdx
[INFO]  Audit record saved to database (ID: 42)
[SUCCESS]  Done! Open process.vdx in Microsoft Visio.
```

### Viewing the Output in Microsoft Visio

1. Open the generated `.vdx` file directly in **Microsoft Visio** (2013 or later)
2. All shapes are **fully editable** — double-click any box to rename it
3. You can add **swimlane decorations**, change colors, apply themes, and add data fields
4. To export as image or PDF, use **File → Export** from within Visio

## Running Tests

```bash
python -m pytest tests/ -v
```

To run with short tracebacks on failure:

```bash
python -m pytest tests/ -v --tb=short
```

To run a specific test file:

```bash
python -m pytest tests/test_parsers.py -v
```

### Legacy Quick Start (bpfg entry point)

If installed via `pip install -e .`, the `bpfg` CLI shortcut is available:

### 1. Upload a Document

```bash
bpfg --upload /path/to/project-charter.docx --output workflow.vdx
```

**Supported formats:**
- `.docx` — Microsoft Word
- `.xlsx` — Microsoft Excel
- `.pdf` — PDF documents
- `.txt` — Plain text

### 2. Paste Text

```bash
bpfg --paste "The user submits a request, HR reviews it, then we check background, and if approved, IT provisions access." --output onboarding.vdx
```

### 3. Describe via Chat

```bash
bpfg --chat
> Describe your process:
> Vendor sends request → Procurement checks budget → if approved, initiate contract → if not, send rejection
> [System generates workflow]
```

### 4. Generate Diagram

All pathways produce a Visio-ready diagram:

```bash
# Generated diagram (workflow.vdx) is saved to the specified --output path
# Open in Microsoft Visio to view and edit
```

## Example Workflows

### Example 1: Employee Expense Reimbursement

**Input:** `examples/sample_charter_input.txt` — a realistic expense approval charter

```
Employee → submits claim with receipts
Department Head → checks completeness
[DECISION] Receipts provided?  NO → return to Employee
[DECISION] Amount > $500?  YES → Director approval
Payroll → processes reimbursement
Employee → receives payment confirmation
```

**Output:** `expense-reimbursement.vdx` — 5 actors, 2 decision points, loop for corrections

See [`examples/sample_output.md`](examples/sample_output.md) for the full expected output including Mermaid diagram.

### Example 2: Meeting Notes Paste

**Input:** Meeting notes on vendor onboarding

```
VENDOR sends REQUEST
→ PROCUREMENT team checks BUDGET
→ if GREEN-LIT, initiate CONTRACT
→ if NOT, send REJECTION
```

**Output:** `vendor-onboarding.vdx` — multi-actor workflow with conditional branches

### Example 3: Chat-Based Description

**Input:** Quick description during planning session

```
"Contractor submits application → HR reviews → Background check →
if approved, IT provisions access; if rejected, notify applicant"
```

**Output:** `contractor-onboarding.vdx` — complete workflow in under 30 seconds

## Command Reference

```bash
bpfg --help
bpfg --upload <file> [--output <path>] [--llm-provider <provider>] [--debug]
bpfg --paste "<text>" [--output <path>] [--debug]
bpfg --chat [--debug]
```

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `--upload` | path | — | Path to document (DOCX, XLSX, PDF, TXT) |
| `--paste` | text | — | Text to analyze |
| `--chat` | flag | — | Interactive chat mode |
| `--output` | path | `{timestamp}.vdx` | Output file path (.vdx) |
| `--llm-provider` | enum | (from .env) | LLM provider: `claude` or `azure` |
| `--debug` | flag | false | Enable debug logging |

## Development

See [DEVELOPMENT.md](./DEVELOPMENT.md) for:
- Development environment setup
- Running tests
- Code style guidelines (black, pylint)
- Project structure and architecture
- Contributing guidelines

## Architecture

### Layered Monolith

```
CLI Layer (argument parsing, command dispatch)
  ↓
Business Logic Layer (parsers, analyzers, diagram builder)
  ↓
External Services (LLM, Visio export)
  ↓
Data Access Layer (SQLite, file I/O)
```

### Module Breakdown

| Module | Purpose |
|--------|---------|
| `src.cli` | Command-line interface, argument parsing |
| `src.parsers` | Document parsing (DOCX, XLSX, PDF, TXT extraction) |
| `src.analyzer` | LLM-driven text analysis, entity extraction |
| `src.diagram` | In-memory flow representation and validation |
| `src.export` | Visio .vdx file generation (lxml-based) |
| `src.db` | SQLite database operations and audit logging |
| `src.utils` | Config, logging, exception definitions |

## Support & Troubleshooting

### Common Issues

**Problem:** `ModuleNotFoundError: No module named 'anthropic'`
- Solution: Run `pip install -r requirements.txt` or `pip install anthropic==0.7.0`

**Problem:** `Error: Could not find document: /path/to/file.docx`
- Solution: Verify the file path exists and is readable

**Problem:** `LLMError: API key invalid or missing`
- Solution: Check `.env` file has `ANTHROPIC_API_KEY` or `AZURE_OPENAI_KEY` set correctly

**Problem:** `.vdx file opens with errors in Visio`
- Solution: Check debug logs: `bpfg --upload document.docx --output diagram.vdx --debug`
- File a bug report with your input document and `.vdx` output

### Debug Mode

Enable verbose logging:

```bash
bpfg --upload charter.docx --output workflow.vdx --debug
```

Logs are written to: `./logs/bpfg.log` (or configured path in `.env`)

## Database & Audit Trail

BPFG maintains a local SQLite database for audit purposes:

```
./data/bpfg.db
├── uploads (file metadata, timestamps)
├── diagrams (generated diagram records)
└── audit_log (all operations with user context)
```

**Retention Policy:** Records are retained for 90 days by default (configurable via `DATABASE_RETENTION_DAYS` in `.env`).

## Security

- ✅ Documents remain on local filesystem (no cloud uploads)
- ✅ API keys stored in `.env` (git-ignored by default)
- ✅ Audit trail captures all diagram generations
- ✅ Input validation prevents malformed documents from crashing the system

## Roadmap

### Phase 1 (Current)
- ✅ CLI interface (upload, paste, chat)
- ✅ Document parsing (DOCX, XLSX, PDF, TXT)
- ✅ LLM-driven analysis
- ✅ Visio export (.vdx)
- ✅ SQLite audit trail

### Phase 2 (Planned)
- 🔲 Web UI (React + Azure SWA)
- 🔲 REST API backend (Node.js)
- 🔲 Multi-user support
- 🔲 Diagram versioning & history
- 🔲 Team collaboration
- 🔲 SQL Database migration from SQLite

### Phase 3+ (Backlog)
- 🔲 Advanced NLP/entity recognition
- 🔲 Custom shape libraries
- 🔲 Real-time Visio Add-in
- 🔲 Power Automate integration
- 🔲 Process mining

## License

Proprietary — Seaboard Foods AI Team

## Support

For issues, questions, or feature requests:
1. Check [DEVELOPMENT.md](./DEVELOPMENT.md) for troubleshooting
2. Enable `--debug` mode to gather logs
3. Contact the development team

---

**Made with ⚡ by the Seaboard Foods AI Team** — Phase 1 MVP, 2026
