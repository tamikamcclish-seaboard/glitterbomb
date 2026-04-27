# LegalLens — Status Notes (March 3, 2026)

## Current Version
**v1.0.0** — Local-development MVP running as a Word Task Pane Add-in with an Express/Node.js backend and Anthropic Claude AI.

---

## Architecture Overview

| Layer | Tech | Notes |
|-------|------|-------|
| **Word Add-in** | React 18, Fluent UI 9, Zustand 4, TypeScript | Task pane UI compiled via webpack |
| **Backend** | Express.js, Node.js, TypeScript | Runs locally on `https://localhost:3000` with self-signed certs |
| **AI** | Anthropic Claude (`claude-sonnet-4-20250514`) | Two-pass analysis pipeline |
| **Data** | JSON files on disk (clause library) | No database yet |

### Two-Pass AI Pipeline
1. **Classification** — Send first ~2,000 characters to Claude to identify the contract type (NDA, SaaS, General, etc.)
2. **Playbook Selection** — Map classification to a type-specific legal playbook (`backend/src/playbooks/*.md`)
3. **Full Analysis** — Send full contract text + injected playbook to Claude for structured clause-by-clause review

### Playbooks Available
- `general-contract.md` — Default/fallback for unrecognized types
- `nda.md` — Non-disclosure agreements
- `saas.md` — SaaS / software subscription agreements

---

## What's Working

### Core Features
- **Contract Analysis** — Full document text extracted from Word via Office.js, sent to Claude for AI-powered review
- **Auto-Classification** — Contract type detected automatically; appropriate playbook loaded
- **Risk Scoring** — Overall risk score 0–100 with explicit thresholds:
  - 0–24 = Low, 25–49 = Medium, 50–74 = High, 75–100 = Critical
  - UI shows "Risk Score: X/100" with subtitle "Higher score = greater risk"
- **Clause-by-Clause Review** — Flagged clauses shown in a list, sorted in document order (numbered sections first, non-numeric sections after)
- **Clause Detail View** — Click into any clause for full analysis, risk level, and suggested revision
- **Prev/Next Navigation** — Navigate between flagged clauses with up/down arrows + position indicator (e.g., "3 of 12")
- **Accept Clause** — Mark individual clauses as accepted; they grey out in the list with a green "Accepted" pill badge
- **Navigate to Clause** — "View in Document" scrolls Word to the flagged clause text
- **Compare Documents** — Side-by-side comparison of two contract versions (UI present, functional)
- **Clause Library** — Browse sample clauses by category (in-memory only, hardcoded data)
- **Settings Panel** — Risk threshold slider and export options

### Backend
- Express server with CORS, JSON body parsing (5 MB limit), HTTPS via `office-addin-dev-certs`
- Routes: `/api/analyze`, `/api/compare`, `/api/library`, `/api/health`
- Server serves static frontend files from `dist/` directory
- Health check endpoint for connectivity validation

### Deployment
- Add-in sideloaded via Windows registry key at `HKCU:\SOFTWARE\Microsoft\Office\16.0\Wef\Developer`
- Manifest: `manifest.xml` in project root
- Frontend built with `npx webpack --mode production` → output to `dist/`
- Backend built with `npx tsc` → output to `backend/dist/`
- Server started with `node backend/dist/server.js`

---

## Known Issues / Open Items

### 1. Debug Event-Based Handler Popup
**Status:** Unresolved — options identified, decision pending  
**Problem:** Every time Word loads the add-in, a dialog appears asking "Debug Event-based handler?" with a prompt for a debugger URL. This is caused by the `ExecuteFunction` action types in the manifest for the Compare and Library ribbon buttons, combined with registry-based sideloading.  
**Options:**
- **Option A:** Add registry key `UseDirectDebugger = 0` at `HKCU:\SOFTWARE\Microsoft\Office\16.0\Wef\Developer` to suppress the dialog
- **Option B:** Change the Compare and Library button actions in `manifest.xml` from `ExecuteFunction` to `ShowTaskpane` (routes through the task pane instead of requiring a function handler)
- **Option C:** Both A and B

### 2. Task Pane Width
**Status:** Not actionable — Office platform limitation  
**Problem:** The task pane is narrower than desired. Office does not expose an API for add-ins to programmatically control task pane width. Users can manually drag the pane border to resize. The only workaround would be switching to a dialog-based UI (`Office.context.ui.displayDialogAsync`), but that changes the interaction model significantly.

### 3. Clause Library — Not Persisted or Connected to AI
**Status:** Deferred — waiting for legal team input  
**Problem:** The Clause Library currently shows 8 hardcoded sample clauses stored in-memory (`src/services/libraryService.ts`). Changes are not saved. The library is also not fed into Claude's analysis — it doesn't reference "preferred language" when reviewing a contract.  
**Planned Work (when ready):**
- Backend API for CRUD operations on a clause library JSON file
- Inject library clauses into the Claude prompt as "preferred/approved language" for relevant clause types
- Allow legal team to add/edit/remove clauses via the UI

