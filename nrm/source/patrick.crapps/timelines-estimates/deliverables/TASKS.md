# TASKS.md — TimeLines-Estimates

> **Version:** 1.0
> **Status:** Ready for Implementation
> **Author:** 📌 Project Manager
> **Date:** 2026-04-04
> **Based on:** PLAN.md v1.0 · SPEC.md v1.0 · PLATFORM.md v1.0

---

## Progress

| Metric | Count |
|--------|-------|
| **Total** | 32 |
| **Complete** | 31 |
| **In Progress** | 1 |
| **Blocked** | 0 |
| **Remaining** | 0 |

---

## Status Legend

| Icon | Meaning |
|------|---------|
| ⬜ | Not started |
| 🔄 | In progress |
| ✅ | Complete |
| 🚫 | Blocked |
| ⏭️ | Skipped |

---

## Milestones

| ID | Milestone | Tasks |
|----|-----------|-------|
| M1 | Scaffold | T-01 – T-03 |
| M2 | Estimation Engine | T-04 – T-09 |
| M3 | Shared Components | T-10 – T-13 |
| M4 | Form Sections | T-14 – T-18 |
| M5 | Estimate Panel | T-19 – T-20 |
| M6 | Export & Actions | T-21 – T-23 |
| M7 | App Assembly & Responsive Layout | T-24 – T-26 |
| M8 | E2E Tests | T-27 |
| M9 | SWA Config | T-28 – T-29 |
| M10 | Documentation | T-30 |
| M11 | Security Audit | T-31 |
| M12 | Release | T-32 |

---

## M1 — Scaffold

---

### T-01 ✅

| Field | Value |
|-------|-------|
| **ID** | T-01 |
| **Title** | Scaffold Vite + React + TypeScript project |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M1 — Scaffold |
| **Estimate** | 45 min |

**Description:**
Scaffold the Vite + React + TypeScript project at `source/timelines-estimates/`. Run:

```bash
npm create vite@latest timelines-estimates -- --template react-ts
```

Install all dev dependencies:
- `vitest`, `@vitest/coverage-v8`
- `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`
- `jsdom`
- `axe-core`, `@playwright/test`
- `eslint`, `prettier`, `typescript-eslint`

Configure `vite.config.ts` with test environment (`jsdom`), coverage thresholds (85% overall), and path aliases (`@/` → `src/`). Create `.eslintrc.cjs` with TypeScript ESLint rules. Create `.prettierrc` with standard formatting rules.

**Done Criteria:**
- [ ] `npm run build` exits with code 0
- [ ] `npm test` runs (zero tests but no errors, runner exits 0)
- [ ] `.eslintrc.cjs` and `.prettierrc` exist at project root
- [ ] Coverage threshold configured at 85% in `vite.config.ts`

---

### T-02 ✅

| Field | Value |
|-------|-------|
| **ID** | T-02 |
| **Title** | Create Seaboard design tokens and global styles |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M1 — Scaffold |
| **Estimate** | 30 min |
| **Depends On** | T-01 |

**Description:**
Create `src/styles/tokens.css` with all CSS custom properties:
- `--color-primary: #02519B`
- `--color-accent: #F0682E`
- `--font-family-base: 'Lato', sans-serif`
- Full spacing scale (`--space-1` → `--space-16`)
- Border radius tokens (`--radius-sm`, `--radius-md`, `--radius-lg`)
- Shadow tokens (`--shadow-sm`, `--shadow-md`, `--shadow-lg`)
- Transition tokens (`--transition-base`)
- Focus ring variable (`--focus-ring`)

Create `src/styles/global.css` with:
- CSS reset (box-sizing, margins, padding)
- Body defaults using token variables
- Focus ring styles for all interactive elements

Self-host Lato font files in `public/fonts/` (regular 400, bold 700). Load via `@font-face` declarations pointing to `/fonts/` — no CDN, no npm package.

**Done Criteria:**
- [ ] `src/styles/tokens.css` exists with all properties listed above
- [ ] `src/styles/global.css` exists with reset and body defaults
- [ ] Font loads from `localhost` (network tab shows no external requests)
- [ ] All token variables are consumed in global.css (no magic values)

---

### T-03 ✅

| Field | Value |
|-------|-------|
| **ID** | T-03 |
| **Title** | Verify scaffold — build and test runner |
| **Agent** | 🧪 Tester |
| **Status** | ✅ Complete |
| **Milestone** | M1 — Scaffold |
| **Estimate** | 15 min |
| **Depends On** | T-01, T-02 |

**Description:**
Run the full scaffold verification: `npm run build` followed by `npm test -- --run`. Confirm that the project structure matches PLAN.md Section 1.2, that TypeScript strict mode is enabled, and that the test runner locates test files (even if zero tests exist).

**Done Criteria:**
- [ ] `npm run build` succeeds with exit code 0 and produces `dist/`
- [ ] `npm test -- --run` exits 0 (no test failures, no runner errors)
- [ ] No TypeScript errors in `tsconfig.json` strict mode
- [ ] Folder structure matches PLAN.md Section 1.2

---

## M2 — Estimation Engine

---

### T-04 ✅

| Field | Value |
|-------|-------|
| **ID** | T-04 |
| **Title** | Create `src/engine/types.ts` — all TypeScript types |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M2 — Estimation Engine |
| **Estimate** | 30 min |
| **Depends On** | T-01 |

**Description:**
Create `src/engine/types.ts` defining all TypeScript types for the estimation engine. No React imports — this is pure TypeScript. Required types:

- `ScreensScope` — enum for number of screens/features (`one_two`, `three_five`, `six_ten`, `eleven_plus`)
- `EndpointsScope` — enum for number of API endpoints (`none`, `one_five`, `six_fifteen`, `sixteen_plus`)
- `Complexity` — enum (`simple`, `moderate`, `complex`, `advanced`)
- `FrontendChoice` — enum (all SPEC FR-3 options)
- `BackendChoice` — enum (all SPEC FR-3 options)
- `DatabaseChoice` — enum (all SPEC FR-3 options)
- `AuthChoice` — enum (all SPEC FR-3 options)
- `AuthzChoice` — enum (all SPEC FR-3 options)
- `ThirdPartyApis` — enum (`none`, `one_two`, `three_plus`)
- `DataSources` — enum (`none`, `one`, `two_three`, `four_plus`)
- `RealTime` — enum (`none`, `webhooks`, `polling`, `websockets`)
- `TestingDepth` — enum (`unit_only`, `unit_integration`, `full_stack`)
- `SecurityAudit` — enum (`none`, `owasp_web`, `owasp_llm`, `both`)
- `AccessibilityLevel` — enum (`basic`, `wcag_aa`)
- `CiCd` — enum (`none`, `basic`, `full`)
- `IaC` — enum (`none`, `bicep`)
- `Environments` — enum (`one`, `two`, `three_plus`)
- `DocLevel` — enum (`none`, `readme`, `standard`, `full`)
- `WorkflowPhases` — interface with boolean flags for all 7 phases
- `FormState` — complete form state interface (all FR-1 through FR-9 fields)
- `Assumptions` — interface (hoursPerDay, aiFactor, reworkBuffer)
- `EstimateLineItem` — `{ category: string; subItem: string; baseHours: number; adjustedHours: number }`
- `EstimateCategoryGroup` — `{ category: string; items: EstimateLineItem[]; subtotal: number }`
- `EstimateResult` — `{ groups: EstimateCategoryGroup[]; subtotalHours: number; reworkHours: number; totalHours: number; calendarDays: number; startDate: string; endDate: string }`

**Done Criteria:**
- [ ] `src/engine/types.ts` compiles with `tsc --noEmit` and zero errors
- [ ] All types listed above are exported
- [ ] No React imports in file
- [ ] Enums cover every option listed in SPEC.md FR-2 through FR-9

---

### T-05 ✅

| Field | Value |
|-------|-------|
| **ID** | T-05 |
| **Title** | Create `src/engine/baseHours.ts` — complete base hours table |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M2 — Estimation Engine |
| **Estimate** | 45 min |
| **Depends On** | T-04 |

**Description:**
Create `src/engine/baseHours.ts` containing the complete base hours lookup table from SPEC FR-10A as a typed constant `BASE_HOURS`. Every row from FR-10A must be present. Each entry shape:

```ts
{
  category: string;
  subItem: string;
  baseHours: number;
  aiAccelerated: 'yes' | 'partial' | 'no';
  blendFactor: number; // 0–1, meaningful only when aiAccelerated === 'partial'
}
```

Required categories and entries:
- **Workflow:** Specify, Prototype, Classify, Plan, Tasks, Implement, Release (one entry per phase)
- **Frontend:** all frontend technology rows from FR-10A
- **Backend:** all backend technology rows from FR-10A
- **Database:** all database technology rows from FR-10A
- **Auth:** all authentication rows from FR-10A
- **Authorization:** RBAC stub, full RBAC rows
- **Integration:** per third-party API, per data source, real-time rows
- **Testing:** unit only, unit + integration, full stack rows
- **Security Audit:** OWASP Web, OWASP LLM rows
- **Accessibility:** basic, WCAG AA rows
- **Deployment:** CI/CD basic, full; IaC rows; per-environment rows
- **Documentation:** README, standard, full rows

**Done Criteria:**
- [ ] `src/engine/baseHours.ts` compiles with zero errors
- [ ] Every FR-10A row is present (reviewer cross-references SPEC.md FR-10A)
- [ ] `aiAccelerated` field is set correctly for every entry
- [ ] `blendFactor` is set for all `'partial'` entries, `0` for others

---

### T-06 ✅

| Field | Value |
|-------|-------|
| **ID** | T-06 |
| **Title** | Create `src/engine/multipliers.ts` — scope and complexity multipliers |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M2 — Estimation Engine |
| **Estimate** | 30 min |
| **Depends On** | T-04 |

**Description:**
Create `src/engine/multipliers.ts` implementing scope multipliers (SPEC FR-10B) and complexity multipliers (SPEC FR-10C):

- `SCOPE_MULTIPLIERS` — lookup table mapping `ScreensScope` and `EndpointsScope` to numeric multipliers per FR-10B
- `COMPLEXITY_MULTIPLIERS` — lookup table mapping `Complexity` to numeric multiplier per FR-10C
- `getScopeMultiplier(screens: ScreensScope, endpoints: EndpointsScope): number` — returns the **higher** of the two scope multipliers
- `getComplexityMultiplier(complexity: Complexity): number` — returns the complexity multiplier for the given value

**Done Criteria:**
- [ ] `src/engine/multipliers.ts` compiles with zero errors
- [ ] `getScopeMultiplier` returns the higher of screens vs endpoints multiplier (not average, not sum)
- [ ] `getComplexityMultiplier` covers all `Complexity` enum values
- [ ] All multiplier values match SPEC FR-10B and FR-10C exactly

---

### T-07 ✅

| Field | Value |
|-------|-------|
| **ID** | T-07 |
| **Title** | Create `src/engine/calculator.ts` — main estimate function |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M2 — Estimation Engine |
| **Estimate** | 60 min |
| **Depends On** | T-04, T-05, T-06 |

**Description:**
Create `src/engine/calculator.ts` implementing the main estimate function:

```ts
export function calculateEstimate(formState: FormState, assumptions: Assumptions): EstimateResult
```

Implement the full FR-10 through FR-10D algorithm:

1. **Line item selection:** For each base hours entry, determine if it applies given `FormState` (e.g., if frontend is `'react_spa'`, include React SPA hours; if backend is `'none'`, exclude backend rows). Workflow phases: only include phases where the toggle is `true`.
2. **Per-unit items:** Items that scale by count (screens, endpoints, integrations, data sources, environments) must derive the unit count from the enum value (e.g., `'one_two'` → midpoint `1.5` → round up to `2`). Multiply base hours by unit count.
3. **Complexity × Scope:** For each line item: `adjustedBase = baseHours × getComplexityMultiplier() × getScopeMultiplier()`
4. **AI blend formula (FR-10D):**
   - `aiAccelerated = 'yes'` → `hours = adjustedBase × (1 - aiFactor)`
   - `aiAccelerated = 'partial'` → `hours = adjustedBase × (1 - (aiFactor × blendFactor))`
   - `aiAccelerated = 'no'` → `hours = adjustedBase`
5. **Sum and rework buffer (FR-10.4):** `subtotalHours = sum of all line items`. `reworkHours = subtotalHours × reworkBuffer`. `totalHours = subtotalHours + reworkHours`
6. **Rounding (FR-10.5):** Round all individual line item hours and totals to nearest 0.5
7. **Calendar days (FR-10.6):** `calendarDays = ceil(totalHours / hoursPerDay)`
8. **Date range:** `startDate = today (ISO string)`. `endDate = today + calendarDays working days`
9. **Group by category:** Collect `EstimateLineItem[]` per category into `EstimateCategoryGroup[]`

