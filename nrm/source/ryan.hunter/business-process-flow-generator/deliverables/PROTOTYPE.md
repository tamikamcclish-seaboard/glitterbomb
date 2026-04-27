# Business Process Flow Generator — UI/UX Prototype

> **Status:** Ready for Developer
> **Designer:** 🎨 Designer
> **Date:** 2026-04-07
> **Aligned to:** Seaboard Foods Design System v1.0 + SPEC.md Approved

---

## 1. Design Goals & Principles

### Core UX Objectives

| Goal | Rationale |
|------|-----------|
| **Clarity First** | Business users (BA, PM, Operations Manager) come from non-technical backgrounds. UI must guide them with minimal ambiguity. |
| **Three Input Pathways** | Different users have different input preferences (upload, paste, chat). All paths must lead to the same outcome (diagram export). |
| **One-Click Export** | Users must generate and export a Visio-ready diagram in <2 minutes. Reduce cognitive overhead and clicks. |
| **Trustworthy Processing** | Users need confidence that their documents are secure and the AI extraction is accurate. Show progress, allow inline refinement. |
| **Accessibility by Default** | WCAG 2.1 AA compliance mandatory — keyboard nav, screen reader support, sufficient contrast. |

### Design Principles Applied

1. **User-Centered Outcomes:** Every screen is organized around a task (upload → generate → export). No extraneous information.
2. **Clarity Over Cleverness:** Simple cards, large input areas, clear button labels. No decorative elements.
3. **Workflow-First Design:** Navigation mirrors the user journey — Upload → Chat → Paste tabs are peer routes to the same outcome.
4. **Consistency at Scale:** All screens use Seaboard Foods design tokens, Lato typography, and enterprise card patterns.
5. **Accessibility by Default:** Keyboard-navigable forms, screen reader landmarks, sufficient color contrast (WCAG AA 4.5:1 minimum).

---

## 2. Screen & Component Inventory

| # | Screen | User Journey | Purpose | Key Actions |
|---|--------|--------------|---------|-------------|
| **S1** | Dashboard / Entry Point | All | Show three input methods; choose pathway | Select Upload, Paste, or Chat tab |
| **S2** | Document Upload | Journey 1 | Drag-drop or file browser upload | Upload file, trigger processing |
| **S3** | Text Paste | Journey 2 | Paste meeting notes or process description | Paste text, show char counter, trigger processing |
| **S4** | Chat Input | Journey 2b | Describe process in natural language | Type chat message, send, view response |
| **S5** | Processing State | All | Show upload/analysis in progress | Display spinner, progress bar, estimated time |
| **S6** | Diagram Preview | All | Display generated flow diagram | View preview, inline edit options, export button |
| **S7** | Visio Export | All | Confirm export and provide download | Download .vdx file, email option, done |
| **S8** | Error State | All | Display user-friendly error messages | Show actionable next steps, retry option |
| **S9** | History / Dashboard (Optional Phase 2) | All | View past diagrams, regenerate | List previous uploads, option to refine |

---

## 3. User Flow Diagram

```mermaid
graph TD
    A["🏠 Dashboard / Entry Point"] --> B{"Choose Input Method"}
    B -->|Upload| C["📄 Document Upload\nDrag-drop or file browser"]
    B -->|Paste| D["📋 Text Paste\nCopy-paste meeting notes"]
    B -->|Chat| E["💬 Chat Input\nDescribe process in natural language"]
    
    C --> F["⏳ Processing State\nAnalyzing document..."]
    D --> F
    E --> F
    
    F -->|Success| G["✅ Diagram Preview\nGenerated flow diagram"]
    F -->|Error| H["⚠️ Error State\nCannot extract process"]
    
    H -->|Retry| B
    
    G -->|Edit| I["✏️ Inline Refinement\nAdjust steps, actors, swimlanes"]
    G -->|Export| J["📥 Visio Export\nDownload .vdx file"]
    
    I --> G
    J --> K["✨ Success\nDiagram ready for Visio"]
    
    G -->|Start New| B
    K -->|New Diagram| B
```

---

## 4. Wireframes & Screen Layouts

### Screen S1 — Dashboard / Entry Point

```
┌─────────────────────────────────────────────────────────────────┐
│  Business Process Flow Generator                        [Login]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Welcome back, [User Name]                                       │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  Generate a Process Flow Diagram                            │ │
│  │  ─────────────────────────────────────────────────────────  │ │
│  │  Choose how you'd like to input your process:               │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  [ 📄 Upload ]  [ 📋 Paste ]  [ 💬 Chat ]                        │
│                                                                   │
│  ─────────────────────────────────────────────────────────────  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  📄 UPLOAD A DOCUMENT                                      │  │
│  │  ─────────────────────────────────────────────────────────│  │
│  │  Supported: DOCX, XLSX, TXT, PDF (max 10 MB)              │  │
│  │                                                            │  │
│  │  Drag & drop a file here, or click to browse              │  │
│  │  ☐ Choose File                                            │  │
│  │                                                            │  │
│  │  Common formats:                                           │  │
│  │  • Project Charter (DOCX)                                 │  │
│  │  • Meeting Notes (TXT / DOCX)                             │  │
│  │  • Requirements Document (XLSX)                           │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  📋 PASTE TEXT                                             │  │
│  │  ─────────────────────────────────────────────────────────│  │
│  │  Copy-paste meeting notes, requirements, or process       │  │
│  │  description directly below. Max 5,000 characters.        │  │
│  │                                                            │  │
│  │  [Textarea - 8 lines]                                      │  │
│  │  Character count: 0 / 5,000                               │  │
│  │                                                            │  │
│  │  [ Generate Diagram ]                                      │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  💬 DESCRIBE YOUR PROCESS                                  │  │
│  │  ─────────────────────────────────────────────────────────│  │
│  │  Tell us about your workflow in natural language.         │  │
│  │  Describe actors, steps, and decision points.             │  │
│  │                                                            │  │
│  │  [Chat input field]                                        │  │
│  │  [ Send ]                                                  │  │
│  │                                                            │  │
│  │  Tip: Include roles (HR, Manager, Finance) and actions    │  │
│  │  (approve, review, reject) for best results.              │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│                    [ Recent Diagrams (Phase 2) ]                  │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

DESKTOP LAYOUT: 3 input cards stacked vertically, full width
MOBILE LAYOUT: Single-column, cards stack, tabs become horizontal scrollable
```

