# Business Process Flow Generator — Implementation Plan

> **Status:** Ready for Developer Implementation
> **Author:** ⚡ Developer
> **Date:** 2026-04-07
> **Approved Inputs:** SPEC.md, PROTOTYPE.md, PLATFORM.md
> **Next Phase:** Phase 5 (Task Decomposition)

---

## 1. OVERVIEW

### Project Goals

**Phase 1 MVP:** Deliver a standalone Python CLI tool that transforms unstructured business documents and conversational input into exportable process flow diagrams ready for immediate use in Microsoft Visio.

### Phase 1 Scope

| Component | Scope | Out of Scope |
|-----------|-------|--------------|
| **Input Methods** | Document upload (DOCX, XLSX, TXT, PDF), text paste, chat description | Multi-turn chat refinement, document versioning |
| **Analysis** | Entity extraction (actors, triggers, steps, decisions) via LLM | Domain-specific inference, advanced NLP |
| **Output** | Visio-compatible .vdx file generation, local SQLite audit trail | Visio Add-in, real-time collab, custom shapes |
| **Deployment** | Desktop CLI (Windows/macOS/Linux), offline execution | Web UI, Azure hosting, multi-user support |
| **Database** | SQLite with 90-day retention policy | Multi-user concurrency, cloud hosting |

### Success Criteria (Recap from SPEC.md)

| # | Criterion | Owner | Acceptance |
|----|-----------|--------|-----------|
| S1 | MVP allows upload/paste of business documents | Developer + Tester | User can successfully upload and see processed output without errors |
| S2 | Flow diagram generation for all 3 journeys | Developer + Tester | All three input pathways (upload, paste, chat) produce valid diagrams in <30s |
| S3 | Diagram editable in Visio | Developer + Tester | Exported .vdx opens in Microsoft Visio without corruption |
| S4 | Diagram accuracy | Developer + User | All actors, steps, triggers, decision points from input appear in output |
| S5 | CLI usability | Tester + User | New user completes upload→generate→export in <5 minutes without docs |
| S6 | Visio export validity | Tester | 100% of .vdx files pass Visio validation, zero corrupted files |
| S7 | Local deployment | Developer | CLI executable runs on Windows/macOS/Linux, no server setup |
| S8 | Security baseline | Developer | Documents encrypted at rest (AES-256), audit trail captured |

---

## 2. ARCHITECTURE & DESIGN

### 2.1 High-Level Architecture

**Pattern:** Layered monolith (no microservices in Phase 1)

```
┌──────────────────────────────────────────────────────────────────┐
│                  CLI INTERFACE LAYER                              │
│  (Argument Parsing, User Input Validation, Command Dispatch)     │
└──────────┬───────────────────────────────────────────────────────┘
           │
┌──────────▼───────────────────────────────────────────────────────┐
│              BUSINESS LOGIC LAYER                                 │
│  • Document Parser (DOCX/XLSX/TXT/PDF detection & extraction)   │
│  • Text Analyzer (LLM-driven entity extraction)                  │
│  • Diagram Builder (in-memory flow representation)               │
│  • Validation Engine (entity consistency checks)                 │
└──────────┬───────────────────────────────────────────────────────┘
           │
┌──────────▼───────────────────────────────────────────────────────┐
│            EXTERNAL SERVICES LAYER                                │
│  • LLM Service (Claude SDK or Azure OpenAI)                      │
│  • Visio Export Engine (lxml-based .vdx generation)              │
└──────────┬───────────────────────────────────────────────────────┘
           │
┌──────────▼───────────────────────────────────────────────────────┐
│              DATA ACCESS LAYER                                    │
│  • Database Manager (SQLite CRUD + audit logging)                │
│  • File I/O (document uploads, .vdx file writes)                 │
└──────────┬───────────────────────────────────────────────────────┘
           │
           ▼
      [Persistent Storage]
      • SQLite database (uploads, diagrams, audit_log)
      • Generated .vdx files (on-disk or in-memory bytes)
```

### 2.2 Data Flow Diagram

```mermaid
graph LR
    A["User Input<br/>(Document/Text/Chat)"]
    B["Document Parser<br/>(DOCX/XLSX/TXT/PDF)"]
    C["Text Analyzer<br/>(LLM Prompt Engine)"]
    D["Diagram Builder<br/>(Actor, Step, Decision)"]
    E["Validation<br/>(Entity Checking)"]
    F["Visio Export<br/>(lxml .vdx)"]
    G["Database Logger<br/>(SQLite)"]
    H["Output<br/>(.vdx File)"]
    
    A -->|file path or text| B
    B -->|cleaned text| C
    C -->|JSON entities| D
    D -->|DiagramModel object| E
    E -->|validated model| F
    F -->|vdx_bytes| G
    F -->|vdx_bytes| H
    G -->|audit trail| SQLite[(SQLite)]
```

### 2.3 Component Breakdown

#### **Component 1: CLI Interface (`cli.py`)**

**Responsibility:** Parse arguments, route to appropriate pathway, handle user I/O

**Input:** Command-line arguments (--upload, --paste, --chat, --output, --llm-provider, --debug)

**Methods:**
```python
def main():
    # Parse --upload <path>, --paste "<text>", --chat, --output <path>
    pass

def validate_input():
    # Check file exists, text length < 5000, chat mode syntax
    pass

def dispatch_to_processor():
    # Route to appropriate handler (upload/paste/chat)
    pass

def handle_output():
    # Write .vdx bytes to disk, log success
    pass
```

**Error Handling:** User-friendly messages for missing files, invalid format, encoding errors

**Exit Codes:** 0 (success), 1 (validation error), 2 (LLM error), 3 (file write error)

---

#### **Component 2: Document Parser (`parsers/document_parser.py`)**

**Responsibility:** Accept file path or text, identify type, extract clean text

**Input:** File path (str) or text (str)

**Methods:**
```python
class DocumentParser:
    def parse_docx(path: str) -> str:
        # Extract all paragraphs from .docx
        pass
    
    def parse_xlsx(path: str) -> str:
        # Extract all cell values from sheet(s)
        pass
    
    def parse_txt(path: str) -> str:
        # Read plain text, validate encoding
        pass
    
    def parse_pdf(path: str) -> str:
        # Extract text via pdfplumber
        pass
    
    def parse_pasted_text(text: str) -> str:
        # Sanitize, validate length, clean whitespace
        pass
    
    def detect_file_type(path: str) -> str:
        # Return 'docx', 'xlsx', 'txt', 'pdf', or raise UnsupportedFileError
        pass
```

**Error Handling:**
- Corrupted files → "Could not read file. Is it a valid [DOCX/XLSX/TXT/PDF]?"
- Unsupported formats → "File format not supported. Please use DOCX, XLSX, TXT, or PDF."
- Character encoding issues → "File contains non-UTF-8 characters. Please convert to UTF-8 and retry."
- File size > 10 MB → "File exceeds 10 MB limit. Please upload a smaller document."

**Output:** Cleaned text string (max ~50 KB for LLM ingestion)

---

#### **Component 3: Text Analyzer (`analyzer/text_analyzer.py`)**

**Responsibility:** Core business logic—extract actors, triggers, steps, decisions via LLM

**Input:** Unstructured text (str)

