# Business Process Flow Generator — Platform Classification

> **Status:** Ready for Developer Planning
> **Classifier:** 🏛️ Architect
> **Date:** 2026-04-07
> **Classification Phase:** Classify (Phase 3)
> **Next Phase:** Plan (Phase 4)

---

## 1. Classification Summary

### Work Category

**Primary Category:** **Application**

**Rationale:**
- Users interact via a multi-channel UI (upload, paste, chat)
- User journeys describe screen navigation, form submission, diagram preview, and export actions
- Output is consumed by humans in a visual interface before being exported to Visio
- Three distinct input pathways (S2, S3, S4) converge on a common diagram preview screen (S6) and export flow (S7)

**Secondary Considerations (but NOT activated):**
- While the system uses LLM services (Claude API or Azure OpenAI), the LLM integration is **internal implementation detail**, not a separate Integration category
- The system does NOT orchestrate multi-system data pipelines that would warrant the Integration category
- The system does NOT perform exploratory data analysis or model training that would warrant the Analysis category
- Therefore, no multi-category classification; this is purely **Application**

---

## 2. Platform Selection

### Frontend — Azure Static Web Apps (React + TypeScript)

**Technology:**
- **Framework:** React 19+ with TypeScript
- **Hosting:** Azure Static Web Apps (SWA)
- **Build Tool:** Vite
- **Design System:** Seaboard Foods v1.0

**Rationale:**
- Phase 2 deliverable explicitly requires a React wrapper for web deployment
- Multiple screens (9 total per PROTOTYPE.md) with interactive state management
- Requires responsive mobile-first design → SWA provides serverless hosting with global CDN
- Entra ID built-in authentication supported by SWA with zero client-side auth code needed
- PROTOTYPE.md validates that UI complexity justifies pro-code React (not low-code Power Apps)

**Timeline:**
- **Phase 1 MVP:** Python CLI only; no web UI
- **Phase 2 (Planned):** React SWA wrapper deployed on Azure, connecting to backend API

---

### Backend — Phase 1 vs. Phase 2

#### Phase 1 MVP: Python CLI + Local Execution

**Technology:**
- **Runtime:** Python 3.11+
- **Framework:** None (simple CLI script, or optionally Click/Typer for CLI structure)
- **Deployment:** Local desktop execution (Windows / macOS / Linux)
- **Database:** SQLite (local file-based, single writer)

**Rationale:**
- User specified Python + LLM as preferred technology stack for MVP
- MVP is offline, standalone, desktop-first — no server needed
- SQLite meets Phase 1 requirements: local persistence, audit trail (via INSERT logging), 90-day retention policy (manual cleanup script)
- Python excels at document parsing (DOCX, XLSX, TXT) via python-docx, openpyxl libraries
- LLM integration via Claude SDK (Anthropic) or Azure OpenAI Python SDK

#### Phase 2 Planned: Node.js + Azure App Service

**Technology:**
- **Runtime:** Node.js 20+ (TypeScript)
- **Framework:** Express or similar minimal REST API
- **Hosting:** Azure App Service
- **Database:** SQL Database (Azure SQL) migrated from Phase 1 SQLite

**Rationale:**
- Phase 2 activates when web UI (React on SWA) is deployed
- Frontend needs a backend API for multi-user async processing and diagram storage
- Node.js chosen for Phase 2 to share TypeScript ecosystem with the React frontend (code reuse, shared types)
- Azure App Service provides managed hosting, scaling, and Entra ID integration
- SQL Database (enterprise tier) supports concurrent users and backup/restore for compliance
- Maintains existing .vdx export logic written in Phase 1; wrapped in an API endpoint

**Conflict Resolution:**
- **Spec signals:** 5+ concurrent users, multi-user audit trail, 90-day retention, team diagram sharing → suggests multi-user multi-writer persistence
- **User preference:** SQLite for persistence
- **Resolution:** SQLite is valid for Phase 1 MVP (single-user, offline). When Phase 2 web deployment activates, migrate to SQL Database. Document this upgrade path explicitly in TASKS.md.

