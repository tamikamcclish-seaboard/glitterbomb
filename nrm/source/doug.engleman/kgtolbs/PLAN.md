# PLAN.md — Canada KG → LBS Order Management PoC

**Version:** 1.0  
**Date:** April 13, 2026  
**Status:** Draft — Pending Architect Review  
**Author:** ⚡ Developer (with 🧪 Tester contributing Section 9)

---

## Design Compliance Checklist

Per `design-principles/SKILL.md` — every PLAN.md must address DC1–DC9.

| # | Principle | This Plan |
|---|-----------|-----------|
| DC1 | Policy over Preference | Standards governing each component listed in Section 2; MUI used per design-system SKILL.md |
| DC2 | Build for Change | `KG_TO_LBS` constant in `conversionEngine.ts` (single location); precision type union extensible; export/EDI services accept clean interfaces |
| DC3 | DRY | All conversion math flows through `conversionEngine.ts`; `PrecisionSelector` reused in Dashboard, NewOrder, Settings; `OrderLineRow` reused for new-order and review-mode |
| DC4 | KISS | No state machine, no event bus, no complex abstractions — Context for precision, Router state for order flow; chosen because both are idiomatic React and match the linear single-order PoC flow |
| DC5 | YAGNI | Every component and service traces to at least one SPEC.md requirement cited in its design entry; no admin panel, no user management, no multi-tenant logic |
| DC6 | Separation of Concerns | Presentation: `screens/` + `components/`; Logic: `utils/conversionEngine.ts`; Services: `services/`; Data: `data/`; Types: `types/`; Context/state: `context/` |
| DC7 | Encapsulation | `conversionEngine.ts` exports only its public API; `auditService.ts` hides the in-memory array; screens consume services through typed function calls, not by reaching into service internals |
| DC8 | Loose Coupling | Screens depend on typed service interfaces, not implementation; `ediService` and `exportService` consume `OrderLine[]` + `Precision` — no knowledge of React state |
| DC9 | Single Source of Truth | `KG_TO_LBS`: `conversionEngine.ts` only; Seed catalog: `src/data/catalog.ts` only; Precision state: `PrecisionContext` only; Type definitions: `src/types/index.ts` only |

---

## 1. Architecture Overview

### Pattern

Layered SPA — no backend, no database:

```
  ┌─────────────────────────────────────────────────┐
  │  Presentation Layer                              │
  │  screens/ + components/                         │
  │  MUI v5, React Router v6, design-system tokens  │
  └──────────────────────┬──────────────────────────┘
                         │ calls
  ┌──────────────────────▼──────────────────────────┐
  │  Application State                              │
  │  PrecisionContext (global)                      │
  │  React Router state (order flow)                │
  └──────────────────────┬──────────────────────────┘
                         │ calls
  ┌──────────────────────▼──────────────────────────┐
  │  Service Layer                                  │
  │  services/ediService.ts                         │
  │  services/exportService.ts                      │
  │  services/auditService.ts                       │
  └──────────────────────┬──────────────────────────┘
                         │ calls
  ┌──────────────────────▼──────────────────────────┐
  │  Utility Layer (pure functions, no side effects) │
  │  utils/conversionEngine.ts (KG_TO_LBS SSOT)     │
  └──────────────────────┬──────────────────────────┘
                         │ reads
  ┌──────────────────────▼──────────────────────────┐
  │  Static Data                                    │
  │  data/catalog.ts + data/customers.ts            │
  └─────────────────────────────────────────────────┘
```

### Key Architectural Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Backend | None | NF7 scopes out auth/persistence; all computation is pure client-side math. PLATFORM.md confirms.|
| Global state | React Context (precision only) | Precision affects every screen simultaneously; Context is the minimal idiomatic solution. |
| Order flow state | React Router `navigate` state | Order data flows linearly (New → Review → Export/EDI). No need for global store — KISS. |
| Export libraries | Dynamic `import()` | SheetJS + jsPDF + docx total ~600 KB gzipped. Lazy-load on first export trigger protects time-to-interactive. |
| EDI output structure | `string[]` of segments, joined on render | Each segment is independently testable; joining is trivial; avoids pre-built string fragility. |

### Project Folder Structure

```
KGtoLBS/
├── src/
│   ├── components/           # Shared/reusable UI components
│   │   ├── AppShell/
│   │   ├── ConversionBadge/
│   │   ├── ConversionCalculator/
│   │   ├── ConversionFactorDisplay/
│   │   ├── EdiPanel/
│   │   ├── ExportCard/
│   │   ├── OrderLineRow/
│   │   ├── OrderLineTable/
│   │   ├── PrecisionSelector/
│   │   └── Toast/
│   ├── screens/              # Route-level page components
│   │   ├── DashboardScreen/
│   │   ├── NewOrderScreen/
│   │   ├── OrderReviewScreen/
│   │   ├── ExportScreen/
│   │   ├── EdiOutputScreen/
│   │   └── SettingsScreen/
│   ├── context/
│   │   └── PrecisionContext.tsx
│   ├── hooks/
│   │   ├── usePrecision.ts
│   │   ├── useOrderLines.ts
│   │   └── useToast.ts
│   ├── services/
│   │   ├── ediService.ts
│   │   ├── exportService.ts
│   │   └── auditService.ts
│   ├── utils/
│   │   └── conversionEngine.ts
│   ├── data/
│   │   ├── catalog.ts
│   │   └── customers.ts
│   ├── types/
│   │   └── index.ts
│   ├── theme/
│   │   └── seaboardTheme.ts
│   ├── App.tsx
│   └── main.tsx
├── e2e/                      # Playwright E2E tests
├── staticwebapp.config.json
├── vite.config.ts
├── vitest.config.ts
├── tsconfig.json
└── package.json
```

---

## 2. Tech Stack

