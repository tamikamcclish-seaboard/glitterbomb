# Guymon Visitor Sign-In Kiosk — Rapid Prototype

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🎨 Designer
> **Date:** 2026-04-09
> **Approved by:** _Pending_
> **Interactive Prototype:** [prototype/index.html](prototype/index.html)

---

## Interactive HTML Prototype

A single self-contained HTML file with embedded CSS and JS. No build step required — open directly in a browser. Uses Google Fonts (Lato) and Material Icons via CDN.

- **Kiosk screens (1–3):** Optimized for iPad landscape (1024×768). Large touch targets (≥ 44×44px). Auto-return countdown on confirmation.
- **Admin screens (4–6):** Desktop layout with collapsible left sidebar navigation. Realistic sample data populated.
- **Navigation:** Welcome → Sign In → Confirmation → (auto-return). Sidebar navigation between Dashboard, Historical Log, and Contact Repository.
- **Interactions:** Form validation, searchable host dropdown, add/edit contact modals, filter controls, CSV export button (visual).

---

## Screen Inventory

| # | Screen | Purpose | Journey | Auth Required | Target Device |
|---|--------|---------|---------|---------------|---------------|
| 1 | Welcome / Splash | Branded entry point — Seaboard logo + "Sign In" CTA | UJ1 | No | iPad (kiosk) |
| 2 | Sign-In Form | Capture visitor details + host selection | UJ1 | No | iPad (kiosk) |
| 3 | Confirmation | Thank-you message + auto-return countdown | UJ1 | No | iPad (kiosk) |
| 4 | Receptionist Dashboard | Today's visitor log — real-time table | UJ3 | Entra ID | Desktop |
| 5 | Admin Historical Log | Date-filtered, searchable, exportable log | UJ4 | Entra ID | Desktop |
| 6 | Admin Contact Repository | CRUD for host contacts | UJ5 | Entra ID | Desktop |

---

## User Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        KIOSK FLOW (Public)                      │
│                                                                 │
│  ┌──────────┐    tap     ┌──────────┐   submit   ┌───────────┐ │
│  │ Welcome  │──────────▶│ Sign-In  │──────────▶│Confirmation│ │
│  │ Screen   │           │  Form    │           │  Screen    │ │
│  └──────────┘           └──────────┘           └─────┬──────┘ │
│       ▲                                              │         │
│       └──────────────── auto-return (5s) ────────────┘         │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    ADMIN FLOW (Authenticated)                   │
│                                                                 │
│  ┌──────────┐  Entra ID  ┌───────────────────────────────────┐ │
│  │  Login   │──────────▶│  Sidebar Navigation               │ │
│  │  Screen  │           │  ┌─────────────────────────┐      │ │
│  └──────────┘           │  │ Receptionist Dashboard  │◀─┐   │ │
│                         │  └─────────────────────────┘  │   │ │
│                         │  ┌─────────────────────────┐  │   │ │
│                         │  │ Historical Log          │◀─┤   │ │
│                         │  └─────────────────────────┘  │   │ │
│                         │  ┌─────────────────────────┐  │   │ │
│                         │  │ Contact Repository      │◀─┘   │ │
│                         │  └─────────────────────────┘      │ │
│                         └───────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## Screen Wireframes

### Screen 1 — Welcome / Splash (iPad Landscape)

