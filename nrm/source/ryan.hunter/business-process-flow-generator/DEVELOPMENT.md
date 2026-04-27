# Development Guide — Business Process Flow Generator

## Table of Contents

1. [Environment Setup](#environment-setup)
2. [Architecture Overview](#architecture-overview)
3. [Running Tests](#running-tests)
4. [Code Style & Quality](#code-style--quality)
5. [Project Structure](#project-structure)
6. [Development Workflow](#development-workflow)

---

## Environment Setup

### Prerequisites

- Python 3.11 or higher
- pip / pipenv
- Git
- Microsoft Visio (optional; for testing .vdx exports)

### Initial Setup

```bash
# Clone repository
git clone https://github.com/seaboard-foods/business-process-flow-generator.git
cd business-process-flow-generator

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Upgrade pip
pip install --upgrade pip

# Install all dependencies (including dev)
pip install -r requirements.txt
pip install -e ".[dev]"  # Installs dev dependencies

# Copy environment template
cp .env.example .env
```

### Configure Environment

Edit `.env` with your credentials:

```ini
# Option 1: Use Anthropic Claude
LLM_PROVIDER=claude
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx

# Option 2: Use Azure OpenAI
LLM_PROVIDER=azure
AZURE_OPENAI_KEY=xxxxxxxxxxxx
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/

# Logging
LOG_LEVEL=DEBUG  # For development
LOG_FORMAT=text  # For readability

# Database
DATABASE_PATH=./data/bpfg.db
```

### Verify Installation

```bash
# Check Python installation
python --version  # Should be 3.11+

# Check dependencies
pip list | grep -E "python-docx|openpyxl|pdfplumber|anthropic"

# Run a simple test
bpfg --help
```

---

## Architecture Overview

### Layered Monolith Pattern

```
┌─────────────────────────────────────────┐
│  CLI Interface (cli.py)                  │
│  • Argument parsing                      │
│  • Command routing                       │
│  • Error handling & exit codes           │
└────────────────┬────────────────────────┘
                 │
┌────────────────▼────────────────────────┐
│  Business Logic Layer                    │
│  • Parsers (DOCX, XLSX, PDF, TXT)       │
│  • Analyzer (LLM entity extraction)     │
│  • Diagram Builder (flow modeling)      │
│  • Validation Engine                    │
└────────────────┬────────────────────────┘
                 │
┌────────────────▼────────────────────────┐
│  External Services                       │
│  • LLM Service (Claude/Azure)           │
│  • Visio Export (lxml .vdx generation)  │
└────────────────┬────────────────────────┘
                 │
┌────────────────▼────────────────────────┐
│  Data Access Layer                       │
│  • Database Manager (SQLite CRUD)       │
│  • File I/O (uploads, diagrams)         │
└────────────────┬────────────────────────┘
                 │
                 ▼
        [SQLite DB + Filesystem]
```

### Data Flow

1. **Input** → User provides document, text, or chat
2. **Parse** → Document parser extracts clean text
3. **Analyze** → LLM extracts entities (actors, steps, decisions)
4. **Build** → Diagram builder creates in-memory flow representation
5. **Validate** → Consistency checks on entities and sequence
6. **Export** → Visio exporter generates .vdx bytes
7. **Store** → Database logs audit trail; file I/O writes .vdx to disk

### Key Classes

| Class | Module | Responsibility |
|-------|--------|-----------------|
| `DiagramModel` | `diagram.diagram_model` | In-memory representation of flow |
| `TextAnalyzer` | `analyzer.text_analyzer` | LLM prompting and entity extraction |
| `VisioExporter` | `export.visio_exporter` | .vdx file generation |
| `DatabaseManager` | `db.manager` | CRUD + audit trail |
| `Config` | `utils.config` | Configuration loading from .env |

---

## Running Tests

### Test Suite Organization

```
tests/
├── conftest.py                 # Pytest fixtures
├── test_parsers.py             # Document parsing tests
├── test_analyzer.py            # LLM analysis tests
├── test_diagram_builder.py     # Flow diagram tests
├── test_visio_export.py        # .vdx generation tests
├── test_db.py                  # Database operations
├── test_e2e.py                 # End-to-end workflows
└── fixtures/
    ├── sample_charter.docx
    ├── sample_notes.txt
    └── expected_diagrams/
```

### Running All Tests

```bash
# Run entire test suite
pytest

# Run with verbose output
pytest -v

# Run with coverage
pytest --cov=src --cov-report=html
```

### Running Specific Tests

```bash
# Test parsers only
pytest tests/test_parsers.py

# Test a specific test function
pytest tests/test_parsers.py::test_parse_docx_success

# Run with keyword filtering
pytest -k "parsers" -v

# Run with debug output
pytest --log-cli-level=DEBUG tests/test_parsers.py
```

### Coverage Requirements

- **Minimum Coverage:** 80% of application code
- **Target Coverage:** 90%

```bash
# View coverage report
pytest --cov=src --cov-report=html
open htmlcov/index.html  # macOS
# OR
start htmlcov/index.html  # Windows
```

### Mocking External Services

Use `pytest-mock` for mocking LLM calls and file I/O:

```python
def test_analysis_with_claude_mock(mocker):
    """Test analyzer without hitting Claude API."""
    mock_response = mocker.patch("anthropic.Anthropic.messages.create")
    mock_response.return_value = {...}
    
    analyzer = TextAnalyzer()
    result = analyzer.analyze("sample text")
    assert result.actors == [...]
```

---

## Code Style & Quality

### Formatting with Black

```bash
# Format entire codebase
black .

# Format specific file
black src/cli.py

# Check formatting without modifying
black --check src/
```

**Black Configuration** (in `pyproject.toml`):
- Line length: 100 characters
- Target Python: 3.11+
- String normalization: enabled

### Linting with pylint

```bash
# Lint all modules
pylint src/

# Lint specific module
pylint src/cli.py

# Generate detailed report
pylint src/ --output-format=html > pylint-report.html
```

**Pylint Configuration** (in `pyproject.toml`):
- Max line length: 100
- Disable warnings: missing docstrings (enforced via scaffold)

### Type Checking (Type Hints)

All code **must** use type hints:

```python
# ✅ Good
def parse_docx(file_path: str) -> str:
    """Extract text from DOCX file."""
    ...

def extract_entities(text: str) -> dict[str, list[str]]:
    """Return dict of actors, steps, decisions."""
    ...

# ❌ Avoid
def parse_docx(file_path):
    ...

def extract_entities(text):
    ...
```

### Pre-Commit Checks

Before committing, run:

```bash
# Format code
black src/ tests/

# Lint code
pylint src/

# Run tests
pytest --cov=src

# Check git status
git status
```

### Code Style Checklist

- [ ] All functions/classes have docstrings
- [ ] All parameters and returns are type-hinted
- [ ] Line length ≤ 100 characters
- [ ] No `any` types (use generics or Union)
- [ ] Trailing imports are sorted
- [ ] No hardcoded API keys or secrets in code
- [ ] All tests pass with 80%+ coverage

---

## Project Structure

### `src/` — Application Code

```
src/
├── __init__.py                 # Package marker
├── cli.py                      # Main CLI entry point
├── parsers/
│   ├── __init__.py
│   ├── document_parser.py      # DOCX/XLSX/PDF/TXT extraction
│   └── text_parser.py          # Plain text parsing utilities
├── analyzer/
│   ├── __init__.py
│   ├── text_analyzer.py        # Entity extraction via LLM
│   └── llm_service.py          # LLM provider abstraction (Claude/Azure)
├── diagram/
│   ├── __init__.py
│   ├── diagram_model.py        # In-memory flow representation
│   ├── diagram_builder.py      # Build DiagramModel from entities
│   └── layout.py               # Positioning logic for .vdx layout
├── export/
│   ├── __init__.py
│   ├── visio_exporter.py       # Generate .vdx files (lxml)
│   └── visio_schema.py         # Visio XML schema constants
├── db/
│   ├── __init__.py
│   ├── models.py               # SQLite table schemas
│   └── manager.py              # Database CRUD operations
└── utils/
    ├── __init__.py
    ├── config.py               # Configuration loader (.env → Config object)
    ├── logger.py               # Structured logging setup
    └── exceptions.py           # Custom exception classes
```

### `tests/` — Test Suite

Every module in `src/` has a corresponding test file:

```
tests/
├── conftest.py                 # Pytest fixtures, factories
├── test_parsers.py             # Tests for parsers module
├── test_analyzer.py            # Tests for analyzer module
├── test_diagram_builder.py     # Tests for diagram builder
├── test_visio_export.py        # Tests for Visio export
├── test_db.py                  # Tests for database operations
├── test_e2e.py                 # End-to-end integration tests
└── fixtures/                   # Test data (sample docs, expected outputs)
```

### Root-Level Files

| File | Purpose |
|------|---------|
| `README.md` | User-facing documentation |
| `DEVELOPMENT.md` | This file (developer guide) |
| `requirements.txt` | Production dependencies |
| `pyproject.toml` | Project metadata, build config, tool config |
| `setup.py` | Backward-compatible setup for pip |
| `.gitignore` | Git exclusion patterns |
| `.env.example` | Environment variable template |
| `.github/workflows/` | CI/CD pipelines (future) |

---

## Development Workflow

### Task Execution Checklist

When assigned a task, follow this workflow:

1. **Understand** 
   - Read TASKS.md to understand done condition
   - Identify affected modules
   - Confirm architecture aligns with PLAN.md

2. **Plan**
   - List all files to create or modify
   - Identify external dependencies
   - Plan test coverage

3. **Implement**
   - Write code following style guidelines
   - Add type hints and docstrings
   - Keep functions small (<50 lines preferred)

4. **Test**
   - Write tests first (TDD) or alongside code
   - Aim for 80%+ coverage
   - Test error cases and edge conditions

5. **Verify**
   - Run `black` formatter
   - Run `pylint` linter
   - Run full test suite
   - Check all tests pass (0 failures)

6. **Commit**
   - Clear, descriptive commit messages
   - Reference task ID: `chore: T1 — project setup (pyproject, requirements, cli scaffold)`

### Common Development Tasks

#### Adding a New Module

```bash
# 1. Create the module file
touch src/my_module/my_new_feature.py

# 2. Add docstring + type hints
# (see examples below)

# 3. Create corresponding test file
touch tests/test_my_new_feature.py

# 4. Run tests, format, lint
pytest tests/test_my_new_feature.py
black src/my_module/ tests/
pylint src/my_module/
```

#### Adding a New Dependency

```bash
# 1. Add to requirements.txt (production) or pyproject.toml (dev)
echo "new-package==1.0.0" >> requirements.txt

# 2. Install locally
pip install -r requirements.txt

# 3. Update tests to verify import
python -c "import new_package; print(new_package.__version__)"

# 4. Commit changes
git add requirements.txt pyproject.toml
git commit -m "chore: add new-package dependency"
```

### Code Example: Adding a Feature

**Step 1: Create module with docstring**
```python
# src/my_module/feature.py
"""
Feature description here.

This module provides X functionality for Y use case.
"""

from typing import Any

def my_function(input_data: str) -> dict[str, Any]:
    """
    Process input data.
    
    Args:
        input_data: Description of what this accepts
        
    Returns:
        Dictionary with processed results
        
    Raises:
        ValueError: If input is invalid
    """
    ...
```

**Step 2: Create corresponding test**
```python
# tests/test_feature.py
"""Tests for feature module."""

import pytest
from src.my_module.feature import my_function


class TestMyFunction:
    """Test suite for my_function."""
    
    def test_success_case(self):
        """Test normal execution."""
        result = my_function("valid input")
        assert result["status"] == "success"
    
    def test_invalid_input(self):
        """Test error handling."""
        with pytest.raises(ValueError):
            my_function("")
```

**Step 3: Verify quality**
```bash
black src/my_module/ tests/test_my_module.py
pylint src/my_module/
pytest tests/test_my_module.py -v
```

---

## Troubleshooting

### Can't import `src` modules

**Problem:** `ModuleNotFoundError: No module named 'src'`

**Solution:**
```bash
# Ensure you're in the project root
pwd  # should show: .../business-process-flow-generator

# Install in development mode
pip install -e .

# Or add src to PYTHONPATH
export PYTHONPATH="${PYTHONPATH}:$(pwd)"
```

### Tests failing with "API key not found"

**Solution:**
```bash
# Copy .env.example to .env
cp .env.example .env

# Add your actual API key
# Edit .env and set ANTHROPIC_API_KEY=...

# Run tests again
pytest
```

### Black/Pylint not found

**Solution:**
```bash
# Reinstall dev dependencies
pip install -e ".[dev]"

# Verify
black --version
pylint --version
```

### Database lock errors

**Solution:**
```bash
# Remove stale database
rm data/bpfg.db

# Restart the application
bpfg --help
```

---

## Next Steps

- **Phase 2:** Web UI (React + Azure SWA) and REST API
- **Phase 3:** Advanced NLP, custom shapes, Visio Add-in
- **Phase 4+:** Real-time collab, process mining

---

**Questions?** Contact the development team or check the main [README.md](./README.md).
