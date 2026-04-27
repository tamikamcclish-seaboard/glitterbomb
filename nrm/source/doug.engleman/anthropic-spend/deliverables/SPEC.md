# SPEC.md — Claude API Spend Dashboard

**Status:** Draft — Awaiting Approval  
**Author:** 🔍 Business Analyst  
**Date:** 2026-04-17  
**Project:** anthropicSpend  

---

## Overview

Seaboard Foods uses multiple Claude API keys provisioned through the Anthropic Console, but the Console provides no native way to group keys by business function, track daily spend trends, or allocate costs to teams. This project delivers a **local web dashboard** that pulls spend and usage data from the Anthropic Admin API, groups keys by user-defined labels (e.g., "IT", "AID Boot Camp", "HR Pilots"), and displays daily trend charts with drill-down by key. It is a single-user prototype intended to give IT and leadership visibility into Claude API cost — enabling cost allocation conversations, anomaly detection, and forecasting — without requiring production-grade infrastructure. The Admin API key is handled securely: it is never stored in source control and is optionally persisted via the OS credential store (Windows Credential Manager).

---

## Domain & Capability

| Level | Value |
|-------|-------|
| **Level 1 Domain** | IT Strategy, Governance & PMO |
| **Level 2 Capability** | IT Financial Management |
| **Sub-Capability** | TCO Analysis |

*Rationale:* The tool exists to track and analyze vendor API spend, enabling cost allocation and budget visibility — a direct sub-capability of IT Financial Management within the IT Strategy, Governance & PMO domain.

---

## Users & Personas

| Persona | Description | Primary Goal |
|---------|-------------|--------------|
| **IT Lead / Manager** | Reviews total Claude API spend across all teams. Chairs cost allocation discussions with leadership. | See total spend, trends, and which teams are driving cost |
| **Innovation / AID Program Lead** | Monitors AID Boot Camp and innovation pilot spend. | Drill down by group to confirm spend is within expectations |
| **IT Administrator** | Sets up the dashboard locally, provisions API key, and assigns keys to groups. | Keep the key list and group assignments current |

All three personas may be the same person. The app is single-user; no login is required.

---

## User Journeys

### UJ-1 — First-Time API Key Setup

1. User launches the dashboard for the first time (e.g., `npm run dev`).
2. The dashboard opens in the browser showing a locked state: all views are disabled and a setup banner is displayed.
3. User is prompted to enter the Anthropic Admin API key (`sk-ant-admin…`).
4. User pastes the key into the input field. The field masks all but the last four characters after entry.
5. Optionally, the user checks "Remember this key on this machine" (OS keyring option).
6. User clicks **Validate & Connect**.
7. The app makes a lightweight Admin API call to verify the key. On success, the setup banner is dismissed and all views become accessible. On failure, a clear error message is displayed (e.g., "Invalid key — please check and try again").
8. On subsequent launches: if the OS keyring option was used, the key is loaded automatically and the user lands directly on the Company Overview. If not, the setup banner is shown again.

---

### UJ-2 — Company Overview

1. User navigates to the **Company Overview** tab.
2. Dashboard displays:
   - **Total spend card** for the selected date window (default: last 30 days).
   - **Month-to-date spend** and **prior calendar month spend** side-by-side for quick comparison.
   - **Daily spend trend line** with date on the X axis and USD on the Y axis.
   - **Top N API keys by spend** table (name, group, total spend, % of total).
3. User adjusts the lookback window via a date-range picker (e.g., last 7 / 30 / 90 days, or custom).
4. Charts and cards update to reflect the new window.
5. User sees the **last-refreshed timestamp** displayed in the currently selected time zone.

---

### UJ-3 — Daily Spend by Key

1. User navigates to the **Daily Spend by Key** tab.
2. A stacked bar (or multi-line) chart renders with:
   - X axis: calendar date (in selected time zone).
   - Y axis: USD spend.
   - One color band per API key.
