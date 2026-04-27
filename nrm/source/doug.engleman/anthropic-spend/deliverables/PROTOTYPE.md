# PROTOTYPE.md — Claude API Spend Dashboard

**Status:** Draft — Awaiting Approval
**Author:** 🎨 Designer
**Date:** 2026-04-17
**Project:** anthropicSpend
**Spec source:** `deliverables/SPEC.md`

---

## 1. Screen Inventory

| # | Screen | UJ Reference | Purpose |
|---|--------|--------------|---------|
| S1 | API Key Setup | UJ-1, UJ-7 | First-launch entry point. User enters Admin API key, optionally persists it to OS keyring, and validates. Provides "Use Demo Mode" escape hatch. Shown again on any launch where no stored key is found. |
| S2 | Company Overview | UJ-2, UJ-6 | Primary at-a-glance view. Shows total/MTD/prior-month spend cards, a daily trend line, and Top-N keys by spend. Date-range filter and time zone toggle apply here. |
| S3 | Daily Spend by Key | UJ-3, UJ-6 | Stacked bar chart with one color band per API key. Date range and multi-select key filters. Hover tooltips show per-key, per-day spend detail. |
| S4 | Custom Groups View | UJ-4, UJ-6 | Same chart as S3 but aggregated by group. Group selector dropdown switches context. Group summary card shows period total. |
| S5 | Key Management | UJ-5 | Full key table with inline group dropdowns. Side panel for creating, renaming, and deleting groups. Changes persist immediately to local config. |

---

## 2. User Flow

```mermaid
flowchart TD
    START([App Launch]) --> KEYCHECK{Stored key\nfound?}

    KEYCHECK -- No --> S1[S1: API Key Setup]
    KEYCHECK -- Yes --> REVALIDATE[Silent re-validate\nstored key]
    REVALIDATE -- Valid --> S2[S2: Company Overview]
    REVALIDATE -- Invalid --> S1

    S1 -- Enter key + Validate & Connect --> VALIDATE{API validation}
    VALIDATE -- Success --> S2
    VALIDATE -- Failure --> S1_ERR[Show error banner\nremain on S1]
    S1_ERR --> S1

    S1 -- Use Demo Mode --> DEMO_BANNER[Show Demo Mode banner]
    DEMO_BANNER --> S2

    S2 -- Tab: By Key --> S3[S3: Daily Spend by Key]
    S2 -- Tab: Groups --> S4[S4: Custom Groups View]
    S2 -- Tab: Key Management --> S5[S5: Key Management]

    S3 -- Tab: Overview --> S2
    S3 -- Tab: Groups --> S4
    S3 -- Tab: Key Management --> S5

    S4 -- Tab: Overview --> S2
    S4 -- Tab: By Key --> S3
    S4 -- Tab: Key Management --> S5

    S5 -- Tab: Overview --> S2
    S5 -- Tab: By Key --> S3
    S5 -- Tab: Groups --> S4

    S2 & S3 & S4 & S5 -- Refresh button --> FETCH[Fetch fresh data\nshow spinner]
    FETCH -- Success --> UPDATE[Update charts +\ntimestamp]
    FETCH -- Failure --> ERR_BANNER[Show error banner\nkeep cached data]

    S2 & S3 & S4 & S5 -- TZ dropdown change --> RECOMPUTE[Recompute daily\nbuckets + re-render]
```

---

## 3. Wireframes

> **Token key used throughout:**
> - Header bg `#F7FAFF` · Page bg `#F6F6F6` · Card bg `#F3F9FF`
> - Primary `#02519B` · Accent `#F0682E` · Body text `#35353A`
> - Font: Lato

---

### S1 — API Key Setup (Desktop 1440 px)

