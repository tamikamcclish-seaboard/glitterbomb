# Business Process Flow Generator — Phase 2 Web UI Implementation Plan

> **Status:** Ready for Developer Implementation  
> **Author:** ⚡ Developer  
> **Date:** 2026-04-07  
> **Phase:** 2 — Web UI & Distributed Architecture  
> **Approved Inputs:** SPEC.md, PROTOTYPE.md, PLATFORM.md, Phase 1 PLAN.md (CLI baseline)  
> **Next Phase:** Task Decomposition (T1–T20)

---

## 1. EXECUTIVE SUMMARY

### What & Why

The Business Process Flow Generator **Phase 2** wraps the Phase 1 Python CLI with a **React web interface** on Azure Static Web Apps, backed by a **Node.js Express API** on Azure App Service. This enables non-technical users (Business Analysts, Project Managers, Operations Managers) to upload/paste/chat their process workflows in a browser, preview generated diagrams in real-time, and export Visio-ready `.vdx` files—without touching the CLI.

**Current State (Phase 1 Complete):**
- ✅ Python CLI working (99/99 tests passing)
- ✅ Document parsing (DOCX, XLSX, TXT, PDF)
- ✅ LLM-driven entity extraction (Claude/Azure OpenAI)
- ✅ Visio export pipeline (.vdx generation validates in Microsoft Visio)
- ✅ SQLite audit trail (90-day retention)

**Phase 2 Deliverable:**
- ✅ React frontend (3 input modes: Upload/Paste/Chat tabs)
- ✅ Diagram preview + inline editing
- ✅ .vdx export download
- ✅ Entra ID authentication
- ✅ Azure Infrastructure (SWA + App Service)
- ✅ Full test coverage (unit, integration, E2E, accessibility, load)
- ✅ Multi-user persistence (Azure SQL Database)

### Timeline (One Developer, Parallel Frontend+Backend)

| Milestone | Estimate | Dates |
|-----------|----------|-------|
| **MVP (T1–T10)** | 3–4 weeks | Week 1–4 |
| **Infrastructure & Deployment (T11–T15)** | 1.5 weeks | Week 5–6 |
| **Production Release (T16–T20)** | 1 week | Week 7 |
| **Total Phase 2** | **5.5–6.5 weeks** | ~8 weeks with buffer |

**Note:** Timeline assumes Phase 1 code is well-modularized (it is). Frontend and backend can develop in parallel after initial API contract is defined (Week 1).

### Success Criteria ✅

1. ✅ **All 3 input modes functional** — Upload file, paste text, chat description each generate valid diagram
2. ✅ **.vdx export downloads successfully** — User clicks "Export to Visio", file downloads, opens in Visio without errors
3. ✅ **Diagram preview renders accurately** — React preview shows all actors, steps, decision points as generated
4. ✅ **Error handling graceful** — No 500 errors; user-friendly error messages with recovery steps
5. ✅ **Response time <3 seconds** — Small diagrams (<1 MB input) process in <3s
6. ✅ **WCAG 2.1 AA compliance** — All interactive elements keyboard-accessible, screen reader friendly
7. ✅ **100% test pass rate** — Unit, integration, E2E, accessibility all passing
8. ✅ **Live on Azure** — Deployed to Azure SWA + App Service, accessible via Entra ID login
9. ✅ **Monitoring alerts active** — Performance + error alerts configured; runbook available

---

## 2. COMPONENT BREAKDOWN

### 2.1 React Frontend Components

All components are **TypeScript + Seaboard Foods Design System** (MUI theme tokens, Lato font, enterprise card patterns).

#### **S1: Dashboard Entry Point**

**Component: `Dashboard.tsx`**

| Method | Responsibility |
|--------|---|
| `renderInputModeSelector()` | Three tabs (Upload/Paste/Chat) with icons |
| `handleTabChange()` | Switch between input modes |
| `renderRecentDiagrams()` | Display user's last 5 diagrams (Phase 2.1) |

**State:**
- `activeMode: 'upload' | 'paste' | 'chat'`
- `recentDiagrams: DiagramSummary[]` (optional)

**Dependencies:** `FileUploader`, `TextAreaInput`, `ChatInput`, `DiagramHistory` (optional)

**Est. Effort:** 4 hours

---

#### **S2: File Uploader**

**Component: `FileUploader.tsx`**

| Method | Responsibility |
|--------|---|
| `handleDragEnter()` | Highlight zone on drag |
| `handleDrop()` | Process dropped files, validate size/type |
| `handleFileSelect()` | File browser input |
| `uploadFile()` | POST /upload to backend API |
| `handleUploadProgress()` | Show progress bar % |
| `handleUploadError()` | Catch network/validation errors |

**Props:**
```typescript
interface FileUploaderProps {
  onUploadStart: (fileName: string) => void;
  onUploadProgress: (progress: number) => void;
  onUploadComplete: (fileId: string, fileName: string) => void;
  onUploadError: (error: string) => void;
  maxFileSizeMB?: number; // default 10
  acceptedFormats?: string[]; // default ['.docx', '.xlsx', '.txt', '.pdf']
}
```

**Supported Formats:** DOCX, XLSX, TXT, PDF (max 10 MB)

**Est. Effort:** 6 hours (includes drag-drop, validation, progress UX)

---

#### **S3: Text Area Input**

**Component: `TextAreaInput.tsx`**

| Method | Responsibility |
|--------|---|
| `handleTextChange()` | Update textarea, count chars |
| `handleSubmit()` | POST /analyze with pasted text |
| `renderCharCounter()` | Show "2450 / 5000 characters" |
| `handleAnalyzeError()` | Network/validation errors |

**Props:**
```typescript
interface TextAreaInputProps {
  onAnalyzeStart: (text: string) => void;
  onAnalyzeComplete: (diagramId: string) => void;
  onAnalyzeError: (error: string) => void;
  maxCharacters?: number; // default 5000
}
```

**Character Limit:** 5,000 (enforced client + server)

**Est. Effort:** 4 hours

---

#### **S4: Chat Input Widget**

**Component: `ChatInput.tsx`**

| Method | Responsibility |
|--------|---|
| `handleMessageChange()` | Update input field |
| `handleSendMessage()` | POST /analyze with chat text |
| `renderChatHistory()` | Show user prompt + system response (single turn for MVP) |
| `handleChatError()` | Error handling |

**Props:**
```typescript
interface ChatInputProps {
  onChatStart: (message: string) => void;
  onChatComplete: (diagramId: string, systemResponse: string) => void;
  onChatError: (error: string) => void;
}
```

**Note:** Single-turn chat for MVP (user sends one prompt, system responds once). Multi-turn conversation in Phase 2.1.