Return complete `EstimateResult`.

**Done Criteria:**
- [ ] `src/engine/calculator.ts` compiles with zero errors
- [ ] Function is pure — no side effects, no React imports, no DOM access
- [ ] Phase toggling: disabling a phase removes all its line items from result
- [ ] Per-unit enum conversion logic is correct (tested in T-08)
- [ ] AI blend formula applied correctly for all three `aiAccelerated` values

---

### T-08 ✅

| Field | Value |
|-------|-------|
| **ID** | T-08 |
| **Title** | Unit tests for the entire estimation engine |
| **Agent** | 🧪 Tester |
| **Status** | ✅ Complete |
| **Milestone** | M2 — Estimation Engine |
| **Estimate** | 60 min |
| **Depends On** | T-04, T-05, T-06, T-07 |

**Description:**
Write comprehensive unit tests in `src/__tests__/engine/` covering the full estimation engine:

**multipliers.test.ts:**
- All scope multiplier values match FR-10B spec values
- `getScopeMultiplier` returns the higher of screens vs endpoints (not lower, not average)
- All complexity multiplier values match FR-10C spec values

**baseHours.test.ts:**
- `BASE_HOURS` array length matches expected count from FR-10A (hardcode expected count)
- Every entry has `category`, `subItem`, `baseHours > 0`, valid `aiAccelerated`, numeric `blendFactor`
- `'partial'` entries have `blendFactor > 0`

**calculator.test.ts:**
- AI `'yes'` formula: `hours = adjustedBase × (1 - aiFactor)`
- AI `'partial'` formula: `hours = adjustedBase × (1 - (aiFactor × blendFactor))`
- AI `'no'` formula: `hours = adjustedBase` (no AI reduction)
- Rework buffer adds correct percentage to subtotal
- Rounding: all output hours are multiples of 0.5
- Calendar day calculation: correct for various hoursPerDay values
- Phase toggling: calling with all phases OFF returns empty groups (except any locked phases)
- Phase toggling: disabling Specify removes Specify line items
- "Load Example" inputs (from T-09 `EXAMPLE_PROJECT`) produce `totalHours` in 80–120 hr range

**Done Criteria:**
- [ ] `npm test -- --run --coverage` — all engine tests pass
- [ ] 100% statement, branch, function, and line coverage on `src/engine/` files
- [ ] No test imports from React or browser APIs

---

### T-09 ✅

| Field | Value |
|-------|-------|
| **ID** | T-09 |
| **Title** | Create `src/data/exampleProject.ts` — example and default state |
| **Agent** | ⚡ Developer |
| **Status** | ⬜ Not started |
| **Milestone** | M2 — Estimation Engine |
| **Estimate** | 30 min |
| **Depends On** | T-04, T-07 |

**Description:**
Create `src/data/exampleProject.ts` with three exports:

**`DEFAULT_ASSUMPTIONS`:** `Assumptions` constant with:
- `hoursPerDay: 6`
- `aiFactor: 0.7`
- `reworkBuffer: 0.10`

**`DEFAULT_FORM_STATE`:** `FormState` constant with sensible defaults for all fields (e.g., `complexity: 'moderate'`, `frontend: 'react_spa'`, all phases ON, etc.)

**`EXAMPLE_PROJECT`:** `FormState` constant calibrated to produce an estimate in the 80–120 hr range when passed with `DEFAULT_ASSUMPTIONS`. Fields:
- Frontend: React SPA + Design System
- Backend: .NET API
- Database: SQL Server
- Auth: Entra ID
- Authz: RBAC stub
- Third-party APIs: 1–2
- Testing: unit + integration
- Security Audit: OWASP Web
- Accessibility: basic
- CI/CD: basic
- IaC: none
- Environments: 2
- Documentation: standard
- All 7 workflow phases ON

**Done Criteria:**
- [ ] File compiles with zero errors
- [ ] `calculateEstimate(EXAMPLE_PROJECT, DEFAULT_ASSUMPTIONS).totalHours` is in range 80–120
- [ ] `DEFAULT_FORM_STATE` has a valid value for every field in `FormState`
- [ ] All three constants are exported

---

## M3 — Shared Components

---

### T-10 ✅

| Field | Value |
|-------|-------|
| **ID** | T-10 |
| **Title** | Build `CollapsibleSection` shared component |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M3 — Shared Components |
| **Estimate** | 30 min |
| **Depends On** | T-02 |

**Description:**
Build `src/components/shared/CollapsibleSection/CollapsibleSection.tsx` with CSS Module.

**Props:**
```ts
interface CollapsibleSectionProps {
  title: string;
  icon: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}
```

**Behavior:**
- Renders a styled card with a clickable header (icon + title + chevron `▾`/`▸`)
- Chevron direction indicates open/closed state
- Body content is shown/hidden via CSS (not unmounted) to preserve form state
- Header uses `aria-expanded={isOpen}`, `aria-controls={bodyId}`, and `id` attributes
- Body has matching `id` for `aria-controls` linkage

**Done Criteria:**
- [ ] Component renders without errors
- [ ] Clicking header calls `onToggle`
- [ ] `aria-expanded` reflects `isOpen` prop correctly
- [ ] CSS Module scopes styles (no global leakage)

---

### T-11 ✅

| Field | Value |
|-------|-------|
| **ID** | T-11 |
| **Title** | Build `FormGroup` shared component |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M3 — Shared Components |
| **Estimate** | 30 min |
| **Depends On** | T-02 |

**Description:**
Build `src/components/shared/FormGroup/FormGroup.tsx` with CSS Module.

**Props:**
```ts
interface FormGroupProps {
  label: string;
  htmlFor: string;
  tooltip?: string;
  required?: boolean;
  children: ReactNode;
}
```

**Behavior:**
- Renders `<label htmlFor={htmlFor}>` with optional required indicator
- If `tooltip` is provided, renders a ⓘ icon button that shows the tooltip text on hover/focus as a styled overlay
- Tooltip uses `role="tooltip"` and is linked via `aria-describedby`
- Children slot receives the actual form input

**Done Criteria:**
- [ ] `<label>` renders with correct `htmlFor` linkage
- [ ] Tooltip overlay appears on ⓘ hover and focus
- [ ] `required` prop renders visual indicator
- [ ] No tooltip shown when `tooltip` prop is undefined

---

### T-12 ✅