**Methods:**
```python
class TextAnalyzer:
    def analyze_with_llm(text: str) -> Dict:
        # Call LLM with entity extraction prompt
        # Return { "actors": [...], "trigger": "...", "steps": [...], "decisions": [...] }
        pass
    
    def extract_entities_fallback(text: str) -> Dict:
        # Rule-based regex extraction if LLM fails
        # Identify role keywords (manager, hr, finance, vendor)
        # Identify action keywords (approve, reject, review, forward)
        pass
    
    def validate_entities(entities: Dict) -> bool:
        # Ensure actors mentioned in steps
        # Ensure decisions reference actors
        # Return bool or raise ValidationError
        pass
```

**Entity Extraction Prompt Template (for Claude or Azure OpenAI):**

```
Analyze this business process description and extract structured entities in valid JSON format.

INPUT:
{text}

REQUIRED OUTPUT (JSON ONLY, no markdown, no commentary):
{
  "actors": ["Actor1", "Actor2", ...],
  "trigger": "Event that initiates process",
  "steps": [
    { "step_num": 1, "actor": "Actor1", "description": "Action taken" },
    { "step_num": 2, "actor": "Actor2", "description": "Reaction/next action" }
  ],
  "decisions": [
    { "id": "D1", "question": "Is X approved?", "yes_branch": "proceed to step 5", "no_branch": "reject and notify" }
  ]
}

RULES:
1. Actors must be role names (roles, not people): HR, Manager, Finance, Procurement, Vendor
2. Steps must be sequential and mention which actor performs each
3. Decisions must have exactly two branches: YES/NO or True/False
4. Do not include unrelated entities
5. If information is incomplete, extract what is certain and mark missing fields as null
```

**Error Handling:**
- LLM timeout (>30s) → Retry once, then fallback to rule-based extraction
- Incomplete extraction → Log warning, ask user for refinement or proceed with partial data
- Invalid JSON response → Parse error → fallback to rule-based
- Rate limit (429) → Retry with exponential backoff (1s, 2s, 4s)

**Output:** `EntityExtraction` dataclass with validated actors, trigger, steps, decisions

---

#### **Component 4: Diagram Builder (`diagram/diagram_builder.py`)**

**Responsibility:** Construct in-memory flow model from extracted entities, validate consistency

**Data Structures:**

```python
@dataclass
class Actor:
    name: str
    swimlane_index: int

@dataclass
class Step:
    id: str  # "S1", "S2", ...
    actor: str  # Reference to Actor.name
    description: str
    order: int

@dataclass
class Decision:
    id: str  # "D1", "D2", ...
    trigger: str  # Question text
    yes_step_id: str  # Reference to Step.id
    no_step_id: str

@dataclass
class DiagramModel:
    title: str
    actors: List[Actor]
    steps: List[Step]
    decisions: List[Decision]
    trigger: str  # Process initiation event
```

**Methods:**

```python
class DiagramBuilder:
    def __init__(title: str):
        pass
    
    def add_actor(name: str) -> Actor:
        # Create actor, assign swimlane index based on order
        pass
    
    def add_step(actor_name: str, description: str, order: int) -> Step:
        # Create step, reference actor
        pass
    
    def add_decision(trigger: str, yes_step_id: str, no_step_id: str) -> Decision:
        # Create decision node with Y/N branches
        pass
    
    def validate() -> bool:
        # (1) Check no orphaned steps (all steps reference valid actors)
        # (2) Check no cycles (topological sort fails = cycle detected)
        # (3) Check all decision branches reference valid steps
        # (4) Check no duplicate step IDs
        # (5) Return bool or raise ValidationError
        pass
    
    def build() -> DiagramModel:
        # Finalize, call validate(), return DiagramModel
        pass
    
    def layout_swimlanes() -> Dict:
        # Compute x, y coordinates for swimlanes and steps
        # Swimlane width = 200px, step box = 150x60px, y-spacing = 80px
        pass
```

**Validation Rules:**
- Every actor referenced in a step must be defined in actors list
- Every step must have a next step or be a terminal step
- Every decision branch (yes/no) must reference a valid step ID
- No orphaned steps (unreachable from trigger)
- No cycles (DAG property)

**Output:** Validated `DiagramModel` object ready for export

---

#### **Component 5: Visio Export Engine (`export/visio_exporter.py`)**

**Responsibility:** Generate `.vdx` (Visio XML) from `DiagramModel`, validate export

**Methods:**

```python
class VisioExporter:
    def to_vdx(diagram_model: DiagramModel) -> bytes:
        # (1) Build XML tree conforming to Visio schema
        # (2) Create swimlanes for each actor (vertical sections)
        # (3) Add process boxes for each step (positioned in actor's swimlane)
        # (4) Add decision diamonds for decisions
        # (5) Draw connectors (arrows) between steps
        # (6) Return XML bytes
        pass
    
    def generate_step_shape(step: Step, x: int, y: int) -> Element:
        # Create Visio process box (rectangle)
        # Visio shape ID: "Shape_ProcessBox"
        pass
    
    def generate_decision_shape(decision: Decision, x: int, y: int) -> Element:
        # Create Visio decision diamond
        # Visio shape ID: "Shape_Decision"
        pass
    
    def generate_swimlane(actor: Actor, width: int, height: int) -> Element:
        # Create swimlane container (Visio container shape)
        pass
    
    def generate_connector(from_shape_id: str, to_shape_id: str, label: str = "") -> Element:
        # Create arrow connector with optional label ("Yes", "No", etc)
        pass
    
    def validate_vdx(vdx_bytes: bytes) -> bool:
        # Parse XML, validate required Visio elements
        # Try opening with xml.etree.ElementTree
        # Return bool (valid) or raise ValidationError
        pass
```

**Visio XML Structure (Simplified):**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<VisioDocument>
  <Page>
    <Shapes>
      <Shape ID="Shape_1" Type="Rectangle" Text="Start" X="100" Y="100"/>
      <Shape ID="Shape_2" Type="Diamond" Text="Is Approved?" X="100" Y="200"/>
      <Shape ID="Shape_3" Type="Rectangle" Text="Process" X="100" Y="300"/>
      <Connector From="Shape_1" To="Shape_2" Label=""/>
      <Connector From="Shape_2" To="Shape_3" Label="Yes"/>
    </Shapes>
    <Connects><!-- Connector routes --></Connects>
  </Page>
</VisioDocument>
```

**Library:** `lxml` for XML generation. **Do NOT use deprecated `python-vsdx`** (unmaintained, unreliable).

**Error Handling:**
- Invalid XML generation → Raise `VisioExportError`, do NOT save corrupted file
- Invalid shape coordinates → Auto-correct or log warning
- Missing shape properties → Use defaults (e.g., default font size 12pt)

**Output:** `.vdx` bytes, ready to write to disk or return to caller

---

#### **Component 6: Database Layer (`db/database_manager.py`)**

**Responsibility:** SQLite CRUD operations + audit logging

**Schema (Pre-created):**

```sql
CREATE TABLE uploads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size_bytes INTEGER,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  content_hash TEXT
);