**Est. Effort:** 5 hours

---

#### **S5: Processing State (Loading Overlay)**

**Component: `ProcessingState.tsx`**

| Method | Responsibility |
|--------|---|
| `displayLoadingSpinner()` | Animated spinner with "Analyzing..." text |
| `displayProgressBar()` | % completion estimate (if backend provides) |
| `displayEstimatedTime()` | "Estimated time: ~20 seconds" |
| `renderCancelButton()` | Allow user to cancel long-running job |

**Props:**
```typescript
interface ProcessingStateProps {
  isVisible: boolean;
  progress?: number; // 0–100
  estimatedSeconds?: number;
  onCancel?: () => void;
}
```

**Est. Effort:** 3 hours

---

#### **S6: Diagram Preview**

**Component: `DiagramPreview.tsx`**

| Sub-Component | Responsibility |
|---|---|
| `DiagramCanvas` | Render process flow (boxes, diamonds, swimlanes) using react-flow-renderer or D3 |
| `DiagramToolbar` | Edit, zoom, pan controls |
| `DiagramStats` | Display "4 actors, 7 steps, 2 decisions" metadata |
| `ExportButton` | Trigger /export API call |

**Canvas Rendering Options:**
- **Option A (Recommended):** `react-flow-renderer` — Easy custom node styling, built-in zoom/pan
- **Option B:** `react-diagrams` — More flexible but higher learning curve
- **Option C:** Custom SVG + D3 — Full control, highest effort

**Props:**
```typescript
interface DiagramPreviewProps {
  diagramData: DiagramModel;
  onExportClick: () => void;
  isExporting?: boolean;
  editable?: boolean; // For Phase 2.1
}
```

**Inline Editing (Phase 2.1):** Rename actors, reorder steps, add/remove decision branches. For MVP, preview-only.

**Est. Effort:** 12 hours (react-flow-renderer) | 20 hours (custom SVG)

---

#### **S7: Visio Export Dialog**

**Component: `ExportDialog.tsx`**

| Method | Responsibility |
|--------|---|
| `handleExportClick()` | POST /export, get .vdx bytes |
| `downloadVDXFile()` | Trigger browser download (blob → file) |
| `displayDownloadSuccess()` | "Download started. File saved to Downloads folder." |
| `handleExportError()` | Display error if export fails |

**Props:**
```typescript
interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onExportSuccess: () => void;
  diagramId: string;
  fileName?: string;
}
```

**Download UX:**
```
User clicks "Download Visio File"
  ↓
Dialog shows: "Preparing export... ⏳"
  ↓
Backend POSTs /export, returns vdx bytes
  ↓
Browser triggers download: "my-process-flow.vdx"
  ↓
Dialog shows: "✅ Download started. Check your Downloads folder."
```

**Est. Effort:** 4 hours

---

#### **S8: Error State Component**

**Component: `ErrorBoundary.tsx` + `ErrorDisplay.tsx`**

| Scenario | Error Message | Recovery |
|----------|---------------|----------|
| File too large | "File exceeds 10 MB. Try a smaller document." | Suggest compress/split |
| Unsupported format | "Unsupported format. Use DOCX, XLSX, TXT, or PDF." | Show supported formats |
| Text too long | "Text exceeds 5,000 characters. Reduce and retry." | Show char limit |
| LLM timeout | "Analysis took too long. Retrying with fallback extraction..." | Offer to proceed or retry |
| Network error | "Cannot reach server. Check your internet and retry." | Retry button |
| No entities extracted | "Could not extract process structure. Try adding role names (Manager, HR, Finance)." | Suggest input improvements |
| Export failed | "Visio export failed. This is rare. Please try again." | Retry or contact support |

**Props:**
```typescript
interface ErrorDisplayProps {
  error: APIError;
  onRetry?: () => void;
  onClose?: () => void;
}
```

**Est. Effort:** 3 hours

---

#### **S9: Authentication Guard (Entra ID)**

**Component: `AuthGuard.tsx`**

| Method | Responsibility |
|--------|---|
| `useAuthContext()` | Access logged-in user from Entra ID context |
| `redirectToLogin()` | If not authenticated, redirect to /login |
| `renderLoginUI()` | Entra ID button "Sign in with Microsoft" |
| `renderDashboard()` | After auth, show main UI |

**Props:**
```typescript
interface AuthGuardProps {
  children: React.ReactNode; // Protected components
}
```

**Flow:**
1. User visits app
2. AuthGuard checks Entra ID token (via MSAL or SWA built-in auth)
3. If no token → redirect to `/login` (SWA handles this automatically)
4. If token valid → render Dashboard

**Est. Effort:** 2 hours (SWA auth is built-in; minimal custom code)

---

### 2.2 Backend API Endpoints (Node.js Express)

**Base URL:** `https://bpfg-api.azurewebsites.net/api/v1` (Azure App Service)

#### **Endpoint: POST /upload**

**Purpose:** Handle file upload, store in temp location, trigger Python CLI via subprocess

**Request:**
```json
{
  "file": "<multipart-form-data binary>"
}
```

**Response (Success 200):**
```json
{
  "status": "processing",
  "uploadId": "up_abc123",
  "fileName": "project-charter.docx",
  "fileSizeBytes": 45000,
  "estimatedSeconds": 20
}
```

**Response (Error):**
```json
{
  "status": "error",
  "error": "File format not supported. Use DOCX, XLSX, TXT, or PDF.",
  "code": "UNSUPPORTED_FORMAT"
}
```

**Error Codes:**
- `FILE_TOO_LARGE` (413) — File > 10 MB
- `UNSUPPORTED_FORMAT` (400) — Not DOCX/XLSX/TXT/PDF
- `UPLOAD_FAILED` (500) — Disk write error

**Backend Logic:**
1. Validate file size, type, MIME
2. Generate unique ID: `up_${uuid()}`
3. Save to `/tmp/uploads/up_abc123_project-charter.docx`
4. Queue subprocess call: `python src/cli.py --upload /tmp/uploads/... --output /tmp/diagrams/...`
5. Return upload ID + estimated time
6. Continue processing async (poll via GET /status/:uploadId)

**Est. Effort:** 6 hours

---

#### **Endpoint: POST /analyze**

**Purpose:** Accept pasted text or chat message, analyze, return diagram model

**Request:**
```json
{
  "text": "Our vendor onboarding process starts when a VENDOR submits...",
  "inputMode": "paste" | "chat"
}
```

