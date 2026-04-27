# PROTOTYPE.md — TimeLines-Estimates

> **Version:** 1.0
> **Status:** Draft
> **Author:** 🎨 Designer
> **Date:** 2026-04-03

---

## Screen Inventory

TimeLines-Estimates is a **single-page application** with no routing. All UI is visible on one page, organized into the following panels and regions:

| Region | Description |
|--------|-------------|
| **Header Bar** | Fixed top bar with app title "TimeLines-Estimates", subtitle tagline, and Seaboard branding. |
| **Form Panel (left)** | Scrollable column containing 9 collapsible sections. Each section is a card with a chevron toggle header. |
| **Estimate Panel (right)** | Sticky sidebar showing the live itemized estimate, totals, date range, and action buttons. |
| **Toast Notification** | Temporary bottom-right popup confirming clipboard copy or markdown export. Auto-dismisses after 3 seconds. |
| **Confirmation Dialog** | Modal overlay triggered by the Reset button. "Are you sure? This will clear all fields." with Cancel/Confirm actions. |

### Form Sections (9 collapsible cards)

| # | Section | Fields |
|---|---------|--------|
| 1 | **Project Identity** | Project Name (text), Description (textarea), Date (date picker) |
| 2 | **Scope** | Screens/views (select), API endpoints (select), Overall complexity (select) |
| 3 | **Architecture** | Frontend (select), Backend (select), Database (select), Auth (select), Authorization (select) |
| 4 | **Integration** | Third-party APIs (select), Data sources (select), Real-time requirements (select) |
| 5 | **Quality** | Testing depth (select), Security audit (select), Accessibility compliance (select) |
| 6 | **Workflow Phases** | 7 toggle switches — one per spec-driven phase, Implement is locked ON |
| 7 | **Deployment** | CI/CD (select), IaC (select), Environments (select) |
| 8 | **Documentation** | Documentation level (select) |
| 9 | **Assumptions** | Hours per day (number), AI acceleration factor (slider), Rework buffer % (number) |

### Estimate Panel Regions

| Region | Description |
|--------|-------------|
| **Panel Header** | "Estimate Summary" title with project name |
| **Itemized Breakdown** | Grouped by category (Workflow, Frontend, Backend, etc.). Each line shows sub-item name and hours. Categories with 0 hours are hidden. |
| **Totals Block** | Subtotal → Rework buffer → **Grand Total** (bold, accented) → Calendar Days → Date Range |
| **Action Buttons** | Copy to Clipboard, Export as Markdown, Load Example, Reset |

---

## Component Hierarchy

```
App
├── Header
│   ├── Logo / Title ("TimeLines-Estimates")
│   └── Subtitle tagline
├── MainLayout (flex row on desktop, column on mobile)
│   ├── FormPanel (scrollable)
│   │   ├── Section × 9
│   │   │   ├── SectionHeader (chevron icon + title + expand/collapse toggle)
│   │   │   └── SectionBody (collapsible content)
│   │   │       ├── FormGroup × N (label + tooltip icon + input control)
│   │   │       └── [WorkflowPhaseToggle × 7 — only in Workflow section]
│   │   └── (bottom padding for scroll clearance)
│   └── EstimatePanel (sticky on desktop)
│       ├── PanelHeader (project name + date)
│       ├── CategoryGroup × 10
│       │   ├── CategoryHeader (name + subtotal hours)
│       │   └── LineItem × N (sub-item + hours)
│       ├── TotalsBlock
│       │   ├── Subtotal
│       │   ├── ReworkBuffer (% + hours)
│       │   ├── GrandTotal (bold)
│       │   ├── CalendarDays
│       │   └── DateRange (start → end)
│       └── ActionButtons
│           ├── CopyToClipboard
│           ├── ExportMarkdown
│           ├── LoadExample
│           └── Reset
├── Toast (position: fixed, bottom-right)
└── ConfirmDialog (modal overlay)
```

---

## User Flows

### UJ-1 — Estimate a New Project

1. User opens the app → Header and form visible, all 9 sections collapsed except **Project Identity** (open by default).
2. User types a **Project Name** → estimate panel header updates with the project name.
3. User expands **Scope** → selects screens, endpoints, and complexity → estimate panel immediately shows Workflow hours (affected by complexity).
4. User expands **Architecture** → selects frontend, backend, database, auth → corresponding categories appear in the estimate panel with calculated hours.
5. User expands **Integration** → selects API count, data sources, real-time → Integration line items appear.
6. User expands **Quality** → selects testing, security, accessibility → Testing and Security line items appear.
7. User reviews **Workflow Phases** → toggles are pre-set to ON. User can toggle OFF phases that aren't needed → corresponding workflow line items disappear.
8. User expands **Deployment** → selects CI/CD, IaC, environments → Deployment line items appear.
9. User expands **Documentation** → selects level → Documentation line item appears.
10. User reviews the **Estimate Panel** → sees itemized breakdown, subtotal, rework buffer, grand total, calendar days, and date range.
11. User clicks **Copy to Clipboard** or **Export as Markdown** → toast confirms success.

### UJ-2 — Adjust Assumptions