CREATE TABLE diagrams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  upload_id INTEGER NOT NULL,
  vdx_filename TEXT UNIQUE NOT NULL,
  actor_count INTEGER,
  step_count INTEGER,
  decision_count INTEGER,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (upload_id) REFERENCES uploads(id)
);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  upload_id INTEGER,
  diagram_id INTEGER,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  details TEXT,
  FOREIGN KEY (upload_id) REFERENCES uploads(id),
  FOREIGN KEY (diagram_id) REFERENCES diagrams(id)
);
```

**Methods:**

```python
class DBManager:
    def __init__(db_path: str = "bpfg.db"):
        # Create DB, init schema if not exists
        pass
    
    def save_upload(filename: str, file_type: str, file_size: int, content_hash: str) -> int:
        # INSERT into uploads table
        # Return upload_id
        pass
    
    def save_diagram(upload_id: int, vdx_filename: str, actor_count: int, 
                     step_count: int, decision_count: int) -> int:
        # INSERT into diagrams table
        # Return diagram_id
        pass
    
    def log_audit(action: str, upload_id: int = None, diagram_id: int = None, 
                  details: str = None) -> None:
        # INSERT into audit_log table
        # action: 'upload', 'generate', 'export', 'delete'
        pass
    
    def cleanup_old_uploads(days: int = 90) -> int:
        # DELETE uploads older than 90 days
        # Return count deleted
        pass
    
    def get_upload_history(limit: int = 10) -> List[Dict]:
        # SELECT * FROM uploads ORDER BY uploaded_at DESC LIMIT 10
        pass
```

**Error Handling:**
- Database locked → Retry with 100ms backoff (up to 3 attempts)
- Disk full → Raise `DBError`, inform user to clear space
- Constraint violation (duplicate vdx_filename) → Generate unique name with UUID suffix

**Retention Policy:** 90-day audit trail; automated cleanup script (run nightly or on-demand)

**Output:** CRUD success/failure, audit trail logged for all operations

---

#### **Component 7: LLM Service Wrapper (`llm_service/llm_client.py`)**

**Responsibility:** Abstract Claude SDK or Azure OpenAI SDK with retry logic and token tracking

**Methods:**

```python
class LLMClient:
    def __init__(provider: str = "azure-openai", api_key: str = None):
        # provider: "claude" or "azure-openai"
        # Initialize client (Anthropic SDK or Azure OpenAI SDK)
        pass
    
    def call_entity_extraction(prompt: str, text: str, max_tokens: int = 2048) -> str:
        # Send prompt + text to LLM
        # Return structured JSON response
        pass
    
    def _retry_with_backoff(fn, max_retries: int = 3):
        # Exponential backoff for rate limits or timeouts
        # Retry delays: 1s, 2s, 4s
        pass
```

**Configuration (Environment Variables):**

```bash
LLM_PROVIDER="azure-openai"  # or "claude"
LLM_API_KEY="sk-..."
LLM_MODEL="gpt-4-turbo"  # or "claude-3-opus"
LLM_TIMEOUT=30  # seconds
LLM_MAX_RETRIES=3
```

**Error Handling:**
- Rate limit (429) → Exponential backoff
- Timeout (>30s) → Retry once, then fallback to CLI rule-based extraction
- Invalid API key → Raise `AuthenticationError`, inform user to check config
- Service unavailable (503) → Retry once, then fallback

**Output:** Parsed JSON dict (actors, trigger, steps, decisions) or fallback dict

---

### 2.4 Configuration & Constants

**Config File (`config.py`):**

```python
import os

class Config:
    # Database
    DATABASE_PATH = os.getenv("BPFG_DB_PATH", "bpfg.db")
    UPLOAD_RETENTION_DAYS = int(os.getenv("BPFG_RETENTION_DAYS", 90))
    
    # LLM
    LLM_PROVIDER = os.getenv("LLM_PROVIDER", "azure-openai")
    LLM_API_KEY = os.getenv("LLM_API_KEY", "")
    LLM_MODEL = os.getenv("LLM_MODEL", "gpt-4-turbo")
    LLM_TIMEOUT = int(os.getenv("LLM_TIMEOUT", 30))
    LLM_MAX_RETRIES = int(os.getenv("LLM_MAX_RETRIES", 3))
    
    # File I/O
    MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
    MAX_PASTE_CHARS = 5000
    OUTPUT_DIR = os.getenv("BPFG_OUTPUT_DIR", ".")
    
    # Logging
    LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
    LOG_FILE = os.getenv("BPFG_LOG_FILE", "bpfg.log")
```

**Custom Exceptions (`exceptions.py`):**

```python
class BPFGError(Exception):
    """Base exception"""
    pass

class UnsupportedFileError(BPFGError):
    """File type not supported"""
    pass

class TimeoutError(BPFGError):
    """LLM call timeout"""
    pass

class ValidationError(BPFGError):
    """Entity validation failed"""
    pass

class VisioExportError(BPFGError):
    """Visio export generation failed"""
    pass

class DBError(BPFGError):
    """Database operation failed"""
    pass

class AuthenticationError(BPFGError):
    """LLM API authentication failed"""
    pass
```

---

## 3. PHASE 1 IMPLEMENTATION DETAILS

### 3.1 Input Processing Pathways

#### **Pathway A: Document Upload**

**User Command:**
```bash
python bpfg.py --upload project-charter.docx --output approval-flow.vdx
```

**Processing Steps:**
1. CLI validates file exists and is ≤10 MB
2. DocumentParser.detect_file_type() → "docx"
3. DocumentParser.parse_docx(path) → extracted text
4. TextAnalyzer.analyze_with_llm(text) → `{ "actors": [...], "trigger": "...", "steps": [...], "decisions": [...] }`
5. DiagramBuilder builds model from entities, validates
6. VisioExporter.to_vdx(model) → vdx_bytes
7. File written to approval-flow.vdx
8. DBManager.save_upload(filename, "docx", file_size, hash)
9. DBManager.save_diagram(upload_id, "approval-flow.vdx", actor_count, step_count, decision_count)
10. DBManager.log_audit("generate", upload_id, diagram_id)
11. CLI prints: "✓ Diagram generated: approval-flow.vdx (4 actors, 7 steps, 2 decisions)"

**Success Criteria:**
- .vdx file created and contains valid Visio XML
- All entities from input appear in output
- Processing completes in <30 seconds

---

#### **Pathway B: Text Paste**

**User Command:**
```bash
python bpfg.py --paste "Our vendor onboarding process starts when a VENDOR submits a REQUEST. \
PROCUREMENT checks the BUDGET. If green-lit, CONTRACT team initiates CONTRACT. If not, send REJECTION." \
--output vendor-onboard.vdx
```

**Processing Steps:**
1. CLI validates text length ≤5,000 chars
2. TextAnalyzer.parse_pasted_text(text) → sanitize, clean whitespace
3. TextAnalyzer.analyze_with_llm(cleaned_text) → entities
4. DiagramBuilder, Exporter, CRUD steps (same as Pathway A)

**Success Criteria:**
- Actors (VENDOR, PROCUREMENT, CONTRACT) extracted and assigned to swimlanes
- Decision point (Budget approved?) generates YES/NO branches
- .vdx file created in <15 seconds

---

#### **Pathway C: Chat / Interactive Mode**

**User Command:**
```bash
python bpfg.py --chat
```

**Processing Steps:**
1. CLI launches interactive loop:
   ```
   Describe your business process (or type 'quit' to exit):
   > I need to model an employee onboarding workflow. HR receives application, checks background, ...
   ```
2. TextAnalyzer.analyze_with_llm(user_input) → entities
3. DiagramBuilder constructs preview (printed to console as text representation):
   ```
   Actors: HR, Finance, IT, Manager
   Trigger: Application Received
   Steps:
     1. HR: Review Application
     2. Finance: Check Budget
     3. IT: Provision Access (if budget approved)
     4. Manager: Notify Employee (if access provisioned)
   Decisions:
     D1: Is budget available? → Yes: IT provisions; No: Reject
   ```
4. CLI prompts: "Would you like to refine this (y/n)? "
   - If "y" → request additional context → re-analyze
   - If "n" → export to Visio
5. VisioExporter.to_vdx(model) → .vdx bytes
6. CLI asks: "Save to file? [employee-onboard.vdx] "
7. File written, audit logged

**Success Criteria:**
- User can describe process naturally and receive parsed diagram
- Chat loop is intuitive and guides user through refinement
- Export works without user needing to understand .vdx format

---

### 3.2 LLM Prompt Engineering

**Primary Prompt (Entity Extraction):**

```
You are a business process analyst. Your task is to extract structured process entities 
from unstructured text describing business workflows.