**Response (Success 200):**
```json
{
  "status": "success",
  "diagramId": "diag_xyz789",
  "diagram": {
    "title": "Vendor Onboarding Process",
    "actors": ["Vendor", "Procurement", "Finance", "Legal"],
    "trigger": "Vendor submits request",
    "steps": [
      { "id": "S1", "actor": "Procurement", "description": "Receive request", "order": 1 },
      { "id": "S2", "actor": "Finance", "description": "Check budget", "order": 2 }
    ],
    "decisions": [
      { "id": "D1", "trigger": "Budget available?", "yes": "S3", "no": "S4" }
    ]
  }
}
```

**Response (Error):**
```json
{
  "status": "error",
  "error": "Could not extract entities. Try adding role names explicitly.",
  "code": "EXTRACTION_FAILED"
}
```

**Backend Logic:**
1. Validate text length (≤ 5,000 chars)
2. Call Python CLI subprocess: `python src/cli.py --paste "{text}" --output /tmp/diagrams/diag_xyz789.vdx`
3. Parse .vdx and JSON response from CLI
4. Return DiagramModel to frontend
5. Store in Azure SQL Database: INSERT into diagrams table

**Est. Effort:** 5 hours

---

#### **Endpoint: GET /status/:uploadId**

**Purpose:** Poll processing status of background upload/analysis job

**Response (Processing):**
```json
{
  "status": "processing",
  "progress": 60,
  "estimatedSecondsRemaining": 10
}
```

**Response (Complete):**
```json
{
  "status": "complete",
  "diagramId": "diag_xyz789",
  "diagram": { ... }
}
```

**Response (Error):**
```json
{
  "status": "error",
  "error": "LLM service unavailable. Falling back to rule-based extraction.",
  "diagramId": "diag_xyz789",
  "diagram": { ... }
}
```

**Backend Logic:**
1. Check Azure Service Bus Queue or in-memory job store
2. Return current job status + estimated time remaining
3. If complete, return full DiagramModel

**Est. Effort:** 4 hours

---

#### **Endpoint: GET /export/:diagramId**

**Purpose:** Generate and download .vdx file for diagram

**Response (Success 200):**
```
Content-Type: application/vnd.ms-visio.drawing.macroEnabled.main+xml
Content-Disposition: attachment; filename="my-process-flow.vdx"
(binary .vdx bytes)
```

**Response (Error 404):**
```json
{
  "status": "error",
  "error": "Diagram not found.",
  "code": "NOT_FOUND"
}
```

**Backend Logic:**
1. Query diagrams table: SELECT vdx_file FROM diagrams WHERE id = ?
2. If not cached, call Python CLI to regenerate .vdx
3. Return vdx_bytes with correct Content-Type header
4. Log audit: INSERT into audit_log (action='export', diagram_id)

**Est. Effort:** 3 hours

---

#### **Endpoint: POST /auth/logout**

**Purpose:** Clear Entra ID session

**Response:**
```json
{ "status": "logged_out" }
```

**Est. Effort:** 1 hour (SWA handles most of this)

---

### 2.3 Python CLI Wrapper in Node.js

**File: `src/services/cli-wrapper.ts`**

```typescript
import { spawn } from 'child_process';
import fs from 'fs-extra';
import path from 'path';

class CLIWrapper {
  async analyzeDocument(inputPath: string, outputPath: string, timeout: number = 60000): Promise<CLIResult> {
    return new Promise((resolve, reject) => {
      const process = spawn('python', [
        'src/cli.py',
        '--upload', inputPath,
        '--output', outputPath
      ], {
        cwd: path.join(__dirname, '../../phase1-cli')
      });

      let stdout = '';
      let stderr = '';
      let timeoutHandle: NodeJS.Timeout;

      process.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      process.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      process.on('close', (code) => {
        clearTimeout(timeoutHandle);
        if (code === 0) {
          resolve({ success: true, vdxPath: outputPath });
        } else {
          reject(new Error(`CLI exited with code ${code}: ${stderr}`));
        }
      });

      timeoutHandle = setTimeout(() => {
        process.kill();
        reject(new Error(`CLI timeout after ${timeout}ms`));
      }, timeout);
    });
  }
}

export default new CLIWrapper();
```

**Error Handling:**
- Subprocess timeout (>60s) → Return 504 Gateway Timeout, suggest debug steps
- CLI exit code ≠ 0 → Parse stderr, return user-friendly error
- File read/write error → Return 500, log to Application Insights

**Est. Effort:** 4 hours (including subprocess management, signal handling, cleanup)

---

### 2.4 Azure SQL Database Schema (Phase 1 → Phase 2 Migration)

**Phase 1: SQLite** → **Phase 2: Azure SQL Database**

```sql
-- users table (NEW for Phase 2)
CREATE TABLE users (
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  email NVARCHAR(255) NOT NULL UNIQUE,
  entra_id NVARCHAR(255) NOT NULL UNIQUE,
  created_at DATETIME DEFAULT GETDATE()
);

-- uploads table (migrated from SQLite)
CREATE TABLE uploads (
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  user_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES users(id),
  filename NVARCHAR(255) NOT NULL,
  file_type NVARCHAR(10) NOT NULL,
  file_size_bytes INT,
  uploaded_at DATETIME DEFAULT GETDATE(),
  content_hash NVARCHAR(64)
);

-- diagrams table (migrated)
CREATE TABLE diagrams (
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
  upload_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES uploads(id),
  vdx_filename NVARCHAR(255) UNIQUE NOT NULL,
  vdx_blob VARBINARY(MAX),
  actor_count INT,
  step_count INT,
  decision_count INT,
  generated_at DATETIME DEFAULT GETDATE()
);

-- audit_log table (migrated)
CREATE TABLE audit_log (
  id BIGINT PRIMARY KEY IDENTITY,
  user_id UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES users(id),
  action NVARCHAR(50) NOT NULL,
  upload_id UNIQUEIDENTIFIER,
  diagram_id UNIQUEIDENTIFIER,
  timestamp DATETIME DEFAULT GETDATE(),
  details NVARCHAR(MAX),
  FOREIGN KEY (upload_id) REFERENCES uploads(id),
  FOREIGN KEY (diagram_id) REFERENCES diagrams(id)
);

-- Indexes for performance
CREATE INDEX idx_uploads_user_id ON uploads(user_id);
CREATE INDEX idx_diagrams_upload_id ON diagrams(upload_id);
CREATE INDEX idx_audit_log_user_id ON audit_log(user_id);
CREATE INDEX idx_audit_log_timestamp ON audit_log(timestamp);
```

