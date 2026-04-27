# Freight Rate Analysis — Prototype

> **Status:** Draft
> **Author:** 🎨 Designer
> **Date:** 2026-04-13
> **Source Spec:** [SPEC.md](SPEC.md)
> **Interactive Prototype:** [prototype/index.html](prototype/index.html)

---

## Interactive HTML Prototype

| Property | Value |
|----------|-------|
| **File** | `prototype/index.html` |
| **Self-contained** | Yes — embedded CSS + JS, no build step required |
| **CDN dependencies** | Google Fonts (Lato), Material Icons, D3.js v7 |
| **Screens covered** | 4 — Home, Ad-Hoc Rate Lookup, Admin: Model Settings, Admin: Model Run |
| **Responsive** | Desktop + Mobile (hamburger overlay nav on mobile) |
| **Sample data** | FTL customer, LTL customers (3 weight bands), accessorial customer, no-history customer, lane fallback customer; 52-week weekly EIA diesel prices (~$3.89 Apr 2025 → ~$3.55 Apr 2026) |
| **Interactions** | Chart window toggle, customer lookup with spinner, weight recalc (M/SOC/Total live), settings save toast, run model progress, CSV download |
| **Design tokens** | Primary `#02519B`, accent `#F0682E`, page bg `#F6F6F6`, card bg `#F3F9FF`, font: Lato |

---

## Screen Inventory

| # | Screen Name | Route | Persona | Journey |
|---|-------------|-------|---------|---------|
| 1 | Home Dashboard | `/` | All authenticated users | Journey 0 |
| 2 | Ad-Hoc Rate Lookup | `/rate-lookup` | Standard + Admin | Journey 1 |
| 3 | Admin — Model Settings | `/admin/settings` | Admin only | Journey 2 |
| 4 | Admin — Model Run | `/admin/run` | Admin only | Journey 3 |

---