| Technology | Version | Purpose | Standards Reference |
|-----------|---------|---------|---------------------|
| **React** | 18.x | UI component model | react-standards SKILL.md |
| **TypeScript** | 5.x (strict mode) | Type safety — mandatory for all frontend | react-standards SKILL.md |
| **Vite** | 5.x | Build tooling, dev server, HMR | PLATFORM.md Section 4 |
| **React Router** | 6.x | Multi-screen SPA navigation (6 screens) | PLATFORM.md Section 4 |
| **MUI (Material UI)** | 5.x | Component library per design system | design-system SKILL.md |
| **@mui/icons-material** | 5.x | Icon library — Material UI Icons | design-system SKILL.md |
| **SheetJS (`xlsx`)** | 0.18.x | Excel (.xlsx) export — F11, F14 | PLATFORM.md Section 4 |
| **jsPDF** | 2.5.x | PDF (.pdf) export — F13, F14 | PLATFORM.md Section 4 |
| **jsPDF-AutoTable** | 3.x | Table formatting in PDF | Companion to jsPDF |
| **`docx`** | 8.x | Word (.docx) export — F12, F14 | PLATFORM.md Section 4 |
| **`file-saver`** | 2.x | Browser download trigger for exports | Companion utility |
| **Vitest** | 1.x | Unit and component testing | testing-standards SKILL.md |
| **React Testing Library** | 14.x | DOM assertions for component tests | testing-standards SKILL.md |
| **Playwright** | 1.x | E2E tests covering all 6 user journeys | testing-standards SKILL.md |
| **`jsdom`** | via Vitest | Test environment for component tests | testing-standards SKILL.md |

### Applicable Standards

| Standard | Governing Source |
|----------|-----------------|
| React project structure | `react-standards/SKILL.md` |
| Design system tokens, MUI theming | `design-system/SKILL.md` |
| Security controls SC2/SC7/SC8/SC9/SC11/SC12/SC13 | `PLATFORM.md` Section 8 + `security-architecture/SKILL.md` |
| Design principles DRY/KISS/YAGNI/SoC | `design-principles/SKILL.md` |
| Test framework and coverage rules | `testing-standards/SKILL.md` |

---

## 3. Component Design

### 3.1 Screen Components (Route-Level)

> Each screen is a React component exported from `src/screens/<Name>/<Name>.tsx`.
> Screens are registered in the React Router config in `App.tsx`.

---

#### `DashboardScreen` — S1

**SPEC traces:** UJ-1, F2, F3  
**Purpose:** Application entry point. Hosts the ConversionCalculator widget and a Recent Orders table.

**Props:** None — reads `PrecisionContext`.

**Behavior:**
- Renders `ConversionCalculator` widget (kg input → lb output, active precision controls)
- Renders a "Recent Orders" table showing orders created in this session (from session state)
- "Start New Order" button navigates to `/new-order`
- Mobile layout: stacked card layout; ConversionCalculator on top, Recent Orders below

**Child components:** `ConversionCalculator`, `ConversionBadge`

---

#### `NewOrderScreen` — S2

**SPEC traces:** UJ-2, F7, F8, F10  
**Purpose:** Order line entry form with real-time kg → lb conversion.

**Props:** None — manages local order state via `useOrderLines` hook; reads `PrecisionContext`.