**Migration Path (Phase 1 → Phase 2):**
1. Export Phase 1 SQLite data (SELECT * FROM uploads, diagrams, audit_log)
2. Transform row UUIDs (SQLite INTEGER → Azure SQL UNIQUEIDENTIFIER)
3. Add user_id column (link via email from auth context; seed with first admin user)
4. INSERT into Azure SQL tables
5. Validate row counts match
6. Backup Phase 1 SQLite (archive for compliance)

**Est. Effort:** 6 hours (schema design + migration script + testing)

---

## 3. TESTING STRATEGY

### 3.1 Unit Tests

| Layer | Framework | Target | Est. Hours |
|-------|-----------|--------|-----------|
| **React Components** | Vitest + React Testing Library | ≥80% coverage per component | 16 |
| **Express Routes** | Jest + Supertest | API contract + error paths | 12 |
| **Database Layer** | Jest + ts-jest | CRUD, audit logging, transactions | 8 |
| **Auth/Security** | Jest | Entra ID token validation, RBAC stubs | 4 |

**Total Unit Tests:** ~40 hours

**Component Test Example (FileUploader):**
```typescript
describe('FileUploader', () => {
  it('should accept .docx files up to 10 MB', () => {
    render(<FileUploader />);
    const input = screen.getByRole('button', { name: /choose file/i });
    fireEvent.click(input);
    // ... mock file selection, assert onUploadComplete called
  });

  it('should reject files > 10 MB', () => {
    render(<FileUploader maxFileSizeMB={10} />);
    const file = new File(['large'], 'big.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    Object.defineProperty(file, 'size', { value: 11 * 1024 * 1024 });
    // ... assert error message displayed
  });
});
```

---

### 3.2 Integration Tests

| Scenario | Test | Expected |
|----------|------|----------|
| **Upload → Process → Preview** | User uploads .docx, waits for processing, views diagram | Diagram rendered with 4+ actors, 5+ steps |
| **Paste → Analyze → Export** | Paste meeting notes, click Export, download .vdx | File downloads, opens in Visio without errors |
| **Chat → Generate → Edit (Phase 2.1)** | Type chat prompt, generate diagram, rename actor | Actor name updated in preview and export |
| **Error Handling** | Upload corrupted file, LLM timeout, network failure | User-friendly error message, retry option |
| **Performance** | Process typical document (10 KB) | Completes in <3 seconds |
| **Accessibility** | Tab through form, use screen reader | All inputs labeled, focus visible, ARIA landmarks |
| **Authentication** | Visit /dashboard without token | Redirect to /login; after auth, Dashboard renders |

**Total Integration Tests:** 8 test suites, ~20 hours

**E2E Test Example (Playwright):**
```typescript
test('User uploads DOCX, views diagram, exports .vdx', async ({ page }) => {
  await page.goto('https://bpfg-app.azurestaticapps.net');
  await page.click('button:has-text("Upload")');
  await page.setInputFiles('#file-upload', 'fixtures/project-charter.docx');
  
  // Wait for processing to complete
  await page.waitForSelector('[data-testid="diagram-preview"]', { timeout: 30000 });
  
  // Assert diagram renders
  const diagramCanvas = await page.locator('[data-testid="diagram-canvas"]');
  await expect(diagramCanvas).toBeVisible();
  
  // Click Export
  await page.click('button:has-text("Download Visio File")');
  
  // Assert download started
  const downloadPromise = page.waitForEvent('download');
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.vdx$/);
});
```

---

### 3.3 Accessibility Tests

| Criteria | Test | Tool |
|----------|------|------|
| **Contrast Ratio** | Color contrast ≥ 4.5:1 (AA) | axe-core, Lighthouse |
| **Keyboard Navigation** | All inputs accessible via Tab; focus visible | Manual + Playwright keyboard events |
| **Screen Reader Labels** | ARIA labels on all inputs | axe-core, screen reader (NVDA/JAWS simulation) |
| **Semantic HTML** | Proper heading hierarchy, alt text on images | axe-core, W3C validator |
| **Form Validation** | Error messages announced to screen reader | axe-core, manual NVDA test |

**Automated Accessibility Tests:**
```typescript
describe('Accessibility', () => {
  it('Dashboard should have no major accessibility violations', async () => {
    const { container } = render(<Dashboard />);
    const results = await axe(container);
    expect(results.violations.length).toBe(0); // or only known minor violations
  });
});
```

**Target:** Zero major violations (WCAG 2.1 AA), ≤3 minor known issues (documented)

---

### 3.4 Load Testing

**Tool:** k6 (cloud-based load testing)

**Scenario:** 10 concurrent users, each uploading a document and exporting .vdx

