# PLAN.md — TimeLines-Estimates

> **Version:** 1.0
> **Status:** Draft
> **Author:** ⚡ Developer (with 🧪 Tester and 🛡️ Auditor sections)
> **Date:** 2026-04-03
> **Based on:** SPEC.md v1.0 · PROTOTYPE.md v1.0 · PLATFORM.md v1.0

---

## Table of Contents

1. [⚡ Developer — Application Architecture](#1--developer--application-architecture)
2. [🧪 Tester — Testing Strategy](#2--tester--testing-strategy)
3. [🛡️ Auditor — Security Plan](#3-️-auditor--security-plan)
4. [Milestones & Sequencing](#4-milestones--sequencing)
5. [Dependencies & Constraints](#5-dependencies--constraints)

---

## 1. ⚡ Developer — Application Architecture

### 1.1 Project Scaffold

**Create command:**

```bash
npm create vite@latest timelines-estimates -- --template react-ts
cd timelines-estimates
npm install
```

**Dev dependencies to add:**

```bash
npm install -D vitest @vitest/coverage-v8 @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom axe-core @playwright/test
npm install -D eslint prettier eslint-config-prettier @typescript-eslint/eslint-plugin @typescript-eslint/parser
```

No additional runtime npm packages. All estimation logic is pure TypeScript. Lato font files are self-hosted in `public/fonts/` and loaded from the app origin — not npm and not a third-party CDN.

---

### 1.2 Folder Structure

```
source/timelines-estimates/
├── public/
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── sections/
│   │   │   ├── ProjectIdentitySection/
│   │   │   │   ├── ProjectIdentitySection.tsx
│   │   │   │   └── ProjectIdentitySection.module.css
│   │   │   ├── ScopeSection/
│   │   │   │   ├── ScopeSection.tsx
│   │   │   │   └── ScopeSection.module.css
│   │   │   ├── ArchitectureSection/
│   │   │   │   ├── ArchitectureSection.tsx
│   │   │   │   └── ArchitectureSection.module.css
│   │   │   ├── IntegrationSection/
│   │   │   │   ├── IntegrationSection.tsx
│   │   │   │   └── IntegrationSection.module.css
│   │   │   ├── QualitySection/
│   │   │   │   ├── QualitySection.tsx
│   │   │   │   └── QualitySection.module.css
│   │   │   ├── WorkflowSection/
│   │   │   │   ├── WorkflowSection.tsx
│   │   │   │   └── WorkflowSection.module.css
│   │   │   ├── DeploymentSection/
│   │   │   │   ├── DeploymentSection.tsx
│   │   │   │   └── DeploymentSection.module.css
│   │   │   ├── DocumentationSection/
│   │   │   │   ├── DocumentationSection.tsx
│   │   │   │   └── DocumentationSection.module.css
│   │   │   └── AssumptionsSection/
│   │   │       ├── AssumptionsSection.tsx
│   │   │       └── AssumptionsSection.module.css
│   │   ├── EstimatePanel/
│   │   │   ├── EstimatePanel.tsx
│   │   │   ├── EstimatePanel.module.css
│   │   │   ├── CategoryGroup.tsx
│   │   │   ├── CategoryGroup.module.css
│   │   │   ├── TotalsBlock.tsx
│   │   │   └── TotalsBlock.module.css
│   │   └── shared/
│   │       ├── CollapsibleSection/
│   │       │   ├── CollapsibleSection.tsx
│   │       │   └── CollapsibleSection.module.css
│   │       ├── FormGroup/
│   │       │   ├── FormGroup.tsx
│   │       │   └── FormGroup.module.css
│   │       ├── Tooltip/
│   │       │   ├── Tooltip.tsx
│   │       │   └── Tooltip.module.css
│   │       ├── Toast/
│   │       │   ├── Toast.tsx
│   │       │   └── Toast.module.css
│   │       ├── ConfirmDialog/
│   │       │   ├── ConfirmDialog.tsx
│   │       │   └── ConfirmDialog.module.css
│   │       ├── Header/
│   │       │   ├── Header.tsx
│   │       │   └── Header.module.css
│   │       └── MobileSummaryBar/
│   │           ├── MobileSummaryBar.tsx
│   │           └── MobileSummaryBar.module.css
│   ├── engine/
│   │   ├── types.ts          # All TypeScript types for FormState, EstimateResult
│   │   ├── baseHours.ts      # Base hours lookup table from FR-10A
│   │   ├── multipliers.ts    # Scope + complexity multipliers from FR-10B/C
│   │   └── calculator.ts     # Main calculateEstimate() function
│   ├── hooks/
│   │   ├── useEstimate.ts    # Derives EstimateResult from FormState
│   │   └── useLocalStorage.ts # Persists FormState to localStorage
│   ├── utils/
│   │   └── export.ts         # copyToClipboard() + exportMarkdown()
│   ├── data/
│   │   └── exampleProject.ts # EXAMPLE_PROJECT constant (Load Example seed)
│   ├── styles/
│   │   ├── tokens.css        # All CSS custom properties (design tokens)
│   │   └── global.css        # Reset, base typography, body defaults
│   ├── App.tsx
│   ├── App.module.css
│   └── main.tsx
├── index.html
├── vite.config.ts
├── tsconfig.json
├── tsconfig.node.json
├── package.json
├── .eslintrc.cjs
├── .prettierrc
└── staticwebapp.config.json
```

---

### 1.3 TypeScript Types

All types are defined in `src/engine/types.ts`. Zero React imports. These types are shared across the engine, hooks, and components.

```typescript
// src/engine/types.ts

export type ScreensScope = 'none' | 'small' | 'medium' | 'large' | 'enterprise';
export type EndpointsScope = 'none' | 'small' | 'medium' | 'large' | 'enterprise';
export type Complexity = 'simple' | 'moderate' | 'complex' | 'very_complex';
export type FrontendChoice = 'none' | 'static_html' | 'react_spa' | 'react_design_system';
export type BackendChoice = 'none' | 'dotnet' | 'nodejs' | 'both';
export type DatabaseChoice = 'none' | 'sql_server' | 'cosmos_db' | 'both';
export type AuthChoice = 'none' | 'entra_id' | 'onelogin' | 'custom';
export type AuthzChoice = 'none' | 'rbac_stub' | 'rbac_full' | 'abac';
export type ThirdPartyApis = 'zero' | 'one_two' | 'three_five' | 'six_plus';
export type DataSources = 'zero' | 'one_two' | 'three_five' | 'six_plus';
export type RealTime = 'none' | 'webhooks' | 'event_driven';
export type TestingDepth = 'unit_only' | 'unit_integration' | 'unit_integration_e2e' | 'full';
export type SecurityAudit = 'none' | 'owasp_web' | 'owasp_web_llm' | 'full_audit';
export type AccessibilityLevel = 'basic' | 'wcag_aa' | 'wcag_aaa';
export type CiCd = 'none' | 'basic' | 'full';
export type IaC = 'none' | 'bicep' | 'terraform' | 'other';
export type Environments = 'one' | 'two' | 'three' | 'four_plus';
export type DocLevel = 'minimal' | 'standard' | 'comprehensive' | 'full';

export interface WorkflowPhases {
  specify: boolean;
  prototype: boolean;
  classify: boolean;
  plan: boolean;
  tasks: boolean;
  implement: true;   // always true — locked
  release: boolean;
}

export interface FormState {
  // Project Identity
  projectName: string;
  projectDescription: string;
  projectDate: string;           // ISO date string

  // Scope
  screens: ScreensScope;
  endpoints: EndpointsScope;
  complexity: Complexity;

  // Architecture
  frontend: FrontendChoice;
  backend: BackendChoice;
  database: DatabaseChoice;
  auth: AuthChoice;
  authz: AuthzChoice;

  // Integration
  thirdPartyApis: ThirdPartyApis;
  dataSources: DataSources;
  realTime: RealTime;

  // Quality
  testingDepth: TestingDepth;
  securityAudit: SecurityAudit;
  accessibilityLevel: AccessibilityLevel;

  // Workflow Phases
  workflowPhases: WorkflowPhases;

  // Deployment
  ciCd: CiCd;
  iac: IaC;
  environments: Environments;

  // Documentation
  docLevel: DocLevel;

  // Assumptions
  hoursPerDay: number;           // default: 6
  aiAccelerationFactor: number;  // default: 0.6
  reworkBufferPct: number;       // default: 10
}

export interface LineItem {
  category: string;
  subItem: string;
  hours: number;
}

export interface CategoryBreakdown {
  category: string;
  items: LineItem[];
  subtotal: number;
}

export interface EstimateResult {
  breakdown: CategoryBreakdown[];
  subtotalHours: number;          // pre-rework-buffer
  reworkBufferHours: number;      // reworkBufferPct applied
  grandTotalHours: number;        // rounded to nearest whole hour
  calendarDays: number;           // ceil(grandTotalHours / hoursPerDay)
  startDate: string;              // ISO date — today
  endDate: string;                // ISO date — today + calendarDays
}

export interface Assumptions {
  hoursPerDay: number;
  aiAccelerationFactor: number;
  reworkBufferPct: number;
}
```

---

### 1.4 Estimation Engine

All files in `src/engine/` are pure TypeScript — **zero React imports, zero DOM dependencies**. This is enforced by AD-6 from PLATFORM.md.

#### `src/engine/baseHours.ts`

Defines the static lookup tables from FR-10A as typed records. Every entry specifies the base hours at Small/Simple scope and whether AI acceleration applies.

```typescript
export type AiBlend = 'yes' | 'no' | number; // number = blend factor (0.0–1.0)

export interface BaseHoursEntry {
  category: string;
  subItem: string;
  baseHours: number;                      // at Small/Simple
  aiBlend: AiBlend;
  perUnit?: boolean;                      // true for per-screen, per-endpoint, per-integration
}

// Entries match FR-10A exactly (see SPEC.md)
export const BASE_HOURS: BaseHoursEntry[] = [ ... ];
```

#### `src/engine/multipliers.ts`

Defines the scope and complexity multiplier tables from FR-10B and FR-10C.

```typescript
import type { ScreensScope, EndpointsScope, Complexity } from './types';

export const SCOPE_MULTIPLIERS: Record<ScreensScope | EndpointsScope, number> = {
  none: 0,
  small: 1.0,
  medium: 1.5,
  large: 2.2,
  enterprise: 3.0,
};

export const COMPLEXITY_MULTIPLIERS: Record<Complexity, number> = {
  simple: 1.0,
  moderate: 1.3,
  complex: 1.7,
  very_complex: 2.2,
};
```

#### `src/engine/calculator.ts`

The main calculation function. Signature:

```typescript
import type { FormState, EstimateResult, Assumptions } from './types';

export function calculateEstimate(
  formState: FormState,
  assumptions: Assumptions
): EstimateResult
```

**Algorithm (maps directly to FR-10):**

1. For each applicable category, select the correct base hours from `BASE_HOURS`.
2. Apply the scope multiplier (from `SCOPE_MULTIPLIERS` keyed by screens or endpoints, as appropriate per category).
3. Apply the complexity multiplier (`COMPLEXITY_MULTIPLIERS[formState.complexity]`).
4. Apply the AI acceleration formula per FR-10D:
   - `aiBlend === 'yes'`: `hours = baseHours × aiAccelerationFactor`
   - `aiBlend === 'no'`: `hours = baseHours × 1.0`
   - `aiBlend === number` (partial blend): `hours = baseHours × (blend × aiAccelerationFactor + (1 - blend) × 1.0)`
5. Accumulate categories with non-zero hours only.
6. Sum to `subtotalHours`.
7. `reworkBufferHours = subtotalHours × (reworkBufferPct / 100)`.
8. `grandTotalHours = Math.round(subtotalHours + reworkBufferHours)`.
9. `calendarDays = Math.ceil(grandTotalHours / hoursPerDay)`.
10. `endDate = startDate + calendarDays` (business-day calendar is out of scope — use calendar days).

**Workflow phase gating:** If a phase is toggled OFF in `formState.workflowPhases`, its line items are excluded from the calculation. The `implement` phase is always ON.

**Per-unit items:** For `perUnit: true` entries (e.g., per-screen frontend, per-endpoint backend, per-API integration), multiply the base hours by the appropriate count derived from the scope selection before applying other multipliers. Count mapping:
- `small`: 2 (midpoint of 1–3)
- `medium`: 6 (midpoint of 4–8)
- `large`: 12 (midpoint of 9–15)
- `enterprise`: 20 (representative value for 16+)

---

### 1.5 State Management

**Pattern:** Single `useReducer` at `App` level. The reducer owns the entire `FormState`. The `useEstimate` hook derives `EstimateResult` from the current `FormState` synchronously on every render — no async, no memoization needed (pure arithmetic is fast enough to meet NFR-6's 100ms target even without optimization).

```typescript
// Reducer action union
type FormAction =
  | { type: 'SET_FIELD'; field: keyof FormState; value: FormState[keyof FormState] }
  | { type: 'TOGGLE_PHASE'; phase: keyof WorkflowPhases }
  | { type: 'LOAD_EXAMPLE' }
  | { type: 'RESET' };
```

All section components receive `formState: FormState` and `dispatch: React.Dispatch<FormAction>` as props — no React Context needed. State flows down as props; events flow up via dispatch. This is the minimal, explicit pattern commensurate with a single-page form (AD-3).

#### `src/hooks/useEstimate.ts`

```typescript
import { useMemo } from 'react';
import { calculateEstimate } from '../engine/calculator';
import type { FormState, EstimateResult } from '../engine/types';

export function useEstimate(formState: FormState): EstimateResult {
  return useMemo(
    () =>
      calculateEstimate(formState, {
        hoursPerDay: formState.hoursPerDay,
        aiAccelerationFactor: formState.aiAccelerationFactor,
        reworkBufferPct: formState.reworkBufferPct,
      }),
    [formState]
  );
}
```

#### `src/hooks/useLocalStorage.ts`

Persists `FormState` to localStorage on every state change (no debounce needed — the writes are tiny). On mount, reads the saved state and returns it as the initial value for `useReducer`.

- **Key:** `timelines-estimates-form-state_v1`
- **Migration:** If the key doesn't exist or fails JSON parse, returns `DEFAULT_FORM_STATE`.
- **Write:** After every `dispatch`, persist the resulting state to localStorage.

```typescript
const STORAGE_KEY = 'timelines-estimates-form-state_v1';

export function loadSavedState(): FormState | null
export function saveState(state: FormState): void
```

---

### 1.6 Component Design

#### `CollapsibleSection`

The reusable wrapper for all 9 form sections. Handles expand/collapse with a 200ms CSS `max-height` transition, respecting `prefers-reduced-motion`.

```typescript
interface CollapsibleSectionProps {
  title: string;
  defaultOpen?: boolean;          // true for ProjectIdentity
  children: React.ReactNode;
}
```

- Renders a `<button>` header with `aria-expanded` attribute.
- The body is a `<div>` with `id` referenced by `aria-controls` on the button.
- Keyboard: `Enter` and `Space` toggle expand/collapse.
- Chevron icon rotates 90° when expanded (CSS transform, no JS needed).

#### `FormGroup`

Wraps a label, optional tooltip icon, and a form control. Used for every input inside section bodies.

```typescript
interface FormGroupProps {
  label: string;
  htmlFor: string;
  tooltip?: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}
```

- Renders `<label htmlFor={htmlFor}>` for semantic association.
- Tooltip via `Tooltip` component — `aria-describedby` links the tooltip text to the input.
- Error message rendered in a `<span role="alert">` with `aria-describedby` on the input.

#### Section Components (9 total)

Each section is a thin wrapper: `CollapsibleSection` → one or more `FormGroup` entries.

| Section | Key Fields |
|---------|-----------|
| `ProjectIdentitySection` | `projectName` (text, required), `projectDescription` (textarea), `projectDate` (date) |
| `ScopeSection` | `screens` (select), `endpoints` (select), `complexity` (select) |
| `ArchitectureSection` | `frontend`, `backend`, `database`, `auth`, `authz` (all selects) |
| `IntegrationSection` | `thirdPartyApis`, `dataSources`, `realTime` (selects) |
| `QualitySection` | `testingDepth`, `securityAudit`, `accessibilityLevel` (selects) |
| `WorkflowSection` | 7 toggle switches; Implement locked ON (disabled, always checked) |
| `DeploymentSection` | `ciCd`, `iac`, `environments` (selects) |
| `DocumentationSection` | `docLevel` (select) |
| `AssumptionsSection` | `hoursPerDay` (number input), `aiAccelerationFactor` (range slider), `reworkBufferPct` (number input) |

#### `EstimatePanel`

Subscribes to `EstimateResult` derived by `useEstimate`. Renders:

1. **Panel Header** — project name + date.
2. **`CategoryGroup` × N** — one per non-zero category. Each `CategoryGroup` shows the category name, a subtotal, and its `LineItem` list. Categories with `subtotal === 0` are not rendered.
3. **`TotalsBlock`** — Subtotal row → Rework Buffer row (% label + hours) → Grand Total row (bold, accented) → Calendar Days row → Date Range row.
4. **Action Buttons** — Copy to Clipboard, Export as Markdown, Load Example, Reset.

The estimate total element has `aria-live="polite"` and `aria-atomic="true"` so screen readers announce changes.

```typescript
interface EstimatePanelProps {
  estimate: EstimateResult;
  formState: FormState;
  onCopy: () => void;
  onExport: () => void;
  onLoadExample: () => void;
  onReset: () => void;
}
```

#### `Toast`

Displayed via `position: fixed` at bottom-right. Auto-dismissed after 3 seconds via `setTimeout`. Does not steal focus. Supports `type: 'success' | 'info' | 'error'` with matching Seaboard alert color tokens.

```typescript
interface ToastState {
  visible: boolean;
  message: string;
  type: 'success' | 'info' | 'error';
}
```

Managed as local state in `App.tsx`. A `showToast(message, type)` function passed down to action handlers.

#### `ConfirmDialog`

Modal overlay. Focus is trapped within the dialog using a simple `useEffect` that captures `Tab` and `Shift+Tab` keyboard events. Closed by `Escape` or `Cancel` button. `Reset` button dispatches `{ type: 'RESET' }`.

---

### 1.7 Export Utilities

`src/utils/export.ts` — pure functions, no React imports.

```typescript
export function copyToClipboard(text: string): Promise<void>
export function exportMarkdown(estimate: EstimateResult, formState: FormState): void
export function buildMarkdownContent(estimate: EstimateResult, formState: FormState): string
```

**`copyToClipboard`:** Uses `navigator.clipboard.writeText()`. Requires HTTPS (met by Azure SWA). Wraps in try/catch — on failure, falls back to the legacy `document.execCommand('copy')` via a temporary `<textarea>`. Returns a `Promise<void>` so the caller can show the toast on resolve or an error toast on reject.

**`exportMarkdown`:** Calls `buildMarkdownContent`, creates a `Blob` with `type: 'text/markdown'`, creates a temporary `<a>` element with a `download` attribute set to `{projectName}-estimate.md` (sanitized — replace non-alphanumeric with `-`), programmatically clicks it, then removes the element. No `innerHTML` is used at any point.

**`buildMarkdownContent`:** Builds the markdown string using plain string template literals. All user input values are treated as plain text — no HTML tags are injected. The output format matches FR-12.3:

```markdown
# Estimate: {projectName}

**Date:** {projectDate}

---

## Project Details

- **Description:** {projectDescription}
- **Complexity:** {complexity}
...

## Estimate Breakdown

| Category | Sub-Item | Hours |
|----------|----------|-------|
| Workflow: Specify | Requirements + SPEC.md | 4 |
...

## Totals

| | Hours |
|-|-------|
| Subtotal | {subtotalHours} |
| Rework Buffer ({reworkBufferPct}%) | {reworkBufferHours} |
| **Grand Total** | **{grandTotalHours}** |
| Calendar Days | {calendarDays} |

**Date Range:** {startDate} → {endDate}

## Assumptions

- Productive hours per day: {hoursPerDay}
- AI acceleration factor: {aiAccelerationFactor} (reduces applicable effort by {(1 - aiAccelerationFactor) * 100}%)
- Rework buffer: {reworkBufferPct}%

---

> *This estimate was generated by TimeLines-Estimates and should be reviewed by the project team.*
```

---

### 1.8 Load Example

`src/data/exampleProject.ts` exports a `EXAMPLE_PROJECT` constant of type `FormState` representing a realistic medium-complexity project:

| Field | Value |
|-------|-------|
| `projectName` | `"Example: Internal Web App"` |
| `projectDescription` | `"A React SPA with .NET API, SQL Server, Entra ID auth, and standard testing."` |
| `screens` | `medium` (4–8 screens) |
| `endpoints` | `medium` (6–15 endpoints) |
| `complexity` | `moderate` |
| `frontend` | `react_design_system` |
| `backend` | `dotnet` |
| `database` | `sql_server` |
| `auth` | `entra_id` |
| `authz` | `rbac_stub` |
| `testingDepth` | `unit_integration` |
| `ciCd` | `basic` |
| `docLevel` | `standard` |
| All other fields | defaults |
| Expected total | 80–120 hours |

When the user clicks **Load Example**, the reducer dispatches `{ type: 'LOAD_EXAMPLE' }`, which sets `formState` to `EXAMPLE_PROJECT`. All sections expand automatically.

---

### 1.9 Responsive Layout & CSS Grid

**`App.tsx` layout structure:**

```tsx
<div className={styles.app}>
  <Header />
  <main className={styles.mainLayout}>
    <div className={styles.formPanel}>
      {/* 9 sections */}
    </div>
    <aside className={styles.estimatePanel}>
      <EstimatePanel ... />
    </aside>
  </main>
  <Toast ... />
  <ConfirmDialog ... />
</div>
```

**CSS Grid breakpoints (in `App.module.css`):**

```css
.mainLayout {
  display: grid;
  grid-template-columns: 60fr 40fr;
  gap: var(--spacing-lg);
  align-items: start;
}

@media (max-width: 1199px) {
  .mainLayout {
    grid-template-columns: 55fr 45fr;
    gap: var(--spacing-md);
  }
}

@media (max-width: 767px) {
  .mainLayout {
    grid-template-columns: 1fr;
  }
  .estimatePanel {
    display: none; /* replaced by MobileSummaryBar */
  }
}
```

On mobile (`< 768px`), the full `EstimatePanel` is hidden and replaced by `MobileSummaryBar` (fixed bottom bar showing grand total + calendar days). Tapping the bar toggles a slide-up drawer showing the full breakdown.

---

### 1.10 Design Tokens

`src/styles/tokens.css` maps Seaboard design system values to CSS custom properties. Imported once in `main.tsx`.

```css
/* src/styles/tokens.css */
:root {
  /* Colors */
  --color-primary: #02519B;
  --color-accent: #F0682E;
  --color-heading: #000000;
  --color-body: #35353A;
  --color-stroke: #E3E3E3;
  --color-header-bg: #F7FAFF;
  --color-page-bg: #F6F6F6;
  --color-card-bg: #F3F9FF;
  --color-success: #4CAF50;
  --color-error: #F44336;
  --color-warning: #FF9800;
  --color-info: #2196F3;
  --color-white: #FFFFFF;

  /* Typography */
  --font-family: 'Lato', sans-serif;
  --font-title: 700 20px/1.2 var(--font-family);
  --font-subheading: 700 16px/1.3 var(--font-family);
  --font-group-label: 700 14px/1.4 var(--font-family);
  --font-form-label: 400 13px/1.4 var(--font-family);
  --font-input: 400 13px/1.4 var(--font-family);
  --font-button: 700 14px/1 var(--font-family);

  /* Spacing */
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 40px;

  /* Borders */
  --border-radius-sm: 4px;
  --border-radius-md: 8px;
  --border-radius-lg: 12px;

  /* Elevation */
  --shadow-card: 0 2px 8px rgba(0, 0, 0, 0.08);
  --shadow-panel: 0 4px 16px rgba(0, 0, 0, 0.12);

  /* Transitions */
  --transition-collapse: max-height 200ms ease;
  --transition-standard: all 150ms ease;
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --transition-collapse: none;
    --transition-standard: none;
  }
}
```

---

### 1.11 Accessibility Implementation

| Requirement | Implementation |
|-------------|---------------|
| Section toggles | `<button aria-expanded={isOpen} aria-controls="{id}">` on `CollapsibleSection` header |
| Live estimate updates | `<div aria-live="polite" aria-atomic="true">` wrapping the grand total in `TotalsBlock` |
| Form label association | All inputs have a corresponding `<label htmlFor>` via `FormGroup` |
| Tooltip text | `aria-describedby` linking tooltip `id` to the input that the tooltip describes |
| Error messages | `<span role="alert">` with `aria-describedby` on the invalid input |
| Confirm dialog | `role="dialog"` + `aria-modal="true"` + `aria-labelledby` pointing to dialog title; focus trapped |
| Toast | `role="status"` + `aria-live="polite"` — does not steal focus |
| Phase toggle locked | Implement `<input type="checkbox" disabled checked>` with `aria-label="Implement (always required)"` |
| Keyboard nav | All interactive elements are naturally focusable (`<button>`, `<select>`, `<input>`); no custom keyboard traps except ConfirmDialog |
| Reduced motion | CSS `prefers-reduced-motion` collapses all transitions to `none` via token |
| Color contrast | Primary blue (#02519B) on white = 7.2:1 ✓; body text (#35353A) on white = 12.6:1 ✓ |
| Touch targets | All interactive elements have `min-height: 44px` and `min-width: 44px` on mobile |

---

### 1.12 `staticwebapp.config.json`

```json
{
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": ["/assets/*"]
  },
  "globalHeaders": {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
    "Content-Security-Policy": "default-src 'self'; style-src 'self'; font-src 'self' data:; script-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none';"
  },
  "mimeTypes": {
    ".md": "text/markdown"
  }
}
```

**CSP rationale:**
- `'self'` for scripts — Vite bundles everything; no inline scripts needed.
- `'self'` for styles — all CSS is bundled and served by the app.
- `'self'` and `data:` for fonts — self-hosted Lato assets load without any third-party runtime call.
- `object-src 'none'` and `frame-ancestors 'none'` — no plugins, no framing.

---

### 1.13 `vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/__tests__/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts', 'src/**/*.tsx'],
      exclude: ['src/main.tsx', 'src/__tests__/**'],
    },
  },
});
```

---

## 2. 🧪 Tester — Testing Strategy

### 2.1 Framework Selection

| Level | Tool | Rationale |
|-------|------|-----------|
| Unit (engine) | **Vitest** | Ships with Vite, TypeScript-native, Jest-compatible API. Ideal for pure function testing. |
| Component (UI) | **Vitest + React Testing Library** | RTL tests behavior, not implementation. Pairs with Vitest via `jsdom` environment. |
| Integration | **Vitest + React Testing Library** | Full form → estimate pipeline within the same framework. |
| Accessibility | **axe-core** | Automated WCAG 2.1 AA audits within component and E2E tests without adding extra test wrappers. |
| E2E | **Playwright** | Required for the three user journeys in SPEC.md. Covers full browser behavior, responsive layout, export flow, and critical path regressions. |

Playwright is required for v1 because the app has a frontend and SPEC.md defines three user journeys that must be validated end-to-end. Vitest + RTL remain the primary unit/component/integration tools; Playwright covers browser-level behavior that jsdom cannot prove.

---

### 2.2 Test File Structure

Test files mirror the `src/` structure under a `src/__tests__/` directory. Each test file ends in `.test.ts` (pure logic) or `.test.tsx` (React components).

```
src/__tests__/
├── setup.ts                     # @testing-library/jest-dom imports + axe config
├── engine/
│   ├── baseHours.test.ts        # Validate BASE_HOURS entries match FR-10A
│   ├── multipliers.test.ts      # Validate scope + complexity multiplier tables
│   └── calculator.test.ts       # All estimation algorithm paths (primary test file)
├── hooks/
│   ├── useEstimate.test.tsx     # Hook integration — formState → EstimateResult
│   └── useLocalStorage.test.ts  # Load/save with mock localStorage
├── components/
│   ├── shared/
│   │   ├── CollapsibleSection.test.tsx
│   │   ├── FormGroup.test.tsx
│   │   ├── Tooltip.test.tsx
│   │   ├── Toast.test.tsx
│   │   └── ConfirmDialog.test.tsx
│   ├── sections/
│   │   ├── ProjectIdentitySection.test.tsx
│   │   ├── ScopeSection.test.tsx
│   │   ├── ArchitectureSection.test.tsx
│   │   ├── IntegrationSection.test.tsx
│   │   ├── QualitySection.test.tsx
│   │   ├── WorkflowSection.test.tsx
│   │   ├── DeploymentSection.test.tsx
│   │   ├── DocumentationSection.test.tsx
│   │   └── AssumptionsSection.test.tsx
│   └── EstimatePanel/
│       ├── EstimatePanel.test.tsx
│       ├── CategoryGroup.test.tsx
│       └── TotalsBlock.test.tsx
├── utils/
│   └── export.test.ts           # copyToClipboard + exportMarkdown + buildMarkdownContent
└── integration/
    └── formToEstimate.test.tsx  # End-to-end form fill → estimate verification

e2e/
├── estimate-new-project.spec.ts # UJ-1 full happy path
├── adjust-assumptions.spec.ts   # UJ-2 browser-level recalculation checks
└── share-estimate.spec.ts       # UJ-3 export/download flow
```

---

### 2.3 Coverage Targets

| Scope | Target | Rationale |
|-------|--------|-----------|
| `src/engine/` (pure functions) | **100%** | Fully deterministic. Every path in FR-10 must have a passing test. This is the core value of the app. |
| `src/utils/export.ts` | **100%** | Export is a key user-facing feature (FR-12). All paths must be verified. |
| `src/hooks/` | **90%+** | Hooks are testable React wrappers. Some trivial initialization paths may be exempt. |
| `src/components/` | **80%+** | Component tests verify render + interaction. Skip trivial pass-through props. |
| Overall | **85%+** | Enforced by `vitest run --coverage` with threshold configuration in `vite.config.ts`. |

**Success criteria traceability:**

| Criterion | Verification method |
|----------|---------------------|
| **SC-1** complete estimate in under 5 minutes | Manual browser test script run against UJ-1 with a stopwatch during milestone verification. |
| **SC-2** zero calculation errors | Unit tests in `calculator.test.ts` plus Load Example sanity checks. |
| **SC-3** mobile usability at 375px | Playwright mobile-viewport test verifies no horizontal scroll and usable sticky summary behavior. |
| **SC-4** markdown renders correctly in standard viewers | Automated export structure checks plus manual verification of exported `.md` in Azure DevOps Wiki and GitHub markdown renderers. |
| **SC-5** no perceptible lag | Manual interaction test plus a lightweight browser-performance assertion that recalculation completes within the NFR-6 budget on representative input changes. |
| **SC-6** WCAG 2.1 AA passes | axe-core component scans and full-app browser scan report zero violations. |
| **SC-7** load under 2 seconds | Lighthouse run in CI or milestone verification with performance score >= 90 on production build. |

---

### 2.4 Unit Tests — Estimation Engine (`src/__tests__/engine/calculator.test.ts`)

These are the most critical tests in the project. They verify FR-10 end-to-end with known inputs and expected outputs.

**Test categories:**

| Test Group | What to Test |
|-----------|-------------|
| **Scope multipliers** | Verify `none` → 0 hours; `small` → 1.0x; `medium` → 1.5x; `large` → 2.2x; `enterprise` → 3.0x |
| **Complexity multipliers** | Verify `simple` → 1.0x; `moderate` → 1.3x; `complex` → 1.7x; `very_complex` → 2.2x |
| **AI factor — fully accelerated** | `aiAccelerationFactor = 0.6` → hours = base × 0.6. Verify for frontend, backend, database, auth, testing, deployment, documentation categories. |
| **AI factor — not accelerated** | `aiAccelerationFactor = 0.6` → hours = base × 1.0 for Specify, Classify, Plan, Tasks items. |
| **AI factor — partial blend (0.8)** | Prototype, Release, Integration APIs, E2E tests. Verify formula: `base × (0.8 × 0.6 + 0.2 × 1.0) = base × 0.68`. |
| **AI factor — partial blend (0.7)** | ABAC auth, event-driven integration. Verify formula: `base × (0.7 × 0.6 + 0.3 × 1.0) = base × 0.72`. |
| **AI factor custom** | Set `aiAccelerationFactor = 1.0` (no AI reduction) → all accelerated items = base × 1.0. |
| **AI factor minimum** | Set `aiAccelerationFactor = 0.0` (maximum acceleration) → fully accelerated items = 0 hours. |
| **Rework buffer** | `reworkBufferPct = 10` → `reworkBufferHours = subtotal × 0.10`, rounded. `reworkBufferPct = 0` → no rework hours added. |
| **Rounding** | All outputs are whole hours. Verify `Math.round` behavior on known fractional results. |
| **Calendar days** | `grandTotal = 60 hrs, hoursPerDay = 6` → 10 days. `grandTotal = 61, hoursPerDay = 6` → 11 days (ceiling). |
| **Workflow phase OFF** | Toggle `specify: false` → Specify line item absent from breakdown, hours removed from total. |
| **Implement always ON** | Setting `implement: false` (hypothetically) has no effect — Implement is always included. |
| **Categories with 0 hours hidden** | Set `frontend: 'none'` → no Frontend category in `breakdown`. |
| **Load Example sanity check** | Pass `EXAMPLE_PROJECT` → `grandTotalHours` is in range 80–120 (SC-2, seed data requirement). |
| **Full default state** | Pass `DEFAULT_FORM_STATE` with all defaults → estimate produces a valid, positive total. |
| **Full enterprise state** | Set all fields to maximums (enterprise scope, very_complex, all features) → verify no overflow errors. |

**Test file pattern:**

```typescript
// Verifies: FR-10B — Scope multipliers
describe('calculateEstimate — scope multipliers', () => {
  it('should return 0 hours for frontend when screens is none', () => {
    const state = { ...DEFAULT_FORM_STATE, frontend: 'react_spa', screens: 'none' };
    const result = calculateEstimate(state, DEFAULT_ASSUMPTIONS);
    const frontendCategory = result.breakdown.find(b => b.category === 'Frontend');
    expect(frontendCategory).toBeUndefined();
  });

  it('should apply 1.5x multiplier for medium scope', () => {
    // Arrange
    const state = { ...DEFAULT_FORM_STATE, frontend: 'react_spa', screens: 'medium', complexity: 'simple' };
    const baseline = calculateEstimate({ ...state, screens: 'small' }, DEFAULT_ASSUMPTIONS);
    // Act
    const result = calculateEstimate(state, DEFAULT_ASSUMPTIONS);
    // Assert — medium should be 1.5× small (before rounding)
    expect(result.subtotalHours).toBeCloseTo(baseline.subtotalHours * 1.5, 0);
  });
});
```

---

### 2.5 Component Tests

**`CollapsibleSection.test.tsx`**
- Verifies section starts collapsed when `defaultOpen` is not set.
- Verifies section starts open when `defaultOpen={true}`.
- Verifies clicking the header button toggles `aria-expanded` from `false` to `true`.
- Verifies keyboard `Enter` on the header button triggers expand.
- Verifies `aria-controls` on the button matches the body `id`.

**`WorkflowSection.test.tsx`**
- Verifies all 7 phase toggles render.
- Verifies the Implement toggle is `disabled` and checked.
- Verifies toggling a phase dispatches `TOGGLE_PHASE` action.
- Verifies the agent icon and name label render for each phase (FR-6.2).

**`EstimatePanel.test.tsx`**
- Verifies categories with 0 hours are not rendered (FR-11.9).
- Verifies the grand total is displayed in an element with `aria-live="polite"` (accessibility).
- Verifies TotalsBlock renders subtotal, rework buffer, and grand total.
- Verifies date range renders in `startDate → endDate` format.

**`ConfirmDialog.test.tsx`**
- Verifies dialog is not visible when `isOpen={false}`.
- Verifies `Escape` key closes the dialog (dispatches cancel).
- Verifies clicking Confirm dispatches the reset action.
- Verifies focus is trapped within the dialog while open.

**`AssumptionsSection.test.tsx`**
- Verifies AI factor slider label updates text: "AI reduces applicable effort by 40%" when value is 0.6.
- Verifies `hoursPerDay` input rejects values outside 1–10 range.
- Verifies `reworkBufferPct` input rejects values outside 0–50 range.

---

### 2.6 Integration Tests (`src/__tests__/integration/formToEstimate.test.tsx`)

These tests render the full `App` component and simulate realistic user interactions.

| Test | Steps | Assertion |
|------|-------|-----------|
| **Default state estimate** | Render App with no saved state | Estimate panel shows 0 or minimal hours (no selections beyond defaults) |
| **Set scope to medium** | Select "4–8 screens" and "6–15 endpoints" | Estimate panel updates to show Frontend and Backend categories with correct hours |
| **Load Example** | Click "Load Example" button | All sections expand; estimate total is in 80–120 range |
| **Reset after Load Example** | Click "Load Example" then "Reset" → Confirm | All fields return to defaults; estimate returns to 0 |
| **Workflow phase toggle** | Toggle off "Specify" | Specify line item disappears from estimate panel; total decreases |
| **Assumption change propagates** | Change AI factor to 1.0 (no acceleration) | All AI-accelerated line items recalculate to higher hours |
| **localStorage persistence** | Set form state, unmount and remount App | Form state is restored from localStorage |

---

### 2.7 Export Tests (`src/__tests__/utils/export.test.ts`)

| Test | Mock | Assertion |
|------|------|-----------|
| `copyToClipboard` success | Mock `navigator.clipboard.writeText` to resolve | Returns resolved promise |
| `copyToClipboard` fallback | Mock `navigator.clipboard` as undefined | Falls back to `execCommand` approach |
| `exportMarkdown` file name | Mock `document.createElement` + `click` | File download triggered with name `{projectName}-estimate.md` |
| `buildMarkdownContent` structure | No mock needed (pure function) | Output contains project name, date, breakdown table, totals, assumptions section, and disclaimer |
| `buildMarkdownContent` no HTML injection | Pass `projectName = '<script>alert(1)</script>'` | Output is plain text; `<script>` appears as literal text, not parsed HTML |

---

### 2.8 Accessibility Tests

Accessibility assertions use `axe-core` directly so the test stack stays aligned with PLATFORM.md:

```typescript
import axe from 'axe-core';

it('should have no accessibility violations', async () => {
  const { container } = render(<CollapsibleSection title="Test" defaultOpen>content</CollapsibleSection>);
  const results = await axe.run(container);
  expect(results.violations).toHaveLength(0);
});
```

Every component test file includes at least one axe-core scan. The integration test renders the full App and asserts zero violations on both collapsed and expanded states. Playwright also runs one browser-level accessibility pass on the primary user journeys.

---

### 2.9 CI Integration

Add to the CI pipeline (GitHub Actions):

```yaml
- name: Run tests with coverage
  run: npx vitest run --coverage

- name: Assert coverage thresholds
  # Enforced via vite.config.ts coverage.thresholds
  # Fails CI if engine coverage < 100% or overall < 85%
```

Coverage thresholds in `vite.config.ts`:

```typescript
coverage: {
  thresholds: {
    'src/engine/**': { statements: 100, branches: 100, functions: 100, lines: 100 },
    'src/utils/**': { statements: 100, branches: 100, functions: 100, lines: 100 },
    global: { statements: 85, branches: 80, functions: 85, lines: 85 },
  },
},
```

---

## 3. 🛡️ Auditor — Security Plan

### 3.1 Attack Surface Assessment

TimeLines-Estimates is a **client-side-only static app** with no backend, no authentication, no API calls, and no user data stored beyond the local browser. The attack surface is narrow, but OWASP validation is still mandatory per AU2.

| Vector | Presence | Notes |
|--------|----------|-------|
| Server-side attacks | None | No server |
| Authentication bypass | None | No auth |
| API injection | None | No API calls |
| XSS via React JSX | Low | React escapes by default |
| DOM-based injection | Low risk | Export uses string templates, not `innerHTML` |
| Dependency vulnerabilities | Medium | npm packages may carry CVEs |
| Security misconfiguration | Medium | SWA headers must be explicitly configured |
| localStorage data exposure | Low | Only form state — no PII, no secrets |
| Clipboard API HTTPS requirement | Low | Handled by SWA deployment — must not run on `file://` |

---

### 3.2 OWASP Top 10 Checklist (Web)

> Scoped to a client-side static application. Categories with no applicability are noted.

| # | Category | Applicability | Plan |
|---|----------|--------------|------|
| **A01** | Broken Access Control | ❌ N/A | No access control — no authenticated routes, no data endpoints. |
| **A02** | Cryptographic Failures | ❌ N/A | No secrets, no passwords, no sensitive data transmitted or stored. localStorage holds only form field values. |
| **A03** | Injection | ⚠️ Low | No SQL. No `eval()`. No dynamic code execution. User input (project name/description) is rendered via React JSX (auto-escaped). Export uses string template literals — no `innerHTML` used anywhere. Auditor must verify no `dangerouslySetInnerHTML` appears in any component. |
| **A04** | Insecure Design | ✅ Addressed | No sensitive data stored. No backend. localStorage stores only estimation form state. Threat model: malicious input in project name → output in exported markdown → rendered in a markdown viewer. Risk: low, as markdown viewers do not execute arbitrary code for plain text. |
| **A05** | Security Misconfiguration | ⚠️ Medium | `staticwebapp.config.json` must declare all required headers (see §3.3). Auditor must verify headers are present and correct before release. |
| **A06** | Vulnerable & Outdated Components | ⚠️ Medium | `npm audit` runs in CI. `snyk test` runs during audit phase. Minimal dependency tree (React, Vite, Vitest, Playwright, axe-core, ESLint) reduces surface. |
| **A07** | Auth Failures | ❌ N/A | No authentication. |
| **A08** | Software & Data Integrity | ✅ Low risk | `package-lock.json` committed. npm registry is trusted. GitHub Actions CI/CD pipeline defined — no manual deploys. |
| **A09** | Security Logging | ❌ N/A | No server. No logs. Client-side errors do not require audit logging for this tool. |
| **A10** | SSRF | ❌ N/A | No backend HTTP clients. No unvalidated external URL requests. |

**LLM OWASP Top 10:** Not applicable — PLATFORM.md does not mark this as an AI/GenAI application. The AI acceleration factor is a numeric input, not an LLM integration.

---

### 3.3 Content Security Policy

The CSP is defined in `staticwebapp.config.json` (see §1.12). Auditor must validate:

| Directive | Rule | Rationale |
|-----------|------|-----------|
| `default-src 'self'` | Self only | Catch-all baseline |
| `script-src 'self'` | No inline scripts, no CDN scripts | Vite bundles everything into `/assets/*.js` |
| `style-src 'self'` | No external stylesheets | All CSS is bundled locally by Vite |
| `font-src 'self' data:` | Allow only app-served font assets | Lato is self-hosted under `public/fonts/` |
| `img-src 'self' data:` | Allow data URIs for any SVG icons | No external image CDNs needed |
| `object-src 'none'` | Block plugins | No Flash, no PDF embeds |
| `frame-ancestors 'none'` | Block framing | Equivalent to `X-Frame-Options: DENY` |

**Critical:** No `'unsafe-inline'` or `'unsafe-eval'` are permitted. Vite must produce a clean build with no inline scripts. Auditor must verify the production build does not inject inline scripts.

---

### 3.4 Security Headers

| Header | Value | Purpose |
|--------|-------|---------|
| `X-Content-Type-Options` | `nosniff` | Prevent MIME-type sniffing |
| `X-Frame-Options` | `DENY` | Prevent clickjacking (belt-and-suspenders with CSP `frame-ancestors`) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Limit referrer leakage |
| `Permissions-Policy` | `geolocation=(), microphone=(), camera=()` | Restrict browser feature access |
| `Content-Security-Policy` | See §3.3 | Block XSS and resource injection |

`Strict-Transport-Security` is managed by Azure SWA automatically on HTTPS deployments — no manual configuration needed.

---

### 3.5 Dependency Audit Plan

| Step | Command | When |
|------|---------|------|
| npm audit | `npm audit --audit-level=high` | In CI on every push |
| Snyk dependency scan | `snyk test` | During M9 pre-release audit |
| Snyk static analysis | `snyk code test` | During M9 pre-release audit |

**Policy:**
- Critical or High findings in `snyk test` → release blocked. Developer must resolve. Tester re-runs full suite. Auditor re-runs scan.
- Medium/Low findings → logged in AUDIT.md, tracked for future milestone.

---

### 3.6 Export Security

The `buildMarkdownContent` function must treat all user input as **plain text data**, never as code or HTML. Specific checks:

1. **Project Name in file name:** The `exportMarkdown` function sanitizes the project name before using it as the download file name — replace all characters that are not `[a-zA-Z0-9 -_]` with `-`. Cap at 50 characters.
2. **Project Name in markdown body:** Rendered as a markdown heading (`# Estimate: {name}`). Markdown viewers will render this as text. No XSS risk in plain markdown renderers.
3. **No `innerHTML`:** Verified by Auditor code review. Export logic uses only string template literals and the Blob/anchor download pattern.
4. **No `dangerouslySetInnerHTML`:** Verified by Auditor searching all component files.

---

### 3.7 Clipboard API HTTPS Requirement

`navigator.clipboard.writeText()` requires a **secure context (HTTPS)**. Azure SWA provides HTTPS automatically — this is a deployment constraint, not a code fix.

**Mitigation:** The `copyToClipboard` utility implements a fallback to `document.execCommand('copy')` for cases where the Clipboard API is unavailable (e.g., local `file://` testing). However, the production app must be deployed to SWA (HTTPS) for the primary path to function.

**Auditor note:** Verify the fallback does not expose clipboard content in DOM beyond the brief execution window of the `execCommand` approach. The temporary `<textarea>` must be created off-screen, used, and removed within the same synchronous call stack.

---

### 3.8 Audit Artifacts

- **AUDIT.md** — produced by 🛡️ Auditor after M9. Template follows security-audit SKILL.md. Committed to `deliverables/timelines-estimates/AUDIT.md`.
- **Snyk scan results** — summary table appended to AUDIT.md.
- **OWASP checklist** — completed checklist embedded in AUDIT.md with Pass/Finding for each category.
- **Release gate** — 🚀 Release Manager must verify AUDIT.md exists and shows all Critical/High findings resolved before pushing to dev.

---

## 4. Milestones & Sequencing

| Milestone | Description | Tasks | Agent |
|-----------|-------------|-------|-------|
| **M1 — Scaffold** | Project creation, folder structure, design tokens, global styles, self-hosted font assets | Vite project init; create full folder tree; write `tokens.css`, `global.css`; add Lato font files under `public/fonts/`; configure `vite.config.ts` with Vitest; add `.eslintrc.cjs` and `.prettierrc` | ⚡ Developer |
| **M2 — Estimation Engine** | All pure functions in `src/engine/` and `src/data/exampleProject.ts` | Write `types.ts`, `baseHours.ts`, `multipliers.ts`, `calculator.ts`; write `exampleProject.ts`; run full unit test suite until 100% engine coverage passes | ⚡ Developer + 🧪 Tester |
| **M3 — Form Sections** | All 9 collapsible form sections with all inputs wired to dispatch | Write `CollapsibleSection`, `FormGroup`, `Tooltip` shared components; write all 9 section components; write `App.tsx` reducer and initial state; wire all sections to dispatch | ⚡ Developer |
| **M4 — Estimate Panel** | Live panel with itemized breakdown, totals, and date range | Write `EstimatePanel`, `CategoryGroup`, `TotalsBlock`; integrate `useEstimate` hook; `useLocalStorage` hook; verify live updates on input change | ⚡ Developer |
| **M5 — Export & Actions** | Copy, Export Markdown, Reset/Confirm, Load Example, Toast | Write `export.ts` utility; write `Toast` component; write `ConfirmDialog` component; write `MobileSummaryBar`; wire all action buttons | ⚡ Developer |
| **M6 — Responsive + A11y** | CSS Grid layout, mobile layout, motion preferences, WCAG polish | Implement CSS Grid breakpoints in `App.module.css`; implement mobile sticky summary bar; verify all `aria-*` attributes; verify color contrast; add `prefers-reduced-motion` support | ⚡ Developer |
| **M7 — Full Test Suite** | Component tests, integration tests, export tests, accessibility audits, E2E user journeys | Write all component tests; write integration tests; write export tests; run `axe-core` on components; write Playwright user-journey tests; verify all coverage thresholds pass; run `vitest run --coverage` to CI-clean state | 🧪 Tester |
| **M8 — SWA Config** | Security headers and CSP configuration | Write `staticwebapp.config.json`; verify no inline scripts in Vite build output; verify CSP headers load correctly via `vite preview` or local SWA CLI | ⚡ Developer |
| **M9 — Docs + Audit** | README, security audit, AUDIT.md | Write `README.md` with usage instructions and local dev setup; run `npm audit` and Snyk scans; complete OWASP checklist; produce `AUDIT.md` | 📋 Documentor + 🛡️ Auditor |
| **M10 — Release** | Commit and push to dev; SWA deployment verification | Stage all files; commit; push to `dev` branch; verify SWA build completes; verify deployed app loads and estimates correctly | 🚀 Release Manager |

**Critical path:** M1 → M2 (engine must exist before panel can show real data) → M3 → M4 → M5 → M6 → M7 (tests against complete implementation) → M8 → M9 → M10.

M2 is the highest-risk milestone — the estimation algorithm must be correct before anything else is built on top of it. 🧪 Tester joins at M2 and drives the engine to 100% test coverage before M3 begins.

---

## 5. Dependencies & Constraints

### 5.1 npm Package Policy

| Category | Allowed | Not Allowed |
|----------|---------|------------|
| Build + dev | Vite, `@vitejs/plugin-react`, TypeScript | Next.js, CRA, Webpack configs |
| Testing | Vitest, `@vitest/coverage-v8`, React Testing Library (`@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`), `axe-core`, jsdom, Playwright | Jest, Cypress, Puppeteer |
| Linting | ESLint, Prettier, `@typescript-eslint/*` | No additional lint plugins |
| Security audit | snyk (CLI, not npm runtime dep) | Any runtime security packages |
| Charting | **None** | recharts, chart.js, d3, nivo — all prohibited (NFR-11) |
| CSS frameworks | **None** | Tailwind, styled-components, emotion, MUI (CSS Modules only) |
| State management | **None** | Redux, Zustand, Jotai, MobX (AD-3) |
| Fonts | Self-hosted font files served from the app origin | Google Fonts CDN, any npm font package |

### 5.2 localStorage Key

- **Key:** `timelines-estimates-form-state_v1`
- The `_v1` suffix enables future schema migrations without overwriting incompatible saved state.
- On load, if the key is absent or the JSON parse fails, `DEFAULT_FORM_STATE` is used silently.
- No error is shown to the user for missing/corrupt saved state — default behavior is graceful degradation.

### 5.3 Bundle Size Constraint (NFR-11)

Target: **< 500KB gzipped**. Enforced by:
- No charting libraries.
- No CSS framework bundles.
- No state management libraries.
- Tree-shaking enabled by default in Vite.
- `vite build` output report reviewed at M8. If bundle exceeds 500KB, Developer identifies and eliminates the offending dependency before M10.

### 5.4 Clipboard API Constraint

- Requires **HTTPS** (secure context). Met by Azure SWA deployment.
- Local file (`file://`) testing will engage the `execCommand` fallback.
- Developers must test on `localhost` via `vite` (which provides a secure context) — not by opening `index.html` directly.

### 5.5 TypeScript Strict Mode

`tsconfig.json` must include:

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true
  }
}
```

No `any` types in production code. TypeScript errors block the CI build.

### 5.6 ESLint Configuration

`.eslintrc.cjs` must include `@typescript-eslint/no-explicit-any` as an error, not a warning. ESLint is run in CI before tests — lint errors block the pipeline.

---

*End of PLAN.md*