| Field | Value |
|-------|-------|
| **ID** | T-12 |
| **Title** | Build `Tooltip`, `Toast`, `ConfirmDialog`, `Header`, and `MobileSummaryBar` |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M3 — Shared Components |
| **Estimate** | 60 min |
| **Depends On** | T-02 |

**Description:**
Build five shared components, each with a CSS Module:

**`Tooltip`** (`src/components/shared/Tooltip/`):
- CSS-only tooltip overlay (no JS positioning)
- Accessible via `role="tooltip"` and `aria-describedby`

**`Toast`** (`src/components/shared/Toast/`):
- Props: `message: string`, `onDismiss: () => void`
- Auto-dismisses after 3 seconds via `useEffect`
- `aria-live="polite"` for screen reader announcement
- Visible in bottom-right corner (fixed position)

**`ConfirmDialog`** (`src/components/shared/ConfirmDialog/`):
- Props: `message: string`, `onConfirm: () => void`, `onCancel: () => void`, `isOpen: boolean`
- Modal overlay with Yes and Cancel buttons
- Focus trap: Tab cycles within the dialog only while open
- ESC key triggers `onCancel`
- `role="dialog"`, `aria-modal="true"`, `aria-labelledby`

**`Header`** (`src/components/shared/Header/`):
- Props: `onReset: () => void`, `onLoadExample: () => void`
- Renders app title bar with app name and two action buttons: "Reset" and "Load Example"
- Uses `--color-primary` from tokens

**`MobileSummaryBar`** (`src/components/shared/MobileSummaryBar/`):
- Props: `totalHours: number`, `calendarDays: number`
- Sticky bar fixed to bottom of viewport, visible only on `< 768px` (via CSS media query)
- Displays: "Total: Xh | Timeline: Y days"

**Done Criteria:**
- [ ] All 5 components compile and render without errors
- [ ] Toast auto-dismisses after 3s in a live browser
- [ ] ConfirmDialog focus trap prevents Tab from leaving modal
- [ ] ESC closes ConfirmDialog
- [ ] MobileSummaryBar is hidden via CSS at ≥ 768px

---

### T-13 ✅

| Field | Value |
|-------|-------|
| **ID** | T-13 |
| **Title** | Write component tests for all shared components |
| **Agent** | 🧪 Tester |
| **Status** | ✅ Complete |
| **Milestone** | M3 — Shared Components |
| **Estimate** | 45 min |
| **Depends On** | T-10, T-11, T-12 |

**Description:**
Write tests in `src/__tests__/components/shared/`:

**CollapsibleSection.test.tsx:**
- Renders title and icon
- Body content is in DOM (not unmounted) when closed
- Clicking header calls `onToggle`
- `aria-expanded` is `false` when `isOpen=false`, `true` when `isOpen=true`

**FormGroup.test.tsx:**
- `<label>` renders with text matching `label` prop
- `htmlFor` attribute matches `htmlFor` prop
- Tooltip ⓘ not rendered when `tooltip` is undefined
- Tooltip text appears in DOM when `tooltip` prop is provided and ⓘ is hovered/focused

**Toast.test.tsx:**
- Renders with message text
- Calls `onDismiss` after 3000ms (use fake timers)
- Has `aria-live="polite"`

**ConfirmDialog.test.tsx:**
- Does not render when `isOpen=false`
- Renders message when `isOpen=true`
- Clicking Yes calls `onConfirm`
- Clicking Cancel calls `onCancel`
- ESC keypress calls `onCancel`

**MobileSummaryBar.test.tsx:**
- Renders with correct `totalHours` and `calendarDays` values in output text

**Done Criteria:**
- [ ] All shared component tests pass
- [ ] No skipped or pending tests
- [ ] `npm test -- --run` exits 0

---

## M4 — Form Sections

---

### T-14 ✅

| Field | Value |
|-------|-------|
| **ID** | T-14 |
| **Title** | Build `ProjectIdentitySection` and `ScopeSection` |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M4 — Form Sections |
| **Estimate** | 45 min |
| **Depends On** | T-04, T-10, T-11 |

**Description:**
Build two form section components, each wrapping `CollapsibleSection` and using `FormGroup` for individual fields.

**`ProjectIdentitySection`** (SPEC FR-1):
- Props: `formState: FormState`, `dispatch: Dispatch`
- Fields: Project Name (text input), Project Description (textarea), Project Date (date input, defaults to today)
- Tooltips per SPEC FR-1

**`ScopeSection`** (SPEC FR-2):
- Props: `formState: FormState`, `dispatch: Dispatch`
- Fields:
  - Number of Screens/Features: `<select>` with all `ScreensScope` enum options
  - Number of API Endpoints: `<select>` with all `EndpointsScope` enum options
  - Project Complexity: `<select>` with all `Complexity` enum options, with tooltip explaining each level
- All `onChange` handlers dispatch appropriate action to update `FormState`

Both sections use CSS Modules for styling.

**Done Criteria:**
- [ ] Both sections render without errors
- [ ] All inputs have `<label>` elements via `FormGroup`
- [ ] Changing a field dispatches the correct state update
- [ ] Sections visible in running app

---

### T-15 ✅

| Field | Value |
|-------|-------|
| **ID** | T-15 |
| **Title** | Build `ArchitectureSection` and `IntegrationSection` |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M4 — Form Sections |
| **Estimate** | 45 min |
| **Depends On** | T-04, T-10, T-11 |

**Description:**
Build two form section components:

**`ArchitectureSection`** (SPEC FR-3):
- Props: `formState: FormState`, `dispatch: Dispatch`
- Fields: Frontend Choice, Backend Choice, Database Choice, Auth Choice, Authz Choice — each a `<select>` with all options from the corresponding enum
- Include tooltips per SPEC FR-3 describing each option

**`IntegrationSection`** (SPEC FR-4):
- Props: `formState: FormState`, `dispatch: Dispatch`
- Fields: Third-Party APIs (select), Data Sources (select), Real-Time (select)
- Include tooltips per SPEC FR-4

All selects populate option labels from descriptive strings (not raw enum values).

**Done Criteria:**
- [ ] Both sections render all options from their respective enums
- [ ] All selects dispatch correct state updates
- [ ] Option labels are human-readable (not raw enum keys)
- [ ] Tooltips present on all fields

---

### T-16 ✅

| Field | Value |
|-------|-------|
| **ID** | T-16 |
| **Title** | Build `QualitySection` and `WorkflowSection` |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M4 — Form Sections |
| **Estimate** | 45 min |
| **Depends On** | T-04, T-10, T-11 |