Analyze the following process description and extract:
1. ACTORS (roles/teams performing actions, NOT individual names)
2. TRIGGER (event that initiates the process)
3. STEPS (sequential actions, each tied to an actor)
4. DECISIONS (conditional points with YES/NO branches)

INPUT TEXT:
---
{text}
---

RETURN ONLY VALID JSON (no markdown, no explanation):

{
  "actors": [
    "Actor1",
    "Actor2"
  ],
  "trigger": "Event that starts the process",
  "steps": [
    {
      "number": 1,
      "actor": "Actor1",
      "description": "Action taken by this actor",
      "decision_triggered": null
    },
    {
      "number": 2,
      "actor": "Actor2",
      "description": "Next action",
      "decision_triggered": "D1"
    }
  ],
  "decisions": [
    {
      "id": "D1",
      "question": "Does condition X hold?",
      "yes_branch": "Proceed to step 3",
      "no_branch": "Go to step 5"
    }
  ]
}

IMPORTANT RULES:
- Actors must be roles (HR, Finance, Manager, Procurement, Audit, IT, Legal), NOT people
- Steps must be in logical order
- Each decision must have exactly one YES and one NO branch
- Do not hallucinate entities; only extract what is clearly stated
- If unsure about an entity, include it as null and explain in a "warnings" array

```

**Fallback Prompt (Rule-Based Extraction):**

If LLM fails, use regex-based fallback:

```python
def extract_fallback(text: str) -> Dict:
    # Look for role keywords: (Manager|HR|Finance|Procurement|Audit|IT|Legal|VENDOR|CLIENT)
    # Look for action keywords: (approve|reject|review|forward|notify|process|submit)
    # Look for decision keywords: (if|then|else|approved|rejected|decision point)
    # Construct minimal DiagramModel
    pass
```

---

## 4. ERROR HANDLING & VALIDATION

### 4.1 User-Facing Error Messages

| Error Scenario | Root Cause | User-Facing Message | Recovery |
|--------|-----------|-----------|----------|
| File not found | --upload path doesn't exist | `Error: File not found: project-charter.docx` | Check path, retry |
| Unsupported file type | File ext not in [.docx, .xlsx, .txt, .pdf] | `Error: Unsupported format. Use DOCX, XLSX, TXT, or PDF.` | Convert file, retry |
| File too large | File size > 10 MB | `Error: File exceeds 10 MB limit. Please use a smaller document.` | Split file, retry |
| Corrupted DOCX | python-docx can't parse | `Error: Could not read document. Is it a valid Word file? Try opening in Word and saving.` | Validate .docx, retry |
| Text paste too long | --paste text > 5,000 chars | `Error: Text exceeds 5,000 character limit. Reduce and retry.` | Trim text, retry |
| LLM timeout | API call exceeds 30s | `Warning: Analysis took too long. Using fallback extraction.` | Fallback completes, user reviews |
| LLM rate limit | 429 response | `Warning: API throttled. Retrying...` | Exponential backoff (auto-retry) |
| LLM API error | Invalid API key, service down | `Error: Cannot connect to LLM service. Check API key and configuration.` | Troubleshoot config, retry |
| Invalid JSON from LLM | Model returns unparseable response | `Warning: LLM response was invalid. Using fallback extraction.` | Fallback completes, user reviews |
| Incomplete entity extraction | LLM missing actors or steps | `Warning: Could not extract all entities. Extracted: 2 actors, 4 steps. You may want to refine.` | User can re-run or accept partial |
| Orphaned step | Step references non-existent actor | `Error: Step "Process" references undefined actor "Audit". Fix and retry.` | DiagramBuilder validation fails |
| Missing decision branch | Decision without NO path | `Error: Decision "Is approved?" has YES branch but no NO path. Refine input.` | User clarifies decision logic |
| Cycle detected | DiagramModel has circular dependency | `Error: Process contains a loop. Review step sequence and fix.` | User reorders steps |
| Visio export failed | lxml XML generation error | `Error: Could not generate Visio file. This is a system error. Contact support.` | Retry, escalate if persistent |
| DBError: locked | SQLite blocked by concurrent access | `Error: Database is busy. Try again in a moment.` | Retry, or close other bpfg processes |
| DBError: no space | Disk full | `Error: No disk space. Free up space and retry.` | Free disk space, retry |
| File write failed | Cannot write .vdx to output directory | `Error: Cannot write to output directory. Check permissions and disk space.` | Fix path/permissions, retry |

**Error Handling Pattern (in code):**

```python
try:
    # Operation
    pass
except UnsupportedFileError as e:
    logger.error(f"Unsupported file: {e}")
    print(f"Error: {e.user_message}")
    sys.exit(1)
except TimeoutError as e:
    logger.warning(f"Timeout: {e}")
    print(f"Warning: {e.user_message}")
    # Attempt fallback
    pass
except Exception as e:
    logger.error(f"Unexpected error: {e}")
    print(f"Error: An unexpected error occurred. Check the log for details.")
    sys.exit(2)
