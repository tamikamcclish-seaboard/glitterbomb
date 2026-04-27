# Linker — Personal Link & File Organizer

> **Status:** Revised
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-03
> **Approved by:** —

---

## Overview

Linker is a web application for organizing links to files and web URLs in a hierarchical tree structure. It solves the problem of scattered bookmarks, file shortcuts, and reference links spread across browsers, file explorers, and note-taking apps by consolidating them into a single, searchable, draggable tree. Data is stored in a server-side database and accessed via a REST API, enabling cross-device sync through any modern browser. Users authenticate via Entra ID to protect their data and associate it with their account.

---

## Domain & Capability

| Level | Value |
|-------|-------|
| **Level 1 Domain** | Productivity Tools |
| **Level 2 Capability** | Personal Utilities |

> *Note:* This domain does not exist in the enterprise capability map. Linker is a personal productivity tool outside the enterprise domain taxonomy.

---

## Users & Personas

### P1 — Knowledge Worker (Primary)

- **Who:** A single user who works across multiple tools, browsers, and file locations daily.
- **Goal:** Quickly save, organize, and retrieve links to files and web resources without context-switching.
- **Frustration:** Bookmarks are buried in browsers, file shortcuts are scattered across desktops, and there is no unified place to organize reference material by project or topic.
- **Tech comfort:** Comfortable with drag-and-drop, file explorer, and browser tabs. Not a developer.

---

## User Journeys

### UJ1 — Adding a Link via Drag-and-Drop (File from Explorer)

1. User has Linker open in a browser and Windows File Explorer open side by side.
2. User drags a file (e.g., `Q1-Summary.xlsx`) from Explorer onto a group node in the Linker tree.
3. Linker detects the drop, reads the file name (browsers cannot access the full local path for security reasons), and creates a new link entry under that group.
4. The link name is auto-generated from the file name (e.g., `Q1-Summary.xlsx`).
5. The link type is set to **File Reference** and the stored value is the file name only.
6. The new link appears in the tree under the target group, selected and visible.

### UJ2 — Adding a Link via Drag-and-Drop (Web URL from Browser)

1. User has Linker open and a web browser open side by side.
2. User drags a URL from the browser address bar (or a hyperlink from a web page) onto a group node in the Linker tree.
3. Linker detects the drop, extracts the URL, and creates a new link entry under that group.
4. The link name is auto-generated from the URL (e.g., page title if available, otherwise the domain + path).
5. The link type is set to **Web Link** and the stored value is the URL.
6. The new link appears in the tree under the target group, selected and visible.

### UJ3 — Adding a OneDrive Link Manually

1. User wants to save a link to a OneDrive file.
2. User opens the OneDrive web interface, copies the sharing URL for the file.
3. In Linker, user right-clicks a group and selects "New Link" (or uses a toolbar button).
4. User pastes the OneDrive sharing URL into the URL field and gives it a name.
5. The link type is set to **Web Link** and the stored value is the OneDrive sharing URL.
6. The new link appears in the tree under the target group.

### UJ4 — Creating a Group/Folder Manually

1. User right-clicks on the tree (on the root or on an existing group).
2. A context menu appears with "New Group" option.
3. User selects "New Group" — an inline text field appears for the group name.
4. User types a name (e.g., `Project Alpha`) and presses Enter.
5. The new group appears in the tree at the target location, ready to receive links or sub-groups.

### UJ5 — Viewing and Editing Link Details

1. User clicks on a link in the tree.
2. A detail panel/popup opens showing:
   - **Name** — editable text field, pre-filled with the auto-generated or user-edited name.
   - **URL / Path** — displayed as a clickable link (read-only display, not editable inline for safety).
   - **Tags** — editable text field for comma-separated free-text tags.
   - **Notes** — editable multi-line text field for free-form notes.
   - **"Go to link"** button.
