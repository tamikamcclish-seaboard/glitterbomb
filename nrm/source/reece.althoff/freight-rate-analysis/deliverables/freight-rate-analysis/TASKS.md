# Freight Rate Analysis — Tasks
> Status: In Progress
> Spec: SPEC.md | Plan: PLAN.md
> Date: 2026-04-15
> Approved by: Reece Althoff on 2026-04-15

---

## Progress

- **Total:** 71
- **Complete:** 68 ✅
- **In Progress:** 1 🔄
- **Blocked:** 0 🚫
- **Remaining:** 1 ⬜

---

## Milestone 1 — Walking Skeleton

> Scaffolded React + .NET solution, app shell renders, all interfaces and seed data defined.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | 🏗️ Platform Engineer | Create Bicep IaC — main.bicep + modules (swa, appservice, keyvault, monitoring) + dev/prod param files | `az bicep build infra/main.bicep` succeeds; all 4 modules lint clean | ✅ |
| 2 | ⚡ Developer | Scaffold .NET solution — FreightRateAnalysis.sln with Api, Services, DataAccess, Models projects; folder structure per PLAN.md | `dotnet build` succeeds with 0 errors, 0 warnings | ✅ |
| 3 | 🧪 Tester | Verify .NET solution build | `dotnet build` 0 errors; placeholder xUnit test project runs | ✅ |
| 4 | ⚡ Developer | Scaffold React frontend — Vite + TypeScript, full folder structure per PLAN.md (src/auth, components, hooks, pages, services/mock, services/api, types) | `npm run build` succeeds; app renders blank shell at localhost | ✅ |
| 5 | 🧪 Tester | Verify React build | `npm run build` exits 0; Vitest placeholder test passes | ✅ |
| 6 | ⚡ Developer | App shell — AppShell, Header, Sidebar, React Router v6 routes for all 6 screens, UserProvider (SWA auth stub), staticwebapp.config.json | App shell renders at `/`; nav links route to placeholder pages; admin routes behind AdminGuard | ✅ |
| 7 | 🧪 Tester | Unit tests — UserProvider, swaAuth helper, AdminGuard redirect behavior | All tests pass | ✅ |
| 8 | ⚡ Developer | Define all TypeScript interfaces in src/types/ — Customer, RateCard, RateCardRow, ModelSettings, ModelRun, ScheduleConfig, DieselPricePoint, LumperCustomer, WeightHistory, common types | All types compile; no `any` | ✅ |
| 9 | ⚡ Developer | Define all 6 repository interfaces in DataAccess/Interfaces/ — ICustomerRepository, ILaneRepository, IAccessorialRepository, IModelSettingsRepository, IModelRunRepository, ILumperRepository | `dotnet build` succeeds; interfaces compile | ✅ |
| 10 | ⚡ Developer | Create SeedData.cs with all 9 SPEC.md scenarios; implement all 6 MockRepositories consuming SeedData | All 6 mock repositories return correct data for each seed scenario by customer number | ✅ |
| 11 | 🧪 Tester | Unit tests — all 6 MockRepositories covering all 9 seed scenarios (FTL, LTL Low/Mid/Upper, Accessorial, No History, Lane Fallback, LUM Ship-To, LUM Parent) | 100% pass | ✅ |
| 12 | 🧪 Tester | Milestone 1 full suite verification | All tests pass, 0 regressions | ✅ |

---

## Milestone 2 — Home Dashboard

