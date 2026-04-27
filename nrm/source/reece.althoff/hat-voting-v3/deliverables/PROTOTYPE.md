# HAT Voting V3 — Rapid Prototype
> **Status:** Draft | **Author:** 🎨 Designer | **Date:** 2026-04-06
> **Spec:** [SPEC.md](SPEC.md) | **Prototype:** [prototype/index.html](prototype/index.html)

---

## Design Tokens

| Token | Value |
|-------|-------|
| Primary | `#02519B` |
| Accent | `#F0682E` |
| Background | `#F6F6F6` |
| Card | `#F3F9FF` |
| Header | `#F7FAFF` |
| Text | `#35353A` |
| Font | Inter (Google Fonts CDN) |

---

## Screen Inventory

| # | Screen | Role | Journey | Notes |
|---|--------|------|---------|-------|
| 1 | Landing / Microsoft Login | Both | J1 §1, J2 §1 | Sign in with Microsoft button; SWA redirects to Entra ID login. Auto-registers participant on first visit. |
| 2 | Participant Dashboard | Participant | J1 §5–11 | 3 states: default / voting open / winners |
| 3 | Admin Login | Admin | J2 §1–2 | Shared password form (after Microsoft OAuth) |
| 4 | Admin — Draw | Admin | J2 §3–8 | Pool, excluded list, Draw One/All, draw order |
| 5 | Admin — Voting | Admin | J2 §6–11 | Mode picker, state buttons, live tally |
| 6 | Admin — Categories | Admin | Config | List + delete + add form |
| 7 | Admin — Participants | Admin | Config | Status table, MPW badge, add/delete/return |
| 8 | Admin — History | Admin | J3 §7 | Reverse-chron weeks, per-category winner + tally |
| 9 | Admin — Week Mgmt | Admin | J3 §1–6 | Close Week modal, Reset, Full Wipe (two-step) |

---

## User Flow

```
            ┌────────────────────────────────┐
            │  1. Landing / Microsoft Login  │
            └───────────────┬────────────────┘
                            │
                 ┌──────────┴──────────┐
                 ▼                     ▼
      [Microsoft OAuth]        [Microsoft OAuth]
      (participant role)        (→ admin password)
                 │                     │
                 ▼                     ▼
      ┌──────────────────┐   ┌──────────────────┐
      │  2. Participant  │   │  3. Admin Login  │
      │     Dashboard    │   │  (password form) │
      └──────────────────┘   └────────┬─────────┘
                                      ▼
                       ┌──────────────────────────────────────┐
                       │  4–9. Admin Dashboard                │
                       │  [Draw][Voting][Categories]          │
                       │  [Participants][History][Week Mgmt]  │
                       └──────────────────────────────────────┘
```

---

## Wireframes

> Desktop layout shown. Mobile notes follow each where layout changes. ~15-line ASCII art per screen.

---

### 1. Landing / Microsoft Login

```
┌──────────────────────────────────────────────────┐
│  🎩 HAT Voting                                   │  ← Header #F7FAFF
├──────────────────────────────────────────────────┤
│         ┌────────────────────────────┐           │
│         │  🎩  HAT Voting V3          │  #F3F9FF  │
│         │  Hackathon voting, live    │           │
│         │  and real-time.            │           │
│         │                            │           │
│         │  ┌──────────────────────┐  │           │
│         │  │ [⊞] Sign in with     │  │  ← White  │
│         │  │     Microsoft        │  │    button,│
│         │  └──────────────────────┘  │    dark   │
│         │  (Demo: click to sign in   │    border │
│         │   as a participant)        │           │
│         │                            │           │
│         │  Admin? Sign in with       │  ← Link   │
│         │  Microsoft then enter      │           │
│         │  admin password            │           │
│         └────────────────────────────┘           │
└──────────────────────────────────────────────────┘
```
**Mobile:** Card full-width, 16px margin.  
**Interactions:** "Sign in with Microsoft" → simulates Entra ID OAuth → Participant Dashboard. Admin link → Admin Login (password prompt).

