# Linker — Technical Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Contributors:** ⚡ Developer, 🏗️ Platform Engineer, 🧪 Tester
> **Date:** 2026-04-03
> **Approved by:** —

---

## Architecture Overview

Linker is a desktop Electron application with three layers: a React+TypeScript renderer process for the UI, a Node.js+TypeScript main process for IPC handling and OS integration, and a JSON file persistence layer for reading/writing data to the user's OneDrive folder.

The renderer and main process communicate exclusively through Electron's IPC mechanism, secured by a preload script and `contextBridge`. The renderer never has direct access to Node.js APIs. All file I/O, native dialogs, and shell operations are handled by the main process and exposed to the renderer as a typed API through the preload bridge.

```
┌───────────────────────────────────────────────────────────────┐
│                     Electron BrowserWindow                     │
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │                  Renderer Process                        │  │
│  │                                                         │  │
│  │  ┌──────────┐  ┌──────────────┐  ┌──────────────────┐  │  │
│  │  │ App Shell │  │  Tree Panel  │  │  Detail Panel    │  │  │
│  │  │ (layout,  │  │  (recursive  │  │  (link editing,  │  │  │
│  │  │  toolbar, │  │   tree, DnD, │  │   auto-save,     │  │  │
│  │  │  search)  │  │   context    │  │   go-to-link)    │  │  │
│  │  │          │  │   menu)      │  │                  │  │  │
│  │  └──────────┘  └──────────────┘  └──────────────────┘  │  │
│  │                                                         │  │
│  │  ┌─────────────────────────────────────────────────┐    │  │
│  │  │           Zustand Store (tree state)             │    │  │
│  │  └─────────────────────────────────────────────────┘    │  │
│  └──────────────────────────┬──────────────────────────────┘  │
│                              │ contextBridge (preload.ts)      │
│  ┌──────────────────────────┴──────────────────────────────┐  │
│  │                   Main Process                           │  │
│  │                                                         │  │
│  │  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  │  │
│  │  │ IPC Handlers │  │ Data Service  │  │ OneDrive      │  │  │
│  │  │ (bridge to   │  │ (JSON R/W,   │  │ Resolver      │  │  │
│  │  │  renderer)   │  │  auto-save,  │  │ (path detect, │  │  │
│  │  │             │  │  file watch) │  │  URL resolve)  │  │  │
│  │  └─────────────┘  └──────┬───────┘  └───────────────┘  │  │
│  │                          │                              │  │
│  └──────────────────────────┼──────────────────────────────┘  │
│                              │                                 │
└──────────────────────────────┼─────────────────────────────────┘
                               │ fs (atomic write)
                               ▼
                    ┌────────────────────┐
                    │  linker-data.json  │
                    │  (OneDrive folder) │
                    └────────────────────┘
```

---

## Tech Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Desktop Shell | Electron | 33.x | PLATFORM.md Exception #1 — desktop app with OS file system access, drag-and-drop from Explorer, native dialogs, shell integration |
| Renderer | React + TypeScript | React 19.x, TS 5.x | Approved frontend framework. TypeScript mandatory per standards. |
| State Management | Zustand | 5.x | Lightweight, no boilerplate, ideal for a single recursive tree state. Simpler than Redux for a single-user tool. |
| Main Process | Node.js + TypeScript | Node 20.x (Electron-bundled), TS 5.x | Electron main process for file I/O, native dialogs, OS shell integration. |
| Persistence | JSON file via `fs` | N/A | PLATFORM.md Exception #2 — SPEC.md F32 mandates single JSON file on OneDrive. No database needed. |
| Build/Package | Electron Forge | 7.x | Standard Electron packaging for Windows `.exe` installer. Official Electron toolchain. |
| Bundler | Vite | 6.x | Fast dev server and build for the renderer process. Electron Forge Vite plugin integrates natively. |
| Auth | None | N/A | PLATFORM.md Exception #3 — personal desktop utility, OS login is the auth boundary. |
| CI/CD | None | N/A | Personal utility. Local build: `npm run make` produces installer. |

---

## Component Design

### Component 1 — App Shell

**Owner:** ⚡ Developer
**Purpose:** Top-level Electron BrowserWindow setup, application menu, toolbar (Import/Export buttons), and the split-panel layout (tree left, detail right).

| Aspect | Detail |
|--------|--------|
| Inputs | Tree state from Zustand store |
| Outputs | Renders TreePanel + DetailPanel in split layout |
| Dependencies | Zustand store, TreePanel, DetailPanel, SearchBar, GradientHeader |
| Key decisions | Split panel uses CSS Grid. Tree panel width is resizable via a draggable divider (PROTOTYPE.md DQ1). Toolbar buttons trigger IPC calls for import/export. |

