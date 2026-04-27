# Linker — Rapid Wireframe Prototype

> **Status:** Draft
> **Author:** 🎨 Designer
> **Date:** 2026-04-03
> **Source:** `deliverables/linker/SPEC.md`

---

## 1. Screen Inventory

| # | Screen | Type | Purpose | User Journeys |
|---|--------|------|---------|---------------|
| S1 | Main View (App Shell) | Layout | Split-panel view — tree left, detail right, toolbar top | UJ1–UJ9 (all) |
| S2 | Link Detail Panel | Panel (right) | View/edit link metadata (name, URL, tags, notes) | UJ5 |
| S3 | Context Menu | Overlay | Right-click actions on tree nodes (New Group, Rename, Delete) | UJ4, UJ7 |
| S4 | Import Dialog | Modal | File selection + Replace/Merge choice + validation errors | UJ9 |
| S5 | Delete Confirmation | Modal | Confirm destructive action with children-count warning | UJ4 (delete group) |
| S6 | Empty State (Detail) | Panel (right) | Shown when no link is selected | — |
| S7 | Search Active State | Inline | Filtered tree with match count and clear button | UJ6 |
| S8 | Toast Notification | Overlay | Auto-save confirmation, export success, import result | UJ8, UJ9 |

---

## 2. User Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        APP LAUNCH                                │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │   S1  MAIN VIEW        │
              │  (tree + empty detail)  │
              └────┬───────┬──────┬────┘
                   │       │      │
        ┌──────────┘       │      └──────────────┐
        ▼                  ▼                      ▼
  ╔═══════════╗    ╔══════════════╗      ╔═══════════════╗
  ║ Click Link ║    ║ Right-Click  ║      ║  Toolbar Btn  ║
  ╚═════╤═════╝    ╚══════╤═══════╝      ╚═══════╤═══════╝
        │                  │                      │
        ▼                  ▼               ┌──────┴──────┐
  ┌───────────┐    ┌──────────────┐        ▼             ▼
  │ S2 Detail │    │ S3 Context   │   ┌─────────┐  ┌──────────┐
  │   Panel   │    │    Menu      │   │ S4      │  │ Export   │
  │ (edit)    │    └──┬───┬───┬───┘   │ Import  │  │ (file    │
  └───────────┘       │   │   │       │ Dialog  │  │  save)   │
                      ▼   ▼   ▼       └─────────┘  └──────────┘
                 New  Rename Delete
                Group        │
                  │          ▼
                  │   ┌──────────────┐
                  │   │ S5 Delete    │
                  │   │ Confirmation │
                  │   └──────────────┘
                  ▼
            Inline Edit
            (group name)
```

### Search Flow (Parallel Path)

```
  S1 Main View
      │
      ▼
  ┌────────────────┐         ┌────────────────────┐
  │ Type in search │────────▶│ S7 Filtered Tree   │
  │ bar            │         │ + match count       │
  └────────────────┘         └────────┬───────────┘
                                      │
                              Clear / Backspace
                                      │
                                      ▼
                              S1 Full Tree Restored
