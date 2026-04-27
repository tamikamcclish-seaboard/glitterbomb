# HAT Voting V3

> **Status:** Draft
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-06
> **Approved by:** Pending

---

## Overview

HAT Voting V3 is a real-time peer voting application used during weekly internal hackathon events. Participants sign in with their corporate Microsoft account, get drawn randomly from a "hat" pool managed by an admin, and peers vote across configurable categories to recognize contributors. The application is a full-stack rebuild of the existing Python/Streamlit v2 implementation, replacing it with a React SPA frontend and a Node.js + Express + Socket.IO backend, upgrading persistence from a flat JSON file to SQLite, and replacing all client-side polling with WebSocket push via Socket.IO. V3 targets Azure hosting (Static Web Apps for the frontend, App Service for the backend) and preserves full feature parity with v2. Authentication is handled by Azure Static Web Apps built-in authentication (Entra ID); participants are auto-registered on first sign-in.

---

## Domain & Capability

| Level | Value |
|---|---|
| **Domain (L1)** | Human Resources |
| **Capability (L2)** | Employee Relations |
| **Sub-Capability (L3)** | Employee Engagement |

---

## Users & Personas

### Admin

The admin is a trusted internal user — typically the hackathon event host or facilitator. They authenticate first via Microsoft Entra ID (the same SWA built-in auth flow as all users) and then enter a separate admin password to gain admin privileges for their browser session. They have full control over the voting lifecycle: draw management, voting controls, category configuration, participant administration, results viewing, data export, and week management. There is one shared admin password; no individual admin identities are tracked beyond Entra authentication.

### Participant

An employee attending a hackathon event. Participants authenticate via Microsoft Entra ID through the Azure SWA built-in authentication flow. On first authenticated access, the system automatically creates a participant record using their Entra display name with `in_hat = true`. Subsequent visits look up the existing record by Entra object ID. Participants can view the eligible pool, see the drawn list, cast votes while voting is open, and view announced winners. Participants have no administrative capabilities and require no registration form or PIN.

---

## User Journeys

### Journey 1 — Participant Sign-In and Voting

1. Participant opens the app URL in a browser during a hackathon event.
2. SWA redirects to Microsoft login if not already authenticated; participant signs in with their corporate Microsoft account.
3. After authentication, SWA returns the user to the app with their Entra identity available.
4. If this is the participant's first visit, the backend auto-creates a participant record using their Entra display name with `in_hat = true`.
5. The participant sees the main participant view (pool, drawn list, voting panel).
6. Admin draws names; the participant sees the drawn list update in real time via Socket.IO push — no page reload needed.
7. Admin opens voting; the participant's view immediately reflects voting-open state.
8. Participant sees one vote option per active category; candidates are the currently drawn participants.
9. Participant selects a candidate per category; the vote is recorded immediately on selection (no submit button).
10. Once a vote is cast in a category, the participant's choice is shown as read-only.
11. Admin announces winners; the participant sees the winner per category. A one-time celebration animation plays.

### Journey 2 — Admin Running the Draw

1. Admin opens the app URL — signs in with Microsoft (same flow as participants).
2. Admin navigates to the Admin panel and enters the admin password when prompted.
3. Admin navigates to the Draw panel.
4. Admin reviews the eligible pool (count + names) and the separately listed excluded previous winners (if the toggle is on).
5. Admin optionally enables "Exclude Previous Winners" to filter past winners from the draw pool.
6. Admin selects the voting mode for this week (e.g., `cant_self_vote`).
7. Admin clicks "Draw One" — the system randomly selects one eligible participant, adds their name to the drawn list, and sets their `in_hat = false`.
8. Admin repeats "Draw One" for additional participants, or clicks "Draw All" to draw all remaining eligible participants at once.
9. Admin clicks "Open Voting"; all connected clients receive a Socket.IO push update reflecting voting-open state.
10. Admin monitors the live vote tally panel, which shows vote counts per category and overall voter participation rate, updated in real time.
11. Admin clicks "Close Voting" then "Announce Winners"; all clients see the winner display and celebration animation.