**Key files:**
- `src/renderer/App.tsx` — root component, layout
- `src/renderer/components/GradientHeader.tsx` — header bar with title + toolbar
- `src/renderer/components/SplitLayout.tsx` — resizable two-panel layout

### Component 2 — Tree Panel

**Owner:** ⚡ Developer
**Purpose:** Recursive tree display with expand/collapse, selection, context menu, drag-and-drop ingest (from OS), and drag-and-drop reordering (within tree). Covers F1–F9, F21–F28.

| Aspect | Detail |
|--------|--------|
| Inputs | Tree data from Zustand store, search filter state |
| Outputs | Selected node ID dispatched to store; tree mutations (add, move, reorder) dispatched to store |
| Dependencies | Zustand store, ContextMenu, DropIndicator, TreeNode (recursive) |
| Key decisions | Recursive `TreeNode` component renders children. Drag-and-drop uses HTML5 Drag and Drop API. OS file drops detected via `dataTransfer.files` (local paths) and `dataTransfer.getData('text/uri-list')` (URLs). Node type icons per PROTOTYPE.md legend (📁, 🔗, 🌐, ☁️). |

**Key files:**
- `src/renderer/components/TreePanel.tsx` — container with scroll, drop zone
- `src/renderer/components/TreeNode.tsx` — recursive node (group or link)
- `src/renderer/components/ContextMenu.tsx` — right-click menu (New Group, Rename, Delete)
- `src/renderer/components/DropIndicator.tsx` — visual insertion indicator during drag

**Accessibility:** `role="tree"`, `role="treeitem"`, `aria-expanded`, `aria-level`, `aria-selected`. Arrow key navigation. Keyboard reorder via Ctrl+↑/↓.

### Component 3 — Detail Panel

**Owner:** ⚡ Developer
**Purpose:** Link metadata editor — editable Name, read-only URL (clickable), editable Tags, editable Notes, "Go to Link" button. Covers F10–F16.

| Aspect | Detail |
|--------|--------|
| Inputs | Selected node from Zustand store |
| Outputs | Field edits dispatched to store (debounced auto-save) |
| Dependencies | Zustand store, TextField, TextArea, PrimaryButton, LinkTypeBadge, Toast |
| Key decisions | Auto-save triggers on blur or 500ms debounce (PROTOTYPE.md I6). "Go to Link" calls IPC to main process `shell.openExternal` / `shell.openPath`. Empty state shown when no link selected (PROTOTYPE.md S6). Tags rendered as pills for display, comma-separated for input (PROTOTYPE.md DQ3). |

**Key files:**
- `src/renderer/components/DetailPanel.tsx` — link detail form
- `src/renderer/components/EmptyState.tsx` — placeholder when no selection
- `src/renderer/components/LinkTypeBadge.tsx` — colored pill (Local/Web/OneDrive)

### Component 4 — Search

**Owner:** ⚡ Developer
**Purpose:** Real-time tree filtering by name, URL, tags, and notes. Covers F17–F20.

| Aspect | Detail |
|--------|--------|
| Inputs | User text input |
| Outputs | Filtered tree computed from store; match count displayed |
| Dependencies | Zustand store (derived selector for filtered tree) |
| Key decisions | Search is a derived Zustand selector — no separate state. Filtering walks the tree recursively, keeping matching nodes and their ancestor groups. Case-insensitive substring match. Performance target: <200ms for 5,000 nodes (NF2). `aria-live="polite"` announces match count. |

**Key files:**
- `src/renderer/components/SearchBar.tsx` — input with clear button + match count
- `src/renderer/store/selectors.ts` — `selectFilteredTree` derived selector

### Component 5 — Import/Export

**Owner:** ⚡ Developer
**Purpose:** Export tree to JSON file, import from JSON file with Replace/Merge. Covers F29–F31.

| Aspect | Detail |
|--------|--------|
| Inputs | User action (toolbar buttons), imported JSON data |
| Outputs | Exported JSON file (via native save dialog), imported tree data merged/replaced in store |
| Dependencies | Zustand store, IPC to main process (native file dialogs), Modal, Toast |
| Key decisions | Export: IPC to main → `dialog.showSaveDialog` → write JSON. Import: IPC to main → `dialog.showOpenDialog` → read + validate JSON → send to renderer → show ImportDialog modal (Replace/Merge). Merge strategy: groups with same name at same level are merged; links are appended. Validation checks `version` field and required `tree` array. |

**Key files:**
- `src/renderer/components/ImportDialog.tsx` — modal with file info, Replace/Merge radio, validation errors
- `src/renderer/components/DeleteConfirmDialog.tsx` — confirmation modal for destructive actions
- `src/main/handlers/dialog-handlers.ts` — native file dialog IPC handlers

### Component 6 — Zustand Store