**Behavior:**
- Displays customer header: "Northern Protein Inc." (pre-populated from `customers.ts`)
- Displays order date (today's date, ISO format)
- Renders `PrecisionSelector` inline — changing precision immediately refreshes all lb columns (F10)
- Renders `OrderLineTable` with all 6 catalog items pre-loaded; qty column is editable
- Validates qty input on change: must be a non-negative integer; errors shown inline (F5)
- "Complete Order →" button is enabled only when at least one line has qty > 0
- On complete: navigates to `/review` with order state via `{ state: { lines, customer, orderDate, precision } }`
- Mobile layout: each item renders as a card instead of a table row

**Child components:** `PrecisionSelector`, `OrderLineTable`, `ConversionBadge`

---

#### `OrderReviewScreen` — S3

**SPEC traces:** UJ-3, UJ-4, F9, F14  
**Purpose:** Read-only order summary showing both KG and LB with totals and export actions.

**Props:** Receives order data from `useLocation().state` (passed from `NewOrderScreen`).

**Behavior:**
- Displays order header: customer name, order date, order number (`ORD-0001`), active precision readout
- Renders read-only `OrderLineTable` (no qty editing — `readOnly` prop)
- Totals row showing sum of extended KG and extended LB for all lines with qty > 0
- Export buttons: [↓ Excel] [↓ Word] [↓ PDF] — each calls `exportService` with current precision
- Export buttons show loading spinner during file generation; success Toast on completion; error Toast on failure
- "Complete Order →" navigates to `/edi` with same state (adds `status: 'complete'`)
- "← Back" navigates to `/new-order` — order state passed back via Router state

**Child components:** `OrderLineTable`, `ConversionBadge`, `Toast`

---

#### `ExportScreen` — S4

**SPEC traces:** UJ-4, F11, F12, F13, F14  
**Purpose:** Dedicated export format selection page with three ExportCard components.

**Props:** Receives order data from `useLocation().state`.

**Behavior:**
- Renders three `ExportCard` components in a responsive 3-column grid (stacked on mobile)
- If no order state is present (e.g., direct URL navigation), displays a message: "No order to export. Start a new order."
- Each card's download triggers the corresponding `exportService` function
- Toast notifications on download success or failure

**Child components:** `ExportCard`, `Toast`

---

#### `EdiOutputScreen` — S5

**SPEC traces:** UJ-5, UJ-6, F15, F16, F17, F18, F19  
**Purpose:** Displays generated EDI 855 and EDI 810 text with download buttons.

**Props:** Receives order data from `useLocation().state`.

**Behavior:**
- On mount: calls `ediService.generateEdi855()` and `ediService.generateEdi810()` with order lines and precision
- Renders two `EdiPanel` components side-by-side on desktop, stacked on mobile
- Each panel has a download button (saves as `.edi` text file via `file-saver`)
- Logs each EDI generation event via `auditService.logEvent()` (F21)
- Error: if generation throws, catch renders a user-facing Toast with generic error message (SC12)

**Child components:** `EdiPanel`, `Toast`

---

#### `SettingsScreen` — S6

**SPEC traces:** UJ-1, F2, F3, NF5  
**Purpose:** Configure default decimal precision and view the conversion factor constant.

**Props:** None — reads and writes `PrecisionContext`.

**Behavior:**
- Renders `PrecisionSelector` bound to `PrecisionContext`
- Renders `ConversionFactorDisplay` (read-only bordered box showing `1 kg = 2.20462262185 lbs`)
- "Save Settings" button updates context and shows success Toast
- Navigation from sidebar available at any time (UJ-1 step 1)

**Child components:** `PrecisionSelector`, `ConversionFactorDisplay`, `Toast`

---

### 3.2 Shared Components

> Exported from `src/components/<Name>/<Name>.tsx` with co-located `<Name>.test.tsx`.

---

#### `AppShell`

**SPEC traces:** All screens (layout wrapper)  
**Purpose:** Persistent layout: left sidebar navigation + application header + `<Outlet />` for routed content.

**Props:** None (uses React Router `<Outlet />`).

**Behavior:**
- Left sidebar (`<Drawer>` MUI): 6 nav items — Dashboard, New Order, Order Review, Export, EDI Output, Settings
- Active item highlighted with Primary Blue (`#02519B`)
- Header bar: app title "KG→LBS Orders", `ConversionBadge` showing active precision, Settings icon link
- Mobile: drawer collapses; hamburger menu icon (`<MenuIcon>`) toggles it
- Only one nav item active at a time; sidebar indicates current route via `useMatch`

**Design system:** Left-side navigation per design-system SKILL.md; Primary Blue for active state; `--color-header-bg: #F7FAFF` for header background.

---

#### `PrecisionSelector`

**SPEC traces:** F2, F3, F10  
**Purpose:** Radio group for selecting decimal precision — reused in Dashboard, NewOrder, and Settings.

**Props:**
```typescript
interface PrecisionSelectorProps {
  value: Precision;
  onChange: (p: Precision) => void;
  orientation?: 'horizontal' | 'vertical'; // default: 'horizontal'
}
```

**Behavior:**
- Three `<Radio>` options: "4 decimal places", "6 decimal places", "Full precision"
- Selecting a new value calls `onChange` immediately
- Consumer (screen or context) is responsible for propagating the change
- Each option shows a sample value: `(e.g. 27.5578)`, `(e.g. 27.557783)`, `(e.g. 27.5577827731)`
- WCAG: `<FormLabel>` and `aria-label` on the group, keyboard navigable

---

#### `ConversionBadge`

**SPEC traces:** F3 (active precision visible everywhere)  
**Purpose:** Compact chip displaying the currently active precision level.

**Props:**
```typescript
interface ConversionBadgeProps {
  precision: Precision;
}
```

**Behavior:**
- Renders an MUI `<Chip>` with label `"4dp"` | `"6dp"` | `"Full"` based on precision value
- Used in `AppShell` header and optionally in screen headings
- Color: info blue (`#2196F3`) per design system notification tokens

---

#### `ConversionCalculator`

**SPEC traces:** UJ-1, F1, F2, F3, F6  
**Purpose:** Standalone kg → lbs calculator widget for the Dashboard.

**Props:**
```typescript
interface ConversionCalculatorProps {
  precision: Precision;
  onPrecisionChange: (p: Precision) => void;
}
```

**Behavior:**
- Numeric text input for kg value (controlled, validates on change with `validateWeight()`)
- Displays computed lbs value using `formatLbs(convertKgToLbs(kg), precision)` — updates on every valid keystroke
- Displays formula: `lbs = kg × 2.20462262185`
- On invalid input: shows inline validation message per SC8/F5
- Logs conversion event to `auditService` on each valid computation (F20)
- Housed inside an MUI `<Card>` with `--color-card-bg: #F3F9FF`

---

#### `ConversionFactorDisplay`

**SPEC traces:** NF5 (single authoritative constant reference)  
**Purpose:** Read-only display of the `KG_TO_LBS` constant for user reference.

**Props:** None — reads `KG_TO_LBS` from `conversionEngine.ts` directly.

**Behavior:**
- Renders `1 kg = 2.20462262185 lbs` in a bordered read-only box (MUI `<Paper>` or outlined `<TextField>` with `readOnly`)
- Label: "Conversion Factor (read-only)"
- Value always reflects the authoritative constant — never hardcoded as a string in this component

---

#### `OrderLineTable`

**SPEC traces:** F7, F8, F9  
**Purpose:** Tabular display of all order lines with optional qty editing.

**Props:**
```typescript
interface OrderLineTableProps {
  lines: OrderLine[];
  precision: Precision;
  readOnly?: boolean;                                    // false for NewOrder, true for Review
  onQtyChange?: (itemId: string, qty: number) => void;  // required when readOnly=false
}
```

**Behavior:**
- Columns: Item #, Description, Qty (editable or static), Unit Weight KG, Unit Weight LBS (computed), Ext. Weight KG, Ext. Weight LBS
- All LBS columns computed via `formatLbs(convertKgToLbs(item.unitWeightKg) * qty, precision)` — never stored values
- Totals row at bottom: sums `extKg` and `extLbs` for lines with qty > 0
- When `readOnly=false`: qty input cells render `<TextField type="number">` with min=0 validation
- When `readOnly=true`: all cells are plain text (MUI `<TableCell>`)
- Mobile: columns collapse — extended weights shown on a second line within each row cell

---

#### `OrderLineRow`

**SPEC traces:** F7, F8, F5  
**Purpose:** Single row within `OrderLineTable`.

**Props:**
```typescript
interface OrderLineRowProps {
  item: OrderItem;
  qty: number;
  precision: Precision;
  readOnly?: boolean;
  onQtyChange?: (qty: number) => void;
}
```

**Behavior:**
- Displays all 7 data points per spec row: item#, description, qty, unit kg, unit lbs, ext kg, ext lbs
- KG and LBS values computed from `item.unitWeightKg` × `qty` using `conversionEngine`
- `qty` input validates onBlur: must be integer ≥ 0; error state shown on cell with MUI `error` prop
- Inline error message below qty input (never a stack trace or technical message — SC12)

---

#### `EdiPanel`

**SPEC traces:** F15, F16, F17, F18, F19  
**Purpose:** Dark monospace scrollable display panel for X12 EDI segment output.

**Props:**
```typescript
interface EdiPanelProps {
  title: string;      // e.g. "EDI 855 — Order Acknowledgement"
  segments: string[]; // array of X12 segment strings
  onDownload: () => void;
}
```

**Behavior:**
- Renders segments joined by `\n` in a `<Box>` with dark background (`#1e1e1e`), monospace font (MUI `fontFamily: 'monospace'`), overflow-y scrollable
- Download button below the panel, triggers `onDownload` prop
- `title` renders as a section header above the panel
- Min-height 300px; max-height 500px with scroll
- WCAG: `role="region"` with `aria-label` matching the title; text color white on dark background meets contrast standards

---

#### `ExportCard`

**SPEC traces:** F11, F12, F13, F14  
**Purpose:** Single export format card with icon, description, and download button.

**Props:**
```typescript
interface ExportCardProps {
  format: 'excel' | 'word' | 'pdf';
  onDownload: () => Promise<void>;
  disabled?: boolean;
}
```

**Behavior:**
- MUI `<Card>` with icon at top: `TableChartIcon` (Excel), `DescriptionIcon` (Word), `PictureAsPdfIcon` (PDF)
- Title: `"Excel (.xlsx)"` | `"Word (.docx)"` | `"PDF (.pdf)"`
- Description: brief sentence describing contents (both KG + LBS columns referenced)
- Primary download button triggers `onDownload`; shows `<CircularProgress>` during async operation
- `disabled` prop grays out the card and button when no order is loaded

---

#### `Toast` / `ToastProvider`

**SPEC traces:** F22, SC12  
**Purpose:** Session-wide notification system for success/error feedback on exports, EDI generation, and conversion failures.

**Props (Toast):**
```typescript
interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}
```

**Behavior:**
- `ToastProvider` wraps `AppShell` and manages an array of active notifications via `useReducer`
- Slides in from top per design system (MUI `<Snackbar>` with `anchorOrigin: { vertical: 'top', horizontal: 'center' }`)
- Auto-dismisses after 5 seconds; user can also dismiss manually
- `useToast()` hook exposes `showToast(type, message)` — called by screens
- Error messages are always generic (SC12): "Export failed. Please try again." — never exposes library errors or stack traces
- Design system colors: success `#4CAF50`, error `#F44336`, warning `#FF9800`, info `#2196F3`

---

### 3.3 Hooks

| Hook | Purpose | Consumes |
|------|---------|---------|
| `usePrecision()` | Convenience accessor for `PrecisionContext` | `PrecisionContext` |
| `useOrderLines(catalog)` | Manages `OrderLine[]` state for `NewOrderScreen`; returns lines + `setQty(id, qty)` + `reset()` | `catalog.ts` |
| `useToast()` | Exposes `showToast(type, message)`, consumed by any screen | `ToastProvider` context |

---

## 4. Data Model

All types defined in `src/types/index.ts`.

```typescript
// Precision options — F2
export type Precision = 4 | 6 | 'full';

// Catalog item — F23, NF5
export interface OrderItem {
  id: string;           // item number, e.g. "80137"
  description: string;
  unitWeightKg: number; // authoritative stored value in kg
}

// Customer master — F24
export interface Customer {
  id: string;
  name: string;
  country: string;
  currency: string;
  uomInbound: 'kg';
}

// A single order line: item with a quantity
export interface OrderLine {
  item: OrderItem;
  qty: number;          // integer ≥ 0; lines with qty=0 excluded from totals/exports
}

// Full session order object — constructed in NewOrderScreen, passed via Router state
export interface Order {
  id: string;                  // e.g. "ORD-0001"
  customer: Customer;
  orderDate: string;           // ISO date string, e.g. "2026-04-13"
  lines: OrderLine[];          // only lines with qty > 0
  precision: Precision;        // precision setting at time of completion
  status: 'draft' | 'complete';
}

// Audit log entry — F20, F21, F22, NF3
export interface AuditLogEntry {
  timestamp: string;           // ISO 8601 datetime, e.g. "2026-04-13T12:00:00.000Z"
  eventType: 'conversion' | 'export' | 'edi';
  itemId?: string;             // item number, for conversion events
  inputKg?: number;            // raw kg value, for conversion events
  outputLbs?: number;          // computed lbs result, for conversion events
  precision: Precision;        // precision setting active at event time
  exportFormat?: 'excel' | 'word' | 'pdf'; // for export events
  ediType?: '855' | '810';     // for EDI events
  orderRef?: string;           // order ID for export/EDI events
  success: boolean;
  errorMessage?: string;       // generic message only — no stack traces (SC12)
}
```

### Type Safety Notes

- `Precision` as a union type (`4 | 6 | 'full'`) ensures exhaustive handling in switch statements — unrecognized values produce a TypeScript compile error
- `qty` is typed `number` but validated at the UI boundary for non-negative integers (F5)
- `unitWeightKg` is always the stored value from `catalog.ts` — never a computed or rounded value (NF1)

---

## 5. Seed Data Strategy

### `src/data/catalog.ts` — Item Catalog (F23, NF5)

```typescript
import { OrderItem } from '../types';

export const CATALOG: OrderItem[] = [
  { id: '80137', description: 'Pork Shoulder Blade, Bone-In',     unitWeightKg: 12.50 },
  { id: '80245', description: 'Pork Loin, Centre Cut, Bone-In',   unitWeightKg: 8.75  },
  { id: '80312', description: 'Pork Belly, Skin-On',              unitWeightKg: 5.00  },
  { id: '80488', description: 'Ground Pork, Extra Lean (90/10)',   unitWeightKg: 20.00 },
  { id: '80521', description: 'Pork Back Ribs, Full Rack',        unitWeightKg: 3.25  },
  { id: '80634', description: 'Pork Tenderloin, Trimmed',         unitWeightKg: 1.80  },
];
```

### `src/data/customers.ts` — Customer Master (F24)

```typescript
import { Customer } from '../types';

export const DEFAULT_CUSTOMER: Customer = {
  id: 'NPI001',
  name: 'Northern Protein Inc.',
  country: 'Canada',
  currency: 'CAD',
  uomInbound: 'kg',
};
```

### Strategy Notes

- Both files are **TypeScript constants**, not JSON, so they benefit from type checking at compile time
- `CATALOG` is the single source of truth for all item weights (NF5). No component redefines item weights.
- `DEFAULT_CUSTOMER` is imported by `NewOrderScreen` to pre-populate the customer header (no user selection needed for PoC)
- No dynamic loading — seed data is bundled; if catalog changes, update the constant and redeploy

---

## 6. Service Layer

### 6.1 `src/utils/conversionEngine.ts` — Conversion Engine (NF1, NF4, NF5, F1–F6)

> Located in `utils/` (not `services/`) because these are **pure functions with no side effects**. They take numbers and return numbers/strings — no I/O, no external calls, no logging.

```typescript
export const KG_TO_LBS = 2.20462262185;  // NF5 — single authoritative constant

export type Precision = 4 | 6 | 'full';

// F1: Applies the full-precision factor. Never rounds intermediate result. (NF1)
export function convertKgToLbs(kg: number): number

// F2, F3: Formats a pre-computed lbs value to the requested precision string.
// Consumers MUST call convertKgToLbs first, then formatLbs — never pass a raw kg. (F4)
export function formatLbs(lbs: number, precision: Precision): string

// F5: Validates that a weight is usable — non-zero, positive, finite number.
export function validateWeight(kg: number): boolean

// Utility: Formats a kg value to 4 decimal places for display.
export function formatKg(kg: number): string
```

**Double-conversion prevention (F4):** `convertKgToLbs` is designed to receive only raw kg values. The naming convention and JSDoc make the intent explicit. There is no "convert lbs to lbs" path in the codebase — all stored values in `OrderItem.unitWeightKg` are always kg.

**Precision implementation:**
- `precision = 4`: `lbs.toFixed(4)`
- `precision = 6`: `lbs.toFixed(6)`
- `precision = 'full'`: `lbs.toFixed(11)` — preserves all 11 significant digits of `KG_TO_LBS`

---

### 6.2 `src/services/ediService.ts` — EDI Generation (F15–F19)

```typescript
import { OrderLine, Precision } from '../types';

// F15, F17, F18, F19: Generates X12 EDI 855 (Purchase Order Acknowledgement)
export function generateEdi855(
  lines: OrderLine[],
  precision: Precision,
  orderRef: string,   // e.g. "ORD-0001"
  date: string        // ISO date "2026-04-13"
): string[]           // array of X12 segment strings

// F16, F17, F18, F19: Generates X12 EDI 810 (Invoice)
export function generateEdi810(
  lines: OrderLine[],
  precision: Precision,
  orderRef: string,
  date: string
): string[]
```

**EDI structure — 855:**

```
ISA*00*          *00*          *ZZ*SEABOARD       *ZZ*NPI001         *{date}*{time}*^*00401*000000001*0*P*>
GS*PR*SEABOARD*NPI001*{date}*{time}*1*X*004010
ST*855*0001
BAK*00*AC*{poRef}*{date}
  [per line:]
  PO1*{seq}*{qty}*LB*{unitPrice}*VC*{itemId}
  MEA*WT*G*{extLbs}*LB
  MEA*WT*G*{extKg}*KG
CTT*{lineCount}
SE*{segCount}*0001
GE*1*1
IEA*1*000000001
```

**EDI structure — 810:**

```
ISA*00*          *00*          *ZZ*SEABOARD       *ZZ*NPI001         *{date}*{time}*^*00401*000000001*0*P*>
GS*IN*SEABOARD*NPI001*{date}*{time}*1*X*004010
ST*810*0001
BIG*{date}*INV-0001**{poRef}
  [per line:]
  IT1*{seq}*{qty}*LB*{unitPrice}*VC*{itemId}
  MEA*WT*G*{extLbs}*LB
  MEA*WT*G*{extKg}*KG
TDS*{totalAmountCents}
CTT*{lineCount}
SE*{segCount}*0001
GE*1*1
IEA*1*000000001
```

**EDI Notes:**
- Segment delimiter: `~` (appended to each segment string)
- Element separator: `*`
- Sub-element separator: `>`  (per ISA16)
- Weight values in MEA segments use `formatLbs` / `formatKg` with active precision (F18)
- Unit prices: placeholder `0` for PoC (OQ-3 resolution — see Decision Log)
- Field width: weight values capped at 6 decimal places in EDI fields even when full-precision is selected (OQ-2 resolution)

---

### 6.3 `src/services/exportService.ts` — Document Export (F11–F14)

```typescript
import { OrderLine, Customer, Precision } from '../types';

// F11, F14: Generates and downloads order as .xlsx
export async function exportToExcel(
  lines: OrderLine[],
  precision: Precision,
  customer: Customer,
  orderRef: string
): Promise<void>

// F12, F14: Generates and downloads order as .docx
export async function exportToWord(
  lines: OrderLine[],
  precision: Precision,
  customer: Customer,
  orderRef: string
): Promise<void>

// F13, F14: Generates and downloads order as .pdf
export async function exportToPdf(
  lines: OrderLine[],
  precision: Precision,
  customer: Customer,
  orderRef: string
): Promise<void>
```

**Columns in all export formats:** Item #, Description, Qty, Unit Weight KG, Unit Weight LBS, Ext. Weight KG, Ext. Weight LBS. Numeric values derived from `conversionEngine` using the precision active at time of export (F14 — values must match on-screen values exactly).

**Dynamic import pattern:**
```typescript
// Each function lazy-loads its library at first invocation
const { utils, writeFile } = await import('xlsx'); // SheetJS
const { jsPDF } = await import('jspdf');
const { Document, Packer } = await import('docx');
```

**File naming:** `order-{orderRef}-{YYYYMMDD}.xlsx` / `.docx` / `.pdf`

**Logging:** Each function calls `auditService.logEvent({ eventType: 'export', ... })` after successful generation and on error (F21, F22).

---

### 6.4 `src/services/auditService.ts` — Audit Log (F20, F21, F22, NF3, SC11)

```typescript
import { AuditLogEntry } from '../types';

// Session-only in-memory store (NF7, PLATFORM.md Section 3)
const log: AuditLogEntry[] = [];

export function logEvent(entry: Omit<AuditLogEntry, 'timestamp'>): void
// Appends entry with auto-generated ISO timestamp. Also calls console.log() (OQ-6 resolution).

export function getAuditLog(): Readonly<AuditLogEntry[]>
// Returns a readonly snapshot — callers cannot mutate the log array.

export function clearAuditLog(): void
// Resets the in-memory log. Used in tests only — not exposed in production UI.
```

**Notes:**
- `log` is a module-level singleton array — no React state, no external storage
- `console.log()` is called for each entry per OQ-6 (browser console sufficient for PoC)
- `errorMessage` fields contain only generic human-readable text per SC12 — never a `Error.stack` or internal class name

---

## 7. Infrastructure

### Azure Static Web Apps

| Setting | Value |
|---------|-------|
| Hosting | Azure Static Web Apps (Free tier sufficient for PoC) |
| App location | `/` (project root) |
| Build output | `dist/` |
| API location | N/A — no API |
| Routes | SPA fallback to `/index.html` |

### `staticwebapp.config.json`

```json
{
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": ["/assets/*", "/favicon.ico"]
  },
  "globalHeaders": {
    "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; object-src 'none';",
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
  },
  "mimeTypes": {
    ".edi": "text/plain"
  }
}
```

**CSP Rationale (SC9):**
- `script-src 'self'` — blocks inline script injection (XSS mitigation)
- `frame-ancestors 'none'` — prevents clickjacking
- `object-src 'none'` — eliminates Flash/plugin attack surface
- `'unsafe-inline'` for styles is required by MUI's CSS-in-JS (emotion); acceptable for PoC given no user-controlled style input

### `vite.config.ts` Highlights

```typescript
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,   // no source maps in production (SC12)
    rollupOptions: {
      output: {
        manualChunks: {
          // Separate vendor chunks for lazily-loaded export libraries
          // (libraries themselves use dynamic import — these chunks only
          //  load when the user first triggers an export)
        }
      }
    }
  }
});
```

### `tsconfig.json` Requirements

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "noUncheckedIndexedAccess": true
  }
}
```

---

## 8. Security

Governing reference: `PLATFORM.md` Section 8, `security-architecture/SKILL.md`.

| Control | Code Location | OWASP | Implementation |
|---------|--------------|-------|----------------|
| **SC2 — Observability** | `auditService.ts` | — | In-memory log + `console.log()` for every conversion/export/EDI event (F20/F21/F22) |
| **SC7 — XSS Prevention** | Throughout React JSX | A03 | React JSX auto-escapes all variables inserted into DOM. No `dangerouslySetInnerHTML`. No `eval()`. |
| **SC8 — Input Validation** | `conversionEngine.validateWeight()`, `OrderLineRow` qty validation | A03 | `validateWeight` rejects zero/negative/non-numeric at the utility layer. Qty inputs reject non-integers at the component layer. Both validate before any computation (F5). |
| **SC9 — Least Exposure** | `staticwebapp.config.json` | A05 | CSP headers restrict script sources; no server endpoints exposed; SWA serves static assets only. |
| **SC11 — Auditability** | `auditService.ts`, all service callers | — | Every conversion, export, EDI event logged (F20/F21/F22) with timestamp, inputs, outputs, precision, success/failure |
| **SC12 — Fail Securely** | All `catch` blocks in services, `Toast` component | A05 | Catch blocks log detailed errors to `auditService` (internal), surface only generic messages to UI via Toast |
| **SC13 — Data Protection** | `auditService.ts`, no localStorage calls | A02 | No PII handled; no data written to localStorage, cookies, or external service; session resets on refresh per NF7 |
| **SC14 — Automation** | CI pipeline (Platform Engineer) | — | GitHub Actions gate: `npm run lint` + `npm test` must pass before SWA deploy |
| **SC15 — App Security** | `conversionEngine.ts`, `OrderLineRow` | A03 | All user-supplied values (kg input, qty) validated before use in computation or EDI generation |

### Explicitly N/A for This PoC

| Control | Reason |
|---------|--------|
| SC1 — Authentication | NF7 explicit scope-out. Production path: Entra ID + MSAL. |
| SC3 — Separation of Duties | No service principals, no DB credentials, no server-side roles |
| SC4 — Least Privilege | No RBAC or privilege model exists for a fully static SPA |
| SC5 — Zero Trust / JWT | No auth tokens per NF7 |
| SC10 — Identity Provider | N/A for PoC |

---

## 9. Testing Strategy

> **🧪 Tester-contributed section.** Governing standard: `testing-standards/SKILL.md`.

### Framework Stack

| Level | Framework | Config |
|-------|-----------|--------|
| **Unit & Component** | Vitest + React Testing Library | `vitest.config.ts`, test environment: `jsdom` |
| **E2E** | Playwright | `playwright.config.ts`, base URL: `http://localhost:5173` |