## User Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                         Entra ID Login                           │
└──────────────────────────┬───────────────────────────────────────┘
                           │ Authenticated
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│  Screen 1 — Home Dashboard                                       │
│  ┌─────────────────────────────┐  ┌──────────────────────────┐  │
│  │  TL Rate History Chart      │  │  Tools Panel             │  │
│  │  [Daily|7D|30D|180D] toggle │  │  > Ad-Hoc Rate Lookup ──────┐
│  └─────────────────────────────┘  │  > Batch Rating (disabled)│  │
│                                   └──────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
                                                                   │
                           ┌───────────────────────────────────────┘
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│  Screen 2 — Ad-Hoc Rate Lookup                                   │
│  [Customer # input] ──blur──► Load customer info                 │
│  [Customer Summary Card]                                         │
│  [Latest Avg Weight] ──change──► Recalculate M, SOC, Total      │
│  [Rate Card Table: 3 origins × 8 cols]                          │
└──────────────────────────────────────────────────────────────────┘

ADMIN FLOW (Admin role only — visible in sidebar):

┌──────────────────────────────────────────────────────────────────┐
│  Screen 3 — Admin: Model Settings                                │
│  [11 editable settings]                                          │
│  [Save Settings] ──► success toast                               │
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│  Screen 4 — Admin: Model Run                                     │
│  [Run History Table]                                             │
│  [Run Model Now] ──► spinner ──► new Complete row added          │
│  [Download Results] ──► CSV download (Blob)                      │
└──────────────────────────────────────────────────────────────────┘
```

---

## Wireframes

### App Shell (All Screens)

**Desktop Layout**

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  ████████████████████████████  HEADER  ████████████████████████████████████  │
│  [≡]  Freight Rate Analysis                            👤 Reece Althoff  #02519B bg
└──────────────────────────────────────────────────────────────────────────────┘
┌────────────────┬─────────────────────────────────────────────────────────────┐
│  SIDEBAR       │  MAIN CONTENT                                               │
│  ─────────     │  ─────────────────────────────────────────────────────────  │
│  ▷ Home        │                                                             │
│  ▷ Ad-Hoc      │                    [Screen content here]                   │
│    Rate Lookup │                                                             │
│                │                                                             │
│  ─ ADMIN ─     │                                                             │
│  ▷ Model       │                                                             │
│    Settings    │                                                             │
│  ▷ Model Run   │                                                             │
│                │                                                             │
│  [Role toggle] │                                                             │
└────────────────┴─────────────────────────────────────────────────────────────┘
```

**Mobile Layout**

```
┌────────────────────────────────┐
│  [☰]  Freight Rate Analysis    │  ← Fixed header
├────────────────────────────────┤
│  MAIN CONTENT (full width)     │
│                                │
│  [Screen content here]         │
│                                │
└────────────────────────────────┘
      ▲ Hamburger opens overlay sidebar
```

---

### Screen 1 — Home Dashboard

> **Amended 2026-04-15 (F-H7–F-H9):** Diesel Price Trend Chart panel added. Home page now uses a 2-column chart row (TL Rate History 60% left, Diesel Price Trend 40% right) with the Tools Panel full-width below. Mobile stacks all panels.

**Desktop** (2-column chart row + full-width Tools below)

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│  TL Rate History                                                                 │
│  ┌────────────────────────────────────────────────────────────────────────────┐  │
│  │  [Daily]  [7-Day]  [30-Day]  [180-Day]                                     │  │
│  │                                                                            │  │
│  │   $0.050 ┤ ╭──╮                                                           │  │
│  │          │╯  ╰──╮   ╭─╮                                                   │  │
│  │   $0.040 ┤       ╰──╯ ╰──╮  ╭──╮                                         │  │
│  │          │               ╰──╯  ╰───                                        │  │
│  │   $0.030 ┤                                                                 │  │
│  │          └──┬──────┬──────┬──────┬──────┬──────┬───                       │  │
│  │            Oct    Nov    Dec    Jan    Feb    Mar    Apr                   │  │
│  │                                                ● Hover tooltip: date + rate│  │
│  └────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                  │
│  Tools                                                                           │
│  ┌──────────────────────────────────────┐                                        │
│  │  ┌──────────────────────────────┐   │                                        │
│  │  │  📦 Ad-Hoc Rate Lookup       │   │                                        │
│  │  │  Look up rates for a customer│   │                                        │
│  │  │  [Go to Rate Lookup ▶]       │   │                                        │
│  │  └──────────────────────────────┘   │                                        │
│  │  ┌──────────────────────────────┐   │                                        │
│  │  │  📋 Batch Rating             │   │                                        │
│  │  │  Upload a list of customers  │   │                                        │
│  │  │  [Coming Soon ─ Phase 2] 🔒  │   │                                        │
│  │  └──────────────────────────────┘   │                                        │
│  └──────────────────────────────────────┘                                        │
└──────────────────────────────────────────────────────────────────────────────────┘
```

**Mobile**

```
┌──────────────────────────────┐
│  TL Rate History             │
│  [Daily][7D][30D][180D]      │
│  ┌────────────────────────┐  │
│  │  Line chart (full-w)   │  │
│  │  scrollable x-axis     │  │
│  └────────────────────────┘  │
│                              │
│  Tools                       │
│  ┌────────────────────────┐  │
│  │  Ad-Hoc Rate Lookup    │  │
│  │  [Go to Rate Lookup ▶] │  │
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │  Batch Rating          │  │
│  │  [Coming Soon — P2] 🔒 │  │
│  └────────────────────────┘  │
└──────────────────────────────┘
```

---

### Screen 2 — Ad-Hoc Rate Lookup

**Desktop**

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│  Ad-Hoc Rate Lookup                                                              │
│                                                                                  │
│  Customer Number  ┌────────────────┐                                            │
│                   │  C1001         │ ← blur triggers lookup + spinner           │
│                   └────────────────┘                                            │
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────┐                   │
│  │  CUSTOMER SUMMARY                                        │                   │
│  │  ─────────────────────────────────────────────────────  │                   │
│  │  Name:          Acme Pork Company                        │                   │
│  │  Location:      Tulsa, OK                                │                   │
│  │  Avg Load Wt:   4,500 lbs    Total ACC:   $0.0023/lb    │                   │
│  │  Data Window:   13 months (Oct 2024 – Nov 2025)          │                   │
│  └──────────────────────────────────────────────────────────┘                   │
│                                                                                  │
│  Latest Average Weight (lbs)  ┌────────────────┐                               │
│                               │  4,500         │ ← editable, triggers recalc  │
│                               └────────────────┘                               │
│                                                                                  │
│  RATE CARD                                                                       │
│  ┌────────────────┬──────────┬──────────┬──────────┬──────────┬──────┬─────────┬──────────────┐
│  │  Origin        │  LH      │  FSC     │  ACC     │  SOC     │  M   │  Total  │  Lane Level  │
│  ├────────────────┼──────────┼──────────┼──────────┼──────────┼──────┼─────────┼──────────────┤
│  │ 360-Guymon OK  │ $0.0185  │ $0.0052  │ $0.0023  │ $0.0197  │ 1.00 │ $0.0457 │  Z3→Z3      │
│  │ 960-StJoseph MO│ $0.0210  │ $0.0059  │ $0.0023  │ $0.0197  │ 1.00 │ $0.0489 │  Z3→Z2      │
│  │ 440-SiouxCty IA│ $0.0198  │ $0.0055  │ $0.0023  │ $0.0197  │ 1.00 │ $0.0473 │  Z3→State   │
│  └────────────────┴──────────┴──────────┴──────────┴──────────┴──────┴─────────┴──────────────┘
└──────────────────────────────────────────────────────────────────────────────────┘
```

**Mobile**

```
┌──────────────────────────────┐
│  Ad-Hoc Rate Lookup          │
│                              │
│  Customer Number             │
│  ┌────────────────────────┐  │
│  │  C1001                 │  │
│  └────────────────────────┘  │
│                              │
│  ┌────────────────────────┐  │
│  │ CUSTOMER SUMMARY       │  │
│  │ Acme Pork Company      │  │
│  │ Tulsa, OK              │  │
│  │ Avg: 4,500 lbs         │  │
│  │ ACC: $0.0023/lb        │  │
│  └────────────────────────┘  │
│                              │
│  Latest Avg Weight           │
│  ┌────────────────────────┐  │
│  │  4,500                 │  │
│  └────────────────────────┘  │
│                              │
│  RATE CARD (scrollable →)    │
│  ┌────────────────────────┐  │
│  │  360-Guymon OK         │  │
│  │  Total: $0.0457/lb     │  │
│  │  M: 1.00 | Lane: Z3→Z3 │  │
│  ├────────────────────────┤  │
│  │  [expand for detail]   │  │
│  └────────────────────────┘  │
└──────────────────────────────┘
```

---

### Screen 3 — Admin: Model Settings

**Desktop**

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│  Model Settings                                          🔒 Admin Only            │
│                                                                                  │
│  ┌────────────────────────────────────────────────────────────────────────────┐  │
│  │  RATE CALCULATION PARAMETERS                                               │  │
│  │  ─────────────────────────────────────────────────────────────────────    │  │
│  │  FSC Rate ($/mile)                        ┌──────────┐                    │  │
│  │                                            │  0.479   │                    │  │
│  │                                            └──────────┘                    │  │
│  │  Market Adjustment Factor                 ┌──────────┐                    │  │
│  │                                            │  0.167   │                    │  │
│  │                                            └──────────┘                    │  │
│  │  Full TL Weight Min – Standard (lbs)      ┌──────────┐                    │  │
│  │                                            │  38500   │                    │  │
│  │                                            └──────────┘                    │  │
│  │  Full TL Weight Min – FP Plant (lbs)      ┌──────────┐                    │  │
│  │                                            │  41000   │                    │  │
│  │                                            └──────────┘                    │  │
│  │  Min Weight for TL Aggregation (lbs)      ┌──────────┐                    │  │
│  │                                            │  30000   │                    │  │
│  │                                            └──────────┘                    │  │
│  │  Std Dev Limit – Default (σ)              ┌──────────┐                    │  │
│  │                                            │  2.5     │                    │  │
│  │                                            └──────────┘                    │  │
│  │  Std Dev Limit – Customer History (σ)     ┌──────────┐                    │  │
│  │                                            │  1.0     │                    │  │
│  │                                            └──────────┘                    │  │
│  │  Minimum Load Count                       ┌──────────┐                    │  │
│  │                                            │  3       │                    │  │
│  │                                            └──────────┘                    │  │
│  │  Lane Data Window                         ┌──────────┐                    │  │
│  │                                            │  3 months│                    │  │
│  │                                            └──────────┘                    │  │
│  │  Customer Data Window                     ┌──────────┐                    │  │
│  │                                            │  13 months│                   │  │
│  │                                            └──────────┘                    │  │
│  │  Customer History Intervals (weeks)       ┌──────────────────────────┐    │  │
│  │                                            │  13,26,39,52,All         │    │  │
│  │                                            └──────────────────────────┘    │  │
│  │                                                                             │  │
│  │  ┌──────────────────────┐                                                  │  │
│  │  │  💾 Save Settings    │  ← primary button → green toast                 │  │
│  │  └──────────────────────┘                                                  │  │
│  └────────────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

### Screen 4 — Admin: Model Run

**Desktop**

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│  Model Run                                               🔒 Admin Only            │
│                                                                                  │
│  ┌──────────────────────┐   ┌────────────────────────────┐                      │
│  │  ▶ Run Model Now     │   │  ⬇ Download Results (CSV)  │                      │
│  └──────────────────────┘   └────────────────────────────┘                      │
│                                                                                  │
│  ── Running state ─────────────────────────────────────────────────────────────  │
│  ⏳ Model run in progress...  [████████░░] 65%                                   │
│                                                                                  │
│  RUN HISTORY                                                                     │
│  ┌───────────────────────┬──────────────────┬────────────┬──────────────┐       │
│  │  Run Date/Time        │  Triggered By    │  Status    │  Duration    │       │
│  ├───────────────────────┼──────────────────┼────────────┼──────────────┤       │
│  │  2026-04-13 09:15 AM  │  Reece Althoff   │  ✅ Complete│  1m 42s      │       │
│  │  2026-04-12 08:00 AM  │  Scheduled       │  ✅ Complete│  1m 38s      │       │
│  │  2026-04-11 08:01 AM  │  Scheduled       │  ✅ Complete│  1m 55s      │       │
│  └───────────────────────┴──────────────────┴────────────┴──────────────┘       │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## Component Library

| Component | Used In | Notes |
|-----------|---------|-------|
| `AppHeader` | All screens | Fixed top bar with logo, app name, user name. `#02519B` bg, white text |
| `Sidebar` | All screens | Collapsible left nav with accordion sections. Active item: `#02519B` bg |
| `RoleToggle` | Sidebar | Demo toggle for Standard / Admin role to show/hide admin nav |
| `TLRateChart` | Screen 1 | D3.js responsive SVG line chart with rolling average toggle |
| `ToolCard` | Screen 1 | Card with tool name, description, and action button |
| `CustomerInput` | Screen 2 | Text input with blur → spinner → customer info populate |
| `CustomerSummaryCard` | Screen 2 | Info card with name, location, avg weight, ACC, data window |
| `WeightInput` | Screen 2 | Editable number input that triggers live rate recalculation |
| `RateCardTable` | Screen 2 | 3-row × 8-col table with live-updated M, SOC, Total Rate cells |
| `SettingsForm` | Screen 3 | 11-field labeled form with numeric/text inputs |
| `SuccessToast` | Screen 3 | Slide-in green notification, 3s auto-dismiss |
| `RunControls` | Screen 4 | Run + Download buttons with spinner state |
| `RunHistoryTable` | Screen 4 | 4-col table with status badges |
| `PrimaryButton` | All | `#02519B` bg, white text, hover → `#F0682E` |
| `SecondaryButton` | All | Outlined `#02519B` border/text, hover bg tint |
| `StatusBadge` | Screen 4 | Pill badge: green (Complete), blue (Running), gray (Queued), red (Failed) |

---

## Interaction Notes

| Interaction | Trigger | Response |
|-------------|---------|----------|
| Chart toggle | Click Daily / 7D / 30D / 180D | Redraws D3 chart with rolling average applied to 180-day mock data |
| Chart hover | Mouse over data point | Tooltip shows date + rate value |
| Customer lookup | Blur on Customer # field | 500ms spinner → populate customer card + rate table |
| Invalid customer | Blur with unknown ID | Error message below input, no rate card rendered |
| Weight change | Input change on Latest Avg Weight | Instantly recalculates M, SOC, and Total Rate for all 3 rows |
| Save Settings | Click Save Settings | Green success toast slides in from top, auto-dismisses after 3s |
| Run Model Now | Click button | Button disabled, spinner shown → after 2.5s → new Complete row prepended to history |
| Download Results | Click button | Browser downloads `freight-rate-results.csv` via Blob URL |
| Sidebar collapse | Click hamburger or toggle | Sidebar width animates to icon-only (desktop) or overlay opens (mobile) |
| Role toggle | Click Standard / Admin | Admin nav items show or hide; active screen redirects to Home if admin-only |

---

## Accessibility Considerations

| Area | Requirement | Standard | Applies To |
|------|------------|----------|-----------|
| **Color contrast — primary** | `#02519B` on white: 7.2:1 ratio — passes AAA | WCAG 1.4.3 AA (4.5:1 min) | All screens |
| **Color contrast — accent** | `#F0682E` on white: 3.1:1 — decorative hover only; never sole text contrast indicator | WCAG 1.4.3 | All screens |
| **Form labels** | Every input must have a visible `<label>` linked via `for`/`id`; no placeholder-only labels | WCAG 1.3.1, 2.4.6 | Screens 2, 3 |
| **Table headers** | Rate card and run history tables require `<th scope="col">` on all column headers | WCAG 1.3.1 | Screens 2, 4 |
| **Chart accessibility** | SVG must carry `aria-label` describing chart purpose; visually-hidden `<caption>` or `<table>` summary for screen readers | WCAG 1.1.1, 4.1.2 | Screen 1 |
| **Focus order** | Tab order follows visual reading order: left-to-right, top-to-bottom; no focus traps | WCAG 2.4.3 | All screens |
| **Keyboard nav — sidebar** | Tab to focus items, Enter/Space to activate, Escape to close mobile overlay | WCAG 2.1.1 | All screens |
| **Touch targets** | All interactive elements minimum 44×44 px on mobile | WCAG 2.5.5 | All screens (mobile) |
| **Live regions** | Spinner / loading states announce changes via `aria-live="polite"`; rate recalc result region uses `aria-live="assertive"` | WCAG 4.1.3 | Screens 2, 4 |
| **Disabled state** | "Coming Soon" Batch Rating rendered with `disabled` HTML attribute, not CSS alone; excluded from Tab focus | WCAG 4.1.2 | Screen 1 |
| **Error messages** | Invalid customer number surfaces an error message `role="alert"` adjacent to the field | WCAG 3.3.1 | Screen 2 |
| **Admin gate** | Admin-only pages redirect non-admin users; no admin UI elements rendered in DOM for standard users | WCAG + security | Screens 3, 4 |

---

## Open Design Questions

1. **Screen 2 mobile rate card** — Full 8-column table is too wide for mobile. Options: (A) horizontal scroll with sticky Origin column, (B) card-per-origin accordion with expandable breakdown. Recommend A for parity with desktop; confirm with stakeholders.
2. **Admin section visibility** — When role toggle switches from Admin → Standard, should the current screen (Settings/Run) redirect to Home automatically? Proposed: yes, with a brief "Switched to Standard User" toast.
3. **Chart empty state** — If no TL rate history data is returned, show a placeholder with "No rate history available" centered in the chart area or omit chart entirely?
4. **Download Results scope** — The CSV exports results from the most recent completed run. Should the user be able to download results for any historical run, or only the latest?