### Journey 3 — Admin Closing the Week

1. After winners are announced, admin navigates to the Week Management panel.
2. Admin reviews the current week's drawn names and per-category results.
3. Admin clicks "Close Week & Advance."
4. A summary/confirmation dialog displays the week number, drawn list, and per-category winners.
5. Admin confirms. The system atomically:
   - Captures a history entry containing the week number, drawn list, and full per-category vote tally.
   - Appends the entry to `history`.
   - Clears `drawn` and `votes`.
   - Sets `voting_open = false` and `winners_announced = false`.
   - Increments `current_week`.
   - Sets `in_hat = true` for all participants (full pool restored).
6. All connected clients receive a Socket.IO push reflecting the new week state.
7. The admin can verify the closed week entry in the History panel.

---

## Data Model

### Participant

```typescript
{
  name: string,                       // Entra display name (preserved casing). Unique (case-insensitive).
  entra_id: string,                   // Entra object ID or unique identifier for deduplication.
  in_hat: boolean,                    // Whether the participant is eligible for the draw pool.
  manual_previous_winner: boolean     // true = excluded from draw when exclude_previous_winners is on
}
```

---

## Business Rules

### §4.2 — Drawing

A participant is considered a previous winner if they appear as a category winner in any `history` entry **or** if their `manual_previous_winner` flag is `true`. When `exclude_previous_winners` is enabled, all such participants are excluded from the draw pool and displayed in the separate excluded list.

---

## Functional Requirements

### Authentication & Session

| ID | Requirement |
|---|---|
| F1 | The system shall authenticate all users via Microsoft Entra ID using Azure Static Web Apps built-in authentication (`/.auth/login/aad`). No users may access the application without a valid Microsoft account. |
| F2 | On first authenticated access, if no participant record exists for the authenticated user's Entra display name, the backend shall automatically create one with `in_hat = true`. Subsequent visits match the existing record by Entra object ID. |
| F3 | The admin panel shall require entry of a separate admin password (SHA-256 hash stored in `ADMIN_PASSWORD_HASH` environment variable) before granting admin privileges, even for already-authenticated Microsoft users. |
| F4 | Admin session shall be browser-scoped; the admin password must be re-entered if the browser session expires or the page is reloaded. |

### Real-Time Communication

| ID | Requirement |
|---|---|
| F5 | The system shall use Socket.IO WebSocket connections to push state updates to all connected clients in real time. |
| F6 | All client-side polling from v2 shall be fully replaced by Socket.IO push events; no polling timers shall exist in the v3 codebase. |
| F7 | All significant state changes — draw updates, voting open/closed, winner announcements, participant additions/deletions — shall be broadcast to all connected clients immediately upon change. |

### Participant View — Pool & Draw Display

| ID | Requirement |
|---|---|
| F8 | The participant view shall display the list of participants currently eligible (`in_hat = true`), sorted alphabetically. |
| F9 | If `exclude_previous_winners` is enabled, participants shall be excluded from the displayed pool if they appear as a category winner in any `history` entry **or** if their `manual_previous_winner` flag is `true`. |
| F10 | The participant view shall display the drawn list in draw order (read-only). |

### Participant View — Voting

| ID | Requirement |
|---|---|
| F11 | When `voting_open = true`, the participant view shall display one vote input per active category. |
| F12 | Vote options per category shall be limited to the currently drawn participants only. |
| F13 | Casting a vote shall be recorded immediately upon selection — no submit button shall be required. |
| F14 | Votes are locked once cast. A participant's first selection per category is final and cannot be changed. The participant shall see their choice displayed as read-only after casting. |
| F15 | Under voting mode `cant_self_vote`, a participant shall not be able to vote for themselves; all other vote options remain available. |
| F16 | Under voting mode `drawn_cant_vote`, participants who are in the drawn list shall be locked out of voting entirely and shall see no vote inputs. |
| F17 | Under voting mode `free_vote`, any participant may vote for any drawn participant, including themselves. |