**Description:**
Build two form section components:

**`QualitySection`** (SPEC FR-5):
- Props: `formState: FormState`, `dispatch: Dispatch`
- Fields: Testing Depth (select), Security Audit (select), Accessibility Level (select)
- Include tooltips per SPEC FR-5

**`WorkflowSection`** (SPEC FR-6):
- Props: `formState: FormState`, `dispatch: Dispatch`
- Renders all 7 spec-driven workflow phase toggles with agent icons:
  - 🔍 Specify, 🖊️ Prototype, 🏛️ Classify, 📋 Plan, 📌 Tasks, ⚡ Implement, 🚀 Release
- Each toggle is a labeled checkbox
- **Implement phase is locked ON** — checkbox is `disabled` with a tooltip explaining it cannot be turned off
- All other phases dispatch toggle actions to `WorkflowPhases` in `FormState`

**Done Criteria:**
- [ ] Both sections render without errors
- [ ] All 7 phase checkboxes render with agent icons and phase names
- [ ] Implement checkbox has `disabled` attribute
- [ ] Toggling a non-Implement phase dispatches state update
- [ ] Implement checkbox state cannot be changed by user interaction

---

### T-17 ✅

| Field | Value |
|-------|-------|
| **ID** | T-17 |
| **Title** | Build `DeploymentSection`, `DocumentationSection`, and `AssumptionsSection` |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M4 — Form Sections |
| **Estimate** | 45 min |
| **Depends On** | T-04, T-10, T-11 |

**Description:**
Build three form section components:

**`DeploymentSection`** (SPEC FR-7):
- Fields: CI/CD Level (select), IaC (select), Environments (select)
- Tooltips per SPEC FR-7

**`DocumentationSection`** (SPEC FR-8):
- Fields: Documentation Level (select)
- Tooltip explaining each doc level

**`AssumptionsSection`** (SPEC FR-9):
- Props: `assumptions: Assumptions`, `dispatch: AssumptionsDispatch`
- Fields:
  - Hours per Day: numeric `<input type="number">` (min: 1, max: 12, default: 6)
  - AI Acceleration Factor: `<input type="range">` (0.0–1.0, step: 0.05), with live `%` label showing `Math.round(aiFactor * 100)%`
  - Rework Buffer: `<input type="range">` (0.0–0.5, step: 0.05), with live `%` label showing `Math.round(reworkBuffer * 100)%`
- Tooltips explaining each assumption

**Done Criteria:**
- [ ] All three sections render and dispatch correctly
- [ ] AI factor slider label shows correct percentage (e.g., 0.7 → "70%")
- [ ] Rework buffer slider label shows correct percentage
- [ ] Hours per day input enforces min/max constraints
- [ ] All sections visible in running app

---

### T-18 ✅

| Field | Value |
|-------|-------|
| **ID** | T-18 |
| **Title** | Write component tests for all 9 form sections |
| **Agent** | 🧪 Tester |
| **Status** | ✅ Complete |
| **Milestone** | M4 — Form Sections |
| **Estimate** | 60 min |
| **Depends On** | T-14, T-15, T-16, T-17 |

**Description:**
Write tests in `src/__tests__/components/sections/` for all 9 form sections. For each section:

- **Renders correctly:** all expected field labels are in the DOM
- **All options present:** for each select, the correct number of options renders
- **Dispatch:** changing a select/input fires the dispatch with the correct action type and payload
- **Tooltip text:** tooltip content is present in the DOM (even if hidden)

**WorkflowSection-specific tests:**
- All 7 phase checkboxes render
- Implement checkbox has `disabled` attribute
- Clicking a non-Implement checkbox dispatches a toggle action
- Implement checkbox `onChange` does not change state

**AssumptionsSection-specific tests:**
- AI factor slider at value 0.7 shows label "70%"
- Rework buffer slider at value 0.10 shows label "10%"
- Changing hours per day dispatches correct numeric value

**Done Criteria:**
- [ ] All 9 section test files exist
- [ ] All section tests pass
- [ ] Implement toggle tested as disabled
- [ ] Slider percentage label tests pass

---

## M5 — Estimate Panel

---

### T-19 ✅

| Field | Value |
|-------|-------|
| **ID** | T-19 |
| **Title** | Build `EstimatePanel`, `CategoryGroup`, and `TotalsBlock` |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M5 — Estimate Panel |
| **Estimate** | 45 min |
| **Depends On** | T-04, T-02 |

**Description:**
Build three display components for the estimate output (SPEC FR-11):

**`CategoryGroup`** (`src/components/EstimatePanel/CategoryGroup.tsx`):
- Props: `group: EstimateCategoryGroup`
- Renders category heading + list of line items (subItem label + adjusted hours)
- Hidden entirely if `group.subtotal === 0`

**`TotalsBlock`** (`src/components/EstimatePanel/TotalsBlock.tsx`):
- Props: `subtotalHours: number`, `reworkHours: number`, `totalHours: number`, `calendarDays: number`, `startDate: string`, `endDate: string`
- Renders:
  - Subtotal hours (regular weight)
  - Rework buffer hours (regular weight, labeled)
  - Grand Total hours (**bold**, larger font)
  - Calendar days
  - Date range: "Start: {startDate} → End: {endDate}"

**`EstimatePanel`** (`src/components/EstimatePanel/EstimatePanel.tsx`):
- Props: `estimate: EstimateResult`
- Renders: heading "Estimate Summary", list of `CategoryGroup` for each group in `estimate.groups`, `TotalsBlock` at bottom
- Grand total container has `aria-live="polite"` so screen readers announce updates
- Sticky positioning on desktop (stays visible while user scrolls the form)

**Done Criteria:**
- [ ] All three components compile and render without errors
- [ ] `CategoryGroup` with `subtotal === 0` renders nothing
- [ ] Grand total is visually bold/prominent
- [ ] `aria-live="polite"` on grand total container
- [ ] Panel is readable in running app

---

### T-20 ✅

| Field | Value |
|-------|-------|
| **ID** | T-20 |
| **Title** | Write component tests for `EstimatePanel` |
| **Agent** | 🧪 Tester |
| **Status** | ✅ Complete |
| **Milestone** | M5 — Estimate Panel |
| **Estimate** | 30 min |
| **Depends On** | T-19 |

**Description:**
Write tests in `src/__tests__/components/EstimatePanel/`:

**EstimatePanel.test.tsx:**
- Given a mock `EstimateResult` with 3 non-zero groups and 1 zero group: all 3 non-zero groups render, zero group is absent from DOM
- Grand total value appears correctly formatted
- `TotalsBlock` receives correct props (subtotal, rework, total, calendar days)

**TotalsBlock.test.tsx:**
- Renders subtotal hours with label
- Renders rework hours with label
- Renders grand total in bold (check `font-weight` or CSS class)
- Renders calendar days
- Renders start and end date strings
- Date range uses today's date as `startDate` (use fake `Date.now` or mock)

**CategoryGroup.test.tsx:**
- Renders category name and all line items
- Does not render (returns null or empty) when `group.subtotal === 0`
- Each line item shows `subItem` name and `adjustedHours`

**Done Criteria:**
- [ ] All EstimatePanel tests pass
- [ ] Zero-category hiding behavior is tested
- [ ] Date range test uses mocked date

---

## M6 — Export & Actions

---

### T-21 ✅

| Field | Value |
|-------|-------|
| **ID** | T-21 |
| **Title** | Build `src/utils/export.ts` — clipboard and markdown export |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M6 — Export & Actions |
| **Estimate** | 45 min |
| **Depends On** | T-04, T-07 |

**Description:**
Create `src/utils/export.ts` with two exported functions:

**`copyToClipboard(text: string): Promise<void>`:**
- Primary: `navigator.clipboard.writeText(text)` (requires HTTPS)
- Fallback for HTTP: create `textarea`, set value, `document.execCommand('copy')`, remove element
- No `innerHTML` usage anywhere — use `textContent` for any DOM manipulation

**`exportMarkdown(formState: FormState, estimate: EstimateResult): void`:**
Builds a Markdown string per SPEC FR-12.3:
```
# {projectName} — Effort Estimate
Generated: {date}
Tool: TimeLines-Estimates

## Project
...all form answers...

## Estimate Breakdown
| Category | Sub-Item | Hours |
|----------|----------|-------|
...all line items...

## Totals
- Subtotal: {X}h
- Rework Buffer ({reworkBuffer}%): {Y}h
- **Total: {Z}h**
- Calendar Days: {N}
- Timeline: {start} → {end}

## Assumptions
- Hours/day: {X}
- AI Acceleration Factor: {Y}%
- Rework Buffer: {Z}%

---
*Estimates generated by TimeLines-Estimates. Actual effort may vary.*
```

Trigger download via `Blob` of type `text/markdown` + `<a>` with `download` attribute. No `innerHTML` — all markdown is built via string concatenation or template literals.

**Done Criteria:**
- [ ] `copyToClipboard` compiles and handles both HTTPS and HTTP cases
- [ ] `exportMarkdown` produces a downloadable `.md` file
- [ ] No `innerHTML` used anywhere in the file
- [ ] Markdown output contains all required sections per FR-12.3
- [ ] Disclaimer line present in output

---

### T-22 ✅

| Field | Value |
|-------|-------|
| **ID** | T-22 |
| **Title** | Wire up action buttons in `App.tsx` |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M6 — Export & Actions |
| **Estimate** | 45 min |
| **Depends On** | T-09, T-12, T-21, T-24 |

**Description:**
Wire all four top-level actions in `App.tsx`:

1. **Copy to Clipboard** — calls `copyToClipboard(markdownText)`, on success shows `Toast` with "Copied to clipboard!", on failure shows `Toast` with error message
2. **Export as Markdown** — calls `exportMarkdown(formState, estimate)`, shows `Toast` with "Estimate exported!"
3. **Reset** — opens `ConfirmDialog` with "Reset all fields? This cannot be undone." On confirm, dispatches reset action to set state back to `DEFAULT_FORM_STATE` and `DEFAULT_ASSUMPTIONS`, closes dialog
4. **Load Example** — immediately (no confirmation) sets `FormState` to `EXAMPLE_PROJECT` values, shows `Toast` with "Example project loaded"

Wire `useLocalStorage` hook:
- On every `FormState` change, persist to `localStorage` key `'timelines-estimates-form'`
- On app load, initialize state from `localStorage` if present, else use `DEFAULT_FORM_STATE`

**Done Criteria:**
- [ ] All 4 actions work end-to-end in the running app (manually tested)
- [ ] Toast appears after each action
- [ ] Reset shows confirmation dialog before clearing state
- [ ] Load Example populates form fields visibly
- [ ] Form state survives page refresh (localStorage persistence)

---

### T-23 ✅

| Field | Value |
|-------|-------|
| **ID** | T-23 |
| **Title** | Write tests for export utilities |
| **Agent** | 🧪 Tester |
| **Status** | ✅ Complete |
| **Milestone** | M6 — Export & Actions |
| **Estimate** | 45 min |
| **Depends On** | T-21 |

**Description:**
Write tests in `src/__tests__/utils/export.test.ts`:

**`copyToClipboard` tests:**
- Mock `navigator.clipboard.writeText` — verify it is called with the correct text
- Simulate absence of `navigator.clipboard` (HTTP fallback) — verify `document.execCommand('copy')` path executes

**`exportMarkdown` tests:**
- Mock `Blob` and anchor click mechanism
- Call `exportMarkdown` with a known `FormState` + `EstimateResult`
- Assert output string contains:
  - Project name
  - `## Estimate Breakdown` heading
  - Line item sub-items
  - Grand total value
  - Disclaimer text
- **Injection test:** Assert output does not contain raw HTML tags (`<`, `>`, `<script>`, `&lt;` entity abuse) that could indicate an injection vector in the markdown

**Done Criteria:**
- [ ] All export tests pass
- [ ] Clipboard mock test passes
- [ ] Markdown content assertion tests pass
- [ ] Injection safety test passes (no unescaped HTML in markdown output)
- [ ] `npm test -- --run` exits 0

---

## M7 — App Assembly & Responsive Layout

---

### T-24 ✅

| Field | Value |
|-------|-------|
| **ID** | T-24 |
| **Title** | Assemble `App.tsx` — state, layout, live estimate |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M7 — App Assembly & Responsive Layout |
| **Estimate** | 60 min |
| **Depends On** | T-09, T-10, T-11, T-12, T-14, T-15, T-16, T-17, T-19 |

**Description:**
Assemble the full single-page application in `src/App.tsx`:

**State management:**
- `useReducer` for `FormState` (actions: field updates + reset + loadExample)
- `useReducer` for `Assumptions` (actions: update each field)
- `useEstimate` custom hook: derives `EstimateResult` from `FormState` + `Assumptions` via `calculateEstimate()` — memoized with `useMemo` to avoid recalculation on unrelated renders
- `useLocalStorage` custom hook: persists `FormState` to `localStorage` on every change, hydrates on load