3. User edits the name to `Q1 Financial Summary`, adds tags `finance, quarterly`, and types a note.
4. Changes are saved automatically via API call (or on close of the panel).
5. User clicks "Go to link" — web URLs open in a new browser tab. File references display the file name but cannot be opened from the browser.

### UJ6 — Searching and Filtering the Tree

1. User types `finance` into the search bar at the top of the app.
2. The tree is filtered in real time to show only nodes (links and their ancestor groups) where the name, URL/path, tags, or notes contain the search text.
3. Matched text is highlighted or the tree is visually narrowed to matching results.
4. User clears the search bar — the full tree is restored.

### UJ7 — Reordering via Drag-and-Drop

1. User drags a link from one group to another group in the tree.
2. The link is moved to the target group and inserted at the drop position.
3. User drags a group node to reorder it among sibling groups.
4. The group (with all its children) moves to the new position.
5. User drags a link within the same group to reorder it among siblings.
6. The link moves to the new position within that group.

### UJ8 — Export to JSON

1. User selects File → Export (or a toolbar button).
2. A file-save dialog opens, defaulting to the file name `linker-export.json`.
3. User chooses a save location and confirms.
4. The entire tree (groups, links, metadata) is written to a JSON file.

### UJ9 — Import from JSON

1. User selects File → Import (or a toolbar button).
2. A file-open dialog opens, filtered to `.json` files.
3. User selects a previously exported Linker JSON file.
4. Linker validates the file structure.
5. The user is prompted: **Replace** the current tree or **Merge** into it.
6. The imported data is loaded into the tree accordingly.

---

## Functional Requirements

### Tree Structure

| ID | Requirement |
|----|-------------|
| **F1** | The app SHALL display a hierarchical tree in the left panel with at least 4 nesting levels: Group → Sub-group → Link → Sub-link. |
| **F2** | Each tree node SHALL be either a **Group** (container) or a **Link** (leaf with a URL/path). |
| **F3** | Groups SHALL be collapsible and expandable. |
| **F4** | The tree SHALL persist across sessions by reading/writing data via the backend REST API. |

### Drag-and-Drop Ingest

| ID | Requirement |
|----|-------------|
| **F5** | The app SHALL accept drag-and-drop of files from the OS and create a Link node using the file name as the link name. The stored path will be the file name only (full local paths are not accessible in web browsers). |
| **F6** | The app SHALL accept drag-and-drop of web URLs (from browser address bars or hyperlinks) and create a Link node with the URL stored. |
| **F8** | On drop, the app SHALL auto-generate a link name from the file name (for files) or from the page title or URL (for web links). |
| **F9** | The new link SHALL be inserted as a child of the tree node the item was dropped onto. If dropped on the root, it SHALL be added at the top level. |

### Link Detail Panel

| ID | Requirement |
|----|-------------|
| **F10** | Clicking a link in the tree SHALL open a detail panel/popup (not navigate away). |
| **F11** | The detail panel SHALL display an editable **Name** field. |
| **F12** | The detail panel SHALL display the link URL/path as a clickable, visible value. |
| **F13** | The detail panel SHALL display an editable **Tags** field accepting free-text, comma-separated values. |
| **F14** | The detail panel SHALL display an editable **Notes** field (multi-line text). |
| **F15** | The detail panel SHALL have a **"Go to link"** button that opens web URLs in a new browser tab. Local file paths are displayed but cannot be opened from the browser. |
| **F16** | Edits to Name, Tags, and Notes SHALL be persisted to the server via the REST API. |

### Search

| ID | Requirement |
|----|-------------|
| **F17** | The app SHALL provide a search bar that filters the tree in real time as the user types. |
| **F18** | Search SHALL match against link Name, URL/path, Tags, and Notes fields. |
| **F19** | When a search is active, the tree SHALL show only matching links and their ancestor groups (to preserve hierarchy context). |
| **F20** | Clearing the search bar SHALL restore the full tree. |