> Home page live — TL Rate History Chart, Diesel Price Trend Chart, Tools Panel. Mock data only.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 13 | ⚡ Developer | Mock services — homeService.mock.ts (TL rate history) + dieselPriceService.mock.ts (52 weeks weekly prices); define TypeScript interfaces in services/index.ts | Interfaces exported; mock data returns typed arrays | ✅ |
| 14 | 🧪 Tester | Unit tests — homeService.mock and dieselPriceService.mock return correct shape and data volume | 100% pass | ✅ |
| 15 | ⚡ Developer | Backend — GET /api/home/tl-rate-history endpoint (mock data, 180-day window per PLAN.md) | Endpoint returns 200 with typed JSON array; Swagger doc present | ✅ |
| 16 | ⚡ Developer | Backend — GET /api/diesel-prices endpoint (mock 52-week weekly data; EIA_API_KEY read from config but EIA not called in Phase 1) | Endpoint returns 200 with typed JSON array; key not in response | ✅ |
| 17 | 🧪 Tester | Integration tests — /api/home/tl-rate-history and /api/diesel-prices (happy path + 401 unauthenticated) | 100% pass | ✅ |
| 18 | ⚡ Developer | TlRateHistoryChart D3 component — line chart, 4 window pill toggles (Daily/7D/30D/180D), chart updates without page reload per F-H2/F-H3 | Chart renders; toggling window updates data; no page reload | ✅ |
| 19 | 🧪 Tester | Unit tests — TlRateHistoryChart renders, window toggle updates displayed data | 100% pass | ✅ |
| 20 | ⚡ Developer | DieselPriceTrendChart D3 component — line chart, x=date, y=$/gal, tooltip on hover per F-H7–F-H9 | Chart renders with correct axes; tooltip shows date + price | ✅ |
| 21 | 🧪 Tester | Unit tests — DieselPriceTrendChart renders, tooltip content correct | 100% pass | ✅ |
| 22 | ⚡ Developer | Home page — assemble TL chart (left main col) + Diesel chart (below TL) + Tools Panel (right col pinned); correct layout per prototype; F-H1, F-H4–F-H6 | Home page renders all 3 panels; tools navigate correctly; Batch Rating disabled/labeled Coming Soon | ✅ |
| 23 | 🧪 Tester | Unit tests for Home page; E2E Journey 0 smoke test (loads home, toggles chart window, clicks Ad-Hoc Rate Lookup) | 100% pass | ✅ |
| 24 | 🧪 Tester | Milestone 2 full suite verification | All tests pass, 0 regressions | ✅ |

---

## Milestone 3 — Ad-Hoc Rate Lookup

> Full rate lookup screen — customer lookup, weight history, rate card, what-if recalculation, CSV download. Mock data only.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 25 | ⚡ Developer | Mock services — customerService.mock.ts + rateCardService.mock.ts; all 9 seed scenarios accessible by customer number | Each seed customer number returns correct typed response | ✅ |
| 26 | 🧪 Tester | Unit tests — customerService.mock and rateCardService.mock for all 9 scenarios | 100% pass | ✅ |
| 27 | ⚡ Developer | FreightRateCalculationService — LH, FSC, M lookup, SOC lookup, Total Rate formulas per F10–F18, F23 | Service compiles; accepts typed inputs | ✅ |
| 28 | 🧪 Tester | Unit tests — FreightRateCalculationService: all boundary values for M (0, 4999, 5000, 7499, 7500, 38499, 38500, 38501) and SOC; Total Rate formula with known inputs | 100% pass | ✅ |
| 29 | ⚡ Developer | LaneRpmService — Lane RPM calculation, 4-level fallback hierarchy (Z3→Z3, Z3→Z2, Z3→State, Z3→Region), σ-filtering, min load count gate per F11–F16 | Service compiles; fallback logic deterministic | ✅ |
| 30 | 🧪 Tester | Unit tests — LaneRpmService: each fallback level triggered correctly, σ-filter excludes outliers, min load count forces fallback | 100% pass | ✅ |
| 31 | ⚡ Developer | AccService — ACC calculation with customer history interval selection (13/26/39/52/All weeks), σ-filtering, LUM allocation rules (Ship-To level, Parent level, non-LUM customer) per F19–F22, F-LUM1–F-LUM5 | Service compiles; LUM parent aggregation correct | ✅ |
| 32 | 🧪 Tester | Unit tests — AccService: interval selection logic, LUM Ship-To rate, LUM Parent rate spread across ship-tos, non-LUM customer = $0 LUM, outlier exclusion | 100% pass | ✅ |
| 33 | ⚡ Developer | Backend endpoints — GET /api/customers/{customerNumber}, GET /api/customers/{customerNumber}/rate-card, PATCH /api/rate-card/recalculate, GET /api/customers/{customerNumber}/shipment-history (CSV) | All 4 endpoints return correct HTTP status + typed responses; CSV has correct columns + Content-Disposition header | ✅ |
| 34 | 🧪 Tester | Integration tests — all 4 endpoints: happy path (valid customer), 404 (unknown customer), 401 (unauthenticated), CSV Content-Type header, what-if recalc returns updated M/SOC/Total only | 100% pass | ✅ |
| 35 | ⚡ Developer | WeightHistoryChart components — lollipop chart (avg by 30/90/180/365 days, M tier labels, FTL line, tooltip with avg/min/max/load count per prototype) + histogram (load count by M tier bin per prototype) | Both charts render; tooltip shows all fields; histogram bins match M lookup table | ✅ |
| 36 | 🧪 Tester | Unit tests — lollipop chart renders 4 bars, tooltip fields present; histogram renders 10 bins matching M weight bands | 100% pass | ✅ |
| 37 | ⚡ Developer | CustomerSummaryCard component — customer profile, history summary (avg weight, accessorial total, data window), weight history charts side-by-side (1/4 histogram : 3/4 lollipop), Download Shipment History button per F5–F8c | Card renders all fields for each of the 9 seed scenarios; download button triggers CSV | ✅ |
| 38 | 🧪 Tester | Unit tests — CustomerSummaryCard: renders correctly for FTL and LTL scenarios, no-history message for no-history customer, download button present | 100% pass | ✅ |
| 39 | ⚡ Developer | RateCardTable component — 3 rows × 8 cols, Latest Average Weight field pre-populated, live M/SOC/Total recalculation on weight change without page reload per F9–F10, F24–F25 | Table renders 3 origin rows; modifying weight instantly updates M, SOC, Total for all rows | ✅ |
| 40 | 🧪 Tester | Unit tests — RateCardTable: correct column values for FTL and LTL customers; weight change triggers recalc; Total Rate formula verified with known inputs | 100% pass | ✅ |
| 41 | ⚡ Developer | Rate Lookup page — assemble CustomerSummaryCard + RateCardTable; customer number input with Enter/blur parity (Enter = blur, single load event); spinner on load; informative message for unknown customer | Enter and Tab produce identical load behavior; unknown customer shows message, no rate card | ✅ |
| 42 | 🧪 Tester | Unit tests for Rate Lookup page; E2E Journey 1 (enter customer, view rate card, modify weight, verify recalc, download CSV) | 100% pass | ✅ |
| 43 | 🧪 Tester | Milestone 3 full suite verification | All tests pass, 0 regressions | ✅ |