```

---

## 3. Wireframes

### S1 — Main View (App Shell) — Desktop (1920×1080)

```
┌──────────────────────────────────────────────────────────────────────┐
│ ████████████████████  GRADIENT HEADER BAR  ██████████████████████████│
│  🔗 Linker                                    [Import] [Export]      │
├─────────────────────────┬────────────────────────────────────────────┤
│  🔍 Search links...  ✕  │                                            │
│  3 results              │     ┌──────────────────────────────────┐   │
├─────────────────────────┤     │                                  │   │
│                         │     │   (empty state illustration)     │   │
│  ▶ 📁 Work              │     │                                  │   │
│    ▼ 📁 Current Projects │     │   Select a link from the tree   │   │
│       🔗 Project Plan   │     │   to view its details            │   │
│       🌐 Sprint Board   │     │                                  │   │
│    ▶ 📁 Reference        │     └──────────────────────────────────┘   │
│  ▶ 📁 Personal           │                                            │
│    ▼ 📁 Learning         │                                            │
│       🌐 TypeScript HB  │                                            │
│       🌐 React Docs     │                                            │
│    ☁️ Personal Budget    │                                            │
│  ▶ 📁 Quick Links        │                                            │
│    🌐 Google            │                                            │
│    🌐 ChatGPT           │                                            │
│                         │                                            │
│  ── drag a file or URL ─│                                            │
│  ── here to add a link ─│                                            │
│         ~300px          │               ~remaining width              │
└─────────────────────────┴────────────────────────────────────────────┘
```

#### Tree Node Icon Legend

| Icon | Link Type |
|------|-----------|
| 📁 | Group/Folder |
| 🔗 | Local file link |
| 🌐 | Web URL link |
| ☁️ | OneDrive file link |

### S1 — Main View — Compact (1366×768)

```
┌───────────────────────────────────────────────────────┐
│ ████  GRADIENT HEADER  ███████████████████████████████ │
│  🔗 Linker                          [Import] [Export] │
├─────────────────────┬─────────────────────────────────┤
│  🔍 Search...    ✕  │                                  │
├─────────────────────┤  Select a link from the tree    │
│  ▶ 📁 Work          │  to view its details             │
│  ▶ 📁 Personal      │                                  │
│  ▶ 📁 Quick Links   │                                  │
│        ~260px       │          ~remaining              │
└─────────────────────┴─────────────────────────────────┘
```

---

### S2 — Link Detail Panel (right side, link selected)

```
┌──────────────────────────────────────────────────────────────────────┐
│ GRADIENT HEADER                                   [Import] [Export]  │
├─────────────────────────┬────────────────────────────────────────────┤
│  🔍 Search...           │                                            │
├─────────────────────────┤  ┌──────────────────────────────────────┐  │
│                         │  │  🌐  WEB LINK                        │  │
│  ▼ 📁 Work              │  │                                      │  │
│    ▼ 📁 Current Projects │  │  Name                                │  │
│     ▸ 🔗 Project Plan   │  │  ┌──────────────────────────────┐    │  │
│     ▸ 🌐 Sprint Board ◄─┤──│  │ Sprint Board             ✎ │    │  │
│    ▶ 📁 Reference        │  │  └──────────────────────────────┘    │  │
│  ▶ 📁 Personal           │  │                                      │  │
│  ▶ 📁 Quick Links        │  │  URL                                 │  │
│                         │  │  ┌──────────────────────────────┐    │  │
│                         │  │  │ https://dev.azure.com/...  🔗│    │  │
│                         │  │  └──────────────────────────────┘    │  │
│                         │  │                                      │  │
│                         │  │  Tags                                │  │
│                         │  │  ┌──────────────────────────────┐    │  │
│                         │  │  │ agile, tracking              │    │  │
│                         │  │  └──────────────────────────────┘    │  │
│                         │  │                                      │  │
│                         │  │  Notes                               │  │
│                         │  │  ┌──────────────────────────────┐    │  │
│                         │  │  │                              │    │  │
│                         │  │  │ (multi-line text area)       │    │  │
│                         │  │  │                              │    │  │
│                         │  │  └──────────────────────────────┘    │  │
│                         │  │                                      │  │
│                         │  │  [  ✔ Auto-saved  ]                  │  │
│                         │  │                                      │  │
│                         │  │  [ ████ Go to Link ████ ]            │  │
│                         │  └──────────────────────────────────────┘  │
└─────────────────────────┴────────────────────────────────────────────┘
```

---

### S3 — Context Menu (right-click on tree node)

```
              ┌───────────────────────┐
              │  ➕ New Group          │
              ├───────────────────────┤
              │  ✏️ Rename             │
              ├───────────────────────┤
              │  🗑️ Delete             │
              └───────────────────────┘