**Owner:** ⚡ Developer
**Purpose:** Single source of truth for application state — tree data, selected node, expanded state, search query. Central dispatcher for all tree mutations.

| Aspect | Detail |
|--------|--------|
| Inputs | Tree data loaded from main process on startup; user actions from all components |
| Outputs | Reactive state consumed by all renderer components; tree mutations trigger IPC auto-save to main process |
| Dependencies | IPC bridge to main process for load/save |
| Key decisions | Flat action interface: `addLink`, `addGroup`, `moveNode`, `reorderNode`, `updateNode`, `deleteNode`, `setSelectedId`, `setSearchQuery`, `loadTree`, `replaceTree`, `mergeTree`. Debounced save: every mutation triggers a 300ms debounced IPC call to main process to persist. |

**Key files:**
- `src/renderer/store/tree-store.ts` — Zustand store definition
- `src/renderer/store/selectors.ts` — derived selectors (filtered tree, selected node)
- `src/renderer/store/tree-utils.ts` — pure helper functions for tree manipulation (find, insert, remove, move, filter)

### Component 7 — Data Service (Main Process)

**Owner:** ⚡ Developer
**Purpose:** JSON file read/write, atomic save, file watching for external changes, seed data creation. Covers F32–F34.

| Aspect | Detail |
|--------|--------|
| Inputs | Save requests from renderer via IPC; file system events from `fs.watch` |
| Outputs | Tree data sent to renderer on load; reload notifications on external file change |
| Dependencies | Node.js `fs/promises`, `path`, `os` |
| Key decisions | **Atomic write:** write to `linker-data.tmp.json`, then `rename()` to `linker-data.json` — prevents corruption on crash/power loss. **File watch:** `fs.watch` on data file detects OneDrive sync changes and sends reload event to renderer (OQ4). **Default path:** `{OneDrive}/Linker/linker-data.json` — detected via `USERPROFILE` + OneDrive env vars. **Configurable path:** stored in `electron-store` config (OQ2 — settings via first-run or config file). **Seed data:** generated on first run when data file doesn't exist (F34). |

**Key files:**
- `src/main/services/data-service.ts` — load, save (atomic), watch, seed
- `src/main/services/config-service.ts` — data file path configuration
- `src/main/data/seed-data.ts` — default tree structure per SPEC.md

### Component 8 — OneDrive Resolver (Main Process)

**Owner:** ⚡ Developer
**Purpose:** Detect whether a dropped file path is within a OneDrive sync folder and resolve it to a OneDrive sharing URL. Covers F7.

| Aspect | Detail |
|--------|--------|
| Inputs | File path from OS drag-and-drop |
| Outputs | `{ isOneDrive: boolean; sharingUrl?: string; localPath: string }` |
| Dependencies | Node.js `os`, `path`, `child_process`, Windows registry |
| Key decisions | **Detection:** Check if path starts with known OneDrive folder paths. OneDrive folder discovered via `process.env.OneDrive`, `process.env.OneDriveCommercial`, or registry key `HKCU\Software\Microsoft\OneDrive\Accounts`. **URL resolution (OQ1):** v1 approach — store the local path with an `onedrive` link type indicator. The path is within the OneDrive sync folder so it synchronizes across devices. Full sharing URL resolution via Microsoft Graph API is deferred to v2 since it would require authentication (violating NF5/NF6). **Fallback:** If OneDrive detection fails, store as regular local file path. |

**Key files:**
- `src/main/services/onedrive-resolver.ts` — detection and path classification

### Component 9 — IPC Bridge

**Owner:** ⚡ Developer
**Purpose:** Secure communication layer between renderer and main process using Electron's contextBridge + preload script.

| Aspect | Detail |
|--------|--------|
| Inputs | Renderer calls via `window.linkerAPI.*` |
| Outputs | Main process responses via IPC; main-to-renderer events |
| Dependencies | Electron `ipcMain`, `ipcRenderer`, `contextBridge` |
| Key decisions | **Security:** `nodeIntegration: false`, `contextIsolation: true`. Preload script exposes a typed `LinkerAPI` object via `contextBridge.exposeInMainWorld`. All IPC channels have explicit names — no dynamic channel creation. **Channels:** `linker:load-data`, `linker:save-data`, `linker:open-link`, `linker:show-save-dialog`, `linker:show-open-dialog`, `linker:resolve-onedrive`, `linker:data-changed` (main→renderer event for file watcher), `linker:get-config`, `linker:set-config`. |

**Key files:**
- `src/main/preload.ts` — contextBridge API definition
- `src/main/handlers/ipc-handlers.ts` — IPC channel registrations
- `src/renderer/types/linker-api.d.ts` — TypeScript type declarations for `window.linkerAPI`

### Component 10 — Electron Entry Point