3. User applies a date range filter to narrow the window.
4. User applies an API key filter (multi-select) to show only selected keys.
5. Hovering over a bar/point shows a tooltip with: date, key name, and spend for that day.
6. Clicking a key in the legend toggles its visibility.

---

### UJ-4 — Custom Groups View

1. User navigates to the **Groups** tab.
2. A group selector (dropdown or tab strip) shows all defined groups plus an "Ungrouped" bucket.
3. User selects a group (e.g., "AID Boot Camp").
4. The same daily spend chart as UJ-3 renders, but spend is aggregated across all keys in that group.
5. A summary card shows total spend for the group within the selected window.
6. User can switch groups without leaving the tab.
7. Keys not assigned to any group automatically appear under "Ungrouped."

---

### UJ-5 — Key Management & Group Assignment

1. User navigates to the **Key Management** tab.
2. A table lists all API keys returned by the Admin API, showing: key ID (masked), display name (if available from API), current group assignment, and spend for the current window.
3. User clicks the group cell for a key and selects a group from a dropdown. Available groups are all defined groups plus "(none)" to unassign.
4. User can also **create a new group** inline by typing a new name in the group dropdown and pressing Enter.
5. User can **rename** an existing group by clicking a group name in the groups list and editing it in place.
6. User can **delete** a group; keys in the deleted group revert to "Ungrouped."
7. Group assignments are saved immediately to the local config file on each change. No explicit "Save" button is required.

---

### UJ-6 — Refresh Data & Time Zone Toggle

1. At any time, the user clicks **Refresh Data**.
2. The app fetches fresh spend data from the Anthropic Admin API for the configured lookback window.
3. A spinner/progress indicator is shown during the fetch. On completion, all charts update and the last-refreshed timestamp is updated.
4. If the API call fails (e.g., network error, expired key), an inline error banner is shown with the error message. Existing cached data remains displayed.
5. User changes the **time zone** via the dropdown (options: `UTC` and `US Central — Chicago`).
6. The app recomputes daily buckets using the new time zone and re-renders all charts. The last-refreshed timestamp also updates to reflect the selected zone.

---

### UJ-7 — Demo Mode (No Real API Key)

1. User launches the app with the `DEMO_MODE=true` environment variable set (or equivalent flag).
2. A "Demo Mode" banner is displayed prominently; no real API calls are made.
3. All four views are populated with realistic mock data (synthetic key names, group assignments, and daily spend values spanning 90 days).
4. All UI interactions (filtering, grouping, time zone toggle) work normally against the mock data.
5. Key Management tab shows mock keys pre-assigned to groups. Edits are held in memory only and reset on restart in demo mode.

---

## Functional Requirements

### Data Ingestion

| ID | Requirement |
|----|-------------|
| **F1** | The application MUST call the Anthropic Admin API endpoints for usage and cost data (`/v1/organizations/usage_report/messages` and `/v1/organizations/cost_report`, or equivalent confirmed endpoints). |
| **F2** | The application MUST support a configurable lookback window. The default is 30 days. The user may select 7, 30, or 90 days, or a custom date range, from the UI. |
| **F3** | API responses MUST be cached locally (JSON or SQLite) so that repeated page views within the same session do not trigger redundant API calls. The cache MUST be invalidated when the user clicks Refresh or when the cached data is older than a configurable TTL (default: 1 hour). |
| **F4** | The application MUST handle API pagination if the Admin API returns paged results. |
| **F5** | All timestamps returned by the Anthropic Admin API (UTC) MUST be stored in UTC and converted at render time to the user's selected time zone. |

### Admin API Key Handling

