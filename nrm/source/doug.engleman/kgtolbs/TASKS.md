# TASKS.md — Canada KG → LBS Order Management PoC

**Version:** 1.0  
**Date:** April 13, 2026  
**Author:** 📌 Project Manager  
**Status:** ✅ Complete — All 28 tasks done, 115 tests passing

---

## Progress

| Metric | Count |
|--------|-------|
| Total Tasks | 28 |
| ✅ Complete | 28 |
| 🔄 In Progress | 0 |
| ⬜ Remaining | 0 |

---

## Milestone 1 — Project Scaffold & Conversion Engine

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ⚡ Developer | Scaffold React + TypeScript + Vite project at `source/kgtolbs/frontend/` with React Router v6, MUI v5, and all export library dependencies (xlsx, jspdf, jspdf-autotable, docx, file-saver) | `npm run build` exits 0; `npm run lint` exits 0 | ✅ |
| 2 | ⚡ Developer | Create TypeScript types (`src/types/index.ts`): `Precision`, `OrderItem`, `OrderLine`, `AuditLogEntry` | TypeScript compiles with `strict: true`, no errors | ✅ |
| 3 | ⚡ Developer | Implement `src/utils/conversionEngine.ts`: `KG_TO_LBS = 2.20462262185`, `convertKgToLbs`, `formatLbs` (all 3 precision modes), `validateWeight`, `formatKg` | Module exports all functions; compiles clean | ✅ |
| 4 | ⚡ Developer | Create seed data: `src/data/catalog.ts` (6 items from SPEC Section 7) and `src/data/customers.ts` (Northern Protein Inc.) | Data matches SPEC Section 7 exactly; TypeScript typed | ✅ |
| 5 | ⚡ Developer | Create `src/context/PrecisionContext.tsx`: `Precision` type, `PrecisionProvider`, `usePrecision` hook | Context renders without error; `usePrecision()` returns `[precision, setPrecision]` | ✅ |
| 6 | 🧪 Tester | Write and run unit tests for `conversionEngine.ts`: all 6 seed items × 3 precision modes = 18 conversion tests; validate/reject boundary tests; double-conversion prevention test | Vitest reports 100% pass; ≥90% coverage on `conversionEngine.ts` | ✅ |

---