### 4. Data Privacy / Claude API
**Status:** Understood — acceptable for innovation phase  
**Details:** Contract text is sent to Anthropic's Claude API over HTTPS. Anthropic's data usage policy states API inputs are not used for model training. For production, consider:
- Azure OpenAI (data stays within Microsoft Azure, covered by enterprise agreements)
- Or Anthropic enterprise agreement with data processing addendum
- Prompt sanitization to strip names, dates, dollar amounts before sending

### 5. Production Deployment Path
**Status:** Not started  
**Target Architecture:**
- Azure Functions (replace Express server)
- Azure SQL or Fabric SQL (replace JSON file storage)
- Managed Identity (replace API key auth)
- Azure App Registration for add-in distribution (replace registry sideloading)
- Centralized admin deployment via Microsoft 365 admin center

---

## File Structure (Key Files)

```
legallens/
├── manifest.xml                          # Office Add-in manifest
├── package.json                          # Frontend dependencies & scripts
├── webpack.config.js                     # Frontend build config
├── tsconfig.json                         # Frontend TypeScript config
├── src/
│   ├── taskpane/
│   │   ├── components/
│   │   │   ├── App.tsx                   # Root component, view routing
│   │   │   ├── RiskSummary.tsx           # Risk score card
│   │   │   ├── FlaggedClauseList.tsx     # Clause list with accepted state
│   │   │   ├── ClauseDetail.tsx          # Detail view + prev/next nav
│   │   │   ├── ClauseLibrary.tsx         # Sample clause browser
│   │   │   ├── CompareView.tsx           # Document comparison
│   │   │   ├── LoadingState.tsx          # Analysis loading spinner
│   │   │   ├── ErrorState.tsx            # Error display
│   │   │   ├── Header.tsx                # Top bar
│   │   │   ├── QuickActions.tsx          # Action buttons
│   │   │   └── SettingsPanel.tsx         # Settings & preferences
│   │   └── index.tsx                     # Entry point
│   ├── store/
│   │   └── store.ts                      # Zustand state (incl. acceptedClauseIds)
│   ├── services/
│   │   ├── api.ts                        # Backend API calls
│   │   ├── documentService.ts            # Word document interaction
│   │   ├── libraryService.ts             # In-memory clause library
│   │   └── compareService.ts             # Document comparison logic
│   └── models/
│       └── types.ts                      # TypeScript interfaces
├── backend/
│   ├── package.json                      # Backend dependencies
│   ├── tsconfig.json                     # Backend TypeScript config
│   ├── src/
│   │   ├── server.ts                     # Express HTTPS server
│   │   ├── routes/
│   │   │   ├── analyze.ts                # /api/analyze — Claude analysis
│   │   │   ├── compare.ts                # /api/compare
│   │   │   ├── library.ts                # /api/library CRUD
│   │   │   └── health.ts                 # /api/health
│   │   ├── services/
│   │   │   ├── analyzeService.ts         # Claude API wrapper
│   │   │   └── prompts.ts                # System prompts + playbook injection
│   │   └── playbooks/
│   │       ├── general-contract.md       # General contract review rules
│   │       ├── nda.md                    # NDA-specific rules
│   │       └── saas.md                   # SaaS agreement rules
│   └── dist/                             # Compiled backend (gitignored)
└── deploy-package/                       # Distributable package
    └── taskpane/
        └── taskpane.js                   # Compiled frontend bundle
```

---

## Git Commit History (Recent)

| Commit | Description |
|--------|-------------|
| `49d4836` | Fix: sort non-numeric sections after numbered sections |
| `8686edc` | Fix: sort clauses by section number in document order |
| `514bffe` | Fix: correct loading message to reflect actual pipeline |
| `6a444ae` | Feat: add prev/next navigation between flagged clauses |
| `6f0ac26` | Fix: clarify risk score scale + accepted clause feedback |
| `ef394ec` | Feat: auto-classify contract type + type-specific playbook |
| `0a1c5aa` | Feat: add structured review playbook for consistent analysis |
| `200418c` | Fix: detect non-contract documents, enforce verbatim text |
| `fca8d44` | Remove mock fallbacks — use real Word document content |

---

## Next Steps (When Ready)

1. **Resolve debug handler popup** — Choose Option A, B, or C above
2. **Talk to legal team re: Clause Library** — Get requirements for approved/preferred language clauses
3. **Add more playbooks** — Employment agreements, procurement/POs, real estate leases, etc.
4. **Persist clause library** — Backend JSON file storage or lightweight database
5. **Feed clause library into analysis** — Inject approved language into Claude prompt
6. **Multi-document batch analysis** — Analyze a folder of contracts
7. **Export/reporting** — Generate summary reports (PDF, Excel) of analysis results
8. **Production deployment** — Azure Functions + SQL + admin-managed distribution