---

### LLM & Document Processing

**Technology:**
- **LLM Provider:** Azure OpenAI (recommended) or Claude API (Anthropic)
- **Text Extraction:** python-docx (DOCX), openpyxl (XLSX), standard file I/O (TXT, PDF via pdfplumber)
- **Entity Recognition:** LLM prompt engineering (no separate NLP model needed for MVP)

**Rationale:**
- Users pass unstructured text; LLM extracts actors, triggers, steps, decisions via prompt engineering
- Open Question Q1 in SPEC.md asks which AI/ML service to use
- **Recommendation:** Azure OpenAI for enterprise compliance, audit logging, budget controls, and parity with customer's Microsoft Fabric ecosystem
- **Fallback:** Claude API (Anthropic) as validated alternative; add as configurable option
- No custom NLP model training needed for MVP (LLM prompt alone suffices to parse natural language descriptions)

---

### Visio Export

**Technology:**
- **Format:** .vdx (Visio XML-based format)
- **Library:** Custom XML generation or lxml (Python) for structured .vdx creation
- **Validation:** Verify exported .vdx opens in Microsoft Visio without corruption (Success Criterion S6)

**Rationale:**
- python-pptx is PowerPoint-focused; not suitable for Visio
- python-vsdx library exists but is unmaintained and unreliable
- **Recommended approach:** Build .vdx from first principles using Python's lxml library to emit well-formed XML conforming to Visio's schema
- Alternative: Call Visio COM API via pywin32 (Windows-only), or REST API if Visio publishes shape creation endpoints
- Validate all Phase 1 exports pass S6 (open without corruption in Visio)
- Phase 2: Wrap same .vdx generation logic in Node.js API for web-based exports

---

### Database — Persistence Tier

#### Phase 1: SQLite (Embedded Tier)

| Attribute | Value | Rationale |
|-----------|-------|-----------|
| **Storage** | File-based SQLite | Local, no server setup needed |
| **Concurrent Writers** | 1 (single-process Python CLI) | MVP does not support simultaneous CLI runs |
| **Schema** | 3 tables: `uploads`, `diagrams`, `audit_log` | Track documents, generated flows, user actions |
| **Consistency** | ACID (SQLite default) | Reliable transaction handling |
| **Backup** | Manual copy of .db file | 90-day retention policy (cleanup script) |

#### Phase 2: Azure SQL Database (Enterprise Tier)

| Attribute | Value | Rationale |
|-----------|-------|-----------|
| **Storage** | SQL Database (Azure SQL) | Cloud-hosted, supports concurrent connections |
| **Concurrent Readers/Writers** | 5–50 simultaneous users | Phase 2 multi-user web app via Node.js API |
| **Schema** | Same 3 tables + `users` table for Entra ID integration | Track user identity, role, and permissions |
| **Consistency** | ACID + Azure backup | Daily automated backups, 90-day retention policy |
| **Authentication** | Managed Identity + Entra ID | Zero secrets in connection strings |

---

### Authentication & Authorization

**Technology:**
- **Identity Provider:** Entra ID (Azure Active Directory)
- **Frontend Auth:** Azure Static Web Apps built-in authentication (SWA CLI locally)
- **Backend Auth:** JWT validation via Entra ID tokens (Phase 2)
- **Authorization:** RBAC with stub implementation (Allow All initially, can be upgraded to role-based rules)

**Rationale:**
- Requirement NF6: "All users must authenticate via Entra ID"
- All users are internal enterprise staff → Entra ID is mandatory
- SWA provides zero-code authentication setup; frontend never handles login/logout directly
- Phase 1 (Python CLI): No auth needed; runs locally under user's Windows account
- Phase 2 (React + Node.js): SWA enforces Entra ID at entry; backend validates JWT on all API calls