### File Organization

```
src/
├── utils/
│   └── conversionEngine.test.ts         # Unit — F1-F6
├── services/
│   ├── ediService.test.ts               # Unit — F15-F19
│   ├── exportService.test.ts            # Unit — F11-F14
│   └── auditService.test.ts             # Unit — F20-F22
├── components/
│   ├── PrecisionSelector/
│   │   └── PrecisionSelector.test.tsx   # Component — F2, F3, F10
│   ├── OrderLineRow/
│   │   └── OrderLineRow.test.tsx        # Component — F7, F8, F5
│   └── ConversionCalculator/
│       └── ConversionCalculator.test.tsx # Component — F1, F5
├── screens/
│   ├── NewOrderScreen/
│   │   └── NewOrderScreen.test.tsx      # Component integration — F7-F10
│   └── EdiOutputScreen/
│       └── EdiOutputScreen.test.tsx     # Component integration — F15-F19
e2e/
├── uj1-precision.spec.ts                # E2E — UJ-1
├── uj2-new-order.spec.ts                # E2E — UJ-2
├── uj3-order-review.spec.ts             # E2E — UJ-3
├── uj4-export.spec.ts                   # E2E — UJ-4
├── uj5-edi-855.spec.ts                  # E2E — UJ-5
├── uj6-edi-810.spec.ts                  # E2E — UJ-6
```

