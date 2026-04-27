# PROTOTYPE — Stakeholder Translator

## Screen Inventory

| # | Screen | Purpose | Journey |
|---|--------|---------|---------|
| S1 | **Login** | Entra ID sign-in | J1.1, J2.1 |
| S2 | **Main — Translate** | Input area, lens/tone/length selectors, translate button, output cards | J1.2–J1.10, J2.2–J2.4 |

> This is a single-screen app (after login). All interaction happens on S2.

---

## User Flow

```
┌──────────┐         ┌───────────────────────────────────────────────┐
│  Login   │────────▶│              Main — Translate                 │
│  (S1)    │         │                                               │
└──────────┘         │  ┌─────────────────────────────────────────┐  │
                     │  │ INPUT PANEL                             │  │
                     │  │  [Text Area]  or  [Upload .txt/.docx]   │  │
                     │  │  Word count: 0 / 3,000                  │  │
                     │  └─────────────────────────────────────────┘  │
                     │                                               │
                     │  ┌──────────┐ ┌──────────┐ ┌──────────┐      │
                     │  │ ☐ Ops    │ │ ☐ Acctg  │ │ ☐ Sales  │      │
                     │  └──────────┘ └──────────┘ └──────────┘      │
                     │  Tone: [Formal ▾]   Length: [Standard ▾]      │
                     │                                               │
                     │  [ ■ Translate ]                              │
                     │                                               │
                     │  ┌─────────────┐┌─────────────┐┌────────────┐│
                     │  │ OPS CARD    ││ ACCTG CARD  ││ SALES CARD ││
                     │  │ (editable)  ││ (editable)  ││ (editable) ││
                     │  │ [Copy]      ││ [Copy]      ││ [Copy]     ││
                     │  └─────────────┘└─────────────┘└────────────┘│
                     │                                               │
                     │  [ ⬇ Download Word ]                         │
                     └───────────────────────────────────────────────┘
```

---

## Screen Wireframes

### S1 — Login

**Desktop (1280px+)**
```
┌────────────────────────────────────────────────────────────────┐
│                                                                │
│                                                                │
│                    ┌──────────────────────┐                    │
│                    │                      │                    │
│                    │   [ Seaboard Logo ]  │                    │
│                    │                      │                    │
│                    │  Stakeholder         │                    │
│                    │  Translator          │                    │
│                    │                      │                    │
│                    │  Sign in with your   │                    │
│                    │  Seaboard account    │                    │
│                    │                      │                    │
│                    │  [■ Sign In with     │                    │
│                    │     Microsoft]       │                    │
│                    │                      │                    │
│                    └──────────────────────┘                    │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**Mobile (375px)**
```
┌─────────────────────┐
│                     │
│                     │
│  ┌───────────────┐  │
│  │ [Logo]        │  │
│  │               │  │
│  │ Stakeholder   │  │
│  │ Translator    │  │
│  │               │  │
│  │ Sign in with  │  │
│  │ your Seaboard │  │
│  │ account       │  │
│  │               │  │
│  │ [■ Sign In]   │  │
│  └───────────────┘  │
│                     │
└─────────────────────┘
```

---

### S2 — Main (Translate)

**Desktop (1280px+)**
```
┌────────────────────────────────────────────────────────────────┐
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ HEADER BAR ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│ [Logo]  Stakeholder Translator                    [User] [⊗]  │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ YOUR UPDATE                                      [📎]   │  │
│  │ ┌──────────────────────────────────────────────────────┐ │  │
│  │ │                                                      │ │  │
│  │ │  (paste or type your technical update here)          │ │  │
│  │ │                                                      │ │  │
│  │ │                                                      │ │  │
│  │ │                                                      │ │  │
│  │ └──────────────────────────────────────────────────────┘ │  │
│  │  0 / 3,000 words                                        │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ TRANSLATE TO                                             │  │
│  │                                                          │  │
│  │  [✓ Operations]  [✓ Accounting/Finance]  [✓ Sales/Mktg] │  │
│  │                                                          │  │
│  │  Tone: [ Formal          ▾]                              │  │
│  │  Length: [ Standard       ▾]                              │  │
│  │                                                          │  │
│  │  [■■■■■■■■■■ Translate ■■■■■■■■■■]                      │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                │
│  ┌──────────────────┐ ┌──────────────────┐ ┌────────────────┐  │
│  │ ▓ OPERATIONS     │ │ ▓ ACCOUNTING /   │ │ ▓ SALES /      │  │
│  │                  │ │   FINANCE        │ │   MARKETING    │  │
│  │ ────────────────── │ ────────────────── │ ──────────────── │  │
│  │                  │ │                  │ │                │  │
│  │ (editable text)  │ │ (editable text)  │ │ (editable text)│  │
│  │                  │ │                  │ │                │  │
│  │                  │ │                  │ │                │  │
│  │ ────────────────── │ ────────────────── │ ──────────────── │  │
│  │ [📋 Copy]        │ │ [📋 Copy]        │ │ [📋 Copy]      │  │
│  └──────────────────┘ └──────────────────┘ └────────────────┘  │
│                                                                │
│  [⬇ Download as Word]                                         │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**Mobile (375px)**
```
┌─────────────────────┐
│ ▓▓▓ HEADER ▓▓▓▓▓▓▓▓ │
│ [Logo] Stakeholder  │
│         Translator  │
│              [User] │
├─────────────────────┤
│                     │
│ YOUR UPDATE    [📎] │
│ ┌─────────────────┐ │
│ │ (paste or type) │ │
│ │                 │ │
│ │                 │ │
│ └─────────────────┘ │
│ 0 / 3,000 words     │
│                     │
│ TRANSLATE TO        │
│ [✓ Ops] [✓ Acctg]  │
│ [✓ Sales]           │
│                     │
│ Tone: [Formal    ▾] │
│ Length: [Standard ▾] │
│                     │
│ [■■ Translate ■■■]  │
│                     │
│ ┌─────────────────┐ │
│ │ ▓ OPERATIONS    │ │
│ │ ────────────────│ │
│ │ (editable text) │ │
│ │ [📋 Copy]       │ │
│ └─────────────────┘ │
│                     │
│ ┌─────────────────┐ │
│ │ ▓ ACCOUNTING /  │ │
│ │   FINANCE       │ │
│ │ ────────────────│ │
│ │ (editable text) │ │
│ │ [📋 Copy]       │ │
│ └─────────────────┘ │
│                     │
│ ┌─────────────────┐ │
│ │ ▓ SALES / MKTG  │ │
│ │ ────────────────│ │
│ │ (editable text) │ │
│ │ [📋 Copy]       │ │
│ └─────────────────┘ │
│                     │
│ [⬇ Download Word]   │
│                     │
└─────────────────────┘
```