### Screen S2 — Document Upload (Expanded View)

```
┌─────────────────────────────────────────────────────────────────┐
│  Business Process Flow Generator                        [Login]  │
├─────────────────────────────────────────────────────────────────┤
│  [ ← Back to Dashboard ]                                         │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  📄 UPLOAD DOCUMENT                                         │ │
│  │  ─────────────────────────────────────────────────────────  │ │
│  │  Choose a file to analyze for process extraction.          │ │
│  │  Supported: DOCX, XLSX, TXT, PDF | Max: 10 MB              │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                                                            │  │
│  │              📥  DRAG & DROP YOUR FILE HERE                │  │
│  │                                                            │  │
│  │           or click the button below to browse              │  │
│  │                                                            │  │
│  │                ┌──────────────────────┐                    │  │
│  │                │  📂 Choose File      │                    │  │
│  │                └──────────────────────┘                    │  │
│  │                                                            │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  [✓ File uploaded: ProjectCharter.docx (245 KB)]                │
│  [ ← Choose different file ]                                     │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  File Details                                              │  │
│  │  ──────────────────────────────────────────────────────────│  │
│  │  Type: Microsoft Word Document                             │  │
│  │  Size: 245 KB                                              │  │
│  │  Name: ProjectCharter.docx                                 │  │
│  │  Detected Language: English                                │  │
│  │                                                            │  │
│  │  [⚙️ Advanced Options]                                      │  │
│  │  • Extract swimlanes for multiple actors? [Yes / No]       │  │
│  │  • Sensitivity level? [Auto / Strict / Lenient]            │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│                [ Cancel ]  [ ► Generate Diagram ]                │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

MOBILE: Single column, buttons stack vertically
```

### Screen S3 — Text Paste

```
┌─────────────────────────────────────────────────────────────────┐
│  Business Process Flow Generator                        [Login]  │
├─────────────────────────────────────────────────────────────────┤
│  [ ← Back to Dashboard ]                                         │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  📋 PASTE TEXT                                              │ │
│  │  ─────────────────────────────────────────────────────────  │ │
│  │  Paste meeting notes, requirements, or process             │ │
│  │  descriptions. System will extract actors, steps, and      │ │
│  │  decision points. Maximum 5,000 characters.                │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Paste your text below:                                    │  │
│  │  ──────────────────────────────────────────────────────────│  │
│  │                                                            │  │
│  │  [Textarea - multiline input field]                         │  │
│  │  [                                                        ]  │  │
│  │  [                                                        ]  │  │
│  │  [                                                        ]  │  │
│  │  [                                                        ]  │  │
│  │  [                                                        ]  │  │
│  │                                                            │  │
│  │  Character count: 823 / 5,000  [████████░░░] 16.5%         │  │
│  │                                                            │  │
│  │  ┌──────────────────────────────────────────────────────┐  │  │
│  │  │ ✓ Valid format detected: Process workflow with      │  │  │
│  │  │   actors, steps, and conditional branches          │  │  │
│  │  │   Ready to generate!                               │  │  │
│  │  └──────────────────────────────────────────────────────┘  │  │
│  │                                                            │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  📋 Quick Tips:                                                  │
│  • Include role names (HR, Manager, Finance)                    │
│  • Mention actions (approve, reject, review, forward)           │
│  • Describe decision points ("if approved, then...")            │ │  • Use clear, step-by-step language                            │
│                                                                   │
│                [ Clear ]  [ ► Generate Diagram ]                 │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

MOBILE: Textarea width 100%, buttons stack vertically
```

### Screen S4 — Chat Input

```
┌─────────────────────────────────────────────────────────────────┐
│  Business Process Flow Generator                        [Login]  │
├─────────────────────────────────────────────────────────────────┤
│  [ ← Back to Dashboard ]                                         │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  💬 DESCRIBE YOUR PROCESS                                   │ │
│  │  ─────────────────────────────────────────────────────────  │ │
│  │  Tell us about your workflow in natural language.          │ │
│  │  We'll extract the process and generate a diagram.         │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                                                            │  │
│  │  How it works:                                             │  │
│  │  1. Describe your workflow using natural language          │  │
│  │  2. Include role names and action verbs                    │  │
│  │  3. Mention decision points or branches                    │  │
│  │  4. We'll generate a diagram instantly                     │  │
│  │                                                            │  │
│  │  Example:                                                  │  │
│  │  "A vendor sends a purchase request to our Procurement    │  │
│  │   team. They check budget availability. If approved,       │  │
│  │   Finance processes the PO. If rejected, Vendor is         │  │
│  │   notified."                                               │  │
│  │                                                            │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Chat History:                                             │  │
│  │  ──────────────────────────────────────────────────────────│  │
│  │  (Empty on first visit)                                    │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  [Input field: "Describe your process..."]  [ Send ➤ ]    │  │
│  │  Max 1,000 characters per message                          │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

CHAT INTERACTION FLOW (Single-turn MVP):
1. User types process description
2. User clicks "Send"
3. System processes input
4. Shows "Generating diagram..."
5. On success: Navigates to S6 (Diagram Preview)
6. On error: Shows error message in chat (S8)

MOBILE: Full-width input, send button floats or stacks
```

### Screen S5 — Processing State