**Owner:** ⚡ Developer
**Purpose:** Application lifecycle management — single instance lock, BrowserWindow creation, menu bar, dev tools setup.

| Aspect | Detail |
|--------|--------|
| Inputs | App launch |
| Outputs | BrowserWindow with renderer loaded, IPC handlers registered |
| Dependencies | All main process services, IPC handlers |
| Key decisions | **Single instance:** `app.requestSingleInstanceLock()` — second instance focuses existing window (NF9). **Window config:** 1280×800 default size, min 1024×600. **Menu:** File menu with Import/Export/Exit. **Dev tools:** open in development mode only. |

**Key files:**
- `src/main/main.ts` — Electron app entry point
- `src/main/menu.ts` — application menu definition

### Component 11 — Shared UI Components

**Owner:** ⚡ Developer
**Purpose:** Reusable presentational components mapped from PROTOTYPE.md component library (C4–C10, C12–C15).

| Aspect | Detail |
|--------|--------|
| Components | PrimaryButton, SecondaryButton, Modal, TextField, TextArea, Toast, RadioGroup |
| Key decisions | Components are pure presentational — no business logic. Props-driven with TypeScript interfaces. Keyboard accessible. Toast uses a simple context provider for show/dismiss. Modal uses focus trap and backdrop blur. |

**Key files:**
- `src/renderer/components/ui/PrimaryButton.tsx`
- `src/renderer/components/ui/SecondaryButton.tsx`
- `src/renderer/components/ui/Modal.tsx`
- `src/renderer/components/ui/TextField.tsx`
- `src/renderer/components/ui/TextArea.tsx`
- `src/renderer/components/ui/Toast.tsx`
- `src/renderer/components/ui/RadioGroup.tsx`

---

## Design

**Governing skill:** `design-principles/SKILL.md`

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| DC1 | Policy over Preference | All components follow `react-standards/SKILL.md` (renderer) and `node-standards/SKILL.md` (main process). Electron IPC patterns follow official Electron security docs. Zustand chosen per standards (simplest state manager that meets requirements). |
| DC2 | Build for Change | Data file path is configurable (not hardcoded). Data model has a `version` field for future schema migrations. IPC channels are typed and centralized — adding new channels is straightforward. Component structure allows adding new node types or link types without restructuring. |
| DC3 | DRY | Tree manipulation logic lives in `tree-utils.ts` — shared by store actions, search filtering, and import merge. Reusable UI components (C4–C10) used across all dialogs and panels. IPC channel names defined as constants in a shared module. |
| DC4 | KISS | Simple layered architecture — no DDD, no service mesh, no event sourcing. Zustand over Redux (less boilerplate). JSON file over SQLite (no query language needed). Single data file over multiple files. Each component maps directly to a SPEC.md feature set. |
| DC5 | YAGNI | Every component traces to SPEC.md requirements: TreePanel→F1-F9/F21-F28, DetailPanel→F10-F16, Search→F17-F20, Import/Export→F29-F31, DataService→F32-F34. No admin panel, no plugin system, no undo/redo (deferred to v2 per SPEC.md Out of Scope). |
| DC6 | Separation of Concerns | **Renderer:** presentation + user interaction only. **Main process:** file I/O, native dialogs, OS shell, OneDrive detection. **Preload:** secure bridge — no logic, only channel forwarding. React components are presentational; state management is in Zustand; persistence is in main process. |
| DC7 | Encapsulation | Renderer accesses persistence only through `window.linkerAPI` — never `fs` directly. Store exposes actions (`addLink`, `deleteNode`) — components don't manipulate tree arrays directly. Data service encapsulates atomic write, file watching, and path resolution behind a simple load/save interface. |
| DC8 | Loose Coupling | Renderer ↔ Main communicate only via typed IPC channels — no shared memory, no direct imports. Components depend on the Zustand store interface, not on each other. UI components are stateless and props-driven. Main process services are independent modules. |
| DC9 | Single Source of Truth | **Tree data:** Zustand store in renderer (loaded from JSON on startup, persisted on change). **Data file path:** `config-service.ts` (one place). **IPC channel names:** shared constants module. **Data schema:** `types/linker-data.ts` (one TypeScript interface file used by both processes). |

---

## Data Model

### TypeScript Interfaces

```typescript
// src/shared/types/linker-data.ts — shared between main and renderer

interface TreeNode {
  id: string;            // UUID v4
  type: 'group' | 'link';
  name: string;
  expanded?: boolean;    // groups only — persisted collapse state
  children?: TreeNode[]; // groups only — ordered child nodes
  linkType?: 'web' | 'local' | 'onedrive';  // links only
  url?: string;          // links only — URL or file path
  tags?: string;         // links only — comma-separated free text
  notes?: string;        // links only — multi-line free text
  createdAt: string;     // ISO 8601
  updatedAt: string;     // ISO 8601
}

interface LinkerData {
  version: number;       // schema version for future migrations (starts at 1)
  lastModified: string;  // ISO 8601 — last data file write timestamp
  tree: TreeNode[];      // top-level nodes (groups and links)
}
```