```
┌────────────────────────────────────────────────────────────────┐
│                                                                │
│                                                                │
│                                                                │
│                    ┌──────────────────────┐                    │
│                    │                      │                    │
│                    │   SEABOARD FOODS     │                    │
│                    │       [logo]         │                    │
│                    │                      │                    │
│                    └──────────────────────┘                    │
│                                                                │
│                   Welcome to Guymon Plant                      │
│                                                                │
│                  ┌────────────────────────┐                    │
│                  │                        │                    │
│                  │       SIGN IN          │  ← Primary CTA    │
│                  │                        │    (44px+ height)  │
│                  └────────────────────────┘                    │
│                                                                │
│                                                                │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**iPad Portrait:**
```
┌──────────────────────────┐
│                          │
│                          │
│    ┌──────────────────┐  │
│    │  SEABOARD FOODS  │  │
│    │     [logo]       │  │
│    └──────────────────┘  │
│                          │
│  Welcome to Guymon Plant │
│                          │
│  ┌────────────────────┐  │
│  │     SIGN IN        │  │
│  └────────────────────┘  │
│                          │
│                          │
└──────────────────────────┘
```

---

### Screen 2 — Sign-In Form (iPad Landscape)

```
┌────────────────────────────────────────────────────────────────┐
│ ◀ Back                           SEABOARD FOODS                │
│────────────────────────────────────────────────────────────────│
│                                                                │
│                      Visitor Sign-In                           │
│                                                                │
│   ┌──────────────────────────┐ ┌──────────────────────────┐   │
│   │ First Name *             │ │ Last Name *              │   │
│   │ [________________________]│ │ [________________________]│   │
│   └──────────────────────────┘ └──────────────────────────┘   │
│                                                                │
│   ┌──────────────────────────┐ ┌──────────────────────────┐   │
│   │ Company / Organization * │ │ Purpose of Visit *       │   │
│   │ [________________________]│ │ [▼ Select purpose_______ ]│   │
│   └──────────────────────────┘ └──────────────────────────┘   │
│                                                                │
│   ┌──────────────────────────┐                                 │
│   │ Host Contact *           │  Date: Apr 9, 2026             │
│   │ [🔍 Search contacts_____]│  Time: 10:30 AM                │
│   └──────────────────────────┘                                 │
│                                                                │
│                  ┌────────────────────────┐                    │
│                  │       SUBMIT           │  ← Primary CTA    │
│                  └────────────────────────┘                    │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**iPad Portrait:**
```
┌──────────────────────────┐
│ ◀ Back    SEABOARD FOODS │
│──────────────────────────│
│    Visitor Sign-In       │
│                          │
│ First Name *             │
│ [________________________]│
│                          │
│ Last Name *              │
│ [________________________]│
│                          │
│ Company / Organization * │
│ [________________________]│
│                          │
│ Purpose of Visit *       │
│ [▼ Select purpose_______ ]│
│                          │
│ Host Contact *           │
│ [🔍 Search contacts_____]│
│                          │
│ Date: Apr 9, 2026       │
│ Time: 10:30 AM          │
│                          │
│ ┌────────────────────┐   │
│ │      SUBMIT        │   │
│ └────────────────────┘   │
└──────────────────────────┘
```

---

### Screen 3 — Confirmation (iPad Landscape)

```
┌────────────────────────────────────────────────────────────────┐
│                                                                │
│                                                                │
│                        ┌────────┐                              │
│                        │   ✓    │  ← Success icon (green)     │
│                        └────────┘                              │
│                                                                │
│                   Thank you, John.                             │
│                                                                │
│            Sarah Martinez has been notified                    │
│               of your arrival.                                 │
│                                                                │
│              Please have a seat.                               │
│                                                                │
│         Returning to welcome in 5... 4... 3...                 │
│                                                                │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**iPad Portrait:**
```
┌──────────────────────────┐
│                          │
│          ┌────┐          │
│          │ ✓  │          │
│          └────┘          │
│                          │
│    Thank you, John.      │
│                          │
│  Sarah Martinez has been │
│  notified of your        │
│  arrival.                │
│                          │
│  Please have a seat.     │
│                          │
│  Returning in 5...       │
│                          │
└──────────────────────────┘
```

---

### Screen 4 — Receptionist Dashboard (Desktop)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ☰  SEABOARD FOODS                                       👤 J. Receptionist│
│────────────────────────────────────────────────────────────────────────────│
│        │                                                                  │
│ NAV    │   Today's Visitors                          Apr 9, 2026         │
│        │                                                                  │
│ ┌────┐ │   ┌──────────────────────────────────────────────────────────┐   │
│ │ 📊 │ │   │ 🔍 Search visitors...                                   │   │
│ │Dash│ │   └──────────────────────────────────────────────────────────┘   │
│ │board│ │                                                                 │
│ ├────┤ │   ┌──────┬──────────┬──────────┬─────────┬──────────┬────────┐  │
│ │ 📋 │ │   │ Time │ Visitor  │ Company  │ Purpose │  Host    │ Status │  │
│ │Hist.│ │   ├──────┼──────────┼──────────┼─────────┼──────────┼────────┤  │
│ │Log  │ │   │10:30 │ J. Smith │ Acme Inc │ Meeting │ S. Martinez│ ✓ Sent│  │
│ ├────┤ │   │ 9:15 │ R. Jones │ TechCorp │ Delivery│ M. Chen  │ ✓ Sent│  │
│ │ 👥 │ │   │ 8:45 │ A. Lee   │ SafetyPro│ Audit   │ T. Wilson│ ✓ Sent│  │
│ │Cont.│ │   │ 8:00 │ P. Davis │ BuildIt  │Contract.│ J. Lopez │ ⚠ Fail│  │
│ │Repo │ │   └──────┴──────────┴──────────┴─────────┴──────────┴────────┘  │
│ └────┘ │                                                                  │
│        │   Showing 4 visitors today                                       │
└────────┴──────────────────────────────────────────────────────────────────┘
```

---