```

### 4.2 Validation Rules

**DiagramModel Validation:**

| Rule | Check | Action if Violated |
|------|-------|-------------------|
| All steps reference valid actors | For each step, actor ∈ actors list | Raise ValidationError, suggest actors |
| All decision branches reference valid steps | For each decision, yes_step_id and no_step_id ∈ step IDs | Raise ValidationError, list available steps |
| No cycles | Topological sort of DAG succeeds | Raise ValidationError, ask user to reorder |
| No orphaned steps | Every step has incoming edge (from trigger or previous step) | Raise ValidationError, suggest connection |
| All steps connected | No disconnected subgraphs | Log warning, continue if main graph valid |
| Unique step IDs | No duplicate step IDs | Raise ValidationError, regenerate IDs |

---

## 5. TESTING STRATEGY

### 5.1 Unit Tests (70% coverage target)

| Module | Test File | Key Tests |
|--------|-----------|-----------|
| `parsers.py` | `test_parsers.py` | parse_docx (valid/corrupted), parse_xlsx, parse_txt, max file size, encoding errors |
| `text_analyzer.py` | `test_analyzer.py` | analyze_with_llm (mock LLM response), extract_fallback (regex patterns), timeout handling, rate limit retry |
| `diagram_builder.py` | `test_diagram_builder.py` | add_actor, add_step, add_decision, validate (cycle detection, orphans), layout_swimlanes |
| `visio_exporter.py` | `test_visio_exporter.py` | to_vdx (XML generation), validate_vdx (schema check), generate_shapes, connectors |
| `database_manager.py` | `test_db.py` | save_upload, save_diagram, log_audit, cleanup_old, error handling (locked DB) |
| `llm_client.py` | `test_llm_client.py` | call_entity_extraction (mocked), retry_with_backoff (timeout, rate limit), fallback |
| `cli.py` | `test_cli.py` | argument parsing, input validation, dispatch logic, exit codes |

### 5.2 Integration Tests (20%)

| Test | Scenario | Success Criteria |
|------|----------|------------------|
| `test_e2e_upload.py` | Upload DOCX → analyze → generate → export .vdx | .vdx file created, opens in Visio, contains 3+ actors |
| `test_e2e_paste.py` | Paste text → analyze → generate → export .vdx | Same as upload |
| `test_e2e_chat.py` | Chat prompt → single pass → export .vdx | Same as upload |
| `test_visio_validation.py` | Export .vdx, verify opens in Visio (automated) | XML valid, no corruption, all shapes render |
| `test_performance.py` | Process typical document (10 KB) | Completes in <30 seconds |
| `test_error_scenarios.py` | Corrupted file, LLM timeout, DB error | Appropriate error message, graceful degradation |

### 5.3 Test Data

**Seed Documents:**

1. **Project Charter (DOCX)** — 3 KB
   - Title: "Product Launch Approval Process"
   - Actors: Submitter, Department Manager, Director, CFO
   - Steps: 4
   - Decisions: 2 (Budget approved? Compliance passed?)
   - Expected output: 4 swimlanes, 8 steps/decisions

2. **Vendor Onboarding (TXT)** — 1 KB
   - Actors: Vendor, Procurement, Finance, Legal
   - Steps: 5
   - Decisions: 1 (Budget available?)
   - Expected output: 4 swimlanes, 6 nodes

3. **Employee Onboarding (DOCX)** — 2 KB
   - Actors: HR, Finance, IT, Manager
   - Steps: 6
   - Decisions: 2 (Budget approved? Background passed?)

4. **Customer Support (XLSX)** — 1.5 KB
   - Actors: Support Agent, Supervisor, Developer, Manager
   - Steps: 5
   - Decisions: 3 (Urgent? Bug? Escalate?)

**Mock LLM Responses:**

Each seed doc has a pre-computed expected JSON response (stored in `fixtures/mock_responses.json`). Tests use `unittest.mock` to patch LLM calls.

### 5.4 Coverage Target

| Component | Target Coverage | Tools |
|-----------|-----------------|-------|
| Business Logic (analyzer, builder, exporter) | ≥ 85% | pytest, coverage.py |
| Data Access (db, file I/O) | ≥ 80% | pytest, coverage.py |
| Integration End-to-End | All 3 pathways (upload, paste, chat) pass | pytest |
| Error Handling | All 10 error scenarios tested | pytest assertions |

**Target:** ≥ 80% overall code coverage

---

## 6. PHASE 1 TASK BREAKDOWN

| Task ID | Task | Component | Dependencies | Est. Hours | Acceptance Criteria |
|---------|------|-----------|--------------|-----------|-------------------|
| **T1** | Project setup (Python env, pyproject.toml, .gitignore) | Infra | None | 4 | Python 3.11+ env, all dependencies listed, repo clean |
| **T2** | Implement CLI interface & argument parsing | CLI Layer | T1 | 6 | --upload, --paste, --chat, --output all parsed; --help works |
| **T3** | Implement DocumentParser (DOCX, XLSX, TXT, PDF) | Parser | T1 | 12 | All 4 formats parse successfully, max file size enforced, errors caught |
| **T4** | Implement TextAnalyzer & LLM client (Claude + fallback) | Business Logic | T1 | 16 | LLM calls succeed, fallback works on timeout, JSON parsing robust |
| **T5** | Implement DiagramModel & DiagramBuilder | Business Logic | T4 | 12 | Model builds, validation catches cycles/orphans, layout computes coordinates |
| **T6** | Implement Visio export (lxml .vdx generation) | Export | T5 | 14 | .vdx files valid, open in Visio, no corruption, all shapes render |
| **T7** | Implement SQLite database layer & schema | Data Access | T1 | 8 | CRUD works, audit trail logged, cleanup script runs |
| **T8** | Write unit tests (test_parsers, test_analyzer, test_builder) | Testing | T3, T4, T5 | 16 | ≥80% coverage, all assertions pass |
| **T9** | Write integration tests (E2E upload, paste, chat) | Testing | T8, T6 | 10 | All 3 pathways pass, .vdx validates, performance <30s |
| **T10** | Verify .vdx files open in Visio (manual + automated) | Testing | T6, T9 | 6 | 100% of exports open without error, shapes visible |
| **T11** | Performance tuning & optimization (<30s target) | Optimization | T9 | 8 | Typical doc processes in <30s, LLM calls monitored, caching if needed |
| **T12** | Error handling & edge cases (all 10 scenarios + graceful degradation) | QA | T2–T11 | 8 | All error messages user-friendly, fallback works, no crashes |
| **T13** | Code review (peer + self) & tech debt fixes | QA | T12 | 6 | Zero high-severity issues, code style consistent, no warnings |
| **T14** | Documentation (README, dev guide, examples, config) | Docs | All | 6 | README covers install/run/troubleshoot, 3 examples work end-to-end |
| **T15** | CLI hardening (graceful shutdown, signal handling, temp file cleanup) | Infra | All | 4 | Ctrl+C handled cleanly, no orphaned files, logs rotated |
| **T16** | Final validation & release sign-off | QA | T15 | 4 | All acceptance criteria met, Tester approves, ready for deployment |

**Total Estimated Effort:** ~152 hours (~3.8 weeks @ 40 hrs/week)

**Critical Path:** T1 → T3 → T4 → T5 → T6 → T9 → T10 (blocks delivery)

---

## 7. DEVELOPMENT TIMELINE

### Sprint 1: Weeks 1–2 (80 hours) — Core Building

**T1–T7 Focus:** Infrastructure, parsing, LLM, diagram model, database

| Week | Days | Tasks | Deliverable |
|------|------|-------|-------------|
| **Week 1 Mon–Wed** | 3 | T1 (setup), T2 (CLI), T3 (start parser) | CLI skeleton working, DocumentParser draft |
| **Week 1 Thu–Fri** | 2 | T3 (finish parser), T4 (start LLM, mock) | DocumentParser complete, LLM mock tests pass |
| **Week 2 Mon–Tue** | 2 | T4 (finish LLM + real integration), T5 (start DiagramBuilder) | LLM integration with fallback, DiagramModel defined |
| **Week 2 Wed–Thu** | 2 | T5 (finish DiagramBuilder validation, layout), T6 (start Visio export) | DiagramBuilder validates cycles, layout working |
| **Week 2 Fri** | 1 | T6 (Visio XML generator), T7 (start DB schema) | .vdx generation prototype, DB schema created |

**Sprint 1 Checkpoint:** CLI can upload → analyze → generate (preview in console), DB logs all operations

### Sprint 2: Weeks 3–4 (72 hours) — Testing, Integration, Polish

**T8–T16 Focus:** Unit/integration tests, validation, performance, docs, hardening

| Week | Days | Tasks | Deliverable |
|------|------|-------|-------------|
| **Week 3 Mon–Wed** | 3 | T8 (unit tests), T9 (start E2E tests) | Unit tests ≥80% coverage, E2E tests draft |
| **Week 3 Thu–Fri** | 2 | T9 (finish E2E), T10 (Visio validation) | All 3 pathways (upload, paste, chat) E2E pass |
| **Week 4 Mon** | 1 | T10 (manual Visio check), T11 (performance tuning) | .vdx files verified open in Visio, profiling complete |
| **Week 4 Tue** | 1 | T12 (error handling edge cases) | All user-facing errors tested, fallback scenarios work |
| **Week 4 Wed** | 1 | T13 (code review, tech debt), T14 (docs) | README, examples, dev guide written |
| **Week 4 Thu** | 1 | T15 (CLI hardening), T16 (sign-off) | Graceful shutdown, signal handling, cleanup |
| **Week 4 Fri (Buffer)** | 1 | Buffer for urgent fixes | Final validation, UAT prep |

**Phase 1 MVP Complete:** End of Week 4
- ✅ All unit tests pass (≥80% coverage)
- ✅ All integration tests pass
- ✅ .vdx exports validated in Visio
- ✅ Performance <30s
- ✅ Documentation complete
- ✅ Zero critical issues

---

## 8. PHASE 2 TRANSITION PLAN

### What Transforms from CLI to Web

| Layer | Phase 1 (CLI) | Phase 2 (Web) | Refactoring |
|-------|---------------|------------|-------------|
| Input | CLI args (--upload, --paste, --chat) | Web forms (upload, textarea, chat widget) | Route HTTP requests to same business logic |
| LLM Integration | Python Claude/OpenAI SDK | Same SDK (wrapped in API) | No change; moved to backend API |
| DiagramBuilder | Python class | Same class, callable from API | No change; exposed as API endpoint |
| VisioExporter | Python lxml | Same lxml in Node.js via child_process or Python microservice | Possible port to Node.js or keep Python sidecar |
| Database | SQLite local file | Azure SQL Database | Schema same; connection string changes; transaction handling updated |
| Frontend | CLI (text UI) | React on Static Web Apps | New React components for upload, preview, export |
| Backend | Monolith (CLI entry point) | Node.js Express API on App Service | Extract business logic to API routes |

### Phase 2 Components

| New Component | Technology | Responsibility |
|---------------|------------|-----------------|
| React Upload Form | React 19 + TypeScript | S2 — Document upload UI |
| React Chat Widget | React 19 + TypeScript | S4 — Chat input UI |
| React Diagram Preview | React 19 + react-flow-renderer | S6 — Visual diagram preview |
| Express Backend API | Node.js 20 + Express | REST endpoints for upload, analyze, export |
| Entra ID Auth | Azure Static Web Apps | Authentication gate |
| Azure SQL Database | SQL Server | Replaces SQLite |
| Async Task Queue | Azure Service Bus or Queue | Long-running Diagram generation jobs |

### Phase 2 Estimated Effort

- **Frontend (React):** 8 sprints (~2 weeks design/dev + test/integration)
- **Backend (Node.js API):** 6 sprints (~1.5 weeks porting business logic)
- **Azure Infrastructure:** 4 sprints (~1 week provisioning, CI/CD setup)
- **Migration:** 4 sprints (~1 week SQLite→SQL Database, multi-user handling)

**Total Phase 2:** ~3 sprints (~2–3 weeks) assuming Phase 1 code is well-modularized

---

## 9. SUCCESS METRICS & ACCEPTANCE CRITERIA

### Release Gate: All Must Pass ✅

| Criterion | Measurement | Pass |
|-----------|------------|------|
| **Unit Test Coverage** | ≥ 80% | Tool: coverage.py, target 85%+ for business logic |
| **Integration Test Pass Rate** | 100% | All 3 pathways (upload, paste, chat) pass E2E |
| **Performance** | Document processing < 30 seconds | Typical doc (10 KB) complete start-to-finish in <30s |
| **Visio Export Validation** | 100% of .vdx files open in Visio | Manual verification + automated XML schema check |
| **Error Handling** | All 10 user-facing errors produce actionable messages | Test each scenario, user can recover |
| **Code Quality** | No SonarQube high-severity issues; Snyk passes | Zero critical vulnerabilities |
| **CLI Usability** | New user completes upload→export in <5 minutes | UAT by non-technical user, no training needed |
| **Documentation** | README, dev guide, 3 runnable examples | Peer review, all examples tested |
| **Audit Trail** | All operations logged to SQLite | spot-check: uploads, diagnoses, exports all logged |

### Metrics Dashboard

**Automated Metrics (CI/CD):**
- Code coverage trend (target: ≥80%)
- Test pass rate (target: 100%)
- Performance benchmark (target: <30s p95)
- SonarQube quality gate (target: A rating)
- Snyk vulnerability scan (target: 0 high-severity)

**Manual Metrics (UAT):**
- Usability score (5-point scale): target ≥4/5
- Error message clarity: target 100% actionable
- Visio compatibility: target 100% open without errors

---

## 10. TECH STACK DETAILS

### Languages & Runtimes

| Component | Technology | Version | Rationale |
|-----------|-----------|---------|-----------|
| **Language** | Python | 3.11+ | Document parsing libs (python-docx, openpyxl) mature in Python; easy LLM SDK integration |
| **Runtime** | CPython | 3.11+ | Standard Python interpreter, available on all OS |

### Dependencies

| Dependency | Purpose | Version | Alternative |
|-----------|---------|---------|--------------|
| **python-docx** | Parse .docx files | 0.8.11+ | None (de facto standard) |
| **openpyxl** | Parse .xlsx files | 3.10+ | xlrd (read-only, pre-3.0 .xlsx) |
| **pdfplumber** | Parse .pdf files | 0.10+ | PyPDF2 (less reliable text extraction) |
| **lxml** | XML generation (.vdx) | 4.9+ | xml.etree.ElementTree (less features) |
| **anthropic** | Claude SDK | 0.7+ | Required if using Claude provider |
| **azure-openai** | Azure OpenAI SDK | 1.3+ | Required if using Azure OpenAI provider |
| **click** or **typer** | CLI framework | latest | argparse (built-in, less feature-rich) |
| **pytest** | Testing | 7.4+ | unittest (built-in, less pleasant) |
| **pytest-mock** | Mocking for tests | 3.11+ | unittest.mock (built-in, less ergonomic) |
| **coverage** | Test coverage reporting | 7.2+ | pytest-cov (wrapper around coverage) |
| **black** | Code formatting | 23.7+ | autopep8 (less opinionated) |
| **pylint** | Linting | 2.17+ | flake8 (less comprehensive) |
| **python-dotenv** | Environment variable loading | 1.0+ | os.getenv (built-in, less convenient) |

### File Structure & Artifact Locations

```
business-process-flow-generator/
├── src/
│   ├── __init__.py
│   ├── cli.py                          # Main entry: python -m src.cli --upload ...
│   ├── config.py                       # Configuration & constants
│   ├── exceptions.py                   # Custom exceptions
│   ├── parsers/
│   │   ├── __init__.py
│   │   ├── document_parser.py          # DOCX/XLSX/TXT/PDF parsing
│   │   └── text_parser.py              # Text sanitization
│   ├── analyzer/
│   │   ├── __init__.py
│   │   ├── text_analyzer.py            # Core: entity extraction logic
│   │   └── llm_service.py              # LLM provider wrapper
│   ├── diagram/
│   │   ├── __init__.py
│   │   ├── models.py                   # Actor, Step, Decision dataclasses
│   │   ├── diagram_builder.py          # Build DiagramModel
│   │   └── layout.py                   # Swimlane positioning
│   ├── export/
│   │   ├── __init__.py
│   │   ├── visio_exporter.py           # .vdx XML generation
│   │   └── visio_schema.py             # Visio XML constants
│   ├── db/
│   │   ├── __init__.py
│   │   ├── schema.sql                  # SQLite schema DDL
│   │   └── manager.py                  # CRUD + audit logging
│   └── utils/
│       ├── __init__.py
│       ├── logger.py                   # Structured logging
│       └── hash.py                     # Content hashing for dedup
├── tests/
│   ├── conftest.py                     # pytest fixtures
│   ├── test_parsers.py                 # DocumentParser tests
│   ├── test_analyzer.py                # TextAnalyzer tests (mocked LLM)
│   ├── test_diagram_builder.py         # DiagramBuilder tests
│   ├── test_visio_export.py            # VisioExporter tests
│   ├── test_db.py                      # DBManager tests
│   ├── test_cli.py                     # CLI tests
│   ├── test_e2e.py                     # End-to-end integration tests
│   └── fixtures/
│       ├── sample_charter.docx         # Test DOCX
│       ├── sample_notes.txt            # Test TXT
│       ├── sample_requirements.xlsx    # Test XLSX
│       ├── mock_llm_responses.json     # Mock LLM responses
│       └── expected_output.vdx         # Example .vdx for comparison
├── examples/
│   ├── README.md                       # How to use examples
│   ├── example_1_charter.docx          # Real-world example 1
│   ├── example_1_output.vdx            # Expected output for example 1
│   ├── example_2_notes.txt             # Real-world example 2
│   └── example_2_output.vdx
├── .gitignore                          # Python: __pycache__, *.egg-info, .env, *.db
├── .env.example                        # Template for config (LLM_API_KEY, etc)
├── pyproject.toml                      # Project metadata, dependencies, build config
├── requirements.txt                    # Pinned dependencies (pip install -r)
├── setup.py                            # (Optional if using pyproject.toml)
├── README.md                           # Installation, usage, troubleshooting
├── CONTRIBUTING.md                     # Dev guide, running tests locally
└── bpfg.db                             # SQLite database (created on first run)
```

---

## 11. DEPENDENCIES & RISKS

### External Dependencies

| Dependency | Type | Criticality | Mitigation |
|-----------|------|------------|-----------|
| **Claude API or Azure OpenAI API** | LLM Service | Critical | Implement fallback rule-based extraction; test fallback in T4 |
| **Microsoft Visio** (for validation) | Desktop App | High | Assumption: Tester has Visio; provide Visio XML schema validation as automated check |
| **python-docx library** | Package | High | If unmaintained, fork or switch to pypdf/python-pptx hybrid; test backup parser in T3 |
| **lxml library** | Package | High | Stable & maintained; configure building from source if binary wheels unavailable |

### Implementation Risks

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|-----------|
| .vdx export fails Visio validation | Medium | High | Build .vdx from Visio XML specification; validate in T10; test on real Visio |
| LLM response incomplete (missing actors/steps) | Medium | Medium | Implement rule-based fallback; ask user to refine input; track in T4 unit tests |
| Performance timeout (>30s) | Low–Medium | Medium | Profile in T11; optimize LLM prompts (fewer tokens); consider caching responses |
| SQLite concurrency (two CLI runs simultaneously) | Low | Low | Document single-writer limitation; Phase 2 migration uses SQL Database |
| Document parsing ambiguity (XLSX multiple sheets) | Low | Low | Default: concatenate all sheets; document behavior in README |
| Character encoding issues (non-UTF-8 uploads) | Low | Low | Detect encoding via chardet; fallback to UTF-8 with 'ignore' flag |
| LLM hallucination (invents actors) | Medium | Medium | Validate entities against input text; warn user if entities not found; ask for refinement |

### Dependency Versions

**Pin major versions in `pyproject.toml`; allow patch updates:**

```toml
[tool.poetry.dependencies]
python = "^3.11"
python-docx = "^0.8"
openpyxl = "^3.10"
pdfplumber = "^0.10"
lxml = "^4.9"
anthropic = "^0.7"
azure-openai = "^1.3"
click = "^8.1"
pytest = "^7.4"
pytest-mock = "^3.11"
coverage = "^7.2"
black = "^23.7"
pylint = "^2.17"
python-dotenv = "^1.0"
```

---

## 12. CODE STRUCTURE EXAMPLE

### Main Entry Point (`src/cli.py`)

```python
#!/usr/bin/env python3
"""Business Process Flow Generator CLI"""