| ID | Requirement |
|----|-------------|
| **F6** | The application MUST NOT accept a hardcoded or committed Admin API key. The key MUST be provided at runtime. |
| **F7** | On first launch (or if no stored key is found), the application MUST present an API key entry form before enabling any data views. |
| **F8** | After entry, the key MUST be masked in the UI to show only the last 4 characters. |
| **F9** | The application MUST validate the key by making a lightweight Admin API call immediately after entry. A clear success or failure message MUST be displayed. |
| **F10** | The key MUST NEVER be written to application logs, error messages, or the browser console. |
| **F11** | The user MAY opt in to "Remember this key on this machine." When opted in, the key MUST be stored using the OS credential store (Windows Credential Manager via `keytar` or equivalent). |
| **F12** | If the remembered key is loaded from the OS keyring on startup, the app MUST re-validate it before enabling the dashboard. |

### Company Overview View

| ID | Requirement |
|----|-------------|
| **F13** | The Company Overview MUST display a total spend card for the selected date window. |
| **F14** | The Company Overview MUST display month-to-date spend and prior calendar month spend as separate summary cards. |
| **F15** | The Company Overview MUST display a daily spend trend line chart (date on X axis, USD on Y axis). |
| **F16** | The Company Overview MUST display a "Top N keys by spend" table (configurable N; default 10) showing key name, group, total spend, and percentage of total. |

### Daily Spend by Key View

| ID | Requirement |
|----|-------------|
| **F17** | The Daily Spend by Key view MUST render a stacked bar or multi-line chart with date on the X axis and USD on the Y axis, with one color per API key. |
| **F18** | The chart MUST support a date range filter and a multi-select API key filter. |
| **F19** | Hovering over a data point MUST show a tooltip with: date, key name/ID, and spend for that day. |

### Custom Groups View

| ID | Requirement |
|----|-------------|
| **F20** | The Groups view MUST display the same daily spend chart as the Daily Spend by Key view, but with spend aggregated per group. |
| **F21** | Keys not assigned to any group MUST be aggregated under an "Ungrouped" bucket, which MUST always be present in the group selector. |
| **F22** | Switching groups MUST update the chart without a full page reload. |

### Key Management & Group Configuration

| ID | Requirement |
|----|-------------|
| **F23** | The Key Management tab MUST list all API keys returned by the Admin API. |
| **F24** | Each key row MUST show: masked key ID, display name (if available from the API), assigned group, and spend for the current window. |
| **F25** | The user MUST be able to assign or reassign any key to a group via an inline dropdown. |
| **F26** | The user MUST be able to create new groups, rename existing groups, and delete groups from the Key Management tab without editing any config file. |
| **F27** | Deleting a group MUST reassign all its keys to "Ungrouped." |
| **F28** | Group assignments MUST be persisted immediately to a local config file (`groups.json` or equivalent) on each change. |
| **F29** | Group structure MUST be flat (no parent/child nesting). A key may belong to at most one group. |

### Time Zone Handling

| ID | Requirement |
|----|-------------|
| **F30** | The UI MUST provide a time zone dropdown with at least two options: `UTC` and `US Central — Chicago (America/Chicago)`. The default MUST be `US Central — Chicago`. |
| **F31** | The selected time zone MUST determine how API timestamps are bucketed into calendar days. Switching the time zone MUST recompute daily totals — not merely relabel the axis. |
| **F32** | DST transitions for `America/Chicago` MUST be handled using a proper tz library (e.g., `date-fns-tz`, `Luxon`, or `day.js` with tz plugin). Fixed offset arithmetic (±5/±6 hours) is NOT acceptable. |
| **F33** | The last-refreshed timestamp displayed on the dashboard MUST reflect the currently selected time zone. |

### Refresh

| ID | Requirement |
|----|-------------|
| **F34** | A "Refresh Data" button MUST be visible on all views. |
| **F35** | During a refresh, a spinner or progress indicator MUST be shown. |
| **F36** | If a refresh fails, an error banner MUST be displayed with a descriptive message. Previously cached data MUST remain visible. |

### Demo Mode