### Participant View — Winners & Celebration

| ID | Requirement |
|---|---|
| F18 | Winners shall be visible to participants only when `winners_announced = true`. |
| F19 | The winners display shall show the winner name and winning vote count per category. |
| F20 | On the first winners announcement event received in a browser session, the participant view shall trigger a one-time celebration animation. |

### Admin View — Draw Management

| ID | Requirement |
|---|---|
| F21 | The admin draw panel shall display the count and full list of participants currently eligible to be drawn. |
| F22 | If `exclude_previous_winners` is enabled, the panel shall display a separate list of excluded previous winners — including both history-derived winners and participants with `manual_previous_winner = true`. |
| F23 | Admin shall be able to draw one participant at a time; the system shall select randomly from the eligible pool. |
| F24 | Admin shall be able to draw all remaining eligible participants at once. |
| F25 | Drawn participants shall have `in_hat` set to `false` immediately upon draw and shall no longer appear in the eligible pool. |
| F26 | The admin draw panel shall display the current drawn list in draw order. |
| F27 | Admin shall be able to toggle the `exclude_previous_winners` setting on or off at any time. |

### Admin View — Voting Controls

| ID | Requirement |
|---|---|
| F28 | Admin shall be able to select the active voting mode from: `cant_self_vote`, `drawn_cant_vote`, or `free_vote`. |
| F29 | Admin shall be able to open voting, which sets `voting_open = true` and clears `winners_announced = false`. |
| F30 | Admin shall be able to close voting, which sets `voting_open = false`. |
| F31 | Admin shall be able to announce winners, which sets `winners_announced = true`. |
| F32 | Admin shall be able to hide winners, which sets `winners_announced = false`. |
| F33 | The admin voting panel shall display live per-category vote tallies (vote count per candidate) and overall voter participation rate, updated in real time via Socket.IO push. |

### Admin View — Categories

| ID | Requirement |
|---|---|
| F34 | Admin shall be able to view all current vote category labels. |
| F35 | Admin shall be able to add a new category (1–100 characters). |
| F36 | Admin shall be able to delete a category; deletion shall remove all current-week vote data for that category from the `votes` map. |

### Admin View — Results

| ID | Requirement |
|---|---|
| F37 | The admin results panel shall display, per category: the winner name, winning vote count, and a full tally showing votes received by every candidate. |
| F38 | Per-category winner determination: the candidate with the most votes wins. Ties shall be broken alphabetically (ascending A→Z); this is deterministic and requires no randomness. |

### Admin View — Participants

| ID | Requirement |
|---|---|
| F39 | Admin shall be able to add a participant by entering a name; duplicate names (case-insensitive) shall be rejected. |
| F40 | Admin shall be able to delete a participant. Deletion shall cascade: remove the participant from `participants`, remove their name from `drawn` if present, remove all votes they cast (voter key), and remove all votes cast for them (vote target value) across all categories. |
| F41 | Admin shall be able to manually return a drawn participant to the eligible pool by setting their `in_hat = true`. |
| F42 | Admin shall be able to mark any registered participant as a "manual previous winner" (sets `manual_previous_winner = true`) from the participants panel. |
| F43 | Admin shall be able to unmark a participant's manual previous winner designation (sets `manual_previous_winner = false`) from the participants panel. |
| F44 | In the participants panel, participants with `manual_previous_winner = true` shall be visually indicated as such (e.g., a distinct badge or icon). |
| F45 | The participants panel shall display each participant's current status: **In Pool** (`in_hat = true`, not drawn), **Drawn** (in the `drawn` list), or **Out** (`in_hat = false`, not in `drawn`). |

### Admin View — History

| ID | Requirement |
|---|---|
| F46 | Admin shall be able to view archived past weeks in reverse chronological order (most recent week first). |
| F47 | Each history entry shall display: week number, drawn names, and per-category winner name, vote count, and full vote tally. |

### Admin View — Export