### Unit Tests

#### `conversionEngine.test.ts` — Critical Path (NF4, F1–F6)

Coverage target: **≥ 90%** for this file. This is the most critical testable unit in the entire application.

| Test | Verifies | SPEC Ref |
|------|---------|---------|
| `convertKgToLbs(1) === 2.20462262185` | Full-precision constant correct | F1 |
| `convertKgToLbs(12.50) === 27.557782773125` | Known item weight (80137) | F1, F6 |
| `formatLbs(27.557782773125, 4) === '27.5578'` | 4dp rounding | F2 |
| `formatLbs(27.557782773125, 6) === '27.557783'` | 6dp rounding | F2 |
| `formatLbs(27.557782773125, 'full') === '27.55778277313'` | Full precision — all digits | F2 |
| Same input + precision → same output (called 10× determinism check) | Deterministic results | F6 |
| `validateWeight(0)` returns `false` | Reject zero | F5 |
| `validateWeight(-1)` returns `false` | Reject negative | F5 |
| `validateWeight(NaN)` returns `false` | Reject non-numeric | F5 |
| `validateWeight(0.001)` returns `true` | Accept small positive | F5 |
| No intermediate rounding: `formatLbs(convertKgToLbs(20), 4)` equals `44.0925` (not `44.0924`) | NF1 — compute first, round last | NF1 |
| All 6 catalog items convert to their SPEC Section 7 full-precision values | Seed data accuracy | F1, F23 |