```

- Shadow: multi-layer elevated surface
- Appears at cursor position
- Closes on outside click or Escape

---

### S4 — Import Dialog (Modal)

```
         ┌──────────────────────────────────────────┐
         │                                          │
         │   📥  Import Links                       │
         │   ─────────────────────────────────      │
         │                                          │
         │   File                                   │
         │   ┌──────────────────────┐ [Browse...]   │
         │   │ linker-export.json   │               │
         │   └──────────────────────┘               │
         │                                          │
         │   Import Mode                            │
         │   ○ Replace — Overwrite current tree     │
         │   ● Merge   — Add to current tree        │
         │                                          │
         │   ┌──────────────────────────────────┐   │
         │   │ ⚠ 3 groups with duplicate names  │   │
         │   │ will be merged automatically.    │   │
         │   └──────────────────────────────────┘   │
         │                                          │
         │            [Cancel]  [████ Import ████]  │
         │                                          │
         └──────────────────────────────────────────┘
```

- Backdrop with blur
- Spring entrance animation
- Validation error area appears only on invalid file

---

### S5 — Delete Confirmation Dialog (Modal)

```
         ┌──────────────────────────────────────────┐
         │                                          │
         │   🗑️  Delete "Current Projects"?          │
         │   ─────────────────────────────────      │
         │                                          │
         │   This group contains 2 links and        │
         │   0 sub-groups. All contents will be     │
         │   permanently removed.                   │
         │                                          │
         │            [Cancel]  [████ Delete ████]  │
         │                                          │
         └──────────────────────────────────────────┘
```

- Delete button uses error red (`#F44336`) background
- Backdrop blur + spring animation

---

### S8 — Toast Notification

```
  ┌──────────────────────────────────────────────────────┐
  │  ✅  Export complete — linker-export.json saved       │  ✕
  └──────────────────────────────────────────────────────┘
      ▲ slides in from top-right, auto-dismisses 4s
```

---

## 4. Component Library

| # | Component | Reuse Count | Description |
|---|-----------|-------------|-------------|
| C1 | **TreeNode** | ~20+ instances | Expandable/collapsible node with icon, label, indent level. Supports group (folder) and link variants. |
| C2 | **SearchBar** | 1 | Text input with search icon, clear button, and match count badge. |
| C3 | **DetailPanel** | 1 | Right-side panel with form fields: Name, URL, Tags, Notes, and Go To Link button. |
| C4 | **PrimaryButton** | 4 | Blue bg, white text, orange hover. Used: Go to Link, Import, Export, Delete Confirm. |
| C5 | **SecondaryButton** | 3 | Outlined blue. Used: Cancel, Browse. |
| C6 | **Modal** | 2 | Backdrop blur, spring animation, header/body/footer sections. Used: Import, Delete Confirm. |
| C7 | **ContextMenu** | 1 | Positioned overlay with menu items. Shadow depth. Closes on outside click. |
| C8 | **TextField** | 3 | Labeled input field with edit state. Used: Name, Tags within Detail Panel. |
| C9 | **TextArea** | 1 | Multi-line labeled input. Used: Notes field. |
| C10 | **Toast** | 1 | Slide-in notification with icon, message, and dismiss. Auto-timeout. |
| C11 | **LinkTypeBadge** | per link | Color-coded pill indicating Local File / Web / OneDrive. |
| C12 | **GradientHeader** | 1 | App header with gradient bg, app title, toolbar buttons. |
| C13 | **EmptyState** | 1 | Centered illustration + message for when no link is selected. |
| C14 | **RadioGroup** | 1 | Replace/Merge selection in Import Dialog. |
| C15 | **DropIndicator** | per drag | Horizontal line showing where the dragged item will land. |

---

## 5. Interaction Notes