import sys
import click
from pathlib import Path

from src.config import Config
from src.parsers.document_parser import DocumentParser
from src.analyzer.text_analyzer import TextAnalyzer
from src.diagram.diagram_builder import DiagramBuilder
from src.export.visio_exporter import VisioExporter
from src.db.manager import DBManager
from src.utils.logger import get_logger

logger = get_logger(__name__)

@click.group()
def cli():
    """Business Process Flow Generator"""
    pass

@cli.command()
@click.option('--upload', type=click.Path(exists=True), help='Path to document (DOCX/XLSX/TXT/PDF)')
@click.option('--paste', type=str, help='Process description (paste text)')
@click.option('--chat', is_flag=True, help='Interactive mode')
@click.option('--output', type=str, default=None, help='Output .vdx file path')
@click.option('--llm-provider', type=str, default=Config.LLM_PROVIDER, help='LLM provider (claude or azure-openai)')
@click.option('--debug', is_flag=True, help='Enable debug logging')
def generate(upload, paste, chat, output, llm_provider, debug):
    """Generate a process flow diagram"""
    if debug:
        logger.setLevel("DEBUG")
    
    try:
        # Input validation
        if sum([bool(upload), bool(paste), bool(chat)]) != 1:
            raise click.UsageError("Specify exactly one of: --upload, --paste, --chat")
        
        # Dispatch to appropriate pathway
        if upload:
            diagram_model = process_upload(upload)
        elif paste:
            diagram_model = process_paste(paste)
        else:
            diagram_model = process_chat()
        
        # Export
        exporter = VisioExporter()
        vdx_bytes = exporter.to_vdx(diagram_model)
        
        if output is None:
            output = f"{diagram_model.title.lower().replace(' ', '_')}.vdx"
        
        with open(output, 'wb') as f:
            f.write(vdx_bytes)
        
        logger.info(f"✓ Diagram exported: {output}")
        print(f"✓ Diagram generated: {output} ({len(diagram_model.actors)} actors, {len(diagram_model.steps)} steps)")
        
        return 0

    except Exception as e:
        logger.error(f"Error: {e}")
        print(f"Error: {e}")
        return 1

