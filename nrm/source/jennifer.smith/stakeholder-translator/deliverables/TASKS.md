# TASKS — Stakeholder Translator

> **Spec:** [SPEC.md](SPEC.md) | **Plan:** [PLAN.md](PLAN.md) | **Platform:** [PLATFORM.md](PLATFORM.md)
> **Date:** 2026-04-06

---

## Milestone 1 — Walking Skeleton

Scaffold the project, wire up auth, and get a blank authenticated app running locally.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ⚡ Developer | **Scaffold React + Vite + TypeScript project.** Create `source/stakeholder-translator/frontend/` with Vite React-TS template. Install dependencies: `mammoth`, `docx`, `file-saver`. Add `staticwebapp.config.json` per `identity-auth` skill template. Add ESLint config. Add `src/styles/theme.css` with full Seaboard design tokens from PLAN.md. | `npm run build` succeeds. Theme CSS contains all design tokens. | ⬜ |
| 2 | ⚡ Developer | **Implement SWA auth module.** Create `src/auth/swaAuth.ts` and `src/auth/UserProvider.tsx` per `identity-auth` skill templates. Wrap `App` in `UserProvider` in `main.tsx`. Unauthenticated users redirect to `/.auth/login/aad`. | App renders "Authenticating…" when no user. `UserProvider` redirects when `getSwaUser()` returns null. | ⬜ |
| 3 | ⚡ Developer | **Create App shell + Header component.** Build `App.tsx` (renders Header + TranslatePage). Build `Header` component with gradient background, forum icon, app title, user initials avatar, sign-out button. Apply Premium Visual Quality (gradient, frosted logo container, shadow). | App renders header with user initials and sign-out link. Responsive at 375px and 1280px. | ⬜ |

---

## Milestone 2 — Input Panel

Build the input side of the app: text area, file upload, word counter.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 4 | ⚡ Developer | **Build TextInput component + useWordCount hook.** Multi-line textarea with placeholder. `useWordCount(text)` returns `{ count, isWarning, isOver }`. Warn class at >2,700 words, over class at >3,000. Live word count display below textarea. | Word count updates on each keystroke. Warning/over states apply correct CSS classes. | ⬜ |
| 5 | ⚡ Developer | **Build FileUpload component.** Upload button with paperclip icon. Hidden file input accepts `.txt` and `.docx` only. Validates ≤500 KB. Uses `mammoth.js` for .docx text extraction, `FileReader` for .txt. Shows file name chip with dismiss button. Calls `onTextExtracted(text)`. | .txt and .docx files extract text into parent. Oversized/wrong-type files show error toast. File chip displays and dismisses. | ⬜ |
| 6 | ⚡ Developer | **Build Toast component + useToast hook.** Slide-in notification from top-right. Success (green) and error (red) variants with icon. Auto-dismiss after 3 seconds. `useToast()` returns `{ show, toasts }`. | Toast appears on `show()`, auto-dismisses, supports both variants. | ⬜ |
| 7 | 🧪 Tester | **Unit tests: TextInput, FileUpload, useWordCount, Toast.** Test word count accuracy (empty, normal, boundary at 2700/3000). Test FileUpload type/size validation. Test Toast render and auto-dismiss. | All tests pass. Traces to FR-01, FR-02, FR-13, NFR-09. | ⬜ |

---

## Milestone 3 — Options & Translate Action

Build lens selector, tone/length dropdowns, translate button, and the API function.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 8 | ⚡ Developer | **Build LensSelector component.** Three toggle chips: Operations, Accounting/Finance, Sales/Marketing. Multi-select with min-1 enforcement. Active state: filled primary blue. Inactive: outlined. `aria-pressed` attribute. | Chips toggle on click. Cannot deselect last chip (shows toast). | ⬜ |
| 9 | ⚡ Developer | **Build ToneSelect + LengthSelect components.** Styled dropdowns per design system. Tone: Formal, Conversational, Executive Summary. Length: Brief, Standard. | Dropdowns render all options. onChange fires with selected value. | ⬜ |
| 10 | ⚡ Developer | **Build TranslateButton component.** Primary CTA with auto_awesome icon. Disabled when: no text, word count >3,000, no lens selected. Shows spinner during loading. | Button enables/disables correctly based on state. Loading spinner replaces icon during API call. | ⬜ |
| 11 | ⚡ Developer | **Create SWA managed API function: `POST /api/translate`.** Create `api/translate/index.ts` with `api/package.json`. Validate request (text required, ≤3,000 words, lenses from allowed set, tone/length from allowed values). Build system prompt embedding the Stakeholder Communication Guide. Call Azure OpenAI GPT-4o via `@azure/openai` SDK. Parse response into `{ translations: [{ lens, content }] }`. Return 400 for validation errors, 502 for OpenAI failures. Read `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT` from environment. | API returns valid translations for valid input. Returns 400 for invalid input. Returns 502 with generic message on OpenAI failure. API key not in client bundle. | ⬜ |
| 12 | ⚡ Developer | **Build useTranslate hook.** Calls `POST /api/translate` via fetch. Manages `{ loading, error, translations }` state. On error, preserves user input. | Hook returns loading/error/translations. Error state includes user-friendly message. | ⬜ |
| 13 | 🧪 Tester | **Unit tests: LensSelector, ToneSelect, LengthSelect, TranslateButton, API function, useTranslate.** Test lens toggle and min-1 enforcement. Test dropdowns. Test button enable/disable logic. Test API input validation (all invalid cases). Test useTranslate hook states. | All tests pass. Traces to FR-03, FR-04, FR-05, FR-06, FR-07, NFR-02. | ⬜ |