```javascript
// load-test.js (k6)
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 10, // 10 concurrent users
  duration: '5m',
  thresholds: {
    http_req_duration: ['p(95)<3000'], // 95th percentile < 3 seconds
    http_req_failed: ['rate<0.01'], // <1% error rate
  }
};

export default function() {
  // POST /upload
  const uploadRes = http.post('https://bpfg-api.azurewebsites.net/api/v1/upload', {
    file: open('../fixtures/sample.docx', 'b'),
  }, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });

  check(uploadRes, {
    'upload status is 200': (r) => r.status === 200,
    'response time < 3s': (r) => r.timings.duration < 3000,
  });

  // GET /export/:diagramId (after processing)
  sleep(2); // wait for processing
  const exportRes = http.get(`https://bpfg-api.azurewebsites.net/api/v1/export/${uploadRes.body.diagramId}`);
  check(exportRes, {
    'export status is 200': (r) => r.status === 200,
    'export time < 2s': (r) => r.timings.duration < 2000,
  });

  sleep(1);
}
```

**Success Criteria:**
- P95 response time <3 seconds
- P99 response time <5 seconds
- Error rate <1%
- System handles 10 concurrent users without queuing

---

## 4. TASKS BREAKDOWN (T1–T20)

### Phase 2 Sprint 1: Foundation (Weeks 1–2, 80 hours)

| Task ID | Task | Owner | Dependencies | Est. Hours | Success Criteria |
|---------|------|-------|--------------|-----------|------------------|
| **T1** | Project scaffold (React SWA + Node.js API + TypeScript) | Dev | None | 6 | Project structure created, both repos build without errors, .gitignore configured |
| **T2** | Azure infrastructure scaffold (resource group, SWA, App Service, SQL DB) | Dev | None | 8 | All resources created, connection strings in Key Vault, Entra ID registered |
| **T3** | Implement Express API scaffold + CLI wrapper (`POST /upload`, `POST /analyze`, Python subprocess integration) | Dev | T1, T2 | 12 | Flask app starts, CLI wrapper calls Phase 1 CLI, errors caught |
| **T4** | Implement React Dashboard + input mode tabs (FileUploader, TextAreaInput, ChatInput components) | Dev | T1 | 12 | Dashboard renders, all 3 input tabs functional, state management working |
| **T5** | Implement FileUploader component (drag-drop, validation, upload progress) | Dev | T4 | 6 | Drag-drop works, file validation enforced, progress bar shows |
| **T6** | Implement TextAreaInput & ChatInput components (character counter, send logic) | Dev | T4 | 6 | Textarea counts chars, chat message sends to API |
| **T7** | Implement `GET /status/:uploadId` polling endpoint | Dev | T3 | 4 | Polling returns processing status + diagram when ready |
| **T8** | Implement DiagramPreview component (react-flow-renderer or D3) with canvas rendering | Dev | T4 | 12 | Diagram renders on canvas, actors/steps/decisions visible, zoom/pan work |
| **T9** | Implement ExportDialog & `GET /export/:diagramId` endpoint (download .vdx) | Dev | T8, T3 | 6 | Click Export triggers download, .vdx file saved locally |
| **T10** | Implement ErrorBoundary & error display (user-friendly messages, retry logic) | Dev | T4–T9 | 6 | All error scenarios handled, friendly messages shown |

**Sprint 1 Checkpoint (End of Week 2):** MVP UI functional end-to-end (upload → diagram preview → export)

---

### Phase 2 Sprint 2: Testing & Polish (Weeks 3–4, 72 hours)

| Task ID | Task | Owner | Dependencies | Est. Hours | Success Criteria |
|---------|------|-------|--------------|-----------|------------------|
| **T11** | Write unit tests (React components: FileUploader, DiagramPreview, error handling) | Dev | T5–T10 | 16 | ≥80% coverage, all assertions pass, Vitest runs clean |
| **T12** | Write API endpoint tests (Express routes with Supertest, mock CLI subprocess) | Dev | T3 | 12 | Mock CLI calls work, error paths tested, response schemas validated |
| **T13** | Write E2E tests (Playwright: upload → preview → export workflow for all 3 input modes) | Dev | T11, T12 | 10 | All 3 pathways pass E2E, .vdx files generated successfully |
| **T14** | Accessibility testing (axe-core automation + manual WCAG 2.1 AA review) | Dev | T10 | 8 | Zero major violations, all interactive elements keyboard-accessible, screen reader friendly |
| **T15** | Performance tuning & load testing (k6, optimize response times <3s) | Dev | T13 | 8 | P95 response time <3s, 10 concurrent users handled |
| **T16** | Setup Entra ID authentication (MSAL integration in React, token validation in Node.js) | Dev | T2 | 8 | Login/logout works, protected routes enforce auth, user context available |
| **T17** | Setup CI/CD pipeline (GitHub Actions: build, lint, test, deploy to SWA + App Service) | Dev | T1, T11–T13 | 8 | Push to main → Actions runs, deploys to dev/staging |
| **T18** | Database migration (SQLite → Azure SQL, schema migration script, test restore) | Dev | T2 | 6 | Data migrated, user table seeded, queries verified |

**Sprint 2 Checkpoint (End of Week 4):** Full test coverage, all tests passing, deployed to Azure staging environment

---

### Phase 2 Sprint 3: Deployment & Release (Weeks 5–6, 48 hours)

| Task ID | Task | Owner | Dependencies | Est. Hours | Success Criteria |
|---------|------|-------|--------------|-----------|------------------|
| **T19** | Setup Azure monitoring & alerting (Application Insights, log analytics, performance alerts) | Dev | T2 | 6 | Dashboards created, alerts configured (response time, error rate, availability) |
| **T20** | Production deployment & validation (SWA → prod, App Service → prod, smoke tests, runbook) | Dev | T17 | 6 | App live on prod URLs, smoke tests pass, runbook documented |
| **T21** | Load testing in production (k6, verify scaling under realistic load) | Dev | T20 | 4 | Handles 10+ concurrent users, meets SLA (P95 <3s) |
| **T22** | Documentation (Runbook, troubleshooting guide, API swagger/OpenAPI spec) | Dev | T20 | 4 | Runbook covers common issues, API spec auto-generated |

**Sprint 3 Checkpoint (End of Week 6):** Live in production, monitoring active, runbook available

---

### Phase 2 Sprint 4: Buffer & Iterations (Week 7, 40 hours)

| Task ID | Task | Owner | Dependencies | Est. Hours | Success Criteria |
|---------|------|-------|--------------|-----------|------------------|
| **T23** | Bug fixes & hardening based on monitoring data | Dev | T20–T21 | 16 | Zero critical issues, error rate <0.1% |
| **T24** | Performance optimization (profile with Chrome DevTools, bundle size reduction, caching) | Dev | T20–T21 | 8 | Bundle size <500 KB (gzipped), Time to Interactive <2s |
| **T25** | Phase 2.1 Planning (multi-turn chat, diagram editing, history tracking) | Dev | All | 8 | SPEC.md for Phase 2.1 drafted, backlog prioritized |
| **T26** | buffer | Dev | — | 8 | Reserve for urgent fixes, dependency issues |

**Sprint 4 Checkpoint:** Production stable, Phase 2 complete, Phase 2.1 planned

---

## 5. TIMELINE ESTIMATE

### Realistic Timeline (One Full-Time Developer)

| Phase | Duration | Weeks | Key Deliverable |
|-------|----------|-------|-----------------|
| **Sprint 1 (Foundation)** | 80 hours | Week 1–2 | MVP end-to-end working (upload → diagram → export) |
| **Sprint 2 (Testing & Polish)** | 72 hours | Week 3–4 | Full test coverage, all tests passing, staging deployed |
| **Sprint 3 (Deployment)** | 48 hours | Week 5–6 | Live in production, monitoring active |
| **Sprint 4 (Buffer & Iterations)** | 40 hours | Week 7 | Bug fixes, optimization, Phase 2.1 planning |
| **Total** | **240 hours** | **7 weeks** | **Production release** |

### Parallelization Opportunities

**If 2 Developers (Frontend + Backend):**
- Developer 1: React components + UI (T4–T10, T11, T14)
- Developer 2: Node.js API + database (T3, T7, T9, T12, T16, T18)
- **Reduced timeline:** 4–5 weeks (overlap = ~50% time savings)

**If 3 Developers (Frontend + Backend + QA):**
- Developer 1: React (T4–T10)
- Developer 2: API + database (T3, T7, T9)
- Developer 3: Testing (T11–T15, T21)
- **Reduced timeline:** 3–4 weeks (highly parallelized)

### With Buffer & Real-World Delays

| Estimate | Factor | Notes |
|----------|--------|-------|
| **Optimistic** | 5.5 weeks | All dependencies smooth, no blockers |
| **Realistic** | 7–8 weeks | 1 developer; includes 10% buffer |
| **Conservative** | 10 weeks | Multiple dependencies, Visio export issues, Azure setup delays |

**Recommend:** Plan for **8 weeks** with one full-time developer. Reassess in Week 4 to adjust Phase 2.1 start or optimize existing work.

---

## 6. INFRASTRUCTURE & DEPLOYMENT

### 6.1 Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    AZURE STATIC WEB APPS (SWA)                  │
│  ┌──────────────────────────────────────────────────────────────┐│
│  │  React App (Frontend)                                        ││
│  │  - Dashboard, FileUploader, DiagramPreview, ExportDialog    ││
│  │  - Entra ID auth (built-in to SWA)                          ││
│  │  - Hosted on CDN, auto-deployed from GitHub                 ││
│  └──────────────────────────────────────────────────────────────┘│
└─────────────────┬─────────────────────────────────────────────────┘
                  │ HTTPS + CORS
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│             AZURE APP SERVICE (Windows, Node.js 20)             │
│  ┌──────────────────────────────────────────────────────────────┐│
│  │  Express API (Backend)                                       ││
│  │  - POST /upload, POST /analyze, GET /status                 ││
│  │  - GET /export, POST /auth/logout                           ││
│  │  - Python CLI subprocess for diag generation                ││
│  │  - Managed Identity auth to SQL DB                          ││
│  └──────────────────────────────────────────────────────────────┘│
│  ┌──────────────────────────────────────────────────────────────┐│
│  │  Python 3.12 (coexistent runtime)                            ││
│  │  - Phase 1 CLI (existing from MVP)                           ││
│  │  - Document parsing + LLM entity extraction                  ││
│  │  - .vdx export generation                                    ││
│  └──────────────────────────────────────────────────────────────┘│
└─────────────────┬─────────────────────────────────────────────────┘
                  │ ADO.NET + Managed Identity
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│            AZURE SQL DATABASE (Standard tier, S0)               │
│  - 3 tables: users, uploads, diagrams, audit_log               │
│  - Managed Identity auth (no connection string secrets)        │
│  - Automated daily backups, 90-day retention                   │
│  - Elastic pool (for future scaling to 5–10 concurrent users) │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                   AZURE KEY VAULT                               │
│  - LLM API keys (Azure OpenAI or Anthropic)                    │
│  - Entra ID service principal credentials                      │
│  - Database admin password (backup only)                       │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│              AZURE APPLICATION INSIGHTS                         │
│  - Performance monitoring, exception tracking                   │
│  - Custom metrics (diagram generation time, export duration)    │
│  - Alerts (response time >5s, error rate >1%, availability <99%)│
└─────────────────────────────────────────────────────────────────┘
```