### Storage

| Aspect | Detail |
|--------|--------|
| Format | Single JSON file |
| Default path | `{OneDrive}/Linker/linker-data.json` |
| Max size | 50 MB (NF3) |
| ID generation | `crypto.randomUUID()` — no external dependency |
| Write strategy | Atomic: write to `.tmp`, then `rename()` |
| Sync | OS-level OneDrive sync — transparent to the app |

### Schema Migration Strategy

The `version` field in `LinkerData` enables future schema changes:
1. On load, check `version` against current app version
2. If `version < current`, run migration functions sequentially
3. Save migrated data with updated version
4. v1 ships with `version: 1` — no migrations yet

---

## Seed Data Strategy

**Owner:** ⚡ Developer
**Source:** `SPEC.md` Seed Data section

### Approach

| Aspect | Detail |
|--------|--------|
| Format | TypeScript constant in `src/main/data/seed-data.ts` |
| Trigger | Data service detects no data file on startup → writes seed data as initial file |
| Idempotent | Yes — only runs when file does not exist |
| Environment guard | N/A — desktop app, no environment distinction |

### Seed Structure

| Node | Type | Children | Link Type | Tags |
|------|------|----------|-----------|------|
| Work | Group | Current Projects, Reference | — | — |
| Current Projects | Group | Project Plan, Sprint Board | — | — |
| Project Plan | Link | — | local | project, planning |
| Sprint Board | Link | — | web | agile, tracking |
| Reference | Group | Company Wiki | — | — |
| Company Wiki | Link | — | web | documentation |
| Personal | Group | Learning, Personal Budget | — | — |
| Learning | Group | TypeScript Handbook, React Docs | — | — |
| TypeScript Handbook | Link | — | web | typescript, learning |
| React Docs | Link | — | web | react, learning |
| Personal Budget | Link | — | onedrive | finance, personal |
| Quick Links | Group | Google, ChatGPT | — | — |
| Google | Link | — | web | — |
| ChatGPT | Link | — | web | — |

**Quality rules:**
- All IDs are deterministic UUIDs (seeded from node names for reproducibility)
- Timestamps set to app first-run time
- Demonstrates all 3 link types, 2 levels of nesting, tags, and notes
- File paths use `{USERPROFILE}` placeholder replaced at runtime

---

## Infrastructure

**Owner:** ⚡ Developer (no 🏗️ Platform Engineer — desktop app, no cloud infrastructure)

| Resource | Type | Purpose |
|----------|------|---------|
| Local workstation | Windows 10/11 | Development and runtime environment |
| OneDrive sync folder | OS-managed | Data file storage and cross-device sync |
| `npm run make` | Electron Forge | Produces Windows `.exe` installer |

No Azure resources. No CI/CD pipeline. No cloud services.

---

## Security