---

### 2. Participant Dashboard

**State A — Default (voting closed)**
```
┌──────────────────────────────────────────────────┐
│  🎩 HAT Voting  Week 7     Hi, Alice  [Sign Out] │  ← #F7FAFF
├──────────────────────────────────────────────────┤
│  ┌──────────────────────┐  ┌──────────────────┐  │
│  │  POOL (4)            │  │  DRAWN           │  │
│  │  Alice Smith         │  │  1. Bob Jones    │  │
│  │  Charlie Brown       │  │  2. Dana White   │  │
│  │  Eve Davis           │  │  (draw order)    │  │
│  └──────────────────────┘  └──────────────────┘  │
│  ┌────────────────────────────────────────────┐  │
│  │  VOTING   Voting is not open yet.          │  │
│  └────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────┘
```

**State B — Voting Open**
```
├──── [header + pool/drawn unchanged] ───────────────┤
│  🗳️  VOTING IS OPEN                               │
│  Most Creative                                    │
│  ○ Bob Jones    ○ Dana White                      │
│  Best Execution                                   │
│  ✓ Dana White  ← your vote (locked)   ← green    │
│  Most Impactful                                   │
│  ○ Bob Jones    ○ Dana White                      │
└───────────────────────────────────────────────────┘
```

**State C — Winners Announced**
```
├──── [header + pool/drawn remain visible] ──────────┤
│  ╔══════════════════════════════════════════════╗  │
│  ║  🎉  WINNERS ANNOUNCED!  🎉                 ║  │  ← one-time confetti
│  ╚══════════════════════════════════════════════╝  │
│  Most Creative    🏆 Dana White   (3 votes)        │
│  Best Execution   🏆 Bob Jones    (2 votes)        │
│  Most Impactful   🏆 Dana White   (3 votes)        │
│  Best Teamwork    🏆 Bob Jones    (2 votes)        │
└───────────────────────────────────────────────────┘
```
**Mobile:** Pool + Drawn stack vertically. Voting + Winners span full width below.  
**Interactions:** All content via Socket.IO push (no reload). Vote locks immediately on first click (no submit). Confetti plays once per session on announcement event. If winners hidden, returns to state A or B per `voting_open`.

---

### 3. Admin Login

```
┌──────────────────────────────────────────────────┐
│  🎩 HAT Voting — Admin                           │  ← #F7FAFF
├──────────────────────────────────────────────────┤
│                                                  │
│       ┌──────────────────────────────┐           │
│       │  Admin Login       #F3F9FF  │           │
│       │                              │           │
│       │  Password  [••••••••]        │           │
│       │                              │           │
│       │  [ Sign In ]    ← #02519B   │           │
│       └──────────────────────────────┘           │
│            ← Back to participant view            │
└──────────────────────────────────────────────────┘
```
**Interactions:** Correct password → Admin Dashboard (Draw tab active). Wrong → inline "Incorrect password." Back → Landing.

---

### 4. Admin — Draw Tab

```
┌──────────────────────────────────────────────────────────────┐
│  🎩 HAT Voting — Admin    Week 7   [CSV] [JSON] [Logout]     │  ← #F7FAFF
├──────────────────────────────────────────────────────────────┤
│  [▶Draw] [Voting] [Categories] [Participants] [History] [Week]│
├──────────────────────────────────────────────────────────────┤
│  ELIGIBLE POOL (4)                                            │
│  Alice Smith · Charlie Brown · Eve Davis · Frank Miller      │
│  [☐] Exclude Previous Winners                                 │
│                                                              │
│  EXCLUDED PREV. WINNERS (1)  — visible only when toggle ON   │
│  Dana White (manual)                                         │
│                                                              │
│  [ Draw One ]    [ Draw All ]          ← Accent #F0682E      │
│                                                              │
│  DRAWN (draw order):  1. Bob Jones  ·  2. Dana White         │
└──────────────────────────────────────────────────────────────┘
```
**Interactions:** Toggle shows/hides Excluded list. Draw One randomly picks one name. Draw All clears pool. All changes broadcast via Socket.IO to all clients.