---

### 6.2 Resource Provisioning (Bicep Templates)

**See `infrastructure/main.bicep` for complete IaC:**

```bicep
// Simplified example
resource staticWebApp 'Microsoft.Web/staticSites@2022-06-01-preview' = {
  name: 'bpfg-swa-prod'
  location: location
  sku: {
    name: 'Free' // or 'Standard' for custom domains
  }
}

resource appService 'Microsoft.Web/sites@2022-06-01' = {
  name: 'bpfg-api-prod'
  location: location
  identity: {
    type: 'SystemAssigned' // Managed Identity
  }
  properties: {
    serverFarmId: appServicePlan.id
    httpsOnly: true
    siteConfig: {
      nodeVersion: '20-lts'
    }
  }
}

resource sqlServer 'Microsoft.Sql/servers@2021-11-01-preview' = {
  name: 'bpfg-sql-${uniqueString(resourceGroup().id)}'
  location: location
  properties: {
    administratorLogin: 'admin'
    version: '12.0'
  }
}

resource database 'Microsoft.Sql/servers/databases@2021-11-01-preview' = {
  parent: sqlServer
  name: 'bpfg-db'
  location: location
  sku: {
    name: 'Standard'
    tier: 'Standard'
  }
}

// Managed Identity role assignment (SQL DB)
resource sqlRoleAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: database
  name: guid(database.id, appService.identity.principalId)
  properties: {
    roleDefinitionId: '/subscriptions/${subscription().subscriptionId}/providers/Microsoft.Authorization/roleDefinitions/6d8ee4ec-f05a-4a1d-8b00-a9b17329425c' // SQL DB Contributor
    principalId: appService.identity.principalId
    principalType: 'ServicePrincipal'
  }
}
```

**Deployment Command:**
```bash
az deployment group create \
  --name bpfg-prod-deploy \
  --resource-group bpfg-prod \
  --template-file infrastructure/main.bicep \
  --parameters location=eastus environment=prod
```

---

### 6.3 Environment Configuration

**.env files (App Service):**

```bash
# .env.prod (App Service Configuration → Application settings)

# LLM
LLM_PROVIDER=azure-openai
LLM_API_KEY=$(az keyvault secret show --vault-name bpfg-kv --name llm-api-key --query value)
LLM_MODEL=gpt-4-turbo
LLM_ENDPOINT=https://bpfg-openai.openai.azure.com/
LLM_TIMEOUT=30

# Database
DB_CONNECTION_STRING=Server=bpfg-sql-prod.database.windows.net;Database=bpfg-db;Authentication=ActiveDirectoryManagedIdentity;
DB_POOL_SIZE=5

# App
NODE_ENV=production
PORT=8080
LOG_LEVEL=info

# Paths
PHASE1_CLI_PATH=/home/site/wwwroot/phase1-cli
TEMP_UPLOAD_DIR=/home/site/wwwroot/tmp/uploads
TEMP_OUTPUT_DIR=/home/site/wwwroot/tmp/output
```

**Frontend (SWA):**
```javascript
// staticwebapp.config.json
{
  "auth": {
    "identityProviders": {
      "azureActiveDirectory": {
        "userDetailsClaim": "oid",
        "registration": {
          "openIdIssuer": "https://login.microsoftonline.com/{tenantId}/v2.0",
          "clientIdSettingName": "AZURE_CLIENT_ID",
          "clientSecretSettingName": "AZURE_CLIENT_SECRET"
        }
      }
    }
  },
  "routes": [
    {
      "route": "/*",
      "serve": "index.html",
      "statusCode": 200
    }
  ]
}
```

---

## 7. RISK REGISTER

### Critical Risks