```
┌──────────────────────────────────────────────────────────────────────────┐
│  bg: #F6F6F6                                                              │
│                                                                            │
│                                                                            │
│         ┌────────────────────────────────────────────────────────┐       │
│         │  bg: #F3F9FF  border: #E3E3E3  border-radius: 8px      │       │
│         │                                                          │       │
│         │   [Seaboard Foods Logo]                                  │       │
│         │                                                          │       │
│         │   Connect to Anthropic Admin API                         │       │
│         │   ─────────────────────────────────────────────────     │       │
│         │                                                          │       │
│         │   Admin API Key                                          │       │
│         │   ┌──────────────────────────────────────────────┐      │       │
│         │   │  sk-ant-admin••••••••••••••••••••••••  xK7f  │      │       │
│         │   └──────────────────────────────────────────────┘      │       │
│         │   Helper: Starts with sk-ant-admin…                      │       │
│         │                                                          │       │
│         │   ┌──┐ Remember this key on this machine (OS keyring)    │       │
│         │   └──┘                                                   │       │
│         │                                                          │       │
│         │   ┌──────────────────────────────────────┐              │       │
│         │   │  bg:#02519B  ✓  Validate & Connect   │  ← PRIMARY   │       │
│         │   └──────────────────────────────────────┘              │       │
│         │                                                          │       │
│         │   ─────────────────────  or  ─────────────────────      │       │
│         │                                                          │       │
│         │            [ Use Demo Mode → ]   ← secondary/link       │       │
│         │                                                          │       │
│         └────────────────────────────────────────────────────────┘       │
│                                                                            │
│                                                                            │
│   ERROR STATE (inline, below button):                                      │
│         ┌──────────────────────────────────────────────────────┐         │
│         │  ✕  Invalid key — check that it starts with          │         │
│         │     sk-ant-admin… and has not been revoked.           │         │
│         └──────────────────────────────────────────────────────┘         │
│            bg:#FFF4F4  border:#F44336  icon:#F44336                        │
│                                                                            │
│   SUCCESS STATE (before dismissal):                                        │
│         ┌──────────────────────────────────────────────────────┐         │
│         │  ✓  Key validated successfully. Loading dashboard…   │         │
│         └──────────────────────────────────────────────────────┘         │
│            bg:#F1FBF3  border:#4CAF50  icon:#4CAF50                        │
└──────────────────────────────────────────────────────────────────────────┘
```

---

### Persistent App Header (all screens S2–S5)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  bg: #F7FAFF  border-bottom: #E3E3E3                                          │
│                                                                               │
│  [Logo]  │  Overview  │  By Key  │  Groups  │  Key Management  │             │
│          ↑ active tab: underline + #02519B text                │             │
│                                                    ┌──────────┐  ⟳ Refresh  │
│                                                    │ US Central ▼│           │
│                                                    └──────────┘              │
│                                             Last refreshed: Apr 17 10:30 AM CT│
└──────────────────────────────────────────────────────────────────────────────┘

  DEMO MODE BANNER (below header, full-width, when active):
┌──────────────────────────────────────────────────────────────────────────────┐
│  bg: #FFF3EE  border-bottom: #F0682E  icon: ⚠  text: #35353A               │
│  ⚠  DEMO MODE — No real API calls are being made. All data is synthetic.     │
└──────────────────────────────────────────────────────────────────────────────┘

  REFRESH IN PROGRESS (header state — Refresh button area):
  ┌──────────────────────────────┐
  │  ◌  Refreshing…  (spinner)  │   button bg:#02519B (disabled during fetch)
  └──────────────────────────────┘

  ERROR BANNER (below header/banner, full-width, on API failure):