### Screen 5 — Admin Historical Log (Desktop)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ☰  SEABOARD FOODS                                          👤 Admin User │
│────────────────────────────────────────────────────────────────────────────│
│        │                                                                  │
│ NAV    │   Historical Visitor Log                                        │
│        │                                                                  │
│ ┌────┐ │   ┌────────────┐ ┌────────────┐ ┌──────────────┐ ┌───────────┐ │
│ │ 📊 │ │   │From: [date]│ │ To: [date] │ │🔍 Search...  │ │📥 Export  │ │
│ │Dash│ │   └────────────┘ └────────────┘ └──────────────┘ │   CSV     │ │
│ │board│ │                                                  └───────────┘ │
│ ├────┤ │   ┌──────┬──────┬──────────┬──────────┬─────────┬────────────┐  │
│ │ 📋 │ │   │ Date │ Time │ Visitor  │ Company  │ Purpose │   Host     │  │
│ │Hist.│ │   ├──────┼──────┼──────────┼──────────┼─────────┼────────────┤  │
│ │Log  │ │   │04/09 │10:30 │ J. Smith │ Acme Inc │ Meeting │ S. Martinez│  │
│ ├────┤ │   │04/09 │ 9:15 │ R. Jones │ TechCorp │ Delivery│ M. Chen    │  │
│ │ 👥 │ │   │04/08 │14:20 │ L. Brown │ VetServ  │ Tour    │ K. Patel   │  │
│ │Cont.│ │   │04/08 │11:00 │ M. White │ USDA     │ Audit   │ T. Wilson  │  │
│ │Repo │ │   └──────┴──────┴──────────┴──────────┴─────────┴────────────┘  │
│ └────┘ │                                                                  │
│        │   ◀ 1 2 3 ▶                              Showing 4 of 47        │
└────────┴──────────────────────────────────────────────────────────────────┘
```

---

### Screen 6 — Admin Contact Repository (Desktop)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ☰  SEABOARD FOODS                                          👤 Admin User │
│────────────────────────────────────────────────────────────────────────────│
│        │                                                                  │
│ NAV    │   Contact Repository                      [+ Add Contact]       │
│        │                                                                  │
│ ┌────┐ │   ┌──────────────────────────────────────────────────────────┐   │
│ │ 📊 │ │   │ 🔍 Search contacts...                                   │   │
│ │Dash│ │   └──────────────────────────────────────────────────────────┘   │
│ │board│ │                                                                 │
│ ├────┤ │   ┌──────────┬──────────────────┬────────────┬────────┬──────┐  │
│ │ 📋 │ │   │   Name   │     Email        │   Phone    │  Dept  │Status│  │
│ │Hist.│ │   ├──────────┼──────────────────┼────────────┼────────┼──────┤  │
│ │Log  │ │   │S.Martinez│s.martinez@sb.com │580-555-0101│ Ops    │Active│  │
│ ├────┤ │   │M. Chen   │m.chen@sb.com     │580-555-0102│ Maint. │Active│  │
│ │ 👥 │ │   │T. Wilson │t.wilson@sb.com   │580-555-0103│ QA     │Active│  │
│ │Cont.│ │   │B. Adams  │b.adams@sb.com    │580-555-0104│ HR     │Inact.│  │
│ │Repo │ │   └──────────┴──────────────────┴────────────┴────────┴──────┘  │
│ └────┘ │                                                                  │
│        │   Showing 4 contacts                                 [✏️] [🗑️]  │
└────────┴──────────────────────────────────────────────────────────────────┘
```

**Add/Edit Contact Modal:**
```
┌──────────────────────────────────────┐
│  ╔════════════════════════════════╗  │
│  ║  Add Contact                  ║  │
│  ║                               ║  │
│  ║  Full Name *                  ║  │
│  ║  [__________________________] ║  │
│  ║                               ║  │
│  ║  Email Address *              ║  │
│  ║  [__________________________] ║  │
│  ║                               ║  │
│  ║  Phone Number *               ║  │
│  ║  [__________________________] ║  │
│  ║                               ║  │
│  ║  Department                   ║  │
│  ║  [__________________________] ║  │
│  ║                               ║  │
│  ║  [Cancel]         [Save]      ║  │
│  ╚════════════════════════════════╝  │
└──────────────────────────────────────┘
```

---

## Component Library