**Governing skill:** `security-architecture/SKILL.md`

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| SC1 | Security First | Architecture separates renderer (untrusted) from main process (privileged) via contextBridge. Renderer cannot access Node.js APIs. All file paths from drag-and-drop are validated before use. |
| SC2 | Observability | N/A — personal desktop utility with no server-side monitoring. Errors are displayed in-app via toast notifications. Console logging in development mode for debugging. |
| SC3 | Separation of Duties | Renderer handles presentation only. Main process handles all privileged operations (file I/O, shell commands, native dialogs). The preload script is the sole bridge — minimal surface area. |
| SC4 | Least Privilege | Renderer has zero Node.js access. Preload exposes only the specific IPC channels needed (load, save, open-link, dialogs, config). No wildcard IPC handlers. Main process accesses only the data file directory — no broad file system access. |
| SC5 | Zero Trust | N/A — offline desktop app with no authentication, no network calls, no tokens. The OS user session is the implicit trust boundary (PLATFORM.md Exception #3). |
| SC6 | Ownership | See Component Design section — every component has an explicit owner (⚡ Developer for all components in this single-developer project). |
| SC7 | Defense in Depth | **Process isolation:** Electron's renderer sandboxing. **IPC validation:** Main process validates all incoming IPC arguments (types, path traversal checks). **Atomic writes:** Prevents data corruption. **File validation:** Import JSON is schema-validated before use. |
| SC8 | Secure by Design | IPC security (contextBridge, nodeIntegration:false, contextIsolation:true) is configured in Milestone 1 — before any feature work. It is foundational, not bolted on. |
| SC9 | Least Exposure | Renderer exposes zero Node.js APIs via contextBridge. Only 8 named IPC channels are exposed. No remote module. No `webSecurity: false`. No `allowRunningInsecureContent`. BrowserWindow created with restrictive web preferences. |
| SC10 | Identity | N/A — no identity provider. OS login is the authentication boundary per PLATFORM.md Exception #3. |
| SC11 | Auditability | N/A — personal desktop utility with no compliance requirements. Data file `lastModified` timestamp provides basic change tracking. |
| SC12 | Fail Securely | **Atomic writes:** If write fails, the original file is preserved (temp file is orphaned, not the real data). **Import validation:** Invalid JSON shows error message — does not partially apply. **File watch errors:** Silently retry — don't crash. **Missing data file:** Create with seed data, don't throw. |
| SC13 | Data Protection | **At rest:** Data file inherits OS-level encryption (BitLocker, OneDrive encryption). App does not implement additional encryption — personal data on personal device. **In transit:** N/A — no network calls (NF6). |
| SC14 | Automation | N/A — no CI/CD for v1. Local `npm run make` produces installer. Linting and type-checking run as dev scripts (`npm run lint`, `npm run typecheck`). |
| SC15 | App Security | **Input sanitization:** All user-edited fields (name, tags, notes) are rendered via React's JSX (auto-escaped, no `dangerouslySetInnerHTML`). **No `eval()`:** Never used. **Path validation:** Dropped file paths checked for path traversal before storage. **URL validation:** URLs from drag-and-drop validated as proper URLs before `shell.openExternal`. **No SQL:** JSON file persistence — no injection vector. |

---

## Testing Strategy

**Governing skill:** `testing-standards/SKILL.md`
**Owner:** 🧪 Tester

### Test Levels

| Level | Framework | Scope | Run When |
|-------|-----------|-------|----------|
| Unit | Vitest + React Testing Library | Renderer components, Zustand store, tree-utils, main process services | Every task completion |
| Integration | Vitest + Electron testing utilities | IPC round-trips, data service file operations, preload bridge | Every task completion |
| E2E | Playwright + Electron | Critical user journeys (UJ1–UJ9) from SPEC.md | Milestone completion |

### Coverage Targets

| What | Coverage |
|------|----------|
| SPEC.md functional requirements (F1–F34) | Every FR has at least one unit or integration test |
| Main process services | Happy path + error cases (missing file, invalid JSON, write failure) |
| Zustand store actions | All actions tested with before/after state assertions |
| Tree utility functions | All branching logic, edge cases (empty tree, max depth, 5000 nodes) |
| UI components | Rendering, user interactions, accessibility (keyboard, ARIA) |
| User journeys (E2E) | One E2E test per SPEC.md user journey (UJ1–UJ9) |

### Spec Requirement Traceability

| SPEC.md Requirement | Test Category | Level |
|---------------------|---------------|-------|
| F1–F4 (Tree structure) | TreePanel rendering, expand/collapse, persist/load | Unit + E2E |
| F5–F9 (Drag-and-drop ingest) | Drop event handling, link creation, OneDrive detection | Unit + Integration + E2E (UJ1–UJ3) |
| F10–F16 (Detail panel) | DetailPanel rendering, field editing, auto-save, Go to Link | Unit + E2E (UJ5) |
| F17–F20 (Search) | selectFilteredTree selector, SearchBar input/clear | Unit + E2E (UJ6) |
| F21–F24 (Group management) | ContextMenu actions, store mutations, confirmation dialogs | Unit + E2E (UJ4) |
| F25–F28 (Drag reorder) | moveNode/reorderNode store actions, DnD interaction | Unit + E2E (UJ7) |
| F29–F31 (Import/Export) | Export file write, import validation, replace/merge logic | Unit + Integration + E2E (UJ8–UJ9) |
| F32–F34 (Persistence) | Data service load/save/watch, atomic write, seed creation | Integration |
| NF1 (Startup < 3s) | Startup timing measurement | E2E |
| NF2 (Search < 200ms) | Search performance with 5000 nodes | Unit (benchmark) |
| NF7 (Accessibility) | Keyboard navigation, ARIA attributes | Unit + E2E |
| NF9 (Single instance) | Second instance detection | Integration |

### Test Pass Gate

- **Task level:** 100% of tests for that task must pass before marking ✅
- **Milestone level:** Full suite run — 100% pass, zero regressions
- **Pre-release:** Final full suite — 100% pass required before distributing

---

## Deployment

| Environment | Trigger | Target | Notes |
|-------------|---------|--------|-------|
| Development | `npm run dev` | Local Electron window | Vite dev server with HMR for renderer. Auto-reload on main process changes. |
| Package | `npm run make` | `out/make/` directory | Electron Forge produces Windows `.exe` installer (Squirrel.Windows or NSIS). |
| Distribution | Manual copy | User's workstation | Personal utility — copy installer to target machine and run. |

No CI/CD pipeline for v1. No staging environment. No cloud deployment.

---

## Risks & Mitigations

| # | Risk | Impact | Likelihood | Mitigation |
|---|------|--------|------------|------------|
| R1 | OneDrive path detection fails on some Windows configurations | Medium — links stored as local paths instead of OneDrive type | Medium | Multiple detection strategies (env vars, registry). Graceful fallback to local path type. User can manually set data file path. |
| R2 | Large tree (5000+ nodes) causes sluggish UI | Medium — poor search and render performance | Low | Zustand selectors with shallow equality. Virtualized tree rendering if needed (deferred optimization). Search uses memoized filtered tree. |
| R3 | Concurrent OneDrive sync corrupts data file | High — data loss | Low | Atomic writes (temp + rename). File watcher detects external changes and reloads. Single instance lock prevents local conflicts. |
| R4 | Electron security vulnerability in future release | Medium — potential code execution | Low | Keep Electron updated. Strict CSP headers. No remote content loaded. |
| R5 | Drag-and-drop from browser inconsistent across browsers | Medium — URL extraction fails for some browsers | Medium | Test with Chrome, Edge, Firefox. Handle both `text/uri-list` and `text/plain` MIME types. Provide manual "Add Link" fallback via toolbar. |

---

## Decision Log

### D1 — Zustand over Redux / Context

**Context:** Need state management for a recursive tree with frequent mutations, search filtering, and auto-save side effects.
**Decision:** Zustand
**Rationale:** Minimal boilerplate. No providers needed (works outside React tree for IPC callbacks). Built-in selectors with shallow equality. Perfect for a single-store, single-user app. Redux would add ceremony (actions, reducers, middleware) with no benefit for this scope.
**Alternatives considered:** Redux Toolkit (too heavy), React Context (re-render issues with deep tree), Jotai (atomic model doesn't fit a single tree structure).

### D2 — Atomic Write for Data Persistence

**Context:** Data file on OneDrive must not be corrupted by crash, power loss, or concurrent sync.
**Decision:** Write to temp file, then `fs.rename()` to actual path.
**Rationale:** `rename()` is atomic on all major file systems (NTFS on Windows). If the app crashes during write, the temp file is orphaned but the real data file is intact.
**Alternatives considered:** Write-in-place (risk of corruption), SQLite WAL (overkill for simple JSON), delta writes (complex for tree structure).

### D3 — OneDrive v1: Local Path with Type Indicator (not Sharing URL)

**Context:** OQ1 asks how to resolve OneDrive local paths to sharing URLs.
**Decision:** v1 stores OneDrive files as local paths with `linkType: 'onedrive'`. The path is within the OneDrive sync folder, so it works across devices that sync the same OneDrive account.
**Rationale:** Resolving to a sharing URL requires Microsoft Graph API authentication, which violates NF5 (no auth) and NF6 (fully offline). The local-path approach works for the primary use case (same user, same OneDrive, multiple devices).
**Alternatives considered:** Graph API (requires auth), `odopen://` protocol (unreliable), SharePoint REST API (requires auth). All deferred to v2.

### D4 — Electron Forge over Electron Builder

**Context:** Need to package the app as a Windows installer.
**Decision:** Electron Forge
**Rationale:** Official Electron tooling. First-party Vite plugin. Simpler configuration than Electron Builder for a single-platform target. Active maintenance by the Electron team.
**Alternatives considered:** Electron Builder (more configuration options but more complex), manual packaging (no benefit).

### D5 — Vite as Renderer Bundler

**Context:** Need a bundler for the React renderer process.
**Decision:** Vite via `@electron-forge/plugin-vite`
**Rationale:** Fast HMR for development. TypeScript support out of the box. First-party Electron Forge plugin. Lighter than webpack.
**Alternatives considered:** webpack (slower, more configuration), esbuild (no HMR dev server).

### D6 — Import Merge Conflict Strategy (OQ3)

**Context:** SPEC.md OQ3 asks how to handle groups with the same name during merge import.
**Decision:** Groups with the same name at the same tree level are auto-merged (their children combined). Links are always appended (no deduplication). The ImportDialog shows a warning when duplicate group names are detected.
**Rationale:** Simplest approach that avoids data loss. Merging same-named groups is intuitive (e.g., importing another device's "Work" group merges into existing "Work"). Link deduplication would require heuristics (same URL? same name?) that are error-prone.
**Alternatives considered:** Skip duplicates (risk of data loss), prompt per conflict (tedious UX), create "Import - {name}" copies (confusing tree).

### D7 — File Watcher for External Changes (OQ4)

**Context:** SPEC.md OQ4 asks whether to auto-detect external data file changes (OneDrive sync).
**Decision:** Yes — use `fs.watch()` on the data file. On change, reload the file and push updated tree to renderer.
**Rationale:** Critical for cross-device OneDrive sync. Without it, the user must restart the app to see changes from another device. `fs.watch` is lightweight and native.
**Alternatives considered:** Polling (wasteful), manual refresh button (poor UX), ignore (defeats OneDrive sync purpose).

### D8 — Data File Path Configuration (OQ2)

**Context:** SPEC.md OQ2 asks how the user configures the data file path.
**Decision:** Default to `{OneDrive}/Linker/linker-data.json` with auto-detection. Path stored in `electron-store` config. User can change path via a Settings entry in the File menu (simple file picker dialog).
**Rationale:** Auto-detection covers 90% of cases. A simple settings dialog (not a full wizard) is sufficient for the edge case where auto-detection fails or the user wants a custom location.
**Alternatives considered:** First-run wizard (too heavy for a personal tool), config file editing (bad UX), hardcoded path (inflexible).

---

## Project Structure

```
linker/
├── package.json
├── tsconfig.json
├── forge.config.ts              # Electron Forge configuration
├── vite.main.config.ts          # Vite config for main process
├── vite.preload.config.ts       # Vite config for preload script
├── vite.renderer.config.ts      # Vite config for renderer
├── src/
│   ├── shared/
│   │   └── types/
│   │       └── linker-data.ts   # TreeNode, LinkerData interfaces
│   │       └── ipc-channels.ts  # IPC channel name constants
│   ├── main/
│   │   ├── main.ts              # Electron app entry point
│   │   ├── menu.ts              # Application menu
│   │   ├── preload.ts           # contextBridge preload script
│   │   ├── handlers/
│   │   │   ├── ipc-handlers.ts  # IPC channel registrations
│   │   │   └── dialog-handlers.ts # Native file dialog handlers
│   │   ├── services/
│   │   │   ├── data-service.ts  # JSON load/save/watch
│   │   │   ├── config-service.ts # Data file path config
│   │   │   └── onedrive-resolver.ts # OneDrive path detection
│   │   └── data/
│   │       └── seed-data.ts     # Default tree for first run
│   └── renderer/
│       ├── index.html           # Renderer HTML entry
│       ├── index.tsx            # React root mount
│       ├── App.tsx              # Root component + layout
│       ├── store/
│       │   ├── tree-store.ts    # Zustand store
│       │   ├── selectors.ts    # Derived selectors
│       │   └── tree-utils.ts   # Pure tree manipulation helpers
│       ├── components/
│       │   ├── GradientHeader.tsx
│       │   ├── SplitLayout.tsx
│       │   ├── SearchBar.tsx
│       │   ├── TreePanel.tsx
│       │   ├── TreeNode.tsx
│       │   ├── ContextMenu.tsx
│       │   ├── DropIndicator.tsx
│       │   ├── DetailPanel.tsx
│       │   ├── EmptyState.tsx
│       │   ├── LinkTypeBadge.tsx
│       │   ├── ImportDialog.tsx
│       │   ├── DeleteConfirmDialog.tsx
│       │   └── ui/
│       │       ├── PrimaryButton.tsx
│       │       ├── SecondaryButton.tsx
│       │       ├── Modal.tsx
│       │       ├── TextField.tsx
│       │       ├── TextArea.tsx
│       │       ├── Toast.tsx
│       │       └── RadioGroup.tsx
│       ├── styles/
│       │   └── global.css       # Design system tokens, global styles
│       └── types/
│           └── linker-api.d.ts  # window.linkerAPI type declarations
├── e2e/
│   ├── uj1-drag-local-file.spec.ts
│   ├── uj2-drag-web-url.spec.ts
│   ├── uj3-drag-onedrive-file.spec.ts
│   ├── uj4-create-group.spec.ts
│   ├── uj5-link-detail.spec.ts
│   ├── uj6-search.spec.ts
│   ├── uj7-reorder.spec.ts
│   ├── uj8-export.spec.ts
│   └── uj9-import.spec.ts
└── out/                         # Build output (gitignored)
```

---

## Applicable Standards & Skills

| Skill | Path | Applies to |
|-------|------|------------|
| React Standards | `react-standards/SKILL.md` | Renderer components, Zustand store, component patterns |
| Node.js Standards | `node-standards/SKILL.md` | Main process services, IPC handlers |
| Testing Standards | `testing-standards/SKILL.md` | All test levels (unit, integration, E2E) |
| Security Architecture | `security-architecture/SKILL.md` | IPC security, input validation, atomic writes |
| Design Principles | `design-principles/SKILL.md` | Overall architecture, layer boundaries |
| Design System | `design-system/SKILL.md` | Visual styling, color tokens, typography |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-03 | ⚡ Developer | Initial plan |