| ID | Requirement |
|----|-------------|
| **F37** | The application MUST support a demo mode (activated by `DEMO_MODE=true` in the environment or `.env` file) in which no real API calls are made and all views are populated with synthetic mock data. |
| **F38** | Demo mode MUST be clearly indicated in the UI with a persistent banner so it is never confused with live data. |
| **F39** | All interactive features (filtering, grouping, time zone switching, group management) MUST function normally against mock data in demo mode. |

---

## Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| **NF1** | Security | The Admin API key MUST never appear in source control, application logs, browser console output, or error messages under any code path. `.gitignore` MUST exclude `.env`, any SQLite/JSON cache files, and the local groups config. |
| **NF2** | Security | When the OS keyring option is used, the key MUST be stored via an OS-provided encrypted credential store (Windows Credential Manager). Plaintext storage of the key outside the keyring is prohibited. |
| **NF3** | Security | OWASP Top 10 controls applicable to a local single-user app MUST be addressed: no injection vulnerabilities in API proxy routes, no XSS via key display or chart labels, no sensitive data in URL query parameters. |
| **NF4** | Performance | Initial dashboard load after a cache hit MUST complete within 2 seconds on a typical developer workstation. |
| **NF5** | Performance | The local API response cache MUST prevent redundant Admin API calls within the same TTL window (default: 1 hour). Cache TTL MUST be configurable. |
| **NF6** | Platform | The application MUST run locally without an internet connection except for Anthropic Admin API calls. No cloud hosting is required for the prototype. |
| **NF7** | Platform | **Assumed tech stack (to be confirmed in Classify phase):** Node.js/Express backend (API proxy, caching, OS keyring integration) + React/Vite frontend (charts, UI). This is a recommendation; the Architect may override in PLATFORM.md. |
| **NF8** | Platform | The application MUST start with a single command (e.g., `npm run dev`) from the project root after initial setup. |
| **NF9** | Correctness | DST transitions for `America/Chicago` MUST NOT cause data to be assigned to the wrong calendar day. This MUST be validated in the test suite for at least two historical DST boundary dates. |
| **NF10** | Maintainability | Group assignments and dashboard configuration MUST be stored in human-readable files (JSON) that can be inspected and edited manually in an emergency, even though the UI is the primary editing surface. |

---

## Seed Data / Test Data

### Live Data Mode
In live mode, seed data is the user's actual Anthropic workspace data. No synthetic seeding is needed. The lookback window controls how much history is loaded.

### Demo Mode (Mock Data)

To enable testing and demonstrations without a real Admin API key, the app MUST ship with a built-in mock data set:

| Attribute | Value |
|-----------|-------|
| **Date range** | 90 days of synthetic daily spend data |
| **Keys** | 8 mock API keys with realistic masked IDs (e.g., `sk-ant-…xK7f`) |
| **Key names** | Descriptive names: "Innovation Lab", "Finance Pilot", "HR Chatbot", "IT Support Bot", "AID Boot Camp A", "AID Boot Camp B", "Exec Assistant", "Unassigned Dev Key" |
| **Groups** | 4 groups: "IT", "AID", "Business Pilots", "Executive" — with one key intentionally ungrouped |
| **Spend variation** | Realistic daily variation with a weekend dip pattern and a simulated spike on one mid-period day |
| **Currency** | USD, values in the range $0–$150/day total across all keys |
| **DST boundary** | Mock data MUST span a historical DST transition (e.g., early-March `spring forward`) to allow time zone recompute testing |

Mock data is defined as a static JSON fixture committed to the repository under `src/mock/` (or equivalent). It is never fetched from an external source.

---

## Out of Scope

The following items are explicitly **not** part of this project:

| Item | Notes |
|------|-------|
| Production-grade authentication or RBAC | Single-user, local prototype only |
| Multi-tenant support | Seaboard operates a single Anthropic workspace; all keys belong to it |
| Chargeback automation to SAP or cost centers | Visibility only — no financial system integration |
| Alerting or paging | No notifications of any kind in v1 |
| CSV or data export | No file download feature in v1 |
| Hierarchical groups (parent/child) | Flat groups only in v1 |
| Workspace-level rollups | Not applicable; single workspace |
| Replacing the Anthropic Console | This tool supplements; it does not replace |
| Automated deployment or cloud hosting | Local laptop only in v1 |
| Token-level usage breakdown | Spend visibility only; prompt/completion token counts are a stretch goal |
| Historical data beyond what the Admin API exposes | No backfilling from other sources |

---

## Success Criteria

| # | Criterion | How Measured |
|---|-----------|--------------|
| SC-1 | All four views (Company Overview, Daily Spend by Key, Groups, Key Management) render without error using either live data or demo mode data. | Manual walkthrough on first launch |
| SC-2 | Admin API key validation rejects an invalid key with a clear error message and accepts a valid key without displaying the key in any log or UI element beyond the last-4-char mask. | Manual test + log inspection |
| SC-3 | Group assignments created in the Key Management tab persist across an app restart (live in local `groups.json`; demo mode may reset). | Assign a key to a group, restart the app, confirm the assignment is retained |
| SC-4 | Switching the time zone dropdown recomputes daily spend totals, not just axis labels — verified by observing that events near midnight UTC appear on a different calendar date in Central Time vs. UTC. | Automated test using the DST-boundary mock data fixture |
| SC-5 | The Admin API key is not present in any committed file, environment variable exported to CI, application log, or browser console output under any code path. | `git log` audit + runtime log review |
| SC-6 | The "Refresh Data" button fetches fresh data and updates the last-refreshed timestamp. The cache prevents a second API call if the button is clicked again within the TTL window. | Manual test + network tab inspection |
| SC-7 | Demo mode (`DEMO_MODE=true`) starts without any network calls to the Anthropic API and renders all views with synthetic data. | Launch with network offline; confirm no 401/network errors |

---

## Open Questions

The following items require resolution during the **Plan** or **Implement** phase:

| # | Question | Impact |
|---|----------|--------|
| OQ-1 | **Exact Anthropic Admin API endpoints and response schema** — Are the endpoints `/v1/organizations/usage_report/messages` and `/v1/organizations/cost_report` correct and currently available? What is the exact JSON response shape (field names, date formats, pagination style)? | Directly determines data mapping and caching design |
| OQ-2 | **Per-key daily granularity** — Does the Admin API return spend broken down by API key per day, or only aggregated totals? If aggregated, per-key drill-down may require a different query or may not be possible. | Could require redesign of the Daily Spend by Key view |
| OQ-3 | **Key display names** — Does the Admin API return a human-readable name/label for each API key, or only the key ID (masked or hashed)? If IDs only, the user will need to manually enter display names in Key Management. | Affects UX of Key Management tab; may add a "display name" input field requirement |
| OQ-4 | **API rate limits and pagination** — What rate limits apply to Admin API calls? Are results paginated? What is the maximum lookback window the API supports? | Determines cache TTL design and whether a 90-day window is feasible |
| OQ-5 | **OS keyring library selection** — `keytar` (the most common Node.js keyring library) is deprecated in favor of `@keytarjs/keytar` or platform-native alternatives. The Plan phase should confirm the current recommended library for Windows Credential Manager integration with Node.js. | Affects backend dependency selection |
| OQ-6 | **Currency assumption** — The requirements state USD. Should the app display a warning if the Admin API returns data for multiple currencies or includes non-USD line items? | Minor edge case but worth confirming during implementation |
| OQ-7 | **Mock data DST boundary date** — Which specific historical DST transition date should the mock data fixture use to enable SC-4 automated testing? (Candidate: 2025-03-09, the `spring forward` date for `America/Chicago`.) | Required for the test suite in F32/SC-4 |

---

*End of SPEC.md*