| ID | Requirement |
|---|---|
| F48 | Admin shall be able to export the current week's results as a downloadable CSV file with columns: `Week`, `Category`, `Candidate`, `Votes`, `Winner`. |
| F49 | Admin shall be able to view the full application state as raw JSON (for debugging and auditing purposes). |

### Admin View — Week Management

| ID | Requirement |
|---|---|
| F50 | Admin shall be able to close the current week and advance. The operation shall be atomic: (1) capture a history entry with week number, drawn list, and full results tally; (2) append to `history`; (3) clear `drawn` and `votes`; (4) set `voting_open = false` and `winners_announced = false`; (5) increment `current_week`; (6) set `in_hat = true` for all participants. |
| F51 | A summary/confirmation dialog showing the week number, drawn list, and per-category winners shall be displayed before the close-week operation is finalized. |
| F52 | Admin shall be able to reset the current week without closing it: clears `drawn` and `votes`, sets `voting_open = false`, sets all participants' `in_hat = true`; does not increment `current_week` or append to `history`. |
| F53 | Admin shall be able to perform a full wipe that resets all state to defaults. This action shall require a two-step confirmation: a checkbox acknowledgment followed by a separate confirm button. |

### Input Validation

| ID | Requirement |
|---|---|
| F54 | Participant names shall be derived from Entra display names and are not user-editable. |
| F55 | Category names shall be validated on both client and server: 1–100 characters, non-empty. |

---

## Non-Functional Requirements

| ID | Requirement | Detail |
|---|---|---|
| NF1 | **Multi-user** | Multiple participants must be able to sign in and vote simultaneously without data races or lost writes. |
| NF2 | **Real-time latency** | State changes must be pushed to all connected clients via Socket.IO within 1 second of the triggering action under normal network conditions. |
| NF3 | **Persistence** | All application state must survive backend server restarts without data loss (SQLite file persisted on App Service disk). |
| NF4 | **Accessibility** | The deployed application must be reachable from any device with a modern browser and internet access (public Azure SWA + App Service endpoints). |
| NF5 | **Privacy** | Entra display names and Entra object IDs are stored in the application database. No email addresses or additional PII beyond what the Entra built-in auth header provides are stored. |
| NF6 | **Security — Credentials** | Admin password stored as SHA-256 hash in `ADMIN_PASSWORD_HASH` environment variable. Participant identity is managed by Entra ID — no passwords stored in application database. PIN storage has been eliminated. No plaintext secrets shall be persisted to disk or logs. |
| NF7 | **Security — Input Sanitization** | All user inputs shall be validated and sanitized on both client and server before persistence to prevent injection attacks. |
| NF8 | **Browser Compatibility** | The application must function correctly in current stable versions of Chrome, Edge, and Firefox. |
| NF9 | **Hosting** | Frontend: Azure Static Web Apps. Backend: Azure App Service (Node.js). SQLite database file persisted on App Service disk storage. |
| NF10 | **Scale** | Single App Service instance is sufficient. The application is designed for small-team hackathon scale: expected ≤ 50 concurrent users per event. |
| NF11 | **Authentication** | All application routes requiring user identity shall be protected by Azure SWA built-in authentication (`/.auth/login/aad`). Unauthenticated requests shall be redirected to the Microsoft login page. |

---

## Seed Data

The application shall initialize with the following defaults when no existing SQLite database is detected:

| Property | Default Value |
|---|---|
| `current_week` | `1` |
| `voting_open` | `false` |
| `winners_announced` | `false` |
| `voting_mode` | `cant_self_vote` |
| `exclude_previous_winners` | `false` |
| `participants` | `[]` — empty |
| `drawn` | `[]` — empty |
| `votes` | `{}` — empty |
| `history` | `[]` — empty |
| `categories` | `["Most Creative", "Best Execution", "Most Impactful", "Best Teamwork"]` |

No participants, votes, or history are pre-seeded. The category list is the only pre-configured seed value. Participants are auto-registered on their first Microsoft login — no manual seeding of participant records is required.