---

## Milestone 4 — Admin Screens

> All 4 admin screens functional — Model Settings, Model Run, User Management, Lumper Management. Role enforcement verified.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 44 | ⚡ Developer | Mock services — adminService.mock.ts (2+ users, 11 model settings default values, 2+ run history entries) + lumperService.mock.ts (2+ lumper customers including parent with child ship-tos) | Mock services return correctly typed data for all admin screens | ✅ |
| 45 | 🧪 Tester | Unit tests — adminService.mock and lumperService.mock for all fields and scenarios | 100% pass | ✅ |
| 46 | ⚡ Developer | ModelSettingsService + GET/PUT /api/admin/model-settings endpoints — read/write all 11 settings; input validation on all numeric fields | GET returns all 11 settings with defaults; PUT persists changes; 400 on invalid values; 403 for non-admin | ✅ |
| 47 | 🧪 Tester | Integration tests — model settings: GET happy path, PUT happy path, PUT invalid value 400, PUT non-admin 403 | 100% pass | ✅ |
| 48 | ⚡ Developer | Admin Model Settings page — 11 editable fields with labels and defaults, Save Settings button with success toast, form validation per F26–F28 and prototype | Page renders all 11 settings; save shows toast; invalid values blocked | ✅ |
| 49 | 🧪 Tester | Unit tests — Model Settings page renders fields, save triggers toast, validation prevents bad input | 100% pass | ✅ |
| 50 | ⚡ Developer | ModelRunService + POST /api/admin/model-runs, GET /api/admin/model-runs, GET/PUT /api/admin/schedule, GET /api/admin/model-runs/{id}/results/download endpoints — mock pipeline trigger simulates Queued→Running→Complete status cycle; CSV download correct format per F29–F34 | Trigger returns RunId; history lists runs with status; schedule read/write works; CSV download has correct columns (CustomerNumber, OriginLocationId, Rate) | ✅ |
| 51 | 🧪 Tester | Integration tests — model run: trigger, history, schedule GET/PUT, CSV download (Content-Type, column headers), 403 guards on all | 100% pass | ✅ |
| 52 | ⚡ Developer | Admin Model Run page — run history table (Run Date/Time, Triggered By, Status, Duration), Run Model Now with status polling, schedule CRON input with human-readable interpretation + Auto-Run Enabled toggle, Download Results button per F29–F34 and prototype | Run button triggers simulated run; status updates; CRON field shows plain English; auto-run toggle persists | ✅ |
| 53 | 🧪 Tester | Unit tests — Model Run page: history table renders, run button triggers state change, CRON interpretation displays, toggle persists | 100% pass | ✅ |
| 54 | ⚡ Developer | AdminService (Graph proxy — Phase 1 mock) + GET /api/admin/users, GET /api/admin/users/search, POST /api/admin/users, DELETE /api/admin/users/{userId} endpoints — self-removal 400, last-member 400, 403 guard per F35–F40 | All 4 endpoints return correct responses; self-removal and last-member guards return 400 with message | ✅ |
| 55 | 🧪 Tester | Integration tests — users: list, search returns results, add, remove happy path, self-removal 400, last-member 400, 403 for non-admin | 100% pass | ✅ |
| 56 | ⚡ Developer | Admin User Management page — group member list, user search field with results, Add button, Remove with confirmation dialog, self-removal action hidden/disabled for current user per F35–F40 and prototype | Page renders member list; search returns users; add works; remove shows confirm dialog; own row shows no Remove | ✅ |
| 57 | 🧪 Tester | Unit tests — User Management: member list renders, search works, self-removal hidden, last-member protection message shown | 100% pass | ✅ |
| 58 | ⚡ Developer | LumperService + GET /api/admin/lumper-customers, POST /api/admin/lumper-customers, DELETE /api/admin/lumper-customers/{customerNumber} — parent coverage validation; 403 guard per F41–F45 | CRUD works; parent-coverage check returns warning on POST for Ship-To with covered parent; 403 non-admin | ✅ |
| 59 | 🧪 Tester | Integration tests — lumper: list, add Ship-To, add Parent, remove with confirm, add covered Ship-To returns coverage warning, 403 for non-admin | 100% pass | ✅ |
| 60 | ⚡ Developer | Admin Lumper Customer Management page — list with parent expand/collapse (covered ship-tos shown as children), add form with Ship-To/Parent level selector, parent coverage warning + disabled Add button when covered, remove with confirm dialog per F41–F45 and prototype | Expand/collapse works; covered Ship-To shows warning + Add disabled; uncovered Ship-To Add enabled; remove confirms | ✅ |
| 61 | 🧪 Tester | Unit tests — Lumper page: expand/collapse, coverage warning shown + Add disabled for covered Ship-To, Add enabled for non-covered, confirm dialog on remove | 100% pass | ✅ |
| 62 | 🧪 Tester | Milestone 4 full suite verification (includes E2E Journeys 2, 3, 4, 5) | All tests pass, 0 regressions | ✅ |