| Risk | Probability | Impact | Mitigation | Contingency |
|------|-------------|--------|-----------|-------------|
| **Single App Service instance bottleneck** | Medium | High | Monitor CPU/memory, scale horizontal if >80% sustained utilization | Activate auto-scale rule: 2–3 instances when P95 response >3s |
| **Python subprocess timeout (>60s)** | Medium | High | Profile Phase 1 CLI with sample data, set realistic timeout | Implement queue-based async processing (Azure Service Bus) |
| **SQLite → Azure SQL migration issues** | Low | High | Script + test migration on dev replica first | Rollback to Phase 1 SQLite if SQL issues persist |
| **Node.js dependency vulnerabilities** | High | Medium | npm audit weekly, automate security patching | Use dependabot GitHub integration for auto-PRs |
| **Visio export file corruption under load** | Low | High | Validate all .vdx outputs before returning to client | Have fallback: return diagram JSON, let client render |
| **Entra ID auth integration delays** | Medium | Medium | Use SWA built-in auth (minimal custom code) | Temporary OAuth2 proxy if SWA auth not ready |
| **Azure quota exceeded (App Service, SQL DB)** | Low | Low | Request quota increases upfront | Use tiers with auto-scaling (Standard, not Free) |

### Operational Risks

| Risk | Mitigation |
|------|-----------|
| **Long-running CLI jobs not cleaned up** | Implement cron job to kill orphaned Python processes every 2 hours |
| **Temp file disk full** | Set quota on `/tmp` directory, auto-cleanup files >6 hours old |
| **Monitoring blind spots** | Log all errors to Application Insights, configure alerts for <99% uptime |
| **Deployment rollback failure** | Maintain previous SWA/App Service deployment slot; practice rollback weekly |

---

## 8. SUCCESS CRITERIA

### ✅ Functional Requirements

| Criterion | Acceptance Test | Owner |
|-----------|-----------------|-------|
| **3 input modes working** | User can upload file, paste text, and describe process via chat. All generate valid diagrams. | Dev + Tester |
| **.vdx export downloads** | Click "Download Visio File" → browser download dialog appears → file saves to user's Downloads folder | Dev + Tester |
| **Diagram preview accurate** | Generated preview displays all actors, steps, decision points from input. Manual walkthrough confirms no missing entities. | Dev + Tester |
| **Error handling graceful** | All error scenarios (file too large, LLM timeout, network failure) display user-friendly message with recovery option. Zero 500 errors. | Dev + Tester |
| **Response time <3s** | Process small diagram inputs (< 1 MB) in <3 seconds. P95 latency <3s under normal load. | Dev (load test) |
| **WCAG 2.1 AA compliance** | axe-core scans report zero major violations. Manual screen reader test (NVDA/JAWS) confirms all inputs accessible. | Dev + Tester |
| **100% test pass** | Unit (≥80%), integration, E2E all passing. BDD scenarios pass. | Dev + Tester |
| **Live on Azure** | App accessible via `https://bpfg.azurestaticapps.net` after Entra ID login. Health checks pass. | Dev |
| **Monitoring alerts active** | Application Insights dashboard live. Response time, error rate, and availability alerts configured and tested. | Dev |

### ✅ Non-Functional Requirements

| Criterion | Measurement | Target |
|-----------|-------------|--------|
| **Performance** | P95 response time (upload → export) | <3 seconds |
| **Scalability** | Concurrent users supported | ≥10 without queuing |
| **Availability** | Uptime SLA | ≥99% (excluding maintenance) |
| **Security** | Entra ID enforcement | 100% authenticated |
| **Accessibility** | WCAG 2.1 AA violations | 0 major, ≤3 minor (documented) |
| **Test Coverage** | Code coverage | ≥80% overall, ≥85% business logic |
| **Load Testing** | P99 response time under 10 VU | <5 seconds |
| **Error Rate** | Failed requests | <1% under normal load |

### ✅ Release Gate: All Must Pass Before Production

1. ✅ Unit tests: ≥80% coverage, all pass
2. ✅ Integration tests: All 3 input pathways pass E2E
3. ✅ Accessibility audit: Zero major violations
4. ✅ Performance profile: P95 <3s, P99 <5s
5. ✅ Load test: 10 concurrent users, <1% error rate
6. ✅ Security scan: Snyk + npm audit pass (zero critical vulns)
7. ✅ Deployment: Staging → Prod pipeline smoke tests pass
8. ✅ Documentation: Runbook, API spec, troubleshooting guide complete
9. ✅ Monitoring: Alerts configured, dashboards live
10. ✅ User Acceptance Test (UAT): 1–2 business users validate 3 input modes, export, preview

---

## 9. DOCUMENTATION CHECKLIST

| Artifact | Owner | Due | Audience |
|----------|-------|-----|----------|
| **API Swagger/OpenAPI Spec** | Dev | T12 | Frontend Dev, External API consumers |
| **React Component Storybook** | Dev | T11 | Frontend team, QA |
| **Database Schema + Migration Guide** | Dev | T18 | Database admin, backup/restore |
| **Deployment & CI/CD Runbook** | Dev | T22 | Release Manager, DevOps |
| **Performance Profiling Report** | Dev | T15 | Engineering lead, capacity planning |
| **Troubleshooting Guide** | Dev | T22 | Support, operations team |
| **Architecture Decision Records (ADRs)** | Dev | Ongoing | Engineering team, future maintainers |
| **User Guide (Screenshots + Steps)** | Dev | T22 | End users (BA, PM, Ops Manager) |
| **Phase 2.1 Backlog & Roadmap** | Dev | T25 | Product owner, stakeholders |

---

## 10. SUCCESS METRICS & KPIs

### Technical Metrics

| Metric | Baseline | Target | Measurement |
|--------|----------|--------|-------------|
| **Response Time (P95)** | N/A | <3s | Application Insights |
| **Error Rate** | N/A | <1% | Application Insights |
| **Test Coverage** | N/A | ≥85% | Jest/Vitest coverage report |
| **Build Time** | N/A | <10 min | GitHub Actions duration |
| **WCAG Violations** | N/A | 0 major | axe-core scan |
| **Dependency Vulns** | N/A | 0 critical | npm audit |
| **Uptime** | N/A | ≥99% | Application Insights SLA |

### User Experience Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Time to Generate Diagram** | <3 seconds | Application Insights custom metric |
| **Time to Export** | <2 seconds | Browser DevTools Network tab |
| **User Interface Load Time** | <2 seconds | Lighthouse / WebVitals |
| **Error Message Clarity** | 100% user understands recovery step | User testing feedback |

---

## 11. HANDOFF CRITERIA (Phase 2 → Maintenance)

**Phase 2 is COMPLETE when:**