## Milestone 2 — App Shell & Navigation

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 7 | ⚡ Developer | Create `AppShell` component with MUI `Drawer` sidebar, fixed app bar (gradient blue #02519B header per design-system), active nav highlighting, mobile hamburger + backdrop overlay | App renders all 6 nav items; active item highlighted; mobile drawer open/close works | ✅ |
| 8 | ⚡ Developer | Create `PrecisionSelector` shared component (radio group: 4 / 6 / Full buttons, calls `setPrecision` from context); create `ConversionBadge` shared component (shows active precision label) | Precision changes propagate globally via context; badge text updates | ✅ |
| 9 | ⚡ Developer | Wire React Router v6 routes: `/`, `/order`, `/review`, `/export`, `/edi`, `/settings`; all routes render inside AppShell outlet | Navigating to each route renders the correct screen; no 404s | ✅ |
| 10 | 🧪 Tester | Write component tests for `AppShell` navigation and `PrecisionSelector`: clicking each nav item renders correct screen; changing precision updates `ConversionBadge` | Vitest + RTL reports 100% pass | ✅ |

---

## Milestone 3 — Dashboard & Conversion Calculator

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 11 | ⚡ Developer | Implement `DashboardScreen`: stat cards (conversion factor, catalog count, active precision), `ConversionCalculator` widget (kg input → real-time lb output via `convertKgToLbs` + `formatLbs`), recent orders stub table | Real-time conversion updates on every keystroke; precision change refreshes result immediately | ✅ |
| 12 | 🧪 Tester | Test `ConversionCalculator`: typing 12.5 → shows 27.5577827731 (full), 27.557783 (6dp), 27.5578 (4dp); zero/negative inputs show error state | RTL test 100% pass | ✅ |

---

## Milestone 4 — New Order Screen

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 13 | ⚡ Developer | Implement `NewOrderScreen`: customer display (Northern Protein Inc.), date picker, `PrecisionSelector` at top, `OrderLineTable` with all 6 seed items. Each row: checkbox, item#, description, qty input, kg (read-only), lbs (auto-calculated read-only), ext kg, ext lbs. | Real-time kg→lb calc on qty change; precision change refreshes all lb columns immediately | ✅ |
| 14 | ⚡ Developer | Implement `OrderLineTable` input validation: reject zero/negative qty (red border + error message); reject non-numeric; "Complete Order" button disabled if no items selected | Validation fires on blur and on Complete Order click; error messages displayed per SPEC F5 | ✅ |
| 15 | ⚡ Developer | Wire "Complete Order" → pass `OrderLine[]` via React Router navigate state to `/review` | Order lines appear in review with correct computed values; back navigation returns to order with state preserved | ✅ |
| 16 | 🧪 Tester | Test `NewOrderScreen`: enter qty 2 for 80137 → ext lbs = 55.1155655463 (full precision); change precision to 4 → updates to 55.1156; Complete Order with empty selection shows error | RTL test 100% pass | ✅ |

---

## Milestone 5 — Order Review & Audit Log

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 17 | ⚡ Developer | Implement `OrderReviewScreen`: read-only order header (customer, date, precision badge), order lines table (both kg and lb columns), totals row, export buttons (Excel, Word, PDF), "Generate EDI" button | Totals match sum of all line extended weights; precision badge reflects active setting | ✅ |
| 18 | ⚡ Developer | Implement `src/services/auditService.ts`: in-memory `AuditLogEntry[]`, `logEvent()`, `getAuditLog()`. Call `logEvent` on every conversion event in `NewOrderScreen` and every EDI/export action. | `getAuditLog()` returns entries after order completion; each entry has timestamp, itemId, inputKg, outputLbs, precision, success | ✅ |
| 19 | 🧪 Tester | Test `OrderReviewScreen`: navigate from NewOrder with 2 items → verify both appear; total kg and total lbs match hand-calculated expected values at all 3 precision modes | RTL test 100% pass | ✅ |

---

## Milestone 6 — Export Service

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 20 | ⚡ Developer | Implement `src/services/exportService.ts`: `exportToExcel(lines, precision)` using SheetJS — columns: Item#, Description, Qty, Unit KG, Unit LBS, Ext KG, Ext LBS; `exportToWord(lines, precision)` using docx; `exportToPdf(lines, precision)` using jsPDF + autoTable. All trigger browser download via file-saver. | Each function triggers a download without throwing; downloaded file contains both kg and lbs columns | ✅ |
| 21 | ⚡ Developer | Wire export buttons in `OrderReviewScreen` and `ExportScreen` to `exportService`; show success/error toast after each. | Clicking each button triggers download + toast "Export generated successfully" | ✅ |
| 22 | 🧪 Tester | Test `exportService`: mock file-saver; call each function with 2 order lines; assert SheetJS worksheet has both KG and LBS columns; assert no unhandled errors | Vitest 100% pass | ✅ |

---

## Milestone 7 — EDI Generation

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 23 | ⚡ Developer | Implement `src/services/ediService.ts`: `generateEdi855(lines, precision): string[]` and `generateEdi810(lines, precision): string[]`. Each returns a valid X12 segment array. Both use MEA segments for LBS AND KG per line. Correct ISA/GS/ST/SE/GE/IEA envelope. | Joining segments produces a string parseable as X12; MEA*WT*G*{lbs}*LB and MEA*WT*G*{kg}*KG present for each line | ✅ |
| 24 | ⚡ Developer | Implement `EdiOutputScreen`: render 855 and 810 in dark monospace `EdiPanel` components; syntax-highlight segment IDs, LBS values, KG values; download buttons trigger `.edi` file download via Blob URL | Both panels render; download triggers file download + toast | ✅ |
| 25 | 🧪 Tester | Test `ediService`: generate 855 + 810 for 2 order lines; assert ISA segment present; assert MEA segments contain both LB and KG qualifiers; assert SE segment count is correct; assert precision applied to weight values | Vitest 100% pass | ✅ |

---

## Milestone 8 — Settings, Polish & Pre-Release

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 26 | ⚡ Developer | Implement `SettingsScreen`: precision radio buttons (wired to PrecisionContext), conversion factor display (read-only), live example showing 12.50 kg → lbs at selected precision, save button with toast | Precision change on Settings screen updates all screens globally; save button shows toast | ✅ |
| 27 | ⚡ Developer | Add `staticwebapp.config.json` with CSP headers, SPA fallback routing; verify `npm run build` produces `dist/` suitable for SWA deploy | `staticwebapp.config.json` present; build succeeds; CSP header includes `default-src 'self'` | ✅ |
| 28 | 🧪 Tester | Full pre-release test suite: run `npm test` (all Vitest unit + component tests); run Playwright E2E smoke test for full flow (Dashboard → New Order → qty entry → Complete → Review → EDI → Export); verify 100% pass | `npm test` exits 0 with 100% pass; E2E smoke completes without failure | ✅ |

---

## Agent Summary

| Agent | Tasks | Milestones |
|-------|-------|------------|
| ⚡ Developer | 1–5, 7–9, 11, 13–15, 17–18, 20–21, 23–24, 26–27 | 1–8 |
| 🧪 Tester | 6, 10, 12, 16, 19, 22, 25, 28 | 1–8 |

---

## Source Folder Structure

```
source/kgtolbs/
  frontend/
    src/
      components/       ← Shared reusable components
      screens/          ← One component per route
      context/          ← PrecisionContext
      services/         ← exportService, ediService, auditService
      utils/            ← conversionEngine.ts
      data/             ← catalog.ts, customers.ts
      types/            ← index.ts
    public/
    index.html
    vite.config.ts
    tsconfig.json
    staticwebapp.config.json
```