---

## Milestone 4 — Output Panel

Build the translation cards, inline editing, copy, and Word download.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 14 | ⚡ Developer | **Build TranslationCard component.** Color-coded accent bar (blue=ops, purple=acctg, orange=sales). Card icon + lens title. Editable content area (contenteditable or controlled textarea). CopyButton inside card. Hover lift effect, fadeUp entry animation. | Card renders with correct color coding per lens. Content is editable. Copy button works. | ⬜ |
| 15 | ⚡ Developer | **Build SkeletonCard component.** Loading placeholder with pulse animation. Matches TranslationCard dimensions. | Skeleton displays during loading, replaced by real cards on completion. | ⬜ |
| 16 | ⚡ Developer | **Build DownloadButton component.** Uses `docx` npm package to generate .docx with one heading + paragraph per translation. Uses `file-saver` to trigger download. File named `Stakeholder_Update.docx`. | Clicking download produces a .docx file with all visible translations as headed sections. | ⬜ |
| 17 | ⚡ Developer | **Wire TranslatePage together.** Compose all components into `TranslatePage`. State flow: input text → options → translate → skeleton → cards → copy/download. Side-by-side cards on desktop (grid), stacked on mobile. DownloadButton appears only after translations exist. | Full translate flow works end-to-end. Responsive layout at 375px and 1280px. | ⬜ |
| 18 | 🧪 Tester | **Unit tests: TranslationCard, SkeletonCard, DownloadButton.** Test card rendering per lens. Test inline editing updates content. Test copy button. Test .docx generation contains correct sections. | All tests pass. Traces to FR-08, FR-09, FR-10, FR-11, FR-12. | ⬜ |

---

## Milestone 5 — E2E & Polish

End-to-end tests and final polish.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 19 | ⚡ Developer | **Auth integration + error handling polish.** Verify `UserProvider` flow with SWA CLI locally. Ensure sign-out works. Add error boundary for unexpected React errors. Verify API 502 shows retry-capable error in UI. | Auth flow works end-to-end via SWA CLI on port 4280. Error states display correctly and preserve user input. | ⬜ |
| 20 | 🧪 Tester | **Unit tests: swaAuth module.** Test `getSwaUser` parsing, `toCurrentUser` null handling, initials generation. | All tests pass. Traces to FR-14. | ⬜ |
| 21 | 🧪 Tester | **E2E tests: core user journeys.** Playwright tests: (1) Paste text + translate all 3 lenses → verify cards. (2) Select subset of lenses → verify only selected appear. (3) Edit inline + copy. (4) Upload .docx → verify extraction. (5) Exceed word limit → verify button disabled. (6) Download Word. | All 6 E2E tests pass. Traces to SC-01 through SC-04, both user journeys. | ⬜ |
| 22 | 🛡️ Auditor | **Security audit.** OWASP Top 10 validation. Verify API key not in client bundle. Verify auth enforced on all routes. Verify input validation. Verify no prompt injection vectors. Produce AUDIT.md. | AUDIT.md produced with all checks passing. | ⬜ |

---

## Summary

| Milestone | Tasks | Focus |
|-----------|-------|-------|
| **1 — Walking Skeleton** | 1–3 | Scaffold, auth, app shell |
| **2 — Input Panel** | 4–7 | Text input, file upload, word count, toast |
| **3 — Options & Translate** | 8–13 | Lens selector, dropdowns, API function, translate flow |
| **4 — Output Panel** | 14–18 | Translation cards, editing, copy, Word download |
| **5 — E2E & Polish** | 19–22 | Auth integration, E2E tests, security audit |

**Total:** 22 tasks (14 ⚡ Developer, 4 🧪 Tester, 1 🛡️ Auditor, 3 shared milestones)