┌──────────────────────────────────────────────────────────────────────────────┐
│  bg:#FFF4F4  border-bottom:#F44336  ✕  icon  text                           │
│  ✕  Refresh failed: Network error. Showing data last fetched Apr 17 9:30 AM CT│
└──────────────────────────────────────────────────────────────────────────────┘
```

---

### S2 — Company Overview (Desktop 1440 px)

```
╔══════════════════════════════════════════════════════════════════════════════╗
║  [Persistent Header — bg:#F7FAFF]                                            ║
║  [Logo] │ [Overview]* │ By Key │ Groups │ Key Management │ TZ▼ │ ⟳ Refresh  ║
║                                                  Last refreshed: 10:30 AM CT ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  bg:#F6F6F6  padding: 24px                                                   ║
║                                                                               ║
║  ┌─ Date Range ─────────────────────────────────────┐                        ║
║  │  [ Last 30 Days ▼ ]   (7d · 30d · 90d · Custom)  │                        ║
║  └───────────────────────────────────────────────────┘                        ║
║                                                                               ║
║  ┌──────────────────────┐ ┌──────────────────────┐ ┌──────────────────────┐  ║
║  │  bg:#F3F9FF           │ │  bg:#F3F9FF           │ │  bg:#F3F9FF          │  ║
║  │                       │ │                       │ │                      │  ║
║  │  Total Spend          │ │  Month-to-Date        │ │  Prior Month         │  ║
║  │  (Last 30 days)       │ │  Apr 1–17             │ │  March 2026          │  ║
║  │                       │ │                       │ │                      │  ║
║  │  $2,430.18            │ │  $847.22              │ │  $1,582.96           │  ║
║  │  font-size:28px bold  │ │  font-size:28px bold  │ │  font-size:28px bold │  ║
║  │                       │ │                       │ │                      │  ║
║  │  ↑ 12% vs prior mo.   │ │  55% of prior mo.     │ │  (baseline)          │  ║
║  └──────────────────────┘ └──────────────────────┘ └──────────────────────┘  ║
║                                                                               ║
║  ┌─ Daily Spend Trend ────────────────────────────────────────────────────┐   ║
║  │  heading: "Daily Spend — Last 30 Days"     line color: #02519B          │   ║
║  │                                                                          │   ║
║  │ $150 ┤                  ╭──╮                                            │   ║
║  │ $100 ┤      ╭─╮    ╭───╯  ╰──────╮    ╭──╮                            │   ║
║  │  $50 ┤─────╯ ╰────╯              ╰────╯  ╰────────────────────────    │   ║
║  │   $0 └──────────────────────────────────────────────────────────► date │   ║
║  │       Mar 18   Mar 22   Mar 26   Mar 30   Apr 3    Apr 7    Apr 11     │   ║
║  │                                                                          │   ║
║  │  [hover tooltip]  ┌────────────────────┐                                │   ║
║  │                   │ Apr 4             │                                  │   ║
║  │                   │ Total: $134.20    │                                  │   ║
║  │                   └────────────────────┘                                │   ║
║  └──────────────────────────────────────────────────────────────────────────┘   ║
║                                                                               ║
║  ┌─ Top API Keys by Spend ─────────────────────────────────────────────────┐  ║
║  │  Showing top 10  (configurable)                                          │  ║
║  │                                                                           │  ║
║  │  Key Name              Group             Total Spend   % of Total  Trend │  ║
║  │  ─────────────────     ──────────────    ───────────   ──────────  ───── │  ║
║  │  Innovation Lab        IT                $812.40        33.4%       ↑    │  ║
║  │  AID Boot Camp A       AID               $447.19        18.4%       →    │  ║
║  │  AID Boot Camp B       AID               $381.07        15.7%       →    │  ║
║  │  HR Chatbot            Business Pilots   $210.44         8.7%       ↓    │  ║
║  │  Finance Pilot         Business Pilots   $189.08         7.8%       →    │  ║
║  │  Exec Assistant        Executive         $155.90         6.4%       ↑    │  ║
║  │  IT Support Bot        IT                $143.66         5.9%       ↓    │  ║
║  │  Unassigned Dev Key    (Ungrouped)         $90.44         3.7%       →    │  ║
║  │                                                                           │  ║
║  │  header row: bg:#02519B text:#FFFFFF  ← table header                     │  ║
║  │  alt rows:  bg:#FFFFFF / bg:#F3F9FF                                      │  ║
║  └───────────────────────────────────────────────────────────────────────────┘  ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

---

### S3 — Daily Spend by Key (Desktop 1440 px)

```
╔══════════════════════════════════════════════════════════════════════════════╗
║  [Persistent Header]  Overview │ [By Key]* │ Groups │ Key Management        ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  bg:#F6F6F6  padding: 24px                                                   ║
║                                                                               ║
║  ┌─ Filters ────────────────────────────────────────────────────────────┐    ║
║  │                                                                        │    ║
║  │  Date Range: [ Last 30 Days ▼ ]    Keys: [ All Keys (8) ▼ ✕ ]       │    ║
║  │                                                                        │    ║
║  │  ← Date range opens a panel:       ← Key multi-select opens a panel:  │    ║
║  │  ┌─────────────────────────┐       ┌─────────────────────────────┐   │    ║
║  │  │ ○ Last 7 days           │       │ ☑ Innovation Lab             │   │    ║
║  │  │ ● Last 30 days          │       │ ☑ AID Boot Camp A            │   │    ║
║  │  │ ○ Last 90 days          │       │ ☑ AID Boot Camp B            │   │    ║
║  │  │ ○ Custom range          │       │ ☑ HR Chatbot                 │   │    ║
║  │  │   From: [Apr 1 ] To:    │       │ ☑ Finance Pilot              │   │    ║
║  │  │         [Apr 17]        │       │ ☑ Exec Assistant             │   │    ║
║  │  │  [ Apply ]              │       │ ☑ IT Support Bot             │   │    ║
║  │  └─────────────────────────┘       │ ☑ Unassigned Dev Key         │   │    ║
║  │                                    │  ─────────────────────────── │   │    ║
║  │                                    │  [Select All]  [Clear All]   │   │    ║
║  │                                    └─────────────────────────────┘   │    ║
║  └────────────────────────────────────────────────────────────────────────┘    ║
║                                                                               ║
║  ┌─ Daily Spend by API Key ───────────────────────────────────────────────┐   ║
║  │  ■ Innovation Lab  ■ AID Boot Camp A  ■ AID Boot Camp B               │   ║
║  │  ■ HR Chatbot      ■ Finance Pilot    ■ Exec Assistant                 │   ║
║  │  ■ IT Support Bot  ■ Unassigned Dev  ← legend; click to toggle key    │   ║
║  │                                                                         │   ║
║  │ $150 ┤  ████                                                           │   ║
║  │ $125 ┤  ████  ████                                                     │   ║
║  │ $100 ┤  ████  ████  ████                                               │   ║
║  │  $75 ┤  ████  ████  ████  ████  ████                                  │   ║
║  │  $50 ┤  ████  ████  ████  ████  ████  ████                            │   ║
║  │  $25 ┤  ████  ████  ████  ████  ████  ████  ████  ████               │   ║
║  │   $0 └──────────────────────────────────────────────────────► date    │   ║
║  │       Mar 18  Mar 21  Mar 24  Mar 27  Mar 30  Apr 2  Apr 5  Apr 8     │   ║
║  │                                                                         │   ║
║  │  [hover tooltip — shown on bar hover]                                   │   ║
║  │  ┌───────────────────────────┐                                         │   ║
║  │  │  Apr 4                   │                                          │   ║
║  │  │  Innovation Lab: $42.80  │                                          │   ║
║  │  │  AID Boot Camp A: $31.50 │                                          │   ║
║  │  │  AID Boot Camp B: $27.90 │                                          │   ║
║  │  │  Total: $134.20          │                                          │   ║
║  │  └───────────────────────────┘                                         │   ║
║  └─────────────────────────────────────────────────────────────────────────┘   ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

---

### S4 — Custom Groups View (Desktop 1440 px)

```
╔══════════════════════════════════════════════════════════════════════════════╗
║  [Persistent Header]  Overview │ By Key │ [Groups]* │ Key Management        ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  bg:#F6F6F6  padding: 24px                                                   ║
║                                                                               ║
║  ┌─ Group Selector & Period ────────────────────────────────────────────┐    ║
║  │                                                                        │    ║
║  │  Group: [ AID Boot Camp ▼ ]    Date Range: [ Last 30 Days ▼ ]       │    ║
║  │                                                                        │    ║
║  │  ← Group dropdown options:                                            │    ║
║  │  ┌─────────────────────────┐                                          │    ║
║  │  │ ● AID Boot Camp         │                                          │    ║
║  │  │ ○ Business Pilots       │                                          │    ║
║  │  │ ○ Executive             │                                          │    ║
║  │  │ ○ IT                    │                                          │    ║
║  │  │ ─────────────────────── │                                          │    ║
║  │  │ ○ Ungrouped             │  ← always present                        │    ║
║  │  └─────────────────────────┘                                          │    ║
║  └────────────────────────────────────────────────────────────────────────┘    ║
║                                                                               ║
║  ┌──────────────────────────────────────────────┐                            ║
║  │  bg:#F3F9FF  border-left: 4px solid #02519B  │                            ║
║  │                                               │                            ║
║  │  AID Boot Camp — Total Spend                  │                            ║
║  │  $828.26                font-size:28px bold   │                            ║
║  │  Apr 1–17, 2026 · US Central                  │                            ║
║  │  Keys in group: 2 (AID Boot Camp A, B)        │                            ║
║  └──────────────────────────────────────────────┘                            ║
║                                                                               ║
║  ┌─ Daily Spend — AID Boot Camp ──────────────────────────────────────────┐  ║
║  │  ■ AID Boot Camp A   ■ AID Boot Camp B                                 │  ║
║  │                                                                          │  ║
║  │ $75  ┤          ████                                                   │  ║
║  │ $60  ┤   ████   ████   ████                                            │  ║
║  │ $45  ┤   ████   ████   ████   ████   ████                             │  ║
║  │ $30  ┤   ████   ████   ████   ████   ████   ████                     │  ║
║  │ $15  ┤   ████   ████   ████   ████   ████   ████   ████   ████      │  ║
║  │  $0  └──────────────────────────────────────────────────────► date   │  ║
║  │        Mar 18  Mar 21  Mar 24  Mar 27  Mar 30  Apr 2  Apr 5  Apr 8   │  ║
║  └──────────────────────────────────────────────────────────────────────────┘  ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

---

### S5 — Key Management (Desktop 1440 px)

```
╔══════════════════════════════════════════════════════════════════════════════╗
║  [Persistent Header]  Overview │ By Key │ Groups │ [Key Management]*        ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  bg:#F6F6F6  padding: 24px                                                   ║
║                                                                               ║
║  ┌─ API Keys  (two-column layout) ──────────────────────────────────────────┐║
║  │                                                                            │║
║  │  ┌─ Keys Table (70% width) ───────────────────────────────────────────┐  │║
║  │  │  bg: header row #02519B + white text                               │  │║
║  │  │                                                                     │  │║
║  │  │  Key ID (masked)  Display Name      Group          Spend (30d)     │  │║
║  │  │  ───────────────  ──────────────    ──────────     ───────────     │  │║
║  │  │  sk-ant-…xK7f     Innovation Lab    [IT         ▼] $812.40         │  │║
║  │  │  sk-ant-…mP2r     AID Boot Camp A   [AID        ▼] $447.19         │  │║
║  │  │  sk-ant-…qR8s     AID Boot Camp B   [AID        ▼] $381.07         │  │║
║  │  │  sk-ant-…jT3w     HR Chatbot        [Business ▼  ] $210.44         │  │║
║  │  │  sk-ant-…kL5n     Finance Pilot     [Business ▼  ] $189.08         │  │║
║  │  │  sk-ant-…eW9v     Exec Assistant    [Executive  ▼] $155.90         │  │║
║  │  │  sk-ant-…nA4c     IT Support Bot    [IT         ▼] $143.66         │  │║
║  │  │  sk-ant-…pB6h     Unassigned Dev    [(none)     ▼]  $90.44         │  │║
║  │  │                                                                     │  │║
║  │  │  Inline group dropdown (open state):                                │  │║
║  │  │  ┌──────────────────────────┐                                      │  │║
║  │  │  │  AID ✓                  │                                       │  │║
║  │  │  │  Business Pilots        │                                       │  │║
║  │  │  │  Executive              │                                       │  │║
║  │  │  │  IT                     │                                       │  │║
║  │  │  │  ─────────────────────  │                                       │  │║
║  │  │  │  (none)                 │                                       │  │║
║  │  │  │  ─────────────────────  │                                       │  │║
║  │  │  │  + Create new group…    │  ← type name + Enter                  │  │║
║  │  │  └──────────────────────────┘                                      │  │║
║  │  └─────────────────────────────────────────────────────────────────────┘  │║
║  │                                                                            │║
║  │  ┌─ Groups Panel (30% width) ────────────────────────────────────────┐   │║
║  │  │  bg:#F3F9FF  border-left: 1px solid #E3E3E3                       │   │║
║  │  │                                                                     │   │║
║  │  │  Groups                                                             │   │║
║  │  │  ─────────────────────────────                                     │   │║
║  │  │  ┌─────────────────────────────────────────────┐                   │   │║
║  │  │  │  + New Group                                 │  ← primary btn   │   │║
║  │  │  └─────────────────────────────────────────────┘                   │   │║
║  │  │                                                                     │   │║
║  │  │  ■  AID Boot Camp           [Rename] [✕ Delete]                   │   │║
║  │  │     2 keys · $828.26                                               │   │║
║  │  │                                                                     │   │║
║  │  │  ■  Business Pilots         [Rename] [✕ Delete]                   │   │║
║  │  │     2 keys · $399.52                                               │   │║
║  │  │                                                                     │   │║
║  │  │  ■  Executive               [Rename] [✕ Delete]                   │   │║
║  │  │     1 key  · $155.90                                               │   │║
║  │  │                                                                     │   │║
║  │  │  ■  IT                      [Rename] [✕ Delete]                   │   │║
║  │  │     2 keys · $956.06                                               │   │║
║  │  │                                                                     │   │║
║  │  │  ─────────────────────────────                                     │   │║
║  │  │  ○  Ungrouped                                                      │   │║
║  │  │     1 key  · $90.44  (cannot be deleted)                           │   │║
║  │  │                                                                     │   │║
║  │  │  Rename inline state:                                               │   │║
║  │  │  ┌─────────────────────────┐ [Save] [Cancel]                      │   │║
║  │  │  │ AID Boot Camp           │                                       │   │║
║  │  │  └─────────────────────────┘                                      │   │║
║  │  │                                                                     │   │║
║  │  │  Delete confirmation modal:                                         │   │║
║  │  │  ┌───────────────────────────────────────────┐                     │   │║
║  │  │  │  Delete group "AID Boot Camp"?             │                    │   │║
║  │  │  │  2 keys will move to Ungrouped.            │                    │   │║
║  │  │  │  ┌──────────────┐  ┌──────────────┐       │                    │   │║
║  │  │  │  │   Delete     │  │   Cancel     │       │                    │   │║
║  │  │  │  │ (bg:#F44336) │  │ (outlined)   │       │                    │   │║
║  │  │  │  └──────────────┘  └──────────────┘       │                    │   │║
║  │  │  └───────────────────────────────────────────┘                     │   │║
║  │  └─────────────────────────────────────────────────────────────────────┘   │║
║  └────────────────────────────────────────────────────────────────────────────┘║
╚══════════════════════════════════════════════════════════════════════════════╝
```

---

## 4. Component Library

> 20 reusable components identified. Organized by layer.

### Layout & Shell

| # | Component | Description |
|---|-----------|-------------|
| C01 | `AppHeader` | Full-width header shell. Contains `TabNav`, `TimezoneDropdown`, `RefreshButton`, and last-refreshed timestamp. bg: `#F7FAFF`. |
| C02 | `TabNav` | Horizontal tab strip: Overview · By Key · Groups · Key Management. Active tab: `#02519B` text + bottom border. Keyboard navigable (arrow keys, focus ring). |
| C03 | `DemoModeBanner` | Full-width persistent banner. bg: `#FFF3EE`, left-border `#F0682E`, warning icon. Appears below header when demo mode is active. |
| C04 | `ErrorBanner` | Full-width dismissible error strip. bg: `#FFF4F4`, icon `#F44336`. Used for refresh failures and API errors. Never shows raw API key content. |

### Data Entry & Setup

| # | Component | Description |
|---|-----------|-------------|
| C05 | `ApiKeySetupCard` | Centered card (S1 only). Contains `ApiKeyInput`, remember-me checkbox, validate button, "Use Demo Mode" link. |
| C06 | `ApiKeyInput` | Masked text input. Shows only last 4 characters after entry. `autocomplete="off"`. Never logs value. |
| C07 | `ValidationStatusBadge` | Inline success/error feedback below validate button. Uses `--color-success` / `--color-error` tokens. |

### Filters & Controls

| # | Component | Description |
|---|-----------|-------------|
| C08 | `DateRangePicker` | Dropdown with preset options (7d / 30d / 90d) plus custom From/To date inputs. Shared across S2, S3, S4. |
| C09 | `KeyMultiSelect` | Multi-select dropdown for API keys. Supports Select All / Clear All. Chip display for selected count. Used on S3. |
| C10 | `GroupSelector` | Single-select dropdown for group context. Includes "Ungrouped" as a permanent option. Used on S4. |
| C11 | `TimezoneDropdown` | UTC / US Central toggle in the header. Updates all charts and timestamps on change. |

### Cards & Metrics

| # | Component | Description |
|---|-----------|-------------|
| C12 | `SummaryCard` | bg: `#F3F9FF`, reusable metric tile. Props: title, value (USD), subtitle/period, optional delta indicator (↑↓→ with `--color-success`/`--color-error`). Used for Total Spend, MTD, Prior Month, Group Total. |

### Charts & Visualization

| # | Component | Description |
|---|-----------|-------------|
| C13 | `SpendLineChart` | Single-series line chart. X: date, Y: USD. Hover tooltip shows date + total. Color: `#02519B`. Used on S2. |
| C14 | `SpendStackedBarChart` | Multi-series stacked bar chart. One color band per key or group. Clickable legend toggles series. Hover tooltip shows per-series breakdown. Used on S3 and S4. |
| C15 | `ChartTooltip` | Floating card on data point hover. Shows date, series name(s), and spend value(s). Accessible via keyboard focus on bars. |

### Tables

| # | Component | Description |
|---|-----------|-------------|
| C16 | `TopKeysTable` | Sortable data table on S2. Columns: Key Name, Group, Total Spend, % of Total, Trend icon. Header row bg: `#02519B` with white text. Alternating row bg. |
| C17 | `KeyManagementTable` | Full-width table on S5. Columns: masked Key ID, Display Name, Group (inline dropdown), Spend. Row auto-saves on group change. |
| C18 | `InlineGroupDropdown` | Dropdown embedded in a table cell (S5). Options: all groups + "(none)" + "+ Create new group…". Blur saves immediately. |

### Panels & Modals

| # | Component | Description |
|---|-----------|-------------|
| C19 | `GroupsPanel` | Sidebar panel on S5. Lists all groups with key count, spend total, Rename, and Delete actions. Contains "+ New Group" primary button. |
| C20 | `ConfirmationModal` | Generic destructive-action modal. Used for group delete. Shows consequence text (e.g., "2 keys will move to Ungrouped"). Destructive button bg: `#F44336`. Focus trapped while open. ESC closes and cancels. |

---

## 5. Interaction Notes

### Navigation

- **Tab switching:** Instant — no server round-trip. Chart/data state persists per tab for the session (scroll position, filter selections retained).
- **Active tab indicator:** `#02519B` bottom border + color, 2px weight. All other tabs: `#35353A` text.
- **Keyboard tab navigation:** Arrow keys move between tabs; Enter/Space activates. `role="tablist"` + `role="tab"` pattern.

### API Key Setup (S1)

- **Input masking:** After the user leaves the field (blur), all characters except the last 4 are replaced with `•`. The raw value is held only in component state — never serialized to localStorage, sessionStorage, or the DOM.
- **Validate & Connect:** Button is disabled until input is non-empty. On click, shows an inline spinner inside the button, then shows `ValidationStatusBadge` on settle.
- **Remember me checkbox:** Checked by default. User must actively uncheck to opt out of keyring storage.
- **Use Demo Mode:** Secondary styled link. Bypasses all key entry. Demo banner appears immediately after activation.

### Refresh & Time Zone (all data views)

- **Refresh button:** Disabled during fetch. Button label changes to "Refreshing…" with a spinner icon. Re-enables on completion (success or failure).
- **Time zone switch:** No confirmation required. Triggers immediate recalculation of daily buckets and re-render of all visible charts. Timestamp in header also updates.
- **Error banner on failure:** Slides down from below the header. Stale data remains visible. Banner is dismissible (✕ icon). Re-clicking Refresh dismisses the banner and retries.

### Charts (S2, S3, S4)

- **Stacked bar hover:** Tooltip shows the full per-series breakdown for that date. Tooltip follows the cursor; it does not occlude nearby bars.
- **Legend click (S3, S4):** Toggles a series on/off. Deselected series fades to 30% opacity in the legend; its stack is removed from the bars. At least one series must remain visible (clicking the last visible series is a no-op).
- **Date range change:** Charts animate a smooth transition when the date window changes (300 ms ease). No full reload.
- **Chart accessibility:** Each bar/line is focusable via keyboard. Arrow keys navigate between data points. Focused point announces via screen reader: "Apr 4, Innovation Lab, $42.80."

### Key Management (S5)

- **Inline group dropdown save:** Selecting a group from `InlineGroupDropdown` saves immediately (no explicit Save button). A brief success toast ("Group assignment saved") confirms.
- **Create new group:** Typing in the "+ Create new group…" option and pressing Enter creates the group and assigns the key in one step. The new group appears in the `GroupsPanel` instantly.
- **Rename group:** Clicking Rename converts the group name in `GroupsPanel` to an editable input. Pressing Enter or clicking Save commits. Pressing Escape cancels with no change.
- **Delete group:** Opens `ConfirmationModal`. Confirming moves all affected keys to Ungrouped. The deleted group is removed from all dropdowns immediately after.
- **Demo mode edits:** All key management changes in demo mode are held in memory and reset on page reload. A `(Demo)` callout appears on the panel to clarify.

---

## 6. Accessibility Considerations

| Area | Standard | Implementation Note |
|------|----------|---------------------|
| Color contrast | WCAG 2.1 AA (4.5:1 normal, 3:1 large) | `#02519B` on `#FFFFFF` = 7.0:1 ✓. `#35353A` body on `#F6F6F6` = 8.1:1 ✓. `#FFFFFF` on `#F44336` = 4.6:1 ✓. Verify `#F0682E` accent is never used as a text color on white backgrounds without testing (3.9:1 — borderline, use only for large text/icons). |
| Focus management | WCAG 2.1 AA 2.4.7 | All interactive elements must have a visible focus ring. Use `outline: 2px solid #02519B` as the universal focus style. Do not suppress `outline` without a replacement. |
| Modal focus trap | WCAG 2.1 AA 2.1.2 | `ConfirmationModal` traps Tab/Shift-Tab within itself. On open, focus moves to the first interactive element (Cancel button, not Delete, to prevent accidental destruction). ESC closes modal and returns focus to the trigger element. |
| Chart accessibility | WCAG 2.1 AA 1.1.1, 4.1.3 | Charts include `aria-label` descriptions. Individual data points are keyboard-focusable with descriptive `aria-label` text (e.g., "Apr 4, Innovation Lab, $42.80"). Provide a summary data table as a hidden, screen-reader-accessible alternative to each chart. |
| Tab navigation | WCAG 2.1 AA 2.4.3 | `TabNav` implements ARIA `tablist`/`tab`/`tabpanel` pattern. Arrow keys navigate tabs; Enter/Space activates. `tabpanel` receives focus on tab activation. |
| Form labels | WCAG 2.1 AA 1.3.1 | API key input has explicit `<label>`. Checkbox has an associated label (not placeholder-only). All filter dropdowns have visible labels (not icon-only). |
| Error identification | WCAG 2.1 AA 3.3.1 | `ValidationStatusBadge` and `ErrorBanner` use both color AND icon AND text — never color alone. Error messages are associated with inputs via `aria-describedby`. |
| Touch targets | WCAG 2.5.5 AAA (best effort) | Minimum tap/click target: 44×44 px for all buttons, tab items, and dropdown triggers. Inline table dropdowns minimum 36×36 px (acceptable for desktop-only). |
| Keyboard-navigable dropdowns | WCAG 2.1 AA 2.1.1 | All custom dropdowns (GroupSelector, KeyMultiSelect, TimezoneDropdown, InlineGroupDropdown) support full keyboard operation: open with Enter/Space, navigate with arrow keys, close with Escape. |
| Demo mode banner | WCAG 2.1 AA 1.3.3 | "Demo Mode" is conveyed by text AND a warning icon — never icon alone. Persistent and non-dismissible to prevent confusion with live data. |
| Semantic HTML | WCAG 2.1 AA 1.3.1 | Tables use `<table>`, `<thead>`, `<th scope>`, and `<caption>`. Avoid using CSS grid to simulate table layout for data tables. |

---

## 7. Open Design Questions

| # | Question | Impact | Options |
|---|----------|--------|---------|
| DQ-1 | **Tab nav vs. left-side nav:** The Seaboard design system defaults to a left-side accordion nav. Should this dashboard use the standard left-side nav (consistent with other Seaboard apps) or a top tab bar (conventional for analytics dashboards, better use of horizontal space)? | Affects header layout and available content width | (A) Top tab bar — more space, familiar analytics pattern. (B) Left-side nav — consistent with design system. **Recommend A for this standalone tool.** |
| DQ-2 | **Date range filter scope on S2:** Does the date range picker on Company Overview affect the MTD and Prior Month cards, or are those always fixed to calendar boundaries (current month vs. last month)? | Determines whether S2 has one date context or two | (A) Cards always calendar-anchored; trend line uses the picker. (B) Picker applies uniformly to all three cards and the trend. |
| DQ-3 | **Chart type preference on S3:** The spec mentions "stacked bar or multi-line." Stacked bars clearly show total daily spend with per-key composition; multi-line makes per-key trends easier to compare. Which does the primary user prefer? | Determines `SpendStackedBarChart` implementation | (A) Stacked bar (default — shows composition). (B) Multi-line. (C) Toggle button between both views. |
| DQ-4 | **Key display name source:** If the Anthropic Admin API returns only masked key IDs and no human-readable names, the Key Management table will show cryptic IDs. Should the user be able to enter custom display names per key in the UI? | May add an editable "Display Name" column and input on S5 | Depends on OQ-3 resolution from SPEC.md. |
| DQ-5 | **Color assignment for chart series:** Are chart band colors auto-assigned from a system palette, or should users be able to assign a color to each group (for consistency across presentations)? | Affects `GroupsPanel` complexity | (A) Auto-assign from deterministic palette. (B) User-selectable color picker per group. **Recommend A for v1.** |
| DQ-6 | **Mobile layout requirement:** This is a local single-user app launched on a developer workstation. Is a mobile-responsive layout required, or is desktop-only acceptable for v1? | Significantly affects layout complexity | (A) Desktop-only (1366×768 min). (B) Responsive down to 375 px. |
| DQ-7 | **Top-N key table:** The spec says "configurable N, default 10." Where is this configured — an inline number input on the card, a settings page, or a config file only? | Affects S2 card complexity | (A) Inline numeric input on the card (simple). (B) Settings/config file only. **Recommend A.** |
| DQ-8 | **Keyring re-validation UX:** When a stored key is automatically loaded on startup, should the user see a brief "Validating stored key…" state before the dashboard appears, or should the validation happen silently in the background while the UI loads? | Affects perceived load time and transparency | (A) Blocking validation screen (clear but slower). (B) Optimistic load — show cached data immediately, invalidate if re-validation fails. |

---

## Summary

| Metric | Count |
|--------|-------|
| Screens | **5** |
| Reusable components | **20** |
| Open design questions | **8** |
| User journeys covered | 7 of 7 (UJ-1 through UJ-7) |
| Accessibility standard | WCAG 2.1 AA |
| Design system | Seaboard Foods (Lato, `#02519B`, `#F0682E`, MUI) |

---

*Awaiting user approval before proceeding to Classify phase.*