---

### 5. Admin — Voting Tab

```
┌──────────────────────────────────────────────────────────────┐
│  [Draw] [▶Voting] [Categories] [Participants] [History] [Week]│
├──────────────────────────────────────────────────────────────┤
│  VOTING MODE  (selectable when CLOSED only)                   │
│  ○ Can't Self-Vote  ○ Drawn Can't Vote  ○ Free Vote           │
│                                                              │
│  STATE: ● CLOSED                                             │
│  [ Open Voting ]  [ Close Voting ]  [ Announce ]  [ Hide ]  │
│                                                              │
│  LIVE TALLY                       Participation: 3/6 (50%)  │
│  ─────────────────────────────────────────────────────────   │
│  Most Creative                                               │
│    Bob Jones  ████  2     Dana White  ██  1                  │
│  Best Execution                                              │
│    Dana White  ██████  3    Bob Jones  ─  0                  │
└──────────────────────────────────────────────────────────────┘
```
**Interactions:** Buttons contextually enabled/disabled by state flow (Open → Close → Announce → Hide). Mode locked while voting open. Tally + participation % update via Socket.IO push.

---

### 6. Admin — Categories Tab

```
┌──────────────────────────────────────────────────────────────┐
│  [Draw] [Voting] [▶Categories] [Participants] [History] [Week]│
├──────────────────────────────────────────────────────────────┤
│  CATEGORIES (4)                                               │
│  ─────────────────────────────────────────────────────────   │
│  Most Creative                               [ Delete ]      │
│  Best Execution                              [ Delete ]      │
│  Most Impactful                              [ Delete ]      │
│  Best Teamwork                               [ Delete ]      │
│  ─────────────────────────────────────────────────────────   │
│  Add Category                                                │
│  ┌────────────────────────────────────────┐                  │
│  │  Category name (1–100 chars)           │   [ Add ]        │
│  └────────────────────────────────────────┘                  │
└──────────────────────────────────────────────────────────────┘
```
**Interactions:** Delete removes category + all current-week votes for it. Add validates 1–100 chars; inline error on failure. Changes broadcast live.

---

### 7. Admin — Participants Tab

```
┌──────────────────────────────────────────────────────────────────┐
│  [Draw] [Voting] [Categories] [▶Participants] [History] [Week]   │
├──────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┬──────────┬──────┬──────────────────────┐   │
│  │ Name            │ Status   │ MPW  │ Actions              │   │
│  ├─────────────────┼──────────┼──────┼──────────────────────┤   │
│  │ Alice Smith     │ In Pool  │  —   │ [Delete]  [Mark MPW] │   │
│  │ Bob Jones       │ Drawn    │  —   │ [Delete]  [Return]   │   │
│  │ Dana White      │ Drawn    │ ⭐ MPW│ [Delete][Return][Unmark]│ │
│  │ Eve Davis       │ In Pool  │  —   │ [Delete]  [Mark MPW] │   │
│  └─────────────────┴──────────┴──────┴──────────────────────┘   │
│  Add: [ Name (1–50 chars)___________ ] [ PIN ]   [ Add ]        │
└──────────────────────────────────────────────────────────────────┘
```
**Status:** In Pool = `in_hat=true` | Drawn = in drawn list | Out = `in_hat=false`, not drawn  
**Interactions:** Delete cascades (removes from drawn, clears all votes cast + received). Return sets `in_hat=true`. Mark/Unmark sets `manual_previous_winner` flag.

---

### 8. Admin — History Tab