---

## Milestone 5 — Fabric Notebook + Pipeline

> PySpark bulk rate calculation notebook and Fabric Pipeline definition.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 63 | 🔌 Integrator | Create Fabric Pipeline definition — pl-freight-rate-model-run.json with parameters (runId, triggeredBy), notebook activity, success/failure status write-back | Pipeline JSON is valid Fabric Pipeline schema; parameters defined; activity references notebook | ✅ |
| 64 | 🔌 Integrator | Create PySpark notebook — nb-freight-rate-calculation.ipynb: all 6 steps (config load, source data load, lane RPM + fallback hierarchy + σ-filter, per-customer rate computation for all 3 origins, write ModelRunResults, update ModelRunHistory) | Notebook cells execute sequentially without error against mock seed data; output table has correct schema (RunId, CustomerNumber, OriginLocationId, Rate) | ✅ |
| 65 | 🧪 Tester | Notebook correctness verification — run against seed data; validate output rates for FTL and LTL scenarios match FreightRateCalculationService formula results | Output rates within $0.001 of .NET service formula results for all 9 seed scenarios × 3 origins | ✅ |
| 66 | 🧪 Tester | Milestone 5 full suite verification | All tests pass, 0 regressions | ✅ |

---

## Milestone 6 — Release Prep

> Documentation, security audit, user local test, final push to dev.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 67 | 📋 Documentor | Update README — project overview, local dev setup (3-process stack: dotnet run + npm run dev + npm run swa), required environment variables, seed data scenarios | README covers all setup steps; dev can follow it cold to get app running | ✅ |
| 68 | 🧪 Tester | Pre-release full suite verification | 100% pass across all unit, integration, and E2E tests — release gate cleared | ✅ |
| 69 | ⚡ Developer | Start local test environment — backend (port 5296) + frontend (port 5173) + SWA CLI (port 4280); open frontend (port 4280) and Swagger (port 5296/swagger) in external browser | Both browser windows open; app loads and is functional with seed data | 🔄 |
| 70 | 🛡️ Auditor | Security audit — OWASP Top 10 checklist, Snyk dependency scan, produce AUDIT.md in deliverables/freight-rate-analysis/ | AUDIT.md produced; 0 Critical findings; 0 High findings (or all mitigated with documented plan) | ⬜ |
| 71 | 🚀 Release Manager | Final commit and push to dev | All source files + AUDIT.md committed and pushed to dev branch | ⬜ |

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

## Blocker Log

| Task # | Blocker | Resolution | Resolved |
|--------|---------|------------|----------|

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-15 | 📌 Project Manager | Initial task breakdown — 71 tasks across 6 milestones |