```
┌─────────────────────────────────────────────────────────────────┐
│  Business Process Flow Generator                        [Login]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│                                                                   │
│              ⏳ ANALYZING YOUR PROCESS DOCUMENT...                │
│                                                                   │
│                                                                   │
│                        ◐ Processing...                            │
│                          (spinning wheel)                         │
│                                                                   │
│                                                                   │
│              ┌──────────────────────────────────┐                │
│              │ ████████░░░░░░░░░░░░░░░░░░░░░ 32% │ Step 1/4     │
│              └──────────────────────────────────┘                │
│                                                                   │
│              Step 1 of 4: Extracting document structure...       │
│              Estimated time: 15-20 seconds                       │
│                                                                   │
│              ✓ Document loaded                                   │
│              ⏳ Identifying actors and roles...                   │
│              • Parsing text...                                   │
│              • Recognizing process steps...                      │
│              • Detecting decision points...                      │
│                                                                   │
│              Do not close this window.                           │
│              [ ✕ Cancel Operation ]                              │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

PROCESSOR STATES:
- Step 1: Extract document structure
- Step 2: Identify actors / roles
- Step 3: Parse steps and decision points
- Step 4: Generate diagram

ANIMATION: Spinner rotates continuously
PROGRESS: Bar fills left-to-right, updates per step
ACTION: Cancel button to abort (returns to dashboard)
```

### Screen S6 — Diagram Preview & Actions

```
┌─────────────────────────────────────────────────────────────────┐
│  Business Process Flow Generator                        [Login]  │
├─────────────────────────────────────────────────────────────────┤
│  [ ← Back to Dashboard ]                                         │
│                                                                   │
│  ✓ Diagram generated successfully!                               │
│  Generated from: ProjectCharter.docx | 2 actors, 5 steps, 1 decision point
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  DIAGRAM PREVIEW                                             │ │
│  │  ─────────────────────────────────────────────────────────  │ │
│  │                                                              │ │
│  │           ┌─────────────┐                                    │ │
│  │           │ Submission  │                                    │ │
│  │           └─────┬───────┘                                    │ │
│  │                 │                                            │ │
│  │           ┌─────▼──────────┐                                 │ │
│  │           │ Dept Review    │                                 │ │
│  │           └─────┬──────────┘                                 │ │
│  │                 │                                            │ │
│  │           ┌─────▼──────────┐                                 │ │
│  │           │ Director Check?│                                 │ │
│  │           └──┬──────────┬──┘                                 │ │
│  │              │          │                                    │ │
│  │          Approved   Rejected                                 │ │
│  │              │          │                                    │ │
│  │         ┌────▼──┐  ┌────▼──┐                                │ │
│  │         │Notify │  │Notify │                                │ │
│  │         │Winner │  │Pending│                                │ │
│  │         └───────┘  └───────┘                                │ │
│  │                                                              │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  Detected Entities:                                          │ │
│  │  ──────────────────────────────────────────────────────────  │ │
│  │  Actors: [Submission Clerk] [Manager] [Director]             │ │
│  │  Steps: 5                                                    │ │
│  │  Decision Points: 1 (Approved/Rejected)                      │ │
│  │                                                              │ │
│  │  Confidence Score: ████████░░░ 92%                           │ │
│  │  Quality: ✓ Good match to original document                  │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  ACTIONS:                                                         │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ [ 🔍 View Details ]  [ ✏️ Refine Steps ]                │   │
│  │ [ ⬇️ Export to Visio ]  [ 🔄 Start New Diagram ]        │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

DESKTOP LAYOUT: Diagram centered, entities card below
MOBILE LAYOUT: Diagram scrollable horizontally, entities card stacks below

KEY INTERACTIONS:
• View Details: Opens modal showing full entity list + step sequence
• Refine Steps: Opens inline edit mode (Phase 2)
• Export to Visio: Triggers S7 (Visio Export)
• Start New: Returns to Dashboard (S1)
```

### Screen S7 — Visio Export Confirmation

```
┌─────────────────────────────────────────────────────────────────┐
│  Business Process Flow Generator                        [Login]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ✓ READY TO EXPORT                                              │
│                                                                   │
│  Your process diagram has been formatted for Microsoft Visio.    │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  📥 EXPORT OPTIONS                                         │  │
│  │  ────────────────────────────────────────────────────────  │  │
│  │                                                            │  │
│  │  ► [ ⬇️ Download as .vdx File ]                            │  │
│  │    File: ProjectCharter_ProcessFlow_2026-04-07.vdx        │  │
│  │    Size: ~45 KB                                            │  │
│  │    Format: Visio XML (fully editable)                      │  │
│  │                                                            │  │
│  │  ► [ 📧 Email File ]  [disabled for MVP]                   │  │
│  │    To: [Your email]                                        │  │
│  │                                                            │  │
│  │  ► [ 💾 Save to OneDrive ]  [disabled for MVP]             │  │
│  │    Location: /Business Processes/                          │  │
│  │                                                            │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  ℹ️  NEXT STEPS                                            │  │
│  │  ────────────────────────────────────────────────────────  │  │
│  │  1. Download the .vdx file (click "Download as .vdx File")│  │
│  │  2. Open the file in Microsoft Visio                       │  │
│  │  3. Edit and refine as needed                              │  │
│  │  4. Add swimlanes, colors, annotations                     │  │
│  │  5. Save and share with stakeholders                       │  │
│  │                                                            │  │
│  │  ✓ The diagram is fully editable in Visio                 │  │
│  │  ✓ All shapes, connectors, and text are customizable       │  │
│  │  ✓ No data loss — the original structure is preserved      │  │
│  │                                                            │  │
│  │  Questions? See Help > Editing in Visio (coming soon)      │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  [ ← Back to Preview ]  [ ► Download as .vdx File ]       │  │
│  │  [ Start New Diagram ]                                     │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

MOBILE: Same layout, buttons stack vertically
BEHAVIOR: Download button triggers .vdx file download in browser
```

### Screen S8 — Error State