```
┌──────────────────────────────────────────────────────────────┐
│  [Draw] [Voting] [Categories] [Participants] [▶History] [Week]│
├──────────────────────────────────────────────────────────────┤
│  HISTORY (most recent first)                                  │
│  ─────────────────────────────────────────────────────────   │
│  ▼  Week 6 — Drawn: Bob Jones, Dana White       [collapse]   │
│     Most Creative    →  🏆 Dana White  (3 votes)             │
│       Bob Jones 1  |  Dana White 3                           │
│     Best Execution   →  🏆 Bob Jones   (2 votes)             │
│       Bob Jones 2  |  Dana White 1  (tie → alpha A→Z)        │
│                                                              │
│  ▶  Week 5 — Drawn: Alice, Charlie               [expand]    │
│  ▶  Week 4 — Drawn: Eve, Frank                   [expand]    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```
**Interactions:** Rows expand/collapse to reveal full per-category tally. Read-only. Tie note shown when alphabetical rule applied.

---

### 9. Admin — Week Mgmt Tab

```
┌──────────────────────────────────────────────────────────────┐
│  [Draw] [Voting] [Categories] [Participants] [History] [▶Week]│
├──────────────────────────────────────────────────────────────┤
│  CURRENT WEEK: Week 7                                         │
│  Drawn: Bob Jones, Dana White  ·  Voting: CLOSED             │
│  ─────────────────────────────────────────────────────────   │
│  [ Close Week & Advance → ]         ← #02519B; opens modal   │
│  Captures history, increments to Week 8, resets pool.        │
│                                                              │
│  [ Reset Week (no history) ]        ← outlined / warning     │
│  Clears drawn + votes. Does NOT increment week.              │
│  ─────────────────────────────────────────────────────────   │
│  ⚠️  DANGER ZONE                                              │
│  [☐] I understand this permanently destroys all data         │
│  [ Full Wipe — enabled only when checked ]   ← danger red    │
└──────────────────────────────────────────────────────────────┘
```

**Close Week Confirmation Modal:**
```
  ┌─────────────────────────────────────────────────────┐
  │  Close Week 7?                                       │
  │  Drawn: Bob Jones, Dana White                        │
  │  Most Creative    →  Dana White (3)                  │
  │  Best Execution   →  Bob Jones  (2)                  │
  │  → Advances to Week 8 · Resets pool to all participants │
  │  [ Cancel ]               [ Confirm Close Week ]     │
  └─────────────────────────────────────────────────────┘
```
**Interactions:** Close Week always opens modal — no direct execute. Confirm → atomic operation → Socket.IO push to all clients. Full Wipe disabled until checkbox checked (two-step). Reset Week shows inline confirm before executing.

---

## Accessibility Notes

| Area | Rule |
|------|------|
| Contrast | All text on `#F3F9FF` / `#F7FAFF` meets WCAG 2.1 AA (4.5:1 min) |
| Color + state | All stateful UI (locked vote, MPW badge, voting-open banner) has text or icon companion — never color alone |
| Focus order | Tab order follows visual layout top-to-bottom; no focus traps outside modals |
| Modals | Close Week modal traps focus; Escape key cancels; `aria-modal="true"` |
| Vote inputs | Native `<input type="radio">` — screen reader announces candidate name + position |
| Locked votes | `aria-disabled` + visible "locked" text — not color alone |
| Live tally | Wrapped in `aria-live="polite"` region for screen reader updates |
| Touch targets | All interactive targets ≥ 44×44px (WCAG 2.5.5) |

---

## Open Design Questions

| # | Question | Default |
|---|----------|---------|
| OD1 | Participant's own name highlighted in Pool? | Yes — bold or accent underline |
| OD2 | Can't-self-vote: silent exclusion or visible greyed? | Visible: greyed + "You can't vote for yourself" tooltip |
| OD3 | Drawn participants under `drawn_cant_vote`: full lock screen or partial? | Show pool/drawn; replace voting section with "You are drawn — voting disabled" |
| OD4 | Confetti: full-screen or banner-only? | Banner-only with emoji; dismissable |
| OD5 | Tally: bar chart or text bars? | Text bars (██) in MVP; chart library in V3.1 |
| OD6 | Export scope: current week only or include history? | Current week only (per F48) |