> **Double-conversion note (F4):** `convertKgToLbs` receives a raw number; TypeScript types and naming conventions prevent passing an already-converted lbs value. A test confirms that passing the output of `convertKgToLbs` back into itself produces an obviously wrong result (i.e., the function does not detect double-conversion — the prevention is architectural, not runtime).

#### `ediService.test.ts` — EDI Structure (F15–F19)

| Test | Verifies | SPEC Ref |
|------|---------|---------|
| 855 output contains `ST*855` segment | Transaction set identifier | F15 |
| 855 output contains `BAK*00*AC` segment | Acknowledgement code | F15 |
| 855 `PO1` segment per line count matches input lines | Line completeness | F17 |
| Each 855 PO1 line has two MEA segments: one `*LB` and one `*KG` | Dual-unit requirement | F17 |
| MEA LB value matches `formatLbs(convertKgToLbs(kg) × qty, precision)` | Numeric accuracy | F18 |
| MEA KG value matches `formatKg(kg × qty)` | Numeric accuracy | F18 |
| 855 starts with `ISA` and ends with `IEA` | Valid envelope | F19 |
| 855 segment delimiter is `~` on every segment | Structural validity | F19 |
| 810 output contains `ST*810` and `BIG` segments | Transaction set identifier | F16 |
| 810 `IT1` segment per line; each has dual MEA | Dual-unit requirement | F17 |
| All three precision modes produce correct MEA values | F18 compliance | F18 |