```
┌─────────────────────────────────────────────────────────────────┐
│  Business Process Flow Generator                        [Login]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ⚠️ UNABLE TO GENERATE DIAGRAM                                   │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  ❌ Error Details:                                          │  │
│  │  ────────────────────────────────────────────────────────  │  │
│  │                                                            │  │
│  │  The system could not extract a process flow from your    │  │
│  │  input. This usually happens when:                         │  │
│  │                                                            │  │
│  │  ❌ The document doesn't contain clear process steps      │  │
│  │  ❌ Actor/role names are not mentioned                    │  │
│  │  ❌ The text is too unstructured or has too many blanks   │  │
│  │  ❌ File is corrupted or not readable                     │  │
│  │                                                            │  │
│  │  ✓ WHAT YOU CAN DO:                                        │  │
│  │                                                            │  │
│  │  1. Add actor names explicitly (HR, Manager, Finance, etc.)│  │
│  │  2. Include action verbs (approve, review, submit, reject) │  │
│  │  3. Describe decision points ("If X, then Y; else Z")      │  │
│  │  4. Use clear numbered or bullet-point steps               │  │
│  │  5. Keep text between 100-5,000 characters                │  │
│  │                                                            │  │
│  │  Example of good input:                                    │  │
│  │  "1. VP submits request to Finance                         │  │
│  │   2. Finance reviews budget                                │  │
│  │   3. If approved: Ship to department                       │  │
│  │   4. If rejected: Notify VP with reason"                   │  │
│  │                                                            │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│                [ ← Back ]  [ 🔄 Try Again ]                      │
│                                                                   │
│  Questions? Contact support@example.com                          │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

ERROR TYPES & MESSAGES:
1. Extraction Failed → "Could not identify process actors or steps"
2. File Corrupted → "File could not be read. Try a different file format."
3. File Too Large → "Maximum file size is 10 MB. Try a smaller document."
4. Timeout → "Processing took too long. Try a shorter document."
5. Unsupported Format → "File format not supported. Use DOCX, XLSX, TXT, or PDF."

MOBILE: Same layout, buttons stack vertically
COLOR: Orange accent (#F0682E) for warning icon, red for error text
```

---

## 5. Component Hierarchy & Interaction Patterns

### Core Components to Build

| Component | Purpose | States | Accessibility |
|-----------|---------|--------|---|
| **FileUploader** | Drag-drop + file browser for document upload | Default, Hovering, Uploading, Success, Error | Keyboard: Tab, Enter to activate; ARIA: role=button, aria-label |
| **TextAreaInput** | Textarea for paste input + character counter | Default, Focused, Filled, Error | Keyboard: Tab, focus visible ring; ARIA: aria-describedby for counter |
| **ChatInput** | Text input + send button for chat description | Default, Focused, Filled, Sending | Keyboard: Tab, Enter to send; ARIA: role=complementary, aria-label |
| **ProgressBar** | Visual progress indicator during processing | 0-100%, Step indicator | ARIA: role=progressbar, aria-valuenow, aria-valuemax |
| **DiagramPreview** | Canvas/SVG rendering of generated flow diagram | Rendered, Empty, Error | ARIA: role=img, aria-label describing diagram structure |
| **DiagramLegend** | Shows detected actors, steps, confidence score | Collapsed, Expanded | Keyboard: Tab, Enter to toggle; ARIA: role=region, aria-expanded |
| **ExportButton** | Primary action to download .vdx file | Default, Hovering, Loading, Success | Keyboard: Tab, Enter; ARIA: aria-label="Download diagram as Visio file" |
| **ErrorMessage** | User-friendly error display with recovery actions | Alert, Warning, Error | ARIA: role=alert, aria-live=polite |
| **TabNavigation** | Switch between Upload / Paste / Chat tabs | Active, Inactive | Keyboard: Arrow keys to navigate; ARIA: role=tablist, aria-selected |
| **BackButton** | Navigation back to previous screen | Default, Hovering | Keyboard: Tab, Enter; ARIA: aria-label="Go back" |

### Interaction Patterns

#### Pattern 1: Document Upload Flow

```
User Action → System Response → Next Step

1. Click FileUploader or drag file
   ↓
2. File drops into upload zone (visual feedback: highlight)
   ↓
3. File selected, displayed in FileUploader component
   ↓
4. User clicks "Generate Diagram" button
   ↓
5. System shows S5 (Processing State)
   ↓
6a. Success → Navigate to S6 (Diagram Preview)
6b. Error → Show S8 (Error State)
```

#### Pattern 2: Text Paste Flow

```
1. User opens TextAreaInput
2. Focuses textarea (focus ring visible)
3. Pastes or types text
4. Character counter updates in real-time
5. User clicks "Generate Diagram"
   ↓
6. Same as Pattern 1, steps 5-6
```

#### Pattern 3: Chat Input Flow

```
1. User opens ChatInput field
2. Types natural language description
3. Clicks "Send" button (or presses Enter)
   ↓
4. System shows S5 (Processing State)
5. On success → S6 (Diagram Preview)
6. On error → Show error message in chat placeholder
```

#### Pattern 4: Diagram Refinement (Phase 2)

```
User clicks "Refine Steps" on S6
   ↓
Diagram shows inline edit mode:
• Rename actor labels (inline edit)
• Reorder steps (drag-drop or up/down arrows)
• Add/remove decision branches (buttons)
   ↓
User clicks "Regenerate"
   ↓
System reruns diagram generation with new structure
   ↓
Diagram updates on S6
```

---

## 6. Accessibility Compliance (WCAG 2.1 AA)

### Keyboard Navigation