def process_upload(file_path):
    parser = DocumentParser()
    text = parser.parse(file_path)
    analyzer = TextAnalyzer()
    entities = analyzer.analyze_with_llm(text)
    builder = DiagramBuilder(title=Path(file_path).stem)
    # ... build model ...
    return builder.build()

def process_paste(text):
    # Similar to upload but starting with text
    pass

def process_chat():
    # Interactive loop
    pass

if __name__ == '__main__':
    sys.exit(cli())
```

### Unit Test Example (`tests/test_diagram_builder.py`)

```python
import pytest
from src.diagram.diagram_builder import DiagramBuilder, ValidationError

def test_add_actor():
    builder = DiagramBuilder(title="Test")
    actor = builder.add_actor("HR")
    assert actor.name == "HR"
    assert actor.swimlane_index == 0

def test_validate_cycle_detection():
    builder = DiagramBuilder(title="Test")
    builder.add_actor("Manager")
    s1 = builder.add_step("Manager", "Step 1", 1)
    s2 = builder.add_step("Manager", "Step 2", 2)
    s3 = builder.add_step("Manager", "Step 3", 3)
    
    # Create a cycle: S1 -> S2 -> S3 -> S1
    builder.add_edge(s1.id, s2.id)
    builder.add_edge(s2.id, s3.id)
    builder.add_edge(s3.id, s1.id)  # Cycle!
    
    with pytest.raises(ValidationError):
        builder.validate()