> **Admin Password:** The admin password is **not** stored in the SQLite database. It is configured via the `ADMIN_PASSWORD_HASH` environment variable on the Azure App Service (App Service Configuration). The value must be the SHA-256 hash of the desired admin password. This follows Azure best practices for managing secrets via App Service Configuration and Key Vault references.

---

## Out of Scope

| Excluded Item | Reason |
|---|---|
| V2 Python/Streamlit source files (`app.py`, `run.bat`, `run.sh`, `requirements.txt`) | V2 codebase must not be modified; V3 is a parallel rebuild in a separate repository. |
| `data.json` (V2 live state file) | V3 uses SQLite; the V2 JSON file must not be touched. |
| Data migration from V2 JSON → V3 SQLite | Out of scope for the initial V3 release; V3 starts with an empty database. |
| Features beyond v2 parity | User has explicitly deferred additional features: "we can discuss other features after this part works." |
| Multiple admin accounts or individual admin identities | Single shared admin password on top of Microsoft authentication only. |
| Participant self-registration and PIN-based authentication | Replaced by Entra ID built-in authentication and auto-registration. |
| Mobile-native applications (iOS / Android) | Web app only; mobile browsers are supported but a native app is not in scope. |
| Email notifications or alerts | Not present in v2 and not requested. |
| Audit logging | Not present in v2 and not requested. |
| Real-time collaboration beyond Socket.IO broadcast | No conflict resolution, operational transforms, or CRDT required. |
| Bulk import of previous winners from external/CSV source | Manual toggling of individual `manual_previous_winner` flags only; no batch import UI is in scope. |

---

## Success Criteria

| Criterion | Measure |
|---|---|
| Full v2 feature parity | All features in §5 of the v2 specification function correctly in v3 with no regressions. |
| Real-time updates | State changes (draw, voting open/closed, winner announcement) appear on all connected clients within 1 second via Socket.IO push (confirmed by manual multi-tab test). |
| Persistence | Application state survives a deliberate backend server restart without any data loss. |
| Admin authentication | Admin can authenticate with the default hashed password; incorrect passwords are rejected. |
| Microsoft authentication | Unauthenticated users are redirected to Microsoft login; authenticated users are auto-registered on first visit. |
| Voting mode enforcement | All three voting modes (`cant_self_vote`, `drawn_cant_vote`, `free_vote`) correctly restrict vote eligibility. |
| Concurrent voting | Multiple participants can cast votes simultaneously without one overwriting another (race condition test). |
| Winner determination | Winner per category equals the candidate with the most votes; alphabetical tie-breaking produces the correct deterministic result. |
| Full week lifecycle | The complete event flow — sign in → draw → vote → announce winners → close week → verify history → new week — completes without errors. |
| CSV export | Export downloads a correctly structured CSV with columns: Week, Category, Candidate, Votes, Winner; data matches the in-app results. |
| History accuracy | Closed weeks appear in the history panel with accurate drawn lists and vote tallies. |
| Two-step wipe confirmation | The full wipe action cannot be triggered with a single click; it requires checkbox acknowledgment followed by a confirm button. |
| Input validation | Category names > 100 chars and empty category names are rejected with clear error messages on both client and server. Participant names are derived from Entra and are not user-submitted. |
| Manual previous winner exclusion | Manual previous winner flag correctly excludes participants from the draw pool when `exclude_previous_winners` is enabled, while still allowing them to sign in and vote. |

---

## Open Questions

| # | Question | Owner |
|---|---|---|
| OQ2 | What is the expected data retention policy for the SQLite file on Azure App Service? App Service disk can be wiped during scale operations and certain platform maintenance events — should nightly backup to Azure Blob Storage be included in V3, or deferred? | Platform Engineer |
| OQ3 | Should Socket.IO use separate rooms or namespaces to segment admin vs. participant connections (to avoid exposing admin-only real-time events to all browser clients), or is a single shared namespace with server-side event filtering acceptable? | Developer / Architect |
| OQ4 | Is there an upper limit on the number of categories per week? The v2 spec does not define one. | Stakeholder |