| Component | Used In | Description |
|-----------|---------|-------------|
| **Brand Header** | All screens | Seaboard Foods logo text + gradient blue background |
| **Primary Button** | S1, S2, S6 | Blue `#02519B` bg, white text, orange hover, 44px+ touch target |
| **Secondary Button** | S2, S6 | Outlined, blue border/text |
| **Text Input** | S2, S6 | Lato 14px, full-width, border on focus, validation error state |
| **Dropdown Select** | S2 | Purpose of visit — standard select with predefined options |
| **Searchable Dropdown** | S2 | Host contact — type-ahead search, filtered results list |
| **Data Table** | S4, S5, S6 | Sortable headers, striped rows, hover highlight, responsive |
| **Sidebar Nav** | S4, S5, S6 | Collapsible left rail, icon + label, active state highlight |
| **Date Range Picker** | S5 | From/To date inputs for filtering historical log |
| **Modal Dialog** | S6 | Centered overlay with backdrop blur, form inside, spring animation |
| **Status Badge** | S4, S6 | Color-coded pill: green (Active/Sent), red (Failed), gray (Inactive) |
| **Success Icon** | S3 | Large green checkmark circle, centered |
| **Countdown Text** | S3 | Animated countdown "Returning in 5... 4... 3..." |
| **Search Bar** | S4, S5, S6 | Full-width search input with icon |
| **Export Button** | S5 | Secondary button with download icon |
| **Toast Notification** | Global | Slide-down from top, auto-dismiss, color-coded |

---

## Interaction Notes

| # | Interaction | Screen | Behavior |
|---|-------------|--------|----------|
| I1 | Sign In tap | S1 → S2 | Smooth transition from welcome to form |
| I2 | Back button | S2 → S1 | Returns to welcome, clears form |
| I3 | Form validation | S2 | Required fields highlighted red with helper text on submit with empty fields |
| I4 | Host search | S2 | Type-ahead filters contact list; shows matching names in dropdown |
| I5 | Form submit | S2 → S3 | Saves record, transitions to confirmation |
| I6 | Auto-return | S3 → S1 | Countdown 5→0, then auto-navigate to welcome |
| I7 | Sidebar nav | S4/S5/S6 | Click nav item to switch between admin views |
| I8 | Sidebar collapse | S4/S5/S6 | Hamburger icon toggles sidebar width (icon-only vs full) |
| I9 | Add Contact | S6 | Opens modal with empty form; Save persists to table |
| I10 | Edit Contact | S6 | Opens modal pre-filled with contact data |
| I11 | Deactivate/Reactivate | S6 | Toggle status badge; inactive contacts remain visible in admin |
| I12 | CSV Export | S5 | Click triggers download (visual-only in prototype) |
| I13 | Date filter | S5 | From/To date inputs; Apply filters table results |
| I14 | Table sort | S4/S5 | Click column header to sort ascending/descending |
| I15 | Real-time indicator | S4 | Green dot "Live" badge indicating real-time updates |

---

## Accessibility Considerations

| Area | Approach |
|------|----------|
| **Touch targets** | All interactive elements ≥ 44×44px on kiosk screens. Buttons, inputs, and dropdown items have generous hit areas. |
| **Color contrast** | Primary Blue `#02519B` on white exceeds 4.5:1. Body text `#35353A` on `#F6F6F6` exceeds 4.5:1. All status colors paired with icons/text — never color alone. |
| **Keyboard navigation** | All admin views fully keyboard-navigable. Tab order follows visual flow. Focus indicators visible. |
| **Screen reader** | Semantic HTML (headings, labels, tables, landmarks). ARIA labels on icon-only buttons. Live regions for real-time updates and countdown. |
| **Form accessibility** | Labels associated with inputs via `for`/`id`. Required fields marked with asterisk and `aria-required`. Validation errors announced via `aria-live`. |
| **Focus management** | Modal open → focus trapped inside. Modal close → focus returns to trigger. Screen transitions → focus moves to new content heading. |
| **Motion** | Countdown and transitions respect `prefers-reduced-motion`. Auto-return can be interrupted by tapping the screen. |
| **Language** | `lang="en"` on HTML root. Plain language throughout — no jargon on kiosk screens. |

---

## Open Design Questions

| # | Question | Context |
|---|----------|---------|
| DQ1 | Should the kiosk welcome screen cycle through branded imagery or remain static? | Static is simpler; carousel adds visual interest but complexity. |
| DQ2 | Should the confirmation screen show a QR code or visitor pass number for future features (badge printing)? | Out of scope per SPEC but could be reserved space. |
| DQ3 | Should the receptionist dashboard show a visitor count summary (cards) above the table? | Adds at-a-glance metrics but increases UI complexity. |
| DQ4 | Should inactive contacts in the Contact Repository be visually dimmed or filtered to a separate tab? | Current wireframe shows inline with status badge. |
| DQ5 | Should the kiosk support a "quick sign-in" for repeat visitors (e.g., remember company/host from same-day entries)? | Out of scope per SPEC but could improve UX. |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-09 | 🎨 Designer | Initial prototype — 6 screens, wireframes, HTML prototype |