def test_validate_orphaned_step():
    builder = DiagramBuilder(title="Test")
    builder.add_actor("Manager")
    s1 = builder.add_step("Manager", "Step 1", 1)
    s2 = builder.add_step("Manager", "Step 2", 2)
    # s2 has no incoming edge (orphaned)
    builder.add_edge(s1.id, "end")

    with pytest.raises(ValidationError):
        builder.validate()
```

---

## 13. DONE DEFINITION (MVP RELEASE GATE)

**ALL of the following MUST be ✅ before Phase 1 release:**

**Code Quality:**
- [ ] Unit test coverage ≥80% (coverage.py report extracted)
- [ ] All unit tests pass (pytest output: 100% pass rate)
- [ ] All integration tests pass (all 3 pathways: upload, paste, chat)
- [ ] SonarQube scan: A rating (no high-severity issues)
- [ ] Snyk scan: 0 high-severity dependencies
- [ ] Code formatted consistently (black --check src/)
- [ ] No pylint warnings (pylint src/ → 0 warnings)

**Functionality:**
- [ ] CLI --help is clear and accurate
- [ ] --upload <path> works with DOCX, XLSX, TXT, PDF (4 file formats tested)
- [ ] --paste "<text>" works with up to 5,000 chars
- [ ] --chat interactive mode works (test with seed inputs)
- [ ] --output <path> creates .vdx file at specified location
- [ ] All 10 error scenarios tested and produce user-friendly messages

**Visio Export Validation:**
- [ ] 100% of exported .vdx files open in Microsoft Visio without corruption
- [ ] All shapes render correctly (boxes, diamonds, swimlanes, connectors)
- [ ] No XML schema violations (automated XSD validation passes)
- [ ] Manual spot-check: 3 .vdx files opened in Visio by tester

**Performance:**
- [ ] Typical document (<10 KB) processes in <30 seconds (p95)
- [ ] LLM calls monitored and logged (response time captured)
- [ ] No memory leaks (profiler check on long-running input)

**Database & Audit:**
- [ ] All uploads logged to `uploads` table
- [ ] All diagram generations logged to `diagrams` table
- [ ] All actions logged to `audit_log` table
- [ ] 90-day retention policy documented (cleanup script in place)
- [ ] SQLite database operations tested (CRUD, rollback on error)

**Documentation:**
- [ ] README.md: Installation, usage, troubleshooting, config examples
- [ ] CONTRIBUTING.md: Dev setup, running tests locally, code style
- [ ] 3 runnable examples (charter, notes, requirements) with expected outputs
- [ ] Example outputs (.vdx files) verified in Visio
- [ ] API docstrings for all public classes/methods
- [ ] Configuration template (.env.example) with all options documented

**Security & Compliance:**
- [ ] No API keys or secrets in code (all via environment variables)
- [ ] No PII in log files (personally identifiable info scrubbed)
- [ ] Uploaded documents not stored unencrypted (assume local user trust in Phase 1)
- [ ] Audit trail captures: action, timestamp, outcome (success/failure)
- [ ] Error logs do not expose internal system details to user

**CLI Usability:**
- [ ] New user (non-technical) can complete upload→generate→export in <5 minutes
- [ ] --help output is clear and examples are provided
- [ ] No unexplained crashes or hangs (timeout handling verified)
- [ ] Graceful shutdown on Ctrl+C (no orphaned files or zombie processes)

**Deployment Readiness:**
- [ ] All dependencies listed in `requirements.txt` (pip install -r works)
- [ ] Project tested on Windows, macOS, Linux (CI/CD matrix passed)
- [ ] No external servers required (SQLite, LLM API only)
- [ ] .gitignore excludes: __pycache__, *.egg-info, .env, *.db, .venv

**Peer Review:**
- [ ] Code reviewed by at least one peer (comments resolved)
- [ ] No major SonarQube/Snyk findings
- [ ] Architecture reviewed against PLAN.md (traceability)

**Sign-Off:**
- [ ] Developer confirms all acceptance criteria met
- [ ] Tester confirms all tests pass and .vdx validation succeeds
- [ ] Product Owner confirms scope matches SPEC.md
- [ ] Ready for handoff to Phase 2 planning

---

**PLAN.md Complete. Ready for Developer Implementation.**

---

## Appendix: Quick Reference

### Git Workflow (Phase 1)

```bash
# Create feature branch
git checkout -b feat/phase-1-mvp

# Commit frequently with clear messages
git commit -m "T3: Implement DocumentParser for DOCX/XLSX/TXT parsing"

# Test before push
pytest tests/ --cov=src/

# Push to feature branch
git push origin feat/phase-1-mvp

# Create PR, peer review, merge to main

# Tag release
git tag -a v1.0.0-mvp -m "Phase 1 MVP: Python CLI, document upload, Visio export"
git push origin v1.0.0-mvp
```

### Running the CLI (Phase 1)

```bash
# Setup
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Upload a document
python -m src.cli generate --upload project-charter.docx --output approval-flow.vdx

# Paste text
python -m src.cli generate --paste "Our process starts with HR review..." --output onboard.vdx

# Interactive chat
python -m src.cli generate --chat

# With debug logging
python -m src.cli generate --upload doc.docx --debug

# Get help
python -m src.cli generate --help
```

### Testing (Phase 1)

```bash
# Run all tests
pytest tests/

# Run with coverage
pytest tests/ --cov=src/ --cov-report=html

# Run specific test file
pytest tests/test_analyzer.py -v

# Run and stop on first failure
pytest tests/ -x

# Show print statements
pytest tests/ -s
```

---

**PLAN.md created and ready for Developer implementation.**

**Next Phase:** Task Decomposition (Phase 5) → Each task refined into 1–2 hour work units