**Layout:**
- `<Header>` at top spanning full width (Reset + Load Example buttons)
- CSS Grid two-column layout:
  - Left column: all 9 form sections in a scrollable container
  - Right column: `<EstimatePanel>` sticky, always visible
  - Breakpoint ≥ 1200px: side-by-side
  - Breakpoint < 1200px: stacked (form on top, panel below)
- `<MobileSummaryBar>` at bottom (CSS hidden at ≥ 768px, visible below)
- `<Toast>` rendered at root level (fixed position, always accessible)
- `<ConfirmDialog>` rendered at root level (hidden until triggered)

**Done Criteria:**
- [ ] Full app renders in browser without errors
- [ ] Changing any form field updates the estimate panel immediately (no perceptible lag)
- [ ] Two-column layout visible at 1200px+ viewport width
- [ ] Stacked layout at < 1200px

---

### T-25 ✅

| Field | Value |
|-------|-------|
| **ID** | T-25 |
| **Title** | Responsive layout and accessibility polish |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M7 — App Assembly & Responsive Layout |
| **Estimate** | 45 min |
| **Depends On** | T-24 |

**Description:**
Manual and code review pass for responsive layout and accessibility compliance:

**Responsive breakpoints:**
- ≥ 1200px: CSS Grid side-by-side (form + panel)
- 768px–1199px: stacked layout, full-width sections, panel below form
- < 768px: compact single-column, `MobileSummaryBar` visible

**Keyboard accessibility:**
- Tab order follows visual reading order (top-to-bottom, left-to-right)
- All interactive elements (buttons, inputs, selects, checkboxes, sliders) reachable via Tab
- Focus ring visible using `--focus-ring` token on all elements
- No focus traps outside `ConfirmDialog`

**Semantic HTML:**
- `<html lang="en">` on root element
- `<main>` wraps primary content
- Heading hierarchy: `<h1>` (app title), `<h2>` (section titles), `<h3>` (sub-sections if any)
- Form sections use `<fieldset>` + `<legend>` where grouping radio/checkbox inputs