| # | Interaction | Behavior |
|---|-------------|----------|
| I1 | **Click tree link** | Selects link, opens S2 Detail Panel on right. Previous selection deselected. |
| I2 | **Click tree group chevron** | Toggles expand/collapse with 200ms rotate animation. |
| I3 | **Right-click tree node** | Opens S3 Context Menu at cursor. Any other click dismisses it. |
| I4 | **Type in search bar** | Filters tree in real-time (<200ms). Shows match count. Non-matching nodes hidden, ancestor groups preserved. |
| I5 | **Clear search** | Click ✕ or delete all text → full tree restored instantly. |
| I6 | **Edit detail fields** | On blur or after 500ms debounce → auto-save. Toast "Auto-saved" appears. |
| I7 | **Click "Go to link"** | Opens URL in default browser / file in default app. Button has hover/active states. |
| I8 | **Click Import** | Opens S4 Import Dialog modal with backdrop blur + spring animation. |
| I9 | **Click Export** | Triggers file save. Toast confirms success. |
| I10 | **Import → Replace** | Confirms replacement, clears tree, loads imported data. |
| I11 | **Import → Merge** | Merges imported data into existing tree. Duplicate groups merged. |
| I12 | **Context Menu → New Group** | Adds inline text input under target node. Enter confirms, Escape cancels. |
| I13 | **Context Menu → Rename** | Makes node label editable inline. Enter confirms, Escape cancels. |
| I14 | **Context Menu → Delete** | Opens S5 Delete Confirmation dialog. Cancel returns, Confirm removes node. |
| I15 | **Drag link/group** | Visual feedback: dragged node lifts with shadow, drop target highlights with blue border. |
| I16 | **Drop on group** | Item moves into group as last child. Tree updates, auto-save triggers. |
| I17 | **Drag file from OS** | Drop zone highlights on tree panel. Creates new link under drop target group. |

---

## 6. Accessibility Considerations

| Area | Requirement | Implementation |
|------|-------------|----------------|
| **Keyboard Navigation** | Tree traversible with Arrow keys, Enter to select, Space to expand/collapse | `role="tree"`, `role="treeitem"`, `aria-expanded` |
| **Focus Management** | Tab order: Search → Tree → Detail Panel → Toolbar | Logical `tabindex` ordering |
| **Screen Reader** | Tree items announce type, name, and expanded state | `aria-label`, `aria-level`, `aria-selected` |
| **Color Contrast** | All text passes WCAG 2.1 AA (4.5:1 normal, 3:1 large) | Primary Blue on white = 7.2:1 ✅, Body on white = 10.1:1 ✅ |
| **Link Type Indication** | Not by color alone — icon + text badge + color | Triple redundancy: icon shape + badge label + color |
| **Modal Focus Trap** | Tab cycles within modal when open | `inert` on background, focus returns to trigger on close |
| **Context Menu** | Keyboard: Shift+F10 or dedicated key opens menu | `role="menu"`, `role="menuitem"`, arrow key navigation |
| **Search** | Live region announces match count | `aria-live="polite"` on match count |
| **Delete Confirmation** | Focus moves to Cancel button on open | Prevents accidental destructive action via keyboard |
| **Custom Scrollbar** | Does not interfere with keyboard scrolling | CSS-only styling, native scroll behavior preserved |
| **Drag and Drop** | Keyboard alternative needed for reorder | Arrow keys + modifier (Ctrl+↑/↓) for keyboard reorder |
| **Touch Targets** | Minimum 44×44px for all interactive elements | Tree nodes, buttons, and menu items sized accordingly |

---

## 7. Open Design Questions

| # | Question | Options | Recommendation |
|---|----------|---------|----------------|
| DQ1 | Should the tree panel be resizable? | A) Fixed 300px, B) Draggable divider | **B** — power users with deep trees will want more width |
| DQ2 | Where should the "New Group" action live beyond context menu? | A) Toolbar button, B) Bottom of tree panel, C) Context menu only | **A** — discoverable for new users |
| DQ3 | Should tags be displayed as chips or comma-separated text? | A) Free text, B) Chip/pill components | **B** for display, **A** for input — type comma-separated, render as pills |
| DQ4 | Should deleted items go to a trash/undo or be immediate? | A) Permanent delete with confirm, B) Soft delete with undo | **A** for v1 (per SPEC out-of-scope), note undo for v2 |
| DQ5 | How should drag-from-OS visual feedback work? | A) Entire tree panel highlights, B) Individual group node highlights on hover | **Both** — panel border on enter, specific group on hover |

---

## 8. Interactive Prototype

See `deliverables/linker/prototype/index.html` — a single self-contained HTML file with:
- All 5 screens navigable
- Seed data populated
- Collapsible tree with type icons
- Detail panel with editable fields
- Context menu simulation
- Import and Delete modals with animations
- Real-time search filtering
- Toast notifications
- Gradient header with Seaboard design system tokens
- Custom scrollbars, hover states, and spring animations

---

*End of prototype document.*