1. User expands **Assumptions** section (collapsed by default).
2. User adjusts **Hours per day** (default 6) → calendar days recalculate immediately.
3. User drags the **AI acceleration factor** slider (default 0.6) → all AI-accelerated line items recalculate. Display text updates: "AI reduces applicable effort by {percent}%".
4. User adjusts **Rework buffer** (default 10%) → rework buffer line and grand total recalculate.
5. Changes are reflected instantly in the estimate panel with no lag.
6. Adjusted values are included in any subsequent export.

### UJ-3 — Share an Estimate

1. User completes UJ-1 (all desired sections filled).
2. User clicks **Export as Markdown** → browser downloads a `.md` file containing:
   - Project name and date
   - All form answers as a structured list
   - Itemized hour breakdown table
   - Subtotal, rework buffer, grand total
   - Calendar days and date range
   - Assumptions used
   - Disclaimer: "This estimate was generated by TimeLines-Estimates and should be reviewed by the project team."
3. Alternatively, user clicks **Copy to Clipboard** → same content copied as plain text → toast: "Estimate copied to clipboard!"
4. User pastes into Azure DevOps wiki, email, or intake form.

---

## Interaction Patterns

### Collapsible Sections

- Each section header is a clickable bar with a **chevron icon** (▶ collapsed, ▼ expanded).
- Click toggles the section body visibility with a smooth height transition (200ms ease).
- **Project Identity** starts expanded by default; all others start collapsed.
- Multiple sections can be open simultaneously.
- Keyboard: `Enter` or `Space` on a focused section header toggles it.

### Live Estimate Updates

- Every `input`, `change`, and `click` event on form controls triggers a full recalculation.
- The estimate panel updates within **<100ms** — no debounce needed since the algorithm is pure arithmetic.
- Categories with 0 hours are hidden entirely (not shown as "0 hours").
- Numbers animate briefly on change (subtle fade-in) to draw attention to the update.

### Tooltips

- Each form field label includes a **ⓘ** icon.
- Hovering (or focusing via keyboard) shows a tooltip with a plain-English explanation of the question.
- Tooltips are implemented as `title` attributes for simplicity in the prototype; the production React app will use accessible tooltip components.

### Toast Notifications

- Triggered by: Copy to Clipboard, Export as Markdown.
- Appears as a small card in the bottom-right corner.
- Auto-dismisses after **3 seconds**.
- Text: "Estimate copied to clipboard!" or "Estimate exported as Markdown!"

### Confirmation Dialog

- Triggered only by the **Reset** button.
- Modal overlay with semi-transparent backdrop.
- Content: "Are you sure? This will clear all fields and reset the estimate to zero."
- Buttons: **Cancel** (secondary) and **Reset** (destructive, red).
- Keyboard: `Escape` dismisses, focus is trapped within the modal.

### Load Example

- Pre-fills the form with a realistic medium-complexity project:
  - React SPA + Design System, .NET API, SQL Server, Entra ID, standard testing, basic CI/CD
- Produces approximately **80–120 total hours** as a sanity-check reference.
- All sections expand to show the pre-filled values.
- Estimate panel updates immediately.

---

## Responsive Breakpoints & Layout Shifts

| Breakpoint | Layout | Estimate Panel Behavior |
|------------|--------|------------------------|
| **Desktop** (≥1200px) | Two-column: form 60% left, estimate 40% right | Sticky sidebar, full itemized breakdown visible. Scrolls independently. |
| **Tablet** (768px–1199px) | Two-column: form 55% left, estimate 45% right, narrower padding | Same as desktop but more compact. Font sizes slightly reduced. |
| **Mobile** (<768px) | Single column: form full width, estimate below | Estimate panel appears below the form. A **sticky summary bar** at the bottom of the viewport shows: grand total hours, calendar days. Tapping the bar expands the full estimate panel. |

### Mobile-Specific Behaviors

- Section headers use full-width touch targets (48px min height).
- Dropdowns use native mobile selectors.
- Slider (AI factor) has a larger touch target.
- Action buttons stack vertically at full width.
- No horizontal scrolling at 375px viewport.

---

## Accessibility Notes

| Requirement | Implementation |
|-------------|----------------|
| **Keyboard Navigation** | All interactive elements (section toggles, form fields, buttons) are reachable via `Tab`. Section toggles respond to `Enter`/`Space`. |
| **Screen Reader Support** | Section headers use `<button>` with `aria-expanded`. Form fields have associated `<label>` elements. The estimate panel uses `aria-live="polite"` for real-time updates. |
| **Focus Management** | When a section expands, focus remains on the header (not auto-moved). Confirmation dialog traps focus. Toast does not steal focus. |
| **Color Contrast** | Primary blue #02519B on white = 7.2:1 (exceeds AA). Accent orange #F0682E on white = 3.4:1 (used only for decorative accents and large text, not body text). All body text uses dark gray #333 on white = 12.6:1. |
| **Motion** | Collapse/expand animations are subtle (200ms). Users with `prefers-reduced-motion` get instant show/hide. |
| **Form Validation** | Required field (Project Name) shows inline error with `aria-describedby` link. Error messages are announced by screen readers. |
| **Touch Targets** | All interactive elements meet 44×44px minimum touch target size on mobile. |