#### `exportService.test.ts` — File Generation (F11–F14)

| Test | Verifies | SPEC Ref |
|------|---------|---------|
| `exportToExcel` calls `file-saver` with a `Blob` | File delivered | F11 |
| Excel workbook contains both Unit KG and Unit LBS columns | Contents F14 | F14 |
| Excel LBS cell value matches `formatLbs(convertKgToLbs(kg), precision)` | Numeric match | F14 |
| `exportToWord` produces a `Blob` with `.docx` MIME type | File delivered | F12 |
| `exportToPdf` produces a `Blob` with `.pdf` MIME type | File delivered | F13 |
| Export with `precision=4` rounds to 4dp in all three formats | Precision consistency | F14 |
| `auditService.logEvent` called on successful export | Audit requirement | F21 |
| `auditService.logEvent` with `success: false` called on export error | Error logging | F22 |

#### `auditService.test.ts` — Event Logging (F20–F22, NF3)

| Test | Verifies | SPEC Ref |
|------|---------|---------|
| `logEvent` appends to `getAuditLog()` | Log grows on event | F20 |
| Log entry contains `timestamp`, `eventType`, `precision`, `success` | Required fields | NF3 |
| `logEvent` on conversion event includes `itemId`, `inputKg`, `outputLbs` | F20 fields | F20 |
| `logEvent` on EDI event includes `ediType`, `orderRef` | F21 fields | F21 |
| `logEvent` on error sets `success: false` and `errorMessage` defined | F22 handling | F22 |
| `getAuditLog()` returns a readonly copy (mutation attempt does not affect internal state) | Encapsulation | SC11 |

### Component Tests

#### `PrecisionSelector.test.tsx` (F2, F3, F10)

- Renders three radio options with correct labels
- Selecting "6 decimal places" calls `onChange` with `6`
- Selecting "Full precision" calls `onChange` with `'full'`
- Selected option is visually indicated (`aria-checked`)
- Keyboard navigation: Tab + Arrow keys cycle through options

#### `OrderLineRow.test.tsx` (F7, F8, F5)

- Renders Item #, Description, Qty input, KG, LBS columns
- LBS value updates when qty input changes from 1 to 2
- LBS value uses `formatLbs(convertKgToLbs(unitKg) × qty, precision)` — not a hardcoded value
- Entering `0` qty shows zero lbs
- Entering `-1` in qty shows validation error
- Entering `abc` in qty shows validation error

#### `ConversionCalculator.test.tsx` (F1, F5)

- Initial state: empty input, lbs shows `0`
- Valid input `12.5`: lbs displays `27.5577827731` (full precision default)
- Valid input `12.5` with precision `4`: lbs displays `27.5578`
- Invalid input `0`: validation error message visible
- Invalid input `-5`: validation error message visible
- Invalid input `abc`: validation error message visible

#### `NewOrderScreen.test.tsx` (F7–F10, Integration)

- All 6 catalog items render on mount
- Changing qty on item 80137 to 2 updates both Ext. KG and Ext. LBS columns
- Totals row sums correctly when multiple items have qty > 0
- Changing precision selector immediately updates all LBS values (F10)
- "Complete Order →" button is disabled when all qtys are 0
- "Complete Order →" button navigates to `/review` when at least one qty > 0

#### `EdiOutputScreen.test.tsx` (F15–F19, Integration)

- Renders EDI 855 panel title and content on mount with mock order state
- Renders EDI 810 panel title and content
- Both panels display content when order state is valid
- Download button calls `onDownload` handler
- renders gracefully (no crash) if order state is missing

### E2E Tests (Playwright)

Each E2E test file covers one user journey end-to-end in a real browser.

| File | Journey | Key Assertions |
|------|---------|---------------|
| `uj1-precision.spec.ts` | UJ-1 | Change precision on Dashboard; ConversionCalculator output refreshes immediately |
| `uj2-new-order.spec.ts` | UJ-2 | Navigate to New Order; enter qty; LBS column auto-updates; Complete Order navigates to Review |
| `uj3-order-review.spec.ts` | UJ-3 | Review screen shows correct customer, date, both KG and LBS columns, totals row |
| `uj4-export.spec.ts` | UJ-4 | Click Download Excel in Export screen; browser download dialog triggered (file name matches pattern) |
| `uj5-edi-855.spec.ts` | UJ-5 | Complete order; EDI screen shows 855 panel with `ST*855` and `MEA` segments visible |
| `uj6-edi-810.spec.ts` | UJ-6 | EDI screen shows 810 panel with `ST*810` and `BIG` segment visible |

### Coverage Targets

| Module | Coverage Target | Rationale |
|--------|----------------|-----------|
| `conversionEngine.ts` | **≥ 90% line coverage** | Critical path — all conversion math. NF4 explicit requirement. |
| `ediService.ts` | **≥ 80% line coverage** | EDI structural correctness is high-risk (F19) |
| `exportService.ts` | **≥ 70% line coverage** | File generation verified; PDF internals rely on jsPDF |
| `auditService.ts` | **≥ 90% line coverage** | Simple module; high coverage achievable |
| Components | **80%+ critical paths** | Happy path + primary error state per component |
| E2E | **One test per UJ** | All 6 user journeys from SPEC.md covered |