**Authorization:**
- Phase 1: N/A (single user, local)
- Phase 2: Stub (Roles Config) — basic roles: User (upload, download) and Admin (delete old diagrams, view audit log)

---

## 3. Architecture Overview

### Phase 1: Standalone Python CLI

```
┌─────────────────────────────────────────────────────────────────┐
│                         PHASE 1 MVP                              │
│                    (Offline Desktop Tool)                        │
└─────────────────────────────────────────────────────────────────┘

  User (Business Analyst / PM / Ops Manager)
     │
     └─ Runs Python CLI: python bpfg.py --upload ProjectCharter.docx
                          or: python bpfg.py --chat "Describe onboarding..."
                          or: python bpfg.py --paste < notes.txt
     │
     ├─ Document / Text Input
     │
     ├─ Document Parser (python-docx, openpyxl, pdfplumber)
     │     Extract text, clean, tokenize
     │
     ├─ LLM Prompt Engine (Claude SDK / Azure OpenAI SDK)
     │     Send text to Claude / GPT-4
     │     Parse response: actors, triggers, steps, decisions
     │
     ├─ Flow Diagram Generator (in-memory object model)
     │     Construct Flow objects: actors, steps, edges, decision diamonds
     │
     ├─ Visio Export (lxml + .vdx schema)
     │     Emit XML conforming to Visio format
     │     Write to project-charter-flow.vdx
     │
     ├─ Database Logger (SQLite)
     │     Log to `uploads` table: filename, size, timestamp
     │     Log to `diagrams` table: vdx_path, actor_count, step_count
     │     Log to `audit_log` table: action, user, timestamp
     │
     └─ File Output
         [project-charter-flow.vdx] → User opens in Visio
         [bpfg.db] → Persisted locally, 90-day retention policy
```

**Data Schema (Phase 1):**

```sql
-- uploads: Track all document uploads
CREATE TABLE uploads (
  id INTEGER PRIMARY KEY,
  filename TEXT NOT NULL,
  file_type TEXT NOT NULL,  -- DOCX, XLSX, TXT, PDF
  file_size_bytes INTEGER,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  content_hash TEXT  -- For deduplication
);

-- diagrams: Generated flow diagrams
CREATE TABLE diagrams (
  id INTEGER PRIMARY KEY,
  upload_id INTEGER FOREIGN KEY,
  vdx_filename TEXT UNIQUE,
  actor_count INTEGER,
  step_count INTEGER,
  decision_count INTEGER,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- audit_log: Compliance and audit trail
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY,
  action TEXT NOT NULL,  -- 'upload', 'generate', 'export', 'delete'
  upload_id INTEGER,
  diagram_id INTEGER,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  details JSON  -- For extensibility (e.g., error messages)
);

-- Cleanup policy: Delete records older than 90 days
DELETE FROM uploads WHERE uploaded_at < datetime('now', '-90 days');
```

---

### Phase 2: Web Application (Future)

```
┌─────────────────────────────────────────────────────────────────┐
│                      PHASE 2 (Planned)                           │
│          React SWA Frontend + Node.js API Backend                │
└─────────────────────────────────────────────────────────────────┘

  Browser
     │
     ├─ Azure Static Web Apps (SWA)
     │     [port 4280 local, prod URL on Azure]
     │
     ├─ React Application (TypeScript)
     │     Pages: Dashboard (S1), Upload (S2), Paste (S3), Chat (S4),
     │     Processing (S5), Preview (S6), Export (S7), Error (S8)
     │
     └─ Authentication
          └─ SWA + Entra ID (/.auth/login/aad, /.auth/me)

            │
            ├─ API Calls
            │
            └─ Node.js Backend (Express, TypeScript)
                 [port 5296 local, Azure App Service prod]
                 
                 Routes:
                 POST /api/upload — receive file, call analyzer
                 POST /api/chat — receive chat, call LLM
                 POST /api/analyze — extract actors/steps/decisions
                 POST /api/export — generate .vdx, return download link
                 GET /api/diagrams — list user's past diagrams
                 DELETE /api/diagrams/{id} — delete old diagram
                 GET /api/audit-log — admin endpoint
                 
                 └─ Database: SQL Database (Azure SQL)
                      [Entra ID managed identity auth]
                      
                      Tables: uploads, diagrams, audit_log, users

                 └─ .vdx Generation
                      (Same logic as Phase 1, rewritten in Node.js or called as library)
                 
                 └─ LLM Service
                      (Azure OpenAI or Claude API, same prompt engineering)
```

