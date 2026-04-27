# Linker — Tasks

> **Status:** Not Started
> **Spec:** [SPEC.md](SPEC.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Date:** 2026-04-03
> **Approved by:** —

---

## Progress

- **Total:** 27
- **Complete:** 27 ✅
- **In Progress:** 0 🔄
- **Blocked:** 0 🚫
- **Remaining:** 0 ⬜

---

## Milestone 1 — Walking Skeleton

> Electron app scaffolded with IPC security, empty React shell, data service, and seed data. App launches, loads seed data, and displays an empty tree panel.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ⚡ Developer | Scaffold Electron + React + TypeScript project using Electron Forge with Vite plugin. Configure `nodeIntegration: false`, `contextIsolation: true`. Set up `tsconfig.json` for main, preload, renderer, and shared. | `npm run dev` launches Electron window with blank React app | ✅ |
| 2 | ⚡ Developer | Create shared types (`src/shared/types/linker-data.ts`, `ipc-channels.ts`) — `TreeNode`, `LinkerData`, `LinkerAPI` interfaces, IPC channel name constants. | TypeScript compiles with no errors | ✅ |
| 3 | ⚡ Developer | Create preload script (`src/main/preload.ts`) with `contextBridge.exposeInMainWorld` exposing typed `LinkerAPI`. Create renderer type declaration (`src/renderer/types/linker-api.d.ts`). | `window.linkerAPI` available in renderer with correct types | ✅ |
| 4 | ⚡ Developer | Create Data Service (`src/main/services/data-service.ts`) — load, atomic save (temp+rename), file watch via `fs.watch`, seed data creation on missing file. Create seed data (`src/main/data/seed-data.ts`) per SPEC.md. | Unit test: load returns seed data when file missing; save writes valid JSON; watch detects changes | ✅ |
| 5 | ⚡ Developer | Create Config Service (`src/main/services/config-service.ts`) — auto-detect OneDrive path via env vars, store configurable data file path via `electron-store`. | Unit test: default path resolves to OneDrive/Linker/linker-data.json | ✅ |
| 6 | ⚡ Developer | Create IPC handlers (`src/main/handlers/ipc-handlers.ts`) — register all IPC channels (load, save, open-link, dialogs, config, data-changed event). Wire into main.ts app lifecycle. | IPC round-trip test: renderer calls load → main returns seed data | ✅ |
| 7 | ⚡ Developer | Create Electron entry point (`src/main/main.ts`) — single instance lock, BrowserWindow creation (1280×800, min 1024×600), menu bar, dev tools. Create app menu (`src/main/menu.ts`). | App launches with menu bar; second instance focuses first window | ✅ |
| 8 | 🧪 Tester | Write unit + integration tests for Milestone 1: data-service (load/save/watch/seed), config-service (path detection), IPC round-trips, preload bridge typing. | All tests pass — 100% | ✅ |
| 9 | 🧪 Tester | Milestone 1 full suite verification. | 100% pass, zero regressions | ✅ |

---

## Milestone 2 — Core UI

> Tree panel, detail panel, search bar, and app layout. User can see seed data in tree, click links to see details, edit fields with auto-save, and search/filter.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 10 | ⚡ Developer | Create Zustand store (`src/renderer/store/tree-store.ts`, `selectors.ts`, `tree-utils.ts`) — all tree actions (add, delete, move, reorder, update, search), debounced auto-save via IPC. | Unit tests: all store actions produce correct state; filtered tree selector works | ✅ |
| 11 | ⚡ Developer | Create global CSS (`src/renderer/styles/global.css`) with design system tokens from PROTOTYPE.md — colors, typography (Lato), shadows, custom scrollbars, animations. | Styles load correctly in Electron renderer | ✅ |
| 12 | ⚡ Developer | Create shared UI components (`src/renderer/components/ui/`) — PrimaryButton, SecondaryButton, Modal, TextField, TextArea, Toast, RadioGroup. Match prototype styling. | Components render correctly with props; keyboard accessible | ✅ |
| 13 | ⚡ Developer | Create App Shell (`App.tsx`), GradientHeader, SplitLayout (resizable divider), and EmptyState. Wire Zustand store to load tree data from main process on mount. | App launches with gradient header, split layout, tree panel (empty), detail panel (empty state) | ✅ |
| 14 | ⚡ Developer | Create TreePanel and recursive TreeNode components — expand/collapse, selection, node icons (transparent bg per prototype), type badges, indent levels, ARIA tree roles. | Seed data tree renders correctly; groups expand/collapse; clicking link selects it | ✅ |
| 15 | ⚡ Developer | Create DetailPanel — editable Name, clickable URL, editable Tags (comma input → chip display), editable Notes, close button, auto-save indicator. Wire to Zustand store. | Clicking a link shows detail panel; editing fields triggers auto-save; close button hides panel | ✅ |
| 16 | ⚡ Developer | Create SearchBar — real-time filtering via Zustand `selectFilteredTree`, match count, clear button, `aria-live` announcements. | Typing filters tree; match count shown; clearing restores full tree | ✅ |
| 17 | 🧪 Tester | Write unit tests for Milestone 2: Zustand store actions, tree-utils, selectors, TreePanel rendering, DetailPanel field editing, SearchBar filtering, all UI components. | All tests pass — 100% | ✅ |
| 18 | 🧪 Tester | Milestone 2 full suite verification (includes Milestone 1 tests). | 100% pass, zero regressions | ✅ |

---

## Milestone 3 — Drag-and-Drop + Context Menu

> OS drag-and-drop ingest (files, URLs), tree reordering, right-click context menu (New Group, Rename, Delete), confirmation dialogs.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 19 | ⚡ Developer | Create OneDrive Resolver (`src/main/services/onedrive-resolver.ts`) — detect OneDrive sync folder via env vars/registry, classify dropped paths as local vs onedrive. Wire as IPC handler. | Unit test: paths inside OneDrive folder classified as onedrive; others as local | ✅ |
| 20 | ⚡ Developer | Implement OS drag-and-drop ingest on TreePanel — handle `dataTransfer.files` (local/OneDrive files) and `dataTransfer.getData('text/uri-list')` / `text/plain` (URLs). Auto-generate link names. Drop on group → child; drop on panel bg → root. Visual drop zone feedback. | Dropping a file from Explorer creates a link in tree; dropping a URL creates a web link | ✅ |
| 21 | ⚡ Developer | Implement tree drag-and-drop reordering — move links between groups, reorder within group, move groups into groups. Visual drop indicator. Store actions: moveNode, reorderNode. | Dragging a link to another group moves it; reordering within group works | ✅ |
| 22 | ⚡ Developer | Create ContextMenu, DeleteConfirmDialog, and inline rename. Right-click → New Group / Rename / Delete. Delete shows confirmation with children count. Rename shows inline text input. | Right-click shows menu; New Group creates editable group; Delete shows confirmation; Rename inline works | ✅ |
| 23 | ⚡ Developer | Create ImportDialog and implement Import/Export — toolbar buttons + File menu trigger IPC to main process for native dialogs. Export writes JSON. Import validates, shows Replace/Merge dialog, applies. | Export produces valid JSON file; Import with Replace overwrites tree; Import with Merge combines trees | ✅ |
| 24 | 🧪 Tester | Write unit + integration tests for Milestone 3: OneDrive resolver, DnD ingest, tree reordering, context menu actions, import/export + validation. | All tests pass — 100% | ✅ |
| 25 | 🧪 Tester | Milestone 3 full suite verification (includes M1 + M2 tests). Pre-release gate. | 100% pass, zero regressions | ✅ |

---

## Milestone 4 — Release

> Documentation, security audit, user local test, and release.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 26 | 📋 Documentor | Create README.md with project overview, build instructions, usage guide, and screenshots. | README.md exists with install/build/usage sections | ✅ |
| 27 | 🛡️ Auditor | Security audit — OWASP Top 10 code review + Snyk dependency scan. Produce AUDIT.md. | AUDIT.md produced, 0 unresolved Critical/High | ✅ |

---

## Status Legend

| Icon | Meaning |
|------|---------|
| ⬜ | Not started |
| 🔄 | In progress |
| ✅ | Complete |
| 🚫 | Blocked — see notes |
| ⏭️ | Skipped — reason noted |

---

## Blocker Log

> Record any blockers encountered during implementation and how they were resolved.

| Task # | Blocker | Resolution | Resolved |
|--------|---------|------------|----------|
| — | — | — | — |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-03 | 📌 Project Manager | Initial task breakdown |