### Pass Gate

**100% of tests must pass before any release.** Per `testing-standards/SKILL.md` Rule T2 and T4:
- CI pipeline (`npm test`) gates on all unit + component tests
- Playwright E2E suite runs against the production Vite preview build (`npm run preview`) before SWA deploy
- Any regression blocks the release (T6)

### Specifiers for Each Test

All tests include a comment referencing the SPEC.md requirement they validate:

```typescript
// Verifies: SPEC.md F1, F6 — deterministic full-precision conversion
test('convertKgToLbs(12.50) returns 27.557782773125', () => { ... });
```

---

## 10. Deployment

### Local Development

```bash
npm install
npm run dev          # Vite dev server — http://localhost:5173 with HMR
```

### Local Test

```bash
npm run test         # Vitest unit + component tests (watch mode)
npm run test:run     # Single-pass test run (CI mode)
npm run test:e2e     # Playwright E2E against running dev server
```

### Production Build

```bash
npm run build        # Outputs to dist/ — Vite bundles TypeScript, tree-shakes, minifies
npm run preview      # Serves dist/ locally for pre-deploy E2E validation
```

### Azure SWA Deployment (Platform Engineer owns CI/CD)

The GitHub Actions workflow (auto-generated by SWA) runs on push to `main`:

```yaml
steps:
  - npm ci
  - npm run lint          # SC14 gate
  - npm run test:run      # SC14 gate — all unit + component tests
  - npm run build         # Vite build → dist/
  - Deploy dist/ to SWA   # Platform Engineer configures SWA resource
```

**Handoff:** ⚡ Developer delivers application code. 🏗️ Platform Engineer provisions the Azure SWA resource and configures the GitHub Actions workflow. 🚀 Release Manager is the only agent who triggers a `git push`.

---

## 11. Risks & Mitigations

| # | Risk | Likelihood | Impact | Mitigation |
|---|------|-----------|--------|-----------|
| R1 | **EDI field width cap** — Full precision (11dp) may exceed X12 field width for MEA weight values (OQ-2) | Medium | Low | Cap EDI weight fields at 6 decimal places, stored as a named constant `EDI_WEIGHT_PRECISION = 6` in `ediService.ts`. Document as intentional PoC behavior. |
| R2 | **jsPDF table layout quality** — jsPDF basic API produces plain text, not structured tables | Medium | Medium | Use `jspdf-autotable` plugin for all tabular content in PDF export. Produces bordered, column-aligned tables meeting the Order Summary format. |
| R3 | **docx API learning curve** — `docx` library uses document object model, not HTML/template | Low | Low | Build Word export as simple `Document` with one `Table` — no complex styles. Keep implementation minimal per KISS. |
| R4 | **Session state loss on refresh** (OQ-4) — Order in progress lost if user refreshes | High | Low (PoC) | Accepted per NF7. Display a visible "Session only — data will be lost on refresh" notice in the AppShell header during an active order. |
| R5 | **Bundle size** — SheetJS + jsPDF + docx bundled eagerly could exceed 1MB initial JS | Medium | Medium | Dynamic `import()` for all three libraries. Libraries load only on first export trigger, not at app startup. |
| R6 | **Precision rounding correctness** — incorrect intermediate rounding would violate NF1 | Low | High | `conversionEngine.ts` always applies full-precision multiply first, rounds only at format step. Unit tests verify all 6 catalog items at all three precision modes against known-correct expected values from SPEC Section 7. |
| R7 | **EDI 810 unit price placeholder** — OQ-3 unresolved for pricing data | Medium | Low (PoC) | Seed a `unitPriceCad` field on `OrderItem` with PoC placeholder values. EDI 810 `IT1` segment uses this value. CSR screen shows it as editable for PoC flexibility without architectural change. |

---

## 12. Decision Log

| # | Decision | Alternatives Considered | Rationale |
|---|----------|------------------------|-----------|
| DL1 | **PrecisionContext global; Router state for order flow** | Single global OrderContext; Zustand | Precision is cross-cutting (all screens); Router state is a clean KISS choice for linear new→review→export flow. No shared order state between unrelated routes. |
| DL2 | **MUI v5 as component library** | Radix UI, custom CSS, Tailwind | Design system SKILL.md specifies MUI components and Material Icons. Consistency over preference. |
| DL3 | **`conversionEngine.ts` in `utils/`, not `services/`** | Flat `services/conversionEngine.ts` | Pure functions with no side effects — no I/O, no external calls. Convention: services communicate with external concerns (file system, audit log). Utils are pure math. |
| DL4 | **Dynamic `import()` for export libraries** | Eager bundle; code splitting by route | Export libraries total ~600+ KB. PoC time-to-interactive matters. Dynamic import is idiomatic; Vite handles it cleanly. |
| DL5 | **EDI returned as `string[]`, joined on render** | Pre-built `string`; `Map<string, string>` | Individual segments are independently unit-testable. Joining is a one-liner. Pre-built strings hide the segment structure. |
| DL6 | **All 6 catalog items shown in `OrderLineTable` (qty=0 = not ordered)** | Add/remove rows UI | Prototype S2 shows all 6 items pre-loaded. Add/remove UX adds complexity (YAGNI) for a known fixed catalog. |
| DL7 | **`auditService` as module-level singleton (no React state)** | React Context; Zustand | Audit log has no UI subscribers. No reactive rendering needed. Module singleton is the simplest correct design — components call `logEvent()` as a fire-and-forget side effect. |
| DL8 | **EDI weight fields capped at 6dp despite full-precision mode** (OQ-2) | Pass full 11dp directly | X12 MEA elements have practical field widths. 6dp is sufficient for EDI precision requirements and avoids potential transmission errors. Documented as OQ-2 resolution. |
| DL9 | **Unit price = placeholder `0` in EDI 810** (OQ-3) | Block EDI 810 generation; require price input | PoC scope. Stakeholder needs to provide price data model for production. Placeholder keeps the PoC complete. |
| DL10 | **No `localStorage` persistence** | localStorage for order state | NF7 explicitly states data need not persist between sessions. PLATFORM.md confirms this is accepted PoC behavior. localStorage adds state management surface area with no requirement to justify it. |

---

*End of PLAN.md*