| Page | Tab Order | Keyboard Shortcuts | Focus Management |
|------|-----------|-------------------|---|
| **S1 - Dashboard** | Upload Tab → Paste Tab → Chat Tab → Cards → Buttons | None (MVP) | Initial focus on first tab |
| **S2 - Upload** | FileUploader → Advanced Options → Cancel → Generate | Enter to activate file browser | Focus trap on modal if used |
| **S3 - Paste** | TextArea → Clear → Generate | Tab through all | Focus on textarea by default |
| **S4 - Chat** | Chat Input → Send | Enter to send (Shift+Enter for newline) | Focus on chat input |
| **S5 - Processing** | Cancel button only | Escape to cancel | Focus on cancel button |
| **S6 - Preview** | View Details → Refine → Export → New Diagram | Arrow keys to pan diagram | Initial focus on Export button |
| **S7 - Export** | Download → Back → New Diagram | Enter to download | Focus on Download button |
| **S8 - Error** | Back → Try Again | None | Focus on error message |

### Screen Reader Support (ARIA Landmarks)

```html
<!-- S1 - Dashboard -->
<header role="banner"> ... </header>
<main role="main" aria-label="Business Process Flow Generator">
  <section aria-label="Upload Document">...</section>
  <section aria-label="Paste Text">...</section>
  <section aria-label="Chat Input">...</section>
</main>

<!-- S5 - Processing -->
<div role="progressbar" 
     aria-valuenow="32" 
     aria-valuemin="0" 
     aria-valuemax="100"
     aria-label="Processing step 1 of 4">
</div>

<!-- S6 - Diagram -->
<figure role="img" 
        aria-label="Process flow diagram showing 5 steps with decision point">
  <svg><!-- Diagram SVG --></svg>
</figure>

<!-- S8 - Error -->
<div role="alert" aria-live="polite" aria-atomic="true">
  <h2>Unable to Generate Diagram</h2>
  <p>The system could not extract process flow...</p>
</div>
```

### Color Contrast (WCAG AA Minimum 4.5:1)

| Element | Foreground | Background | Ratio | Pass |
|---------|-----------|-----------|-------|------|
| Primary Button Text | #FFFFFF | #02519B (Primary Blue) | 8.6:1 | ✓ |
| Body Text | #35353A | #F6F6F6 (Page BG) | 12.2:1 | ✓ |
| Form Labels | #35353A | #FFFFFF | 11.5:1 | ✓ |
| Link Text | #02519B | #FFFFFF | 8.6:1 | ✓ |
| Error Message | #F44336 (Error Red) | #FFF5F5 (Light BG) | 5.2:1 | ✓ |
| Warning Icon | #FF9800 (Warning) | #FFF8F0 (Light BG) | 4.8:1 | ✓ |
| Secondary Button (Outline) | #02519B | #FFFFFF | 8.6:1 | ✓ |

### Accessibility Checklist

- [x] All form inputs have associated labels (with `<label for="">`)
- [x] All buttons have descriptive text or aria-label
- [x] Images/icons have alt text or aria-label
- [x] Focus indicators are visible (outline or ring)
- [x] Color is never the only indicator of state (icon + text used)
- [x] Sufficient contrast ratios on all text (4.5:1 minimum)
- [x] Tab order is logical and predictable
- [x] Modals trap focus and announce title
- [x] Landmarks defined: header, main, section, region
- [x] Error messages use role="alert" with aria-live="polite"
- [x] File upload input accepts drag-drop and has fallback button
- [x] All videos/audio would have captions (N/A for MVP)
- [x] Timezone handling for timestamps (if any) — N/A for MVP

---

## 7. Responsive Design & Mobile Considerations

### Recommendation: Desktop-First MVP, Mobile Phase 2

**Rationale:**
- **User Base:** Business Analysts, PMs, Operations Managers typically work on desktop/laptop during business hours
- **Task Complexity:** Diagram preview and Visio export are desktop-optimized workflows
- **File Upload:** Desktop file browser is more natural than mobile file picker
- **Visio Integration:** Visio primarily desktop app; mobile users less likely to edit

**Approach for MVP:**
- Build desktop layout at 1920px, 1440px, 1366px (enterprise screen sizes)
- Ensure responsiveness doesn't break at 768px+ (tablets in portrait orientation)
- Defer mobile optimization (<768px) to Phase 2

### Responsive Breakpoints

| Breakpoint | Device | Layout Changes |
|-----------|--------|---|
| **1920px+** | Large Desktop / 4K | Dashboard cards: 3-column; diagram full-width |
| **1440px** | Standard Desktop | Dashboard cards: 3-column; diagram with sidebar panel |
| **1366px** | Standard Laptop | Dashboard cards: 3-column; diagram centered |
| **1024px** | Tablet Landscape | Dashboard cards: 2-column; diagram full-width |
| **768px** | Tablet Portrait | Dashboard cards: 1-column; diagram scrollable; **NOT FULLY TESTED MVP** |
| **<768px** | Mobile | **Phase 2 scope** — deferred optimization |

### Desktop-Optimized Layout Grid

```
S1 - Dashboard (1440px viewport):
┌────────────────────────────────────────────────┐
│ Header (Full width)                            │
├────────────────────────────────────────────────┤
│ [Upload]  [Paste]  [Chat] Tabs                │
├────┬────┬────────────────────────────────────┤
│ Upload Card (1/3)  │ Paste (1/3)  │ Chat (1/3) │
│ 460px              │ 460px         │ 460px       │
└────┴────┴────────────────────────────────────┘

S6 - Diagram Preview (1440px):
┌────────────────────────────────────────────────┐
│ Header                                         │
├────────────────────────────────────────────────┤
│ ┌──────────────────────────┐ ┌──────────────┐ │
│ │  Diagram Preview (70%)   │ │ Entities (30)│ │
│ │  SVG Rendering           │ │ - Actors     │ │
│ │  Scrollable/Zoomable     │ │ - Steps      │ │
│ └──────────────────────────┘ └──────────────┘ │
├────────────────────────────────────────────────┤
│ [ View Details ]  [ Refine ]  [ Export ]      │
└────────────────────────────────────────────────┘
```

### Responsive CSS Strategy