1. ✅ All 20 tasks (T1–T20) completed and tested
2. ✅ Code review approved (peer + tech lead)
3. ✅ Deployed to prod, smoke tests pass
4. ✅ Monitoring dashboards live, alerts active
5. ✅ User acceptance test passed (≥2 business users)
6. ✅ Runbook documented and tested (operations team can troubleshoot)
7. ✅ Phase 2.1 requirements drafted (multi-turn chat, diagram editing, history)

**Phase 2.1 Can Begin When:**

1. ✅ Phase 2 running stable for ≥1 week (zero critical issues)
2. ✅ Phase 2.1 requirements approved by stakeholders
3. ✅ Architecture documented (async queue, real-time updates, etc.)
4. ✅ Resource allocation confirmed (1–2 developers assigned)

---

## 12. REFERENCE ARCHITECTURE & DEPENDENCIES

### Technology Stack Summary

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| **Frontend** | React | 19+ | PROTOTYPE.md specified; SPA with multiple screens |
| **Frontend Build** | Vite | 5+ | Fast HMR, optimal production bundle |
| **Frontend Lang** | TypeScript | 5.1+ | Type-safe component contracts, props |
| **Frontend UI** | MUI (Material-UI) | 5+ | Seaboard Foods design system, accessibility built-in |
| **Frontend State** | Redux or Zustand | Latest | Global state (auth context, diagram model) |
| **Frontend Testing** | Vitest + React Testing Library | Latest | PLATFORM.md tech landscape (modern, fast) |
| **Frontend E2E** | Playwright | Latest | Browser automation, headless Chrome |
| **Backend** | Node.js | 20 LTS | PLATFORM.md specified; TypeScript support |
| **Backend Framework** | Express | 4.18+ | Minimal overhead, familiar to most Node devs |
| **Backend Lang** | TypeScript | 5.1+ | Type-safe API routes, error contracts |
| **Backend Testing** | Jest + Supertest | Latest | Unit + API contract testing |
| **Database** | Azure SQL Server | Latest | PLATFORM.md Enterprise tier; managed backups, HA |
| **ORM/Query Builder** | Knex.js or Prisma | Latest | SQL type safety, migrations |
| **File Storage** | Azure Blob Storage | Latest | Scalable, secure document storage |
| **Authentication** | Entra ID (Azure AD) | N/A | SPEC.md requirement; SWA built-in support |
| **LLM** | Azure OpenAI | gpt-4-turbo | PLATFORM.md recommendation; enterprise support |
| **Monitoring** | Application Insights | Latest | Azure-native, integrated dashboards |
| **CI/CD** | GitHub Actions | Latest | Free tier sufficient, built-in to GitHub |
| **Infrastructure** | Bicep | Latest | Azure IaC, type-safe ARM templates |
| **Phase 1 CLI** | Python | 3.12 | Existing from Phase 1; coexist in App Service |

### Deployment Checklist

- [ ] GitHub repo created, .gitignore, branch protection configured
- [ ] Azure subscription provisioned, resource group created
- [ ] Entra ID app registration created, credentials in Key Vault
- [ ] SWA and App Service resources created via Bicep
- [ ] SQL Server and Database provisioned, schema migrated
- [ ] GitHub Actions secrets configured (Key Vault, deployment credentials)
- [ ] Application Insights telemetry client configured
- [ ] Monitoring alerts created (response time, error rate, availability)
- [ ] SSL certificate configured (SWA/App Service custom domains)
- [ ] Backup/restore tested (SQL DB, SWA artifacts)
- [ ] Disaster recovery plan documented
- [ ] User acceptance test scheduled and results captured

---

## 13. PHASE 2.1 FORWARD LOOK

**Planned Enhancements (Post-Phase 2):**

1. **Multi-Turn Chat** — Iterative conversation with context ("Add a step after HR review")
2. **Diagram Editing** — Inline rename, reorder steps, add actors (without re-uploading)
3. **Diagram History** — View / restore past diagrams, track versions
4. **Team Collaboration** — Share diagrams with colleagues, comment & annotate
5. **Advanced Export** — PowerPoint, PNG, custom Visio templates
6. **Performance Reports** — Analytics on usage, popular diagram patterns
7. **API Documentation** — Public REST API for customers to build integrations
8. **Mobile App** — React Native iOS/Android companion
9. **Offline Mode** — LocalStorage fallback for temporary offline access
10. **ML-Driven Accuracy** — Training set to improve entity extraction over time

---

## 14. APPENDIX: SAMPLE FILES & FIXTURES

### A. Sample Seed Documents (for testing)

**Fixture 1: project-charter.docx** (3 KB)
```
Project Charter: Product Launch Approval Process

Actors:
- Product Manager (Submitter)
- Department Head
- CFO
- Legal Counsel

Process Flow:
1. PM submits product launch charter
2. Department Head reviews for alignment with strategy
3. If approved, forward to CFO for budget review
4. If rejected, notify PM with feedback
5. CFO checks available budget for marketing and launch costs
6. If budget available, approve and forward to Legal
7. If budget unavailable, reject and recommend to replan
8. Legal performs compliance check
9. If compliant, approve and notify all stakeholders
10. If not compliant, mark as blocked and escalate to CRO
```

**Fixture 2: vendor-onboarding.txt** (1.5 KB)
```
Vendor Onboarding Workflow

The vendor submits an onboarding request with company details, tax ID, and insurance documentation. 
Procurement reviews the request and checks if the vendor is already in the system. 
If new vendor, forward to Finance for credit check. 
Finance approves or rejects based on financial history. 
If approved, send to Legal for contract negotiation. 
If rejected, notify vendor of rejection. 
Legal drafts contract terms and sends to Procurement. 
Procurement confirms terms and creates PO in the system. 
System automatically triggers IT to set up vendor in ERP. 
Vendor receives welcome email with portal access and payment terms. Done!
```

---

**End of PLAN-Phase2.md**

---

## Questions & Next Steps

**For Review/Approval:**
1. Does the timeline (7 weeks, 240 hours) align with your urgency? If tighter, which tasks compress (parallel dev)?
2. React vs. Angular preference? (Plan assumes React per PROTOTYPE.md)
3. .vdx preview: react-flow-renderer (recommended) or custom SVG + D3?
4. Multi-user sync in Phase 2 or defer to Phase 2.1? (Plan assumes Phase 2.1)
5. Any constraints on Azure subscription, budget, or compliance requirements?

**Ready to Proceed:**
✅ Architecture approved (React SWA + Node.js App Service + Azure SQL)  
✅ API contract finalized (POST /upload, POST /analyze, GET /export, etc.)  
✅ Task scheduling (T1 starts immediately after sign-off)  
✅ Risk register acknowledged