---

## Component Library

| # | Component | Description | Reuse |
|---|-----------|-------------|-------|
| C1 | **TextInput** | Multi-line text area with word counter and 3,000-word limit | Input panel |
| C2 | **FileUpload** | Drag-and-drop or click to upload .txt/.docx; extracts text into C1 | Input panel |
| C3 | **LensSelector** | Toggle chips for Operations, Accounting/Finance, Sales/Marketing (multi-select, min 1) | Options panel |
| C4 | **DropdownSelect** | Styled MUI dropdown for tone and length presets | Options panel |
| C5 | **TranslateButton** | Primary CTA — disabled until input + at least one lens selected | Options panel |
| C6 | **TranslationCard** | Card with colored accent bar, lens label, editable content area, copy button | Output panel |
| C7 | **CopyButton** | Copies card content to clipboard with toast confirmation | Inside C6 |
| C8 | **DownloadButton** | Generates and downloads .docx with all translations | Output panel |
| C9 | **HeaderBar** | App chrome with gradient, logo, app title, user avatar | Global |
| C10 | **Toast** | Slide-in notification for copy confirmation, errors | Global |

---

## Interaction Notes

| Interaction | Behavior |
|-------------|----------|
| **Translate click** | Validates input (non-empty, ≤3,000 words, ≥1 lens selected). Shows loading skeleton in card area. Cards animate in on completion (fadeUp). |
| **File upload** | Accepts .txt and .docx only. Extracts text and populates text area. Shows file name chip that can be dismissed to clear. |
| **Word count** | Live counter updates on every keystroke. Turns red when approaching limit (>2,700). Blocks translate at >3,000. |
| **Copy to clipboard** | Copies plain text. Shows toast: "Copied to clipboard ✓" for 3 seconds. |
| **Download Word** | Generates .docx client-side with all visible translations as headed sections. Downloads immediately. |
| **Inline editing** | Translation cards use contenteditable region. Edits persist until page refresh. Edited content is what gets copied/downloaded. |
| **Error states** | API failure shows error toast + retry button in card area. Input preserved. |
| **Loading state** | Skeleton pulse animation in each selected card slot during API call. |

---

## Accessibility Considerations

| Area | Approach |
|------|----------|
| **Keyboard** | Tab order: input → upload → lens toggles → tone → length → translate → cards → copy → download. Enter triggers translate when focused on button. |
| **Screen reader** | All lens toggles have `aria-pressed`. Cards announced with lens name as heading. Word count is `aria-live="polite"`. |
| **Contrast** | All text meets WCAG 2.1 AA (4.5:1 body, 3:1 large). Card accent bars are decorative, not sole indicators. |
| **Responsive** | Cards reflow to single column below 900px. Touch targets ≥44px on mobile. |
| **Focus visible** | Custom focus ring (2px solid `#F0682E`) on all interactive elements. |

---

## Open Design Questions

| # | Question |
|---|----------|
| DQ-01 | Should the "Download as Word" button only appear after translations are generated, or always visible (disabled)? |
| DQ-02 | Should we include a "Translate All" vs. individual lens re-translate capability, or keep it simple with one button? |