---

## 4. Technology Stack

### Summary Table

| Layer | Phase 1 | Phase 2 | Rationale |
|-------|---------|---------|-----------|
| **Frontend** | N/A (CLI only) | React 19 + TS (SWA) | PROTOTYPE.md validates 9 screens; SWA ≈ $0 overhead |
| **API** | CLI commands | Express + TS (App Service) | Simple REST; shared TS ecosystem with React |
| **Core Logic** | Python CLI | Node.js or Python library call | Reuse Phase 1 parser/generator; Python initially faster to MVP |
| **LLM** | Claude SDK / Azure OpenAI | Same | Enterprise compliance (Azure) or validated fallback (Claude) |
| **Database** | SQLite | Azure SQL | Single-writer (Phase 1) → multi-user cloud (Phase 2) |
| **Export** | Visio XML (lxml) | Same | Portable .vdx generation; no platform dependency |
| **Auth** | None (local user) | Entra ID + SWA | Requirement NF6; zero-code SWA auth |
| **Deployment** | Local Python executable | Docker + App Service | Container supports local testing + cloud deployment |

### Storage & Deployment

| Component | Phase 1 | Phase 2 |
|-----------|---------|---------|
| **Frontend Code** | N/A | Git repo `./frontend/` |
| **Backend Code** | Git repo `./cli/` | Git repo `./api/` |
| **Database** | Local `./bpfg.db` | Azure SQL (cloud) |
| **.vdx Output** | Local `./exports/` | Azure Storage Blob or local path |
| **LLM API Key** | Env var (local) | Azure Keyvault (phase 2) |
| **Deployment** | `python -m pip install && python bpfg.py` | Docker build → push to ACR → deploy to App Service |

---

## 5. API Surface (Phase 2)

REST endpoints for the React frontend:

```
POST /api/upload
  Request:
    - multipart/form-data: file (DOCX, XLSX, TXT, PDF)
    - extract_swimlanes?: boolean
    - sensitivity?: "auto" | "strict" | "lenient"
  Response:
    - 200: { upload_id, filename, file_size, status: "uploaded", process_job_id }
    - 400: { error, details }

POST /api/chat
  Request:
    - { message: "Describe your process...", session_id?: string }
  Response:
    - 200: { chat_id, message, recognized_entities: [actors, triggers, steps, decisions] }
    - 400: { error }

POST /api/analyze
  Request:
    - { upload_id | chat_id, options: { swimlanes: boolean, sensitivity: string } }
  Response:
    - 200: { diagram_id, actors, steps, decisions, preview_url, process_job_id }
    - 202: { message: "Processing...", poll_url: "/api/process-status/{job_id}" }

POST /api/export
  Request:
    - { diagram_id }
  Response:
    - 200: { download_url, vdx_filename, file_size }
    - 404: { error: "Diagram not found" }

GET /api/diagrams
  Response:
    - 200: { items: [{ id, filename, generated_at, actor_count, step_count }], total_count }

DELETE /api/diagrams/{id}
  Response:
    - 204: (success, no body)
    - 404: { error }

GET /api/audit-log (admin only)
  Query: ?days=30&action=upload|export
  Response:
    - 200: { items: [{ id, action, user_id, timestamp, details }] }
```

---

## 6. Security & Observability

### Authentication & Authorization