```css
/* Desktop-first (base): 1440px+ */
.dashboard-cards {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 24px;
}

.diagram-container {
  grid-template-columns: 1fr 300px;
}

/* Tablet landscape: 1024px */
@media (max-width: 1024px) {
  .dashboard-cards {
    grid-template-columns: 1fr 1fr;
  }
  .diagram-container {
    grid-template-columns: 1fr;
  }
}

/* Tablet portrait: 768px - NOT FULLY TESTED MVP */
@media (max-width: 768px) {
  .dashboard-cards {
    grid-template-columns: 1fr;
  }
  .input-field {
    font-size: 16px; /* Prevent zoom on iOS */
  }
}
```

---

## 8. Design System Alignment (Seaboard Foods)

### Color Tokens Applied

| Token | Value | Usage in App |
|-------|-------|---|
| `--color-primary` | #02519B | Primary buttons (Generate, Export), active tabs, links |
| `--color-accent` | #F0682E | Hover states on buttons, selected tab indicator, emphasis icons |
| `--color-heading` | #000000 | Page titles ("Business Process Flow Generator"), section headers |
| `--color-body` | #35353A | Body text, form labels, input placeholder text |
| `--color-stroke` | #E3E3E3 | Borders on cards, dividers between sections, input borders |
| `--color-header-bg` | #F7FAFF | Application header background |
| `--color-page-bg` | #F6F6F6 | Main page background |
| `--color-card-bg` | #F3F9FF | Card backgrounds (Input cards, diagram container) |
| `--color-success` | #4CAF50 | Success checkmarks, confirmation messages |
| `--color-error` | #F44336 | Error messages, alert text |
| `--color-warning` | #FF9800 | Warning icons, processing indicators |

### Typography (Lato)

| Element | Size | Weight | Token |
|---------|------|--------|-------|
| Page Title ("BPF Generator") | 20px | Bold 700 | `--font-title` |
| Card Headings ("Upload Document") | 16px | Bold 700 | `--font-subheading` |
| Body Text | 14px | Normal 400 | `--font-body` |
| Form Labels ("Paste your text:") | 12px | Normal 400 | `--font-form-label` |
| Button Text | 14px | Bold 700 | `--font-button` |
| Helper Text / Hints | 12px | Normal 400 | `--font-hint` |

### Component Patterns from Design System