### Manual Group Management

| ID | Requirement |
|----|-------------|
| **F21** | The user SHALL be able to create a new group via right-click context menu on the tree. |
| **F22** | The user SHALL be able to rename a group via the context menu or inline editing. |
| **F23** | The user SHALL be able to delete a group (with confirmation if it contains children). |
| **F24** | The user SHALL be able to delete a link (with confirmation). |

### Drag-and-Drop Reordering

| ID | Requirement |
|----|-------------|
| **F25** | The user SHALL be able to drag a link from one group to another group. |
| **F26** | The user SHALL be able to reorder links within a group by dragging. |
| **F27** | The user SHALL be able to reorder groups among sibling groups by dragging. |
| **F28** | The user SHALL be able to move a group (with all children) into another group by dragging. |

### Import / Export

| ID | Requirement |
|----|-------------|
| **F29** | The app SHALL export the entire tree (structure, links, metadata) to a JSON file via a file-save dialog. |
| **F30** | The app SHALL import a Linker JSON file via a file-open dialog and offer **Replace** or **Merge** options. |
| **F31** | Import SHALL validate the JSON structure and display an error message if the file is invalid. |

### Data Persistence

| ID | Requirement |
|----|-------------|
| **F32** | The app SHALL store all data in a server-side database accessible via a REST API. Data is persisted per-user account. |
| **F33** | The app SHALL auto-save changes to the server via API calls after every edit (debounced). |
| **F34** | On first login, the app SHALL detect a new user and create seed data in the database. |

---

## Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| **NF1** | **Startup time:** The app SHALL be ready for interaction within 3 seconds on a standard workstation. |
| **NF2** | **Search responsiveness:** Tree filtering SHALL complete within 200 ms for a tree of up to 5,000 nodes. |
| **NF3** | **Data file size:** The app SHALL handle data files up to 50 MB without degradation. |
| **NF4** | **Platform:** Modern web browsers (Chrome, Edge, Firefox). Desktop-first responsive design. |
| **NF5** | **Authentication:** Authentication via Entra ID. Single sign-on. Required to protect the API and associate data with the user. |
| **NF6** | **Network dependency:** Requires network connectivity to reach the backend API. No offline mode in v1. |
| **NF7** | **Accessibility:** The app SHALL be keyboard-navigable (Tab, Enter, Arrow keys for tree traversal). |
| **NF8** | **Auto-save reliability:** No data loss on normal browser close or session end. |

---

## Seed Data

On first login (when no data exists for the user), the app SHALL create seed data in the database pre-populated with the following sample structure to demonstrate the application's capabilities:

```
📁 Work
  📁 Current Projects
    🔗 Project Plan (link: https://myorg.sharepoint.com/:w:/r/sites/projects/project-plan.docx)
        Tags: project, planning
        Notes: Main project plan document
    🔗 Sprint Board (link: https://dev.azure.com/org/project/_boards)
        Tags: agile, tracking
  📁 Reference
    🔗 Company Wiki (link: https://wiki.example.com)
        Tags: documentation
📁 Personal
  📁 Learning
    🔗 TypeScript Handbook (link: https://www.typescriptlang.org/docs/handbook/)
        Tags: typescript, learning
        Notes: Good reference for generics and utility types
    🔗 React Docs (link: https://react.dev)
        Tags: react, learning
  🔗 Personal Budget (link: https://myorg-my.sharepoint.com/:x:/r/personal/budget.xlsx)
      Tags: finance, personal
📁 Quick Links
  🔗 Google (link: https://www.google.com)
  🔗 ChatGPT (link: https://chat.openai.com)
```

This seed data demonstrates:
- Nested groups (2 levels deep)
- Web links and SharePoint/OneDrive sharing URLs
- Use of tags and notes
- A mix of populated and empty optional fields

---

## Out of Scope

The following are explicitly excluded from v1:

| Item | Rationale |
|------|-----------|
| Browser extension | Complexity; drag-and-drop from browser is sufficient for v1 |
| Sharing / collaboration | Single-user tool; no multi-user requirements |
| Link health checking | Would require network requests and background processing |
| Browser bookmark import/export | Deferred to a potential v2; different format per browser |
| Icons and color coding | Visual customization deferred to v2 to reduce v1 scope |
| Mobile app | Desktop-first responsive web design for v1; native mobile deferred |
| Undo/redo | Nice-to-have for v2 |
| Multi-language / i18n | English only for v1 |
| Offline mode | Deferred to v2; v1 requires network connectivity |
| Opening local files from the browser | Browsers cannot open local file paths for security reasons |
| OneDrive path auto-detection | Browsers cannot detect OneDrive sync folders; users can paste sharing URLs manually |

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| SC1 | User can drag a local file into the app and a link is created within 1 second | Manual test: drag `.xlsx` file from Explorer → link appears in tree |
| SC2 | User can drag a web URL into the app and a link is created within 1 second | Manual test: drag URL from Chrome address bar → link appears in tree |
| SC3 | File drops capture file name only (not local path) | Drag a file from Explorer → inspect stored link value → file name only |
| SC4 | Link detail panel opens on click and all fields are editable and persist | Edit name, tags, notes → close panel → reopen → verify values |
| SC5 | "Go to link" opens web URLs in a new tab; file references display name but are not openable | Click "Go to link" for a URL → new tab opens; for a file reference → name displayed, no navigation |
| SC6 | Search filters the tree by name, URL, tags, and notes | Type a tag value → only matching links (and ancestor groups) are visible |
| SC7 | Drag-and-drop reordering works for links and groups | Move a link between groups; reorder within a group; move a group into another |
| SC8 | Export produces a valid JSON file; Import restores the tree | Export → delete all data → Import → tree matches original |
| SC9 | Data persists across sessions via server-side database | Add links → log out → log back in → all links present |
| SC10 | App starts in under 3 seconds with seed data | Time from launch to interactive tree display |

---

## Open Questions

| # | Question | Impact |
|---|----------|--------|
| ~~OQ1~~ | ~~What is the exact mechanism for resolving a OneDrive local path to a sharing URL?~~ **Resolved:** Not applicable — OneDrive path detection removed for web version. | — |
| ~~OQ2~~ | ~~Should the configurable data file path (F32) be set via a settings UI, or is a config file / first-run wizard sufficient?~~ **Resolved:** Not applicable — no local data file path to configure. | — |
| **OQ3** | For the Merge import option (F30), how should conflicts be handled (e.g., a group with the same name already exists)? | Needs a conflict resolution strategy — append, skip, or prompt. |
| ~~OQ4~~ | ~~Should the app auto-detect when the data file has been updated externally (by OneDrive sync from another device) and reload?~~ **Resolved:** Not applicable — no local file to watch. Data is always current from the server. | — |
| **OQ5** | Should link types still distinguish Local File vs OneDrive vs Web? In a browser, the user can't open local files. Consider simplifying to just "Web Link" and "File Reference" (name-only, not openable). | Affects link type model, UI display, and "Go to link" button behavior. |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-03 | 🔍 Business Analyst | Initial draft |
| 2026-04-03 | 🔍 Business Analyst | **Revised:** Pivoted from Electron desktop app to web application with backend API + database. Key changes: F5 (file name only, no full path), F7 removed (OneDrive path detection not possible in browser), F15 (web URLs only openable), F32/F33/F34 (server-side database + API instead of JSON file on OneDrive), NF4 (web browsers), NF5 (Entra ID auth), NF6 (requires network), NF9 removed (single instance N/A). Resolved OQ1/OQ2/OQ4. Added OQ5 (link type simplification). Added offline mode, local file opening, and OneDrive auto-detection to Out of Scope. Updated seed data to use web URLs only. |