| Phase | Provider | Method | Roles |
|-------|----------|--------|-------|
| **Phase 1** | N/A | Local user account | N/A |
| **Phase 2** | Entra ID | SWA built-in + JWT on /api/* | User, Admin |

### Security Controls

| Control | Implementation |
|---------|-----------------|
| **Encryption (transit)** | TLS 1.2+ on all connections (enforced by SWA, Azure App Service) |
| **Encryption (rest)** | SQLite + EFS (local Phase 1); SQL Database TDE (Phase 2) |
| **Input Validation** | File type whitelist (DOCX, XLSX, TXT, PDF); file size limit 10 MB |
| **Output Encoding** | .vdx XML must be validated before export |
| **Secrets Management** | Env vars locally (Phase 1); Azure Keyvault (Phase 2) |
| **Audit Logging** | sqlite `audit_log` table tracks uploads, exports, deletes |
| **RBAC** | Stub (Allow All) in Phase 1; upgrade to role-based in Phase 2 |

### Observability

| Signal | Phase 1 | Phase 2 |
|--------|---------|---------|
| **Logging** | SQLite audit_log + console output | Azure Application Insights + structured logs |
| **Metrics** | Processing time, error count (from audit_log) | Request latency, error rate, diagram export count |
| **Alerts** | None (local) | Alert if processing > 30s, export fails |
| **Tracing** | Print timestamps to console | Correlation IDs on all API spans |

**Structured Log Format (Phase 2, JSON):**
```json
{
  "timestamp": "2026-04-07T14:23:45.123Z",
  "level": "INFO",
  "service": "bpfg-api",
  "event": "diagram_generated",
  "upload_id": "12345",
  "actor_count": 4,
  "step_count": 8,
  "processing_ms": 2450,
  "user_id": "user@org.onmicrosoft.com",
  "correlation_id": "abc-123-def-456"
}
```

---

## 7. Data Model

### Phase 1 Schema

```
uploads
├── id (PK)
├── filename
├── file_type (DOCX|XLSX|TXT|PDF)
├── file_size_bytes
├── uploaded_at
└── content_hash

diagrams
├── id (PK)
├── upload_id (FK → uploads)
├── vdx_filename (UNIQUE)
├── actor_count
├── step_count
├── decision_count
└── generated_at

audit_log
├── id (PK)
├── action (upload|generate|export|delete)
├── upload_id (FK)
├── diagram_id (FK)
├── timestamp
└── details (JSON)
```

### Phase 2 Schema (Additions)

```
users
├── id (PK) — Entra ID object_id
├── email (email from Entra ID)
├── display_name
├── roles (JSON: ["User", "Admin"])
└── created_at
```

**Query Examples:**
```sql
-- Audit trail: All diagrams generated by user
SELECT d.id, d.vdx_filename, d.actor_count, d.generated_at
FROM diagrams d
JOIN uploads u ON d.upload_id = u.id
WHERE u.uploaded_at > datetime('now', '-30 days');

-- Compliance: Delete old uploads (90-day retention)
DELETE FROM uploads WHERE uploaded_at < datetime('now', '-90 days');
```

---

## 8. Deployment Models

### Phase 1: Local Python CLI

**Prerequisites:**
```
- Python 3.11+
- pip
- Virtual environment (venv)
```

**Installation & Execution:**
```bash
# Clone or download repository
cd business-process-flow-generator/cli

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run CLI
python bpfg.py --upload ProjectCharter.docx
python bpfg.py --chat "New onboarding process: HR reviews app, IT provisions, Manager notifies"
python bpfg.py --paste < notes.txt

# Output
# ✓ Diagram generated: project-charter-flow.vdx
# Open in Microsoft Visio: File → Open → project-charter-flow.vdx
```

**Environment Variables:**
```
LLM_PROVIDER=azure-openai  # or anthropic
AZURE_OPENAI_KEY=sk-...
AZURE_OPENAI_ENDPOINT=https://...
# OR
ANTHROPIC_API_KEY=sk-ant-...

SQLITE_PATH=./bpfg.db
OUTPUT_DIR=./exports
```

### Phase 2: Docker + Azure App Service

**Dockerfile (backend):**
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 5296
CMD ["node", "dist/api.js"]
```

**Deployment:**
```bash
# Build & push to ACR (Azure Container Registry)
az acr build --registry myacr --image bpfg-api:latest .

# Deploy to App Service
az containerapp up --image myacr.azurecr.io/bpfg-api:latest \
  --name bpfg-api \
  --resource-group mygroup \
  --environment-variables LLM_PROVIDER=azure-openai \
                          AZURE_SQL_CONNECTION_STRING=...
```

**Frontend (SWA):**
```bash
# Azure CLI
az staticwebapp create --name bpfg-web \
  --resource-group mygroup \
  --source https://github.com/org/repo \
  --branch main \
  --login-with-azure

# Deployment automatic on push to main
```

---

## 9. Risk Assessment & Mitigation

| Risk | Impact | Likelihood | Mitigation |
|------|--------|-----------|-----------|
| **LLM API latency** | Diagram generation exceeds 30s SLA | Medium | Implement 25s timeout; show graceful timeout msg; allow manual actor/step input |
| **.vdx generation failure** | Export not readable in Visio | Low | Validate every .vdx with XSD schema; test with real Visio opens |
| **SQLite concurrent access** | Data corruption if 2+ CLI runs simultaneously | Low | Document as Phase 1 constraint; Phase 2 upgrades to SQL DB |
| **Missing actors/steps in extraction** | Diagram incomplete, user frustration | Medium | Allow user to manually add/edit steps before export; show preview |
| **Large file processing** | Memory spike, timeout | Low | Limit file size to 10 MB (NF10); stream large docs if needed |
| **Entra ID unavailable** (Phase 2) | Auth fails, app unreachable | Low | SWA caches auth tokens; fallback stub auth for dev environment |

---

## 10. Phase 1 vs. Phase 2 Roadmap

### Phase 1 MVP (Current)

| Component | Scope | Technology |
|-----------|-------|-----------|
| **Input Methods** | CLI: file, chat params, stdin | Python Click/Typer |
| **Document Parsing** | DOCX, XLSX, TXT, PDF | python-docx, openpyxl, pdfplumber |
| **LLM Integration** | Prompt engineering, basic entity extraction | Claude SDK or Azure OpenAI SDK |
| **Flow Generation** | Extract actors, steps, decision nodes | In-memory object model |
| **Visio Export** | .vdx XML generation | lxml + Visio schema |
| **Persistence** | Local SQLite with audit log | SQLite3 |
| **Deployment** | Local executables, Windows/macOS/Linux | pip install, python script |
| **Testing** | Unit tests (entity extraction, XML generation) | pytest |

**Success Criteria (Phase 1):**
- ✅ User can run `python bpfg.py --upload ProjectCharter.docx` and receive ProjectCharter.vdx
- ✅ All three input methods work (upload, chat, paste)
- ✅ Generated .vdx opens in Visio without corruption
- ✅ Diagram includes all actors, steps, decision points detected from input
- ✅ Processing completes in <30 seconds for typical documents
- ✅ SQLite audit log tracks all operations for compliance

### Phase 2 (Planned Enhancement)

| Component | Change | Technology |
|-----------|--------|-----------|
| **Web UI** | Add dashboard, upload form, diagram preview | React 19 + SWA |
| **Backend API** | Package Phase 1 logic as REST microservice | Express + Node.js (TS) |
| **Database** | Migrate to cloud-hosted SQL Database | Azure SQL + Entra ID |
| **Authentication** | Enforce Entra ID login | SWA built-in auth |
| **Multi-user** | Track user identity, support concurrent uploads | User table + RBAC |
| **Async Processing** | Queue long-running jobs, return job_id for polling | Azure Service Bus or simple queue |
| **Diagram Storage** | Persist diagrams in blob storage or local path | Azure Blob Storage (optional) |
| **Admin Dashboard** | View audit log, delete old diagrams, manage users | React admin panel + /api/audit-log |

**Triggers for Phase 2:**
- Phase 1 MVP approved and deployed to pilot users
- Feedback indicates multi-user, cloud deployment needed
- Budget approved for Azure infrastructure
- Team capacity available for React + Node.js dev

---

## 11. Open Architecture Decisions

| Decision | Options | Recommendation | Owner |
|----------|---------|-----------------|-------|
| **LLM Provider (Q1)** | Azure OpenAI vs. Claude (Anthropic) | Azure OpenAI (enterprise compliance, audit logs) | Architect |
| **Swimlane Assignment (Q2)** | Automatic vs. manual | Automatic (MVP); manual refinement in Visio | Architect |
| **Decision Point Limit (Q3)** | Hard limit (e.g., 10) vs. undefined | No hard limit; test with 10+ branches for performance | Architect |
| **File Upload Size (Q4)** | 10 MB vs. 100 MB vs. unlimited | 10 MB for MVP; increase if demand exceeds | Architect |
| **.vdx Library (New)** | Custom XML gen (lxml) vs. python-vsdx vs. Visio COM | **lxml + custom XML schema** — most reliable, maintainable | Developer |
| **Phase 2 Backend** | Node.js vs. .NET vs. Python | **Node.js (TypeScript)** — shared TS with React frontend, faster dev | Architect |
| **Phase 2 Async Queue** | Azure Service Bus vs. in-memory queue vs. simple polling | Simple polling (Phase 2 MVP); upgrade to Service Bus if needed | Developer |

---

## 12. Agent Roster

### Phase 4 Planning Agents

| Agent | Role |
|-------|------|
| ⚡ **Developer** | Backend API design, CLI implementation, .vdx generation, testing strategy |
| **🎨 Designer** | React component library, layout/interaction refinement (Phase 2 prototype), accessibility validation |
| 🏗️ **Platform Engineer** | CI/CD pipelines, Azure resource provisioning (App Service, SQL DB, SWA), Docker/deployment |
| 🧪 **Tester** | Test strategy, unit/integration/E2E test plans, Visio export validation |

### Phase 5+ Implementation Agents

| Agent | Role |
|-------|------|
| ⚡ **Developer** | Write Python CLI, Node.js API, React components |
| 🎨 **Designer** | Style components per Seaboard Design System, responsive layouts, accessibility |
| 🏗️ **Platform Engineer** | Provision Azure resources, configure pipelines, Docker builds, local dev env setup |
| 🧪 **Tester** | Write unit/integration tests, E2E test flows (upload → export), Visio validation |
| 🛡️ **Auditor** | Security review (OWASP Top 10), auth/authn validation, Snyk scanning |

---

## 13. Constraints & Assumptions

### Constraints

| Constraint | Impact |
|-----------|--------|
| **SDK/Library Maturity** | python-vsdx unmaintained; must build .vdx from scratch using lxml |
| **Visio Export Validation** | Must manually test exports in real Visio; no automated validation API |
| **SQLite Concurrency** | Phase 1 does NOT support multi-writer; single Python process only |
| **File Size** | 10 MB upload limit; larger documents require chunking (Phase 2) |
| **Chat Session** | Single-prompt chat (Q8 spec); no multi-turn conversation in Phase 1 |

### Assumptions

| Assumption | Validation |
|-----------|-----------|
| Azure OpenAI API is available and performant | Test with sample documents during Phase 1 implementation |
| Entra ID tenant is accessible for Phase 2 | Coordinate with Platform Engineer before Phase 2 planning |
| Python 3.11 ecosystem (python-docx, lxml, etc.) is stable | Use pinned versions in requirements.txt; test on target OS |
| .vdx XML schema is publicly documented | Microsoft Visio SDK docs; validate against schema |
| Users have Visio installed for Phase 1 | Documented in Phase 1 README as prerequisite |

---

## 14. Standards & Compliance

### Applicable Standards

| Standard | Reference | Application |
|----------|-----------|-------------|
| **Design Principles** | design-principles/SKILL.md | KISS, DRY, YAGNI, SoC; monolith (not DDD) |
| **Security Architecture** | security-architecture/SKILL.md | Entra ID auth (NF6), encryption at rest/transit, audit logging |
| **Identity & Authorization** | identity-auth/SKILL.md | SWA + Entra ID (Phase 2); Stub auth for Phase 1 |
| **Design System** | design-system/SKILL.md | Seaboard Foods v1.0 tokens, Lato typography, WCAG 2.1 AA |
| **Testing Standards** | testing-standards/SKILL.md | Unit test (parsers), integration test (LLM), E2E test (user journeys) |
| **Deployment** | azure-standards/SKILL.md | Azure resource naming, Bicep IaC, managed identity auth |

### Compliance Requirements

| Requirement | Implemented By |
|-------------|---------------|
| **Encryption (Trans)** | TLS 1.2+ (SWA, App Service defaults) |
| **Encryption (Rest)** | SQLite + EFS (Phase 1); SQL DB TDE (Phase 2) |
| **Audit Logging** | audit_log table + Application Insights (Phase 2) |
| **Data Retention** | 90-day retention policy + cleanup script (SQLite); SQL DB backup policy (Phase 2) |
| **WCAG 2.1 AA** | React component accessibility, keyboard nav, screen reader support |
| **Entra ID Auth** | Requirement NF6; enforced via SWA config |

---

## 15. Success Metrics

### Phase 1 Completion

- ✅ Python CLI executable; no external server or API dependencies
- ✅ Processes document → actors/steps/decisions → .vdx in <30 seconds
- ✅ All three input methods (upload, paste, chat) functional
- ✅ Generated .vdx opens in Microsoft Visio without errors
- ✅ Audit log captures all operations (uploads, exports, errors)
- ✅ SQLite schema supports 90-day retention + cleanup policy

### Phase 2 Completion (When Activated)

- ✅ React web UI deployed on Azure SWA
- ✅ Node.js API backend on Azure App Service
- ✅ SQL Database replicated from Phase 1 SQLite
- ✅ 5+ concurrent users supported with no performance degradation
- ✅ Entra ID authentication enforced
- ✅ Audit log visible in admin dashboard
- ✅ E2E test: user login → upload → generate → export in <2 minutes

---

## Summary & Next Steps

**Classification Result:**
- **Category:** Application
- **Hosting:** Azure SWA (frontend, Phase 2) + Azure App Service (backend, Phase 2); local Python CLI (Phase 1)
- **Persistence:** SQLite Phase 1 → SQL Database Phase 2
- **Architecture:** Monolith (layered); no DDD
- **DDD:** No

**Technology Stack:**
- **Phase 1:** Python 3.11, lxml (Visio), Claude/Azure OpenAI, SQLite
- **Phase 2:** React 19 (SWA), Node.js + Express (App Service), Azure SQL

**Agent Assignments (Planning & Impl):**
- ⚡ Developer (CLI/API/React)
- 🎨 Designer (Accessibility, React components)
- 🏗️ Platform Engineer (Azure resources, CI/CD, Docker)
- 🧪 Tester (Unit, integration, E2E, Visio validation)

**Approval Gate:**
```
🏛️ Architect — Platform classification complete.

  PLATFORM.md ready for Developer planning phase.
  All technology selections justified against enterprise standards.
  Phase 1 MVP scope clear; Phase 2 upgrade path documented.
  
  → Proceed to Phase 4 (Developer agents write PLAN.md)
```

---

## Document History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-07 | 🏛️ Architect | Initial classification: Application category, SWA+App Service hosting, SQLite→SQL DB persistence, Phase 1/2 roadmap |