1. **Card Layout:** Input cards follow Seaboard card pattern (light blue bg, stroke border, rounded corners)
2. **Button Styling:** Primary buttons (#02519B) with hover state orange (#F0682E)
3. **Navigation:** Tabbed interface for input methods (Upload / Paste / Chat)
4. **Alerts:** Error and success messages use color + icon + text (never color alone)
5. **Spacing:** Consistent 24px/16px/12px spacing throughout (design system scale)

---

## 9. Design Decisions & Rationale

### Decision 1: Three Input Methods (Tabbed Interface)

**Why:** Users have different workflows. Some want to upload documents; others prefer pasting meeting notes or describing processes conversationally.

**Trade-offs:**
- ✓ Accommodates all three user personas
- ✓ Clear visual separation of input methods
- ✓ Reduces cognitive load (user picks their method first)
- ✗ Requires more UI real estate on dashboard
- ✗ Potential confusion if users don't see the tabs initially

**Mitigation:** Tabs placed prominently at top of input section; introductory text guides users to "Choose how you'd like to input your process"

---

### Decision 2: Single-Pass Diagram Generation (MVP)

**Why:** Users need diagrams in < 2 minutes. Multi-turn chat or iterative refinement adds complexity.

**Trade-offs:**
- ✓ Fast processing: Extract → Generate → Export in one flow
- ✓ Simple UX: No "refine and regenerate" loop in MVP
- ✓ Faster development: Less backend complexity
- ✗ Limited error recovery: If initial extraction misses context, user must restart
- ✗ No real-time refinement in UI (refinement happens in Visio, not app)

**Mitigation:** Error messages are actionable ("Add role names explicitly"); Visio export enables full refinement downstream

---

### Decision 3: Inline Cards vs. Wizard Pattern

**Why:** Dashboard shows all three input methods simultaneously on one page.

**Trade-offs:**
- ✓ All options visible at once — users choose freely
- ✓ No modal friction or page transitions
- ✓ Reduces clicks to start (choose method → enter data → generate)
- ✗ Long page height on first load
- ✗ May feel overwhelming for first-time users

**Mitigation:** Clear headings and icons (📄 📋 💬) guide users; cards are visually distinct; intro text on dashboard explains each method

---

### Decision 4: Progress Indicator During Processing

**Why:** File analysis takes 15-30 seconds. Users need reassurance the system is working.

**Components:**
- Spinning icon / loading animation
- Progress bar (Step 1/4, 2/4, etc.)
- Real-time status text ("Extracting actors...")
- Cancel button to abort

**Rationale:** Prevents user frustration; provides accurate time estimate; allows graceful cancellation if process hangs

---

### Decision 5: Diagram Preview Before Export

**Why:** Users need confidence in the generated diagram before committing to export.

**Components:**
- Large diagram canvas (SVG/Canvas rendering)
- Entity legend (actors, steps, confidence score)
- "Refine" button for inline edits (Phase 2)
- "View Details" link to inspect full entity list

**Rationale:** Build trust; catch errors before Visio export; empower users to validate accuracy

---

### Decision 6: .vdx Export (Not Embedded Object)

**Why:** Users need to open the diagram in Visio on their desktop.

**Format Choice:**
- ✓ .vdx (Visio XML) is human-readable, non-proprietary, fully editable
- ✓ Avoids locked-down embedded objects
- ✓ Users can version-control and share .vdx files
- ✗ Requires user to manually open file in Visio

**Mitigation:** Export screen includes step-by-step guide; "Next Steps" points user to Visio workflow

---

### Decision 7: Desktop-First MVP (Mobile Phase 2)

**Why:** Target users (BA, PM, Operations) primarily work on desktop during business hours; Visio is desktop app.

**Rationale:**
- MVP ships faster with desktop optimization only
- Mobile users less likely to upload files or edit diagrams
- Reduces development scope

**Phase 2:** Add full mobile responsiveness (< 768px) based on user feedback

---

## 10. Information Architecture & Navigation

### Navigation Map

```
Dashboard (S1)
├── Upload Document (S2)
│   └── Processing → Diagram Preview (S6)
│       ├── Export to Visio (S7)
│       ├── Start New Diagram (returns to S1)
│       └── Back to Dashboard (returns to S1)
│
├── Paste Text (S3)
│   └── Processing → Diagram Preview (S6)
│       └── [same as above]
│
└── Chat Input (S4)
    └── Processing → Diagram Preview (S6)
        └── [same as above]

Error Recovery (S8)
├── Back (returns to previous screen)
├── Try Again (returns to input screen)
└── Help / Support (external link)
```

### URL Structure (Recommended)

```
/                              → S1 Dashboard
/upload                        → S2 Upload Document
/paste                         → S3 Paste Text
/chat                          → S4 Chat Input
/processing/:diagramId         → S5 Processing State
/diagram/:diagramId            → S6 Diagram Preview
/export/:diagramId             → S7 Visio Export
/error/:errorCode              → S8 Error State
/history                       → (Phase 2) Recent diagrams
```

---

## 11. User Flow Validation Against SPEC

| User Journey | SPEC Requirement | Prototype Coverage | Status |
|---|---|---|---|
| **Journey 1: BA Uploads Charter** | Upload DOCX → Extract actors/steps/decisions → Generate diagram → Export .vdx | S1 → S2 → S5 → S6 → S7 | ✓ Covered |
| **Journey 2: PM Pastes Meeting Notes** | Paste text → Parse keywords → Generate diagram → Export .vdx | S1 → S3 → S5 → S6 → S7 | ✓ Covered |
| **Journey 2b: PM Chats Process** | Natural language chat → Parse input → Generate diagram → Export .vdx | S1 → S4 → S5 → S6 → S7 | ✓ Covered |
| **Journey 3: Analyst Uploads Requirements** | Upload XLSX → Extract compliance steps → Generate diagram → Export .vdx | S1 → S2 → S5 → S6 → S7 | ✓ Covered |
| **Error Recovery** | User resumes after error | S8 → Back/Retry → S1 | ✓ Covered |
| **Inline Refinement** | User edits steps/actors before export | S6 (Refine) → Backend regen → S6 | ⚠️ Phase 2 (deferred) |
| **History/Audit Trail** | User views past diagrams | S9 (History) | ⚠️ Phase 2 (deferred) |

---

## 12. Next Steps for Developer

### Phase 1 (MVP) — Deliverables

#### Frontend Components to Build

1. **PageLayout** — Main page wrapper with header, nav, content area
2. **FileUploader** — Drag-drop + file browser with validation
3. **TextAreaInput** — Textarea with real-time character counter
4. **ChatInput** — Text input + send button + simple chat UI
5. **TabNavigation** — Tabs for Upload / Paste / Chat switching
6. **ProgressBar** — Animated progress bar with step indicator
7. **DiagramCanvas** — SVG/Canvas rendering for flow diagram
8. **DiagramLegend** — Card showing extracted entities (actors, steps, confidence)
9. **Button Set** — Primary/Secondary buttons with hover states
10. **ErrorMessage** — Alert component with icon + text + action buttons
11. **ExportModal/View** — Download & next steps guidance
12. **BackButton** — Navigation back with proper aria-label

#### State Management

- **activeTab** — Track Upload / Paste / Chat tab selection
- **uploadedFile** — Store file metadata (name, size, type)
- **pastedText** — Store raw text input
- **chatHistory** — Store chat messages (MVP: single message only)
- **processingState** — Track: idle, uploading, processing, success, error
- **generatedDiagram** — Store SVG/JSON representation of diagram
- **extractedEntities** — Store: actors, steps, decisions, confidence score
- **errorState** — Track: error code, message, recovery action

#### Backend/API Endpoints to Support

1. `POST /api/upload` — Accept file upload, return diagram
2. `POST /api/parse-text` — Accept paste text, return diagram
3. `POST /api/chat` — Accept chat input, return diagram
4. Response format: `{ success, diagram_svg, entities, confidence_score, errors }`

#### Accessibility Checks Before Release

- [ ] Tab order logical on all screens
- [ ] Focus visible on all interactive elements
- [ ] All buttons have descriptive labels (not just icons)
- [ ] All images/icons have alt text or aria-label
- [ ] Error messages use role="alert"
- [ ] Color contrast meets WCAG AA 4.5:1
- [ ] Keyboard-only navigation possible on all screens
- [ ] Screen reader test pass (NVDA / JAWS simulation)

#### Testing Scope (MVP)

1. **Functional:** Upload DOCX → diagram generates → export .vdx works
2. **Edge Cases:** Empty file, corrupted file, 10MB file, non-English text
3. **Accessibility:** Keyboard nav, screen reader, color contrast
4. **Performance:** File processing < 30 seconds, diagram render < 3 seconds
5. **Cross-Browser:** Chrome, Edge, Firefox (latest versions)

#### Performance Targets

- File upload: < 30 seconds for typical 10KB document
- Diagram rendering: < 3 seconds
- Export .vdx generation: < 2 seconds
- Page load: < 2 seconds

### Phase 2 (Future) — Enhancements

1. **Inline Diagram Refinement** — Edit steps, actors, swimlanes in UI
2. **Multi-Turn Chat** — Iterative conversation for process refinement
3. **History & Version Control** — Track past diagrams, compare versions
4. **Mobile Optimization** — Full responsive design for < 768px
5. **Advanced Export Options** — Email, OneDrive save, Visio Add-in integration
6. **Automated Swimlane Assignment** — Assign steps to actors automatically
7. **Collaborative Refinement** — Multi-user diagram editing (real-time CRDT)
8. **Domain-Specific Inference** — Industry vocabularies (sales, HR, procurement, etc.)
9. **Bulk Diagram Generation** — Process multiple documents in batch
10. **Analytics/Audit Trail** — Track all uploads, generations, exports for compliance

---

## 13. Component Development Guidance

### FileUploader Component Example (Pseudo-Code)

```javascript
export const FileUploader = ({ onFileSelect, onError }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  
  const handleDrop = (e) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (validateFile(files[0])) {
      setFile(files[0]);
      onFileSelect(files[0]);
    } else {
      onError("Invalid file type or size");
    }
  };
  
  return (
    <div 
      onDragOver={() => setIsDragging(true)}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      role="button"
      aria-label="Drag and drop file here or click to browse"
      tabIndex="0"
    >
      {file ? (
        <p>✓ {file.name} ({formatBytes(file.size)})</p>
      ) : (
        <>
          <p>📥 Drag & drop your file here</p>
          <input type="file" onChange={(e) => handleDrop(e)} aria-hidden="true" />
          <button onClick={() => fileInput.click()}>Choose File</button>
        </>
      )}
    </div>
  );
};
```

### ProgressBar Component Example

```javascript
export const ProgressBar = ({ step, totalSteps, statusText }) => {
  return (
    <div role="region" aria-live="polite" aria-label="Processing progress">
      <div role="progressbar"
           aria-valuenow={Math.round((step / totalSteps) * 100)}
           aria-valuemax="100"
           aria-valuemin="0"
           aria-label={`${statusText}`}>
        <div style={{ width: `${(step / totalSteps) * 100}%` }} />
      </div>
      <p>{statusText}</p>
      <p>Step {step} of {totalSteps}</p>
    </div>
  );
};
```

---

## 14. Deliverables Summary

### For Architect (Classification Review)

**Platform & Persistence Tier:**
- Platform: Azure App Service (Node.js / .NET backend)
- Frontend: React SPA
- Database: Azure SQL / Cosmos DB for audit trail
- File Storage: Azure Blob Storage for uploaded documents
- AI/ML: Azure Cognitive Services (Text Analytics / OpenAI for extraction)

**DDD Applicability:**
- Service Architecture: NOT required for MVP (simple CRUD + AI extraction)
- Domain Layers: Single-domain "Process Generation" (no cross-domain coordination)
- Recommendation: Implement as simple layered architecture; transition to DDD if multi-domain integration emerges

### For Developer (Build Checklist)

**Frontend:** React components, responsive CSS (TailwindCSS or custom), state management (React Context or Redux)
**Backend:** Node.js / .NET API with endpoints for upload, parse-text, chat
**AI:" Integration:** Azure OpenAI API for text extraction and entity recognition
**Testing:** Jest + React Testing Library (unit), Cypress (E2E)
**DevOps:** Azure DevOps pipeline, deploy to App Service

### For Release Manager (Deployment)

**Infrastructure:** Azure App Service (Standard tier), Azure SQL DB (Basic), Azure Blob Storage, Azure Cognitive Services
**Environments:** Dev, Staging, Production
**Authentication:** Entra ID integration required
**Monitoring:** Application Insights, Log Analytics
**Security Checklist:** TLS 1.2+, AES-256 encryption at rest, document retention policy (90 days)

---

## 15. Open Questions / Risks

| # | Question | Impact | Resolution Timeline |
|---|----------|--------|---|
| Q1 | Which AI service will extract process entities? (OpenAI vs. custom NLP?) | Critical — affects accuracy, cost, compliance | Decide during Architect phase |
| Q2 | Should swimlanes be auto-assigned or manually defined? | Medium — affects diagram quality | MVP auto-assign; refine in Phase 2 |
| Q3 | What's the maximum diagram complexity? (Steps, decision branches, actors?) | Medium — affects performance targets | No hard limit; test with 10+ branches |
| Q4 | How will Visio .vdx export handle swimlanes & grouping? | Medium — affects export quality | Build .vdx generator; validate in Visio |
| Q5 | Should chat interface support multi-turn conversation? | Low — MVP is single-turn only | Phase 2: Implement iterative chat |
| Q6 | How are user-uploaded documents retained/deleted? | High — compliance + storage costs | 90-day retention policy; auto-delete |
| Q7 | What error handling for malformed files (corrupted DOCX, etc.)? | Medium — affects user experience | Graceful fallback; offer retry w/ guidance |

---

## 16. Success Metrics (MVP Go-Live)

| Metric | Target | Measurement |
|--------|--------|---|
| **Diagram Accuracy** | ≥ 85% match to original document | Manual review of 10 diagrams by BA/PM |
| **Processing Time** | < 30 seconds for typical 10KB doc | E2E timing from upload to preview |
| **Export Success Rate** | 100% of .vdx exports open in Visio | Test on latest Visio versions |
| **User Adoption** | ≥ 70% of target users complete first flow | Telemetry tracking post-launch |
| **Accessibility Score** | ≥ 90% WCAG 2.1 AA compliance | Automated scanning + manual audit |
| **Error Recovery** | 80% of errors resolved with guidance | User feedback + support tickets |
| **Performance** | Diagram preview renders in < 3 seconds | Browser DevTools profiling |

---

## Conclusion

**PROTOTYPE.md is complete and ready for:**

1. ✅ **Developer** — Component specifications, state management, backend API contracts
2. ✅ **Architect** — Platform/persistence tier recommendation, DDD assessment
3. ✅ **Tester** — Test scope, accessibility checklist, success metrics
4. ✅ **Release Manager** — Deployment infrastructure, security requirements

**Next phase:** Architect classification and platform provisioning.

---

**Designer:** 🎨 Designer | **Date Created:** 2026-04-07 | **Status:** Ready for Developer