**Contrast:**
- All text at ≥ 4.5:1 contrast ratio against background (WCAG AA)
- Use `--color-primary` (#02519B) against white — verify passes

**Done Criteria:**
- [ ] Three breakpoints render correctly (manually verified at 1440px, 900px, 375px)
- [ ] `<html lang="en">` present
- [ ] Tab traversal works through all form fields in order
- [ ] Focus ring visible on all interactive elements
- [ ] No heading hierarchy violations
- [ ] MobileSummaryBar only appears at < 768px

---

### T-26 ✅

| Field | Value |
|-------|-------|
| **ID** | T-26 |
| **Title** | Run axe-core accessibility audit and Lighthouse performance test |
| **Agent** | 🧪 Tester |
| **Status** | ✅ Complete |
| **Milestone** | M7 — App Assembly & Responsive Layout |
| **Estimate** | 30 min |
| **Depends On** | T-25 |

**Description:**
Create `src/__tests__/a11y/app.a11y.test.tsx`:
- Render full `<App>` with `@testing-library/react`
- Run `axe-core` via `axe()` on the rendered document
- Assert `results.violations.length === 0`
- If violations are found, fail the test with the full violation descriptions as the error message (for debugging)

Create `e2e/lighthouse.test.ts` (Playwright):
- Launch app via `npm run dev` (or serve `dist/`)
- Navigate to `localhost:5173`
- Run Lighthouse audit programmatically
- Assert: page load time < 2s (SPEC SC-7), Lighthouse performance score ≥ 90

**Done Criteria:**
- [ ] `app.a11y.test.tsx` passes with 0 axe violations
- [ ] Lighthouse performance score ≥ 90
- [ ] Page load time < 2s (SPEC SC-7)
- [ ] Tests documented so future developers understand how to re-run them

---

## M8 — E2E Tests

---

### T-27 ✅

| Field | Value |
|-------|-------|
| **ID** | T-27 |
| **Title** | Write Playwright E2E tests for all user journeys |
| **Agent** | 🧪 Tester |
| **Status** | ✅ Complete |
| **Milestone** | M8 — E2E Tests |
| **Estimate** | 60 min |
| **Depends On** | T-24, T-25, T-26 |

**Description:**
Write Playwright E2E tests in `e2e/` directory:

**UJ-1 — Complete Estimate (`uj1-complete-estimate.spec.ts`):**
1. Open app at `localhost`
2. Expand all form sections
3. Fill every section with non-default values
4. Assert estimate panel shows non-zero total hours
5. Assert displayed date range: end date is in the future

**UJ-2 — Adjust Assumptions (`uj2-adjust-assumptions.spec.ts`):**
1. Open app, record initial total hours
2. Open Assumptions section
3. Change AI Acceleration Factor slider to 0.8 (80%)
4. Assert total hours value decreases compared to initial

**UJ-3 — Export Markdown (`uj3-export-markdown.spec.ts`):**
1. Open app, fill in project name
2. Wait for estimate to compute
3. Click "Export as Markdown" button
4. Assert download was triggered (check for `download` attribute click or file system event)

**Reset test (`reset.spec.ts`):**
1. Load example project (click "Load Example")
2. Assert form shows populated values
3. Click "Reset" button
4. Confirm dialog appears — click Yes
5. Assert form fields return to default values

**Load Example test (`load-example.spec.ts`):**
1. Click "Load Example"
2. Assert form fields are populated (not empty/default)
3. Assert total hours falls in 80–120 hr range

**Done Criteria:**
- [ ] All 5 E2E test files exist
- [ ] All Playwright tests pass (`npx playwright test`)
- [ ] Tests run against served `dist/` build (not dev server)
- [ ] No flaky tests (each test has appropriate waits for UI updates)

---

## M9 — SWA Config

---

### T-28 ✅

| Field | Value |
|-------|-------|
| **ID** | T-28 |
| **Title** | Create `staticwebapp.config.json` with security headers |
| **Agent** | ⚡ Developer |
| **Status** | ✅ Complete |
| **Milestone** | M9 — SWA Config |
| **Estimate** | 30 min |
| **Depends On** | T-01 |

**Description:**
Create `source/timelines-estimates/staticwebapp.config.json` configuring Azure Static Web Apps security headers and routing.

**Required security headers (applied to all routes `/*`):**
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Content-Security-Policy: default-src 'self'; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; connect-src 'none'`

**CSP notes:**
- `font-src 'self'` — Lato is self-hosted, no CDN needed
- `connect-src 'none'` — no external API calls in v1
- `'unsafe-inline'` for `style-src` is required for CSS Modules runtime injection by Vite

**Routing:**
- SPA fallback: all routes not matching a static file → serve `index.html`

**Done Criteria:**
- [ ] `staticwebapp.config.json` exists at project root
- [ ] All 5 security headers present
- [ ] CSP does not reference any external domains or CDN URLs
- [ ] SPA fallback route configured

---

### T-29 ✅

| Field | Value |
|-------|-------|
| **ID** | T-29 |
| **Title** | Full test suite final run — green gate |
| **Agent** | 🧪 Tester |
| **Status** | ✅ Complete |
| **Milestone** | M9 — SWA Config |
| **Estimate** | 15 min |
| **Depends On** | T-28, T-27, T-26, T-23, T-20, T-18, T-13, T-08 |

**Description:**
Run the complete test suite end-to-end as a final quality gate:

```bash
npm test -- --run --coverage
```

Review coverage report. Confirm:
- Overall coverage ≥ 85% (statements, branches, functions, lines)
- `src/engine/` coverage = 100%
- Zero failing tests
- Zero skipped tests (unless explicitly marked as known-skip with documented reason)

**Done Criteria:**
- [ ] `npm test -- --run --coverage` exits 0
- [ ] Overall coverage ≥ 85%
- [ ] `src/engine/` coverage = 100%
- [ ] Zero test failures
- [ ] Coverage report screenshot or output attached to task completion report

---

## M10 — Documentation

---

### T-30 ✅

| Field | Value |
|-------|-------|
| **ID** | T-30 |
| **Title** | Write `README.md` for the project |
| **Agent** | 📋 Documentor |
| **Status** | ✅ Complete |
| **Milestone** | M10 — Documentation |
| **Estimate** | 30 min |
| **Depends On** | T-29 |

**Description:**
Write `source/timelines-estimates/README.md` covering all operational and conceptual information:

1. **What it does** — brief description of the estimation tool and its purpose
2. **How to run locally** — `npm install`, `npm run dev`, open `localhost:5173`
3. **How to build** — `npm run build`, output in `dist/`
4. **How to run tests** — `npm test`, `npm test -- --run --coverage` for coverage
5. **Estimation model summary** — plain-language explanation of:
   - AI acceleration factor (what it does, default 70%)
   - Base hours philosophy (what FR-10A represents)
   - Rework buffer (default 10%)
   - How scope and complexity multiply estimates
6. **Deploying to Azure Static Web Apps** — link to `staticwebapp.config.json`, brief SWA deployment steps
7. **Browser requirements** — HTTPS required for Clipboard API; CSP policy means no third-party scripts load

**Done Criteria:**
- [ ] README.md exists at `source/timelines-estimates/README.md`
- [ ] All 7 sections present
- [ ] `npm run dev` and `npm run build` commands are accurate
- [ ] Estimation model explanation is accurate (matches engine behavior)
- [ ] No placeholder text or TODO items remain

---

## M11 — Security Audit

---

### T-31 ✅

| Field | Value |
|-------|-------|
| **ID** | T-31 |
| **Title** | OWASP Top 10 (Web) security audit |
| **Agent** | 🛡️ Auditor |
| **Status** | ✅ Complete |
| **Milestone** | M11 — Security Audit |
| **Estimate** | 45 min |
| **Depends On** | T-28, T-29 |

**Description:**
Perform OWASP Top 10 (Web) validation against the completed application. Specifically review:

1. **A01 — Broken Access Control:** No authentication required (by design — internal tool), confirm no sensitive routes exposed
2. **A02 — Cryptographic Failures:** No secrets, API keys, or PII stored; localStorage contains only form state
3. **A03 — Injection:** Review `export.ts` for any injection vectors in markdown output; confirm no `innerHTML` usage; confirm no dynamic `eval()`
4. **A04 — Insecure Design:** Confirm all input validation exists at component level; no client-side trust of stored values
5. **A05 — Security Misconfiguration:** Validate CSP in `staticwebapp.config.json` is restrictive; X-Frame-Options blocks clickjacking
6. **A06 — Vulnerable Components:** Run `npm audit` — report any High/Critical findings
7. **A07 — Auth Failures:** N/A — no auth in v1
8. **A08 — Software Integrity:** Confirm no CDN scripts; all assets self-hosted; no `integrity` hash gaps
9. **A09 — Logging Failures:** No `console.log` in production build that leaks sensitive data
10. **A10 — SSRF:** N/A — no server-side in v1

Produce `deliverables/timelines-estimates/AUDIT.md` with:
- Finding table (ID, Category, Severity, Description, Status)
- `npm audit` output summary
- Pass/Fail verdict per OWASP category
- Overall verdict: PASS (no Critical/High) or FAIL (Critical/High found, must remediate before release)

**Done Criteria:**
- [ ] `AUDIT.md` written to `deliverables/timelines-estimates/AUDIT.md`
- [ ] All 10 OWASP categories assessed
- [ ] No Critical or High severity findings blocking release
- [ ] `npm audit` output is clean or findings are triaged/documented
- [ ] Overall verdict recorded in AUDIT.md

---

## M12 — Release

---

### T-32 🔄

| Field | Value |
|-------|-------|
| **ID** | T-32 |
| **Title** | Stage, commit, and push to dev branch |
| **Agent** | 🚀 Release Manager |
| **Status** | 🔄 In progress |
| **Milestone** | M12 — Release |
| **Estimate** | 15 min |
| **Depends On** | T-30, T-31 |

**Description:**
Stage all files, create the initial commit, and push to the `dev` branch:

```bash
git add .
git commit -m "feat: initial implementation of TimeLines-Estimates estimation tool"
git push origin dev
```

Confirm:
- All application source files are staged
- `node_modules/` is excluded (`.gitignore` in place)
- `dist/` is excluded
- Commit message follows conventional commits format
- Push succeeds with no errors

**Done Criteria:**
- [ ] All source files committed to `dev` branch
- [ ] `node_modules/` and `dist/` not included in commit
- [ ] Commit message is `feat: initial implementation of TimeLines-Estimates estimation tool`
- [ ] Push to `dev` branch succeeds
- [ ] No errors or rejected pushes

---

*TASKS.md generated by 📌 Project Manager — 2026-04-04*
