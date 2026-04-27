# PLAN — Stakeholder Translator

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Author:** ⚡ Developer, 🎨 Designer, 🧪 Tester
> **Date:** 2026-04-06
> **Approved by:** —

---

## Architecture Overview

A single-page React application hosted on Azure Static Web Apps with one managed API function that proxies calls to Azure OpenAI. The architecture has two runtime components:

```
┌─────────────────────────────────────────────────────────┐
│  Azure Static Web Apps                                  │
│                                                         │
│  ┌─────────────────────┐    ┌────────────────────────┐  │
│  │  React SPA          │    │  SWA Managed API       │  │
│  │  (Vite + TypeScript) │───▶│  POST /api/translate   │  │
│  │                     │    │  (Node.js function)    │  │
│  └─────────────────────┘    └───────────┬────────────┘  │
│                                         │               │
│  SWA Built-in Auth (Entra ID)           │               │
└─────────────────────────────────────────┼───────────────┘
                                          │
                                          ▼
                                 ┌─────────────────┐
                                 │  Azure OpenAI    │
                                 │  GPT-4o          │
                                 └─────────────────┘
```

**Data flow:**
1. User authenticates via SWA built-in Entra ID auth
2. User enters text, selects lenses/tone/length in the React SPA
3. Frontend calls `POST /api/translate` with the request payload
4. API function validates input, constructs the prompt using the Stakeholder Communication Guide, calls Azure OpenAI
5. API returns structured JSON with one translation per selected lens
6. Frontend renders translations in editable cards
7. User copies or downloads — no data persisted

---

## Tech Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| **Frontend framework** | React | 18.x | Default per `react-standards` skill |
| **Language** | TypeScript | 5.x | Mandatory per PLATFORM.md |
| **Build tool** | Vite | 5.x | Default for React per `react-standards` |
| **Styling** | CSS Modules | — | Component-scoped styles, Seaboard design tokens |
| **Icons** | Material Icons (Google Fonts CDN) | — | Per `design-system` skill |
| **Font** | Lato (Google Fonts CDN) | — | Per `design-system` skill |
| **HTTP client** | fetch (native) | — | Single endpoint, no need for axios |
| **File parsing (.docx)** | mammoth.js | 1.x | Lightweight .docx→text extraction, runs client-side |
| **Word export** | docx (npm) + file-saver | 8.x | Client-side .docx generation and download |
| **API runtime** | SWA managed API (Node.js) | 18.x | Per PLATFORM.md — deploys with frontend |
| **AI service** | Azure OpenAI SDK (`@azure/openai`) | 1.x | Official SDK for Azure OpenAI calls |
| **Auth** | SWA built-in (Entra ID) | — | Per `identity-auth` skill — zero client-side auth libraries |
| **Testing (unit)** | Vitest + React Testing Library | — | Per `testing-standards` skill |
| **Testing (E2E)** | Playwright | — | Per `testing-standards` skill |
| **Linting** | ESLint + TypeScript ESLint | — | Standard React config |

---

## Component Design

### ⚡ Frontend Components

Components map directly to the prototype screen inventory and component library (PROTOTYPE.md C1–C10).

| # | Component | Props / Inputs | Output / Behavior | PROTOTYPE.md ref |
|---|-----------|---------------|-------------------|-----------------|
| 1 | **App** | — | Root component. Wraps in `UserProvider`. Renders `Header` + `TranslatePage`. | — |
| 2 | **Header** | `user: CurrentUser` | Gradient header bar with logo, app title, user avatar/initials, sign-out button. | C9 |
| 3 | **TranslatePage** | — | Main page layout. Orchestrates input, options, translate action, and output. Holds all page state. | S2 |
| 4 | **TextInput** | `value, onChange, maxWords` | Multi-line textarea with live word counter. Turns red at >2,700 words, blocks at >3,000. | C1 |
| 5 | **FileUpload** | `onTextExtracted` | Upload button + hidden file input. Accepts `.txt`/`.docx` (max 500 KB). Extracts text and calls `onTextExtracted`. Shows file chip with dismiss. | C2 |
| 6 | **LensSelector** | `selected, onToggle` | Three toggle chips (Operations, Accounting/Finance, Sales/Marketing). Multi-select, min 1 enforced. | C3 |
| 7 | **ToneSelect** | `value, onChange` | Dropdown: Formal, Conversational, Executive Summary. | C4 |
| 8 | **LengthSelect** | `value, onChange` | Dropdown: Brief, Standard. | C4 |
| 9 | **TranslateButton** | `disabled, loading, onClick` | Primary CTA. Disabled when no text, over word limit, or no lens selected. Shows spinner when loading. | C5 |
| 10 | **TranslationCard** | `lens, content, onContentChange` | Color-coded card with accent bar, icon, lens label, editable content area, copy button. | C6 |
| 11 | **CopyButton** | `text` | Copies text to clipboard. Shows toast on success. | C7 |
| 12 | **DownloadButton** | `translations` | Generates .docx with all translations as headed sections. Downloads file. | C8 |
| 13 | **Toast** | `message, type, onDismiss` | Slide-in notification. Auto-dismisses after 3 seconds. Success (green) or error (red). | C10 |
| 14 | **SkeletonCard** | — | Loading placeholder with pulse animation. Shown during API call. | — |

### ⚡ Custom Hooks

| Hook | Purpose |
|------|---------|
| `useTranslate()` | Manages translate API call state (loading, error, results). Calls `POST /api/translate`. |
| `useWordCount(text)` | Returns `{ count, isWarning, isOver }` for live word count display. |
| `useToast()` | Toast notification state management. `show(message, type)` and auto-dismiss. |

### ⚡ Auth Module

Per `identity-auth` skill templates:

| File | Purpose |
|------|---------|
| `src/auth/swaAuth.ts` | `getSwaUser()`, `toCurrentUser()`, `logout()` — SWA built-in auth helpers |
| `src/auth/UserProvider.tsx` | React context provider. Redirects to `/.auth/login/aad` if unauthenticated. |

### ⚡ API Function

Single endpoint: `POST /api/translate`

| Aspect | Detail |
|--------|--------|
| **Path** | `api/translate/index.ts` |
| **Input** | `{ text: string, lenses: string[], tone: string, length: string }` |
| **Validation** | Text required, ≤3,000 words, lenses non-empty and from allowed set, tone/length from allowed values |
| **System prompt** | Embeds full Stakeholder Communication Guide. Instructs model to produce one section per requested lens with the specified tone and length. |
| **User prompt** | The user's technical update text |
| **Output** | `{ translations: { lens: string, content: string }[] }` |
| **Error response** | `{ error: string }` with appropriate HTTP status (400 for validation, 502 for OpenAI failure) |
| **Secrets** | `AZURE_OPENAI_ENDPOINT` and `AZURE_OPENAI_API_KEY` from SWA application settings |

### 🎨 Design Tokens & Theme

Per `design-system` skill, implemented as CSS custom properties in `src/styles/theme.css`:

- Full Seaboard color palette (primary blue `#02519B`, accent orange `#F0682E`, neutrals, alerts)
- Lato font scale (title through date)
- Shadow tokens (`shadow-xs` through `shadow-xl`)
- Border radius tokens
- Animation easing tokens (spring, ease)
- Custom scrollbar styling
- Premium Visual Quality treatments (gradient header, card hover lift, backdrop blur, spring modals)

---

## Data Model

N/A — ephemeral application with no persistence. All state lives in React component state within the browser session.

### API Request/Response Types

```typescript
// Request
interface TranslateRequest {
  text: string;
  lenses: ('ops' | 'acctg' | 'sales')[];
  tone: 'formal' | 'conversational' | 'executive';
  length: 'brief' | 'standard';
}

// Response
interface TranslateResponse {
  translations: {
    lens: 'ops' | 'acctg' | 'sales';
    content: string;
  }[];
}

// Error
interface TranslateError {
  error: string;
}
```

---

## Infrastructure

| Resource | Purpose | Provisioning |
|----------|---------|-------------|
| **Azure Static Web App (Standard)** | Hosts React SPA + managed API function | SWA CLI deploy or Azure DevOps pipeline |
| **Azure OpenAI (existing)** | GPT-4o model for translation | Already provisioned — endpoint and key provided by admin |

No additional Azure resources needed. No Bicep templates required for v1 — SWA can be provisioned via CLI or portal. Infrastructure-as-code can be added later if the team wants repeatable deployments.

### SWA Application Settings

| Setting | Value | Source |
|---------|-------|--------|
| `AZURE_OPENAI_ENDPOINT` | `https://{resource}.openai.azure.com/` | Azure OpenAI resource (OQ-01) |
| `AZURE_OPENAI_API_KEY` | API key | Azure OpenAI resource (OQ-01) |
| `AZURE_OPENAI_DEPLOYMENT` | Deployment name (e.g., `gpt-4o`) | Azure OpenAI resource (OQ-01) |

---

## Security

| # | Principle | How addressed |
|---|-----------|---------------|
| SC1 | Security First | Auth and input validation are in the first implementation tasks, not deferred. API key isolation is a core architectural decision. |
| SC2 | Observability | SWA provides built-in request logging and Application Insights integration. API function logs errors with structured messages. |
| SC3 | Separation of Duties | Frontend handles presentation; API function handles AI interaction. API key never reaches the client. |
| SC4 | Least Privilege | SWA managed API has access only to Azure OpenAI (via API key in app settings). No database, no other Azure resources. |
| SC5 | Zero Trust | SWA built-in Entra ID auth validates identity on every request. API function verifies `X-MS-CLIENT-PRINCIPAL` header presence. No anonymous access. Ref: `identity-auth/SKILL.md`. |
| SC6 | Ownership | Component ownership defined in Component Design table above. |
| SC7 | Defense in Depth | **Identity layer:** Entra ID authentication. **Application layer:** Input validation (word count, allowed values, file size). **Data layer:** No data at rest — ephemeral. **Network layer:** N/A — SWA is a managed PaaS with built-in DDoS protection and SSL. |
| SC8 | Secure by Design | Auth scaffolding (Task 2) and API with validation (Task 4) are sequenced before any UI feature work. |
| SC9 | Least Exposure | Single API endpoint (`POST /api/translate`). No wildcard routes. `staticwebapp.config.json` restricts all routes to authenticated users. |
| SC10 | Identity | Entra ID via SWA built-in auth. Frontend uses `/.auth/me`. No MSAL. No client-side token management. Ref: `identity-auth/SKILL.md`. |
| SC11 | Auditability | SWA access logs capture all requests with identity. API function logs translation requests (lens/tone/length, NOT the user's input text — to avoid logging sensitive content). |
| SC12 | Fail Securely | API errors return generic message + HTTP status. Azure OpenAI errors return 502 with "Translation service unavailable" — no internal details. Frontend preserves user input on failure. |
| SC13 | Data Protection | HTTPS enforced (SWA default). No data at rest. User input is not logged. Azure OpenAI enterprise deployment does not use data for training. |
| SC14 | Automation | SWA CLI deploy from CI/CD. ESLint catches common issues. Automated tests gate release. |
| SC15 | App Security | Input validation: word count (server-side), allowed enum values for lens/tone/length, file size limit (client-side). No SQL — no injection surface. Prompt injection mitigated by separating system prompt (server-only) from user input (passed as `user` message role only). |

### Prompt Injection Mitigation

| Control | Implementation |
|---------|---------------|
| System/user message separation | The Stakeholder Communication Guide is the `system` message. User text is the `user` message. Never concatenated. |
| Output validation | Translations are rendered as plain text (not HTML). No `dangerouslySetInnerHTML`. |
| No tool calls / function calling | The API does not enable OpenAI function calling or tool use — response is plain text only. |

---

## Testing Strategy

*🧪 Tester contribution*

### Test Levels

| Level | Framework | Scope |
|-------|-----------|-------|
| **Unit** | Vitest + React Testing Library | Components, hooks, utilities, API function logic |
| **E2E** | Playwright | Full user journeys through running app |

### Unit Test Plan

| Area | Tests | Traces to |
|------|-------|-----------|
| `useWordCount` hook | Count accuracy, warning threshold (>2700), over threshold (>3000), empty input, whitespace handling | FR-01 |
| `TextInput` component | Renders textarea, shows word count, applies warning/over classes | FR-01 |
| `FileUpload` component | Accepts .txt/.docx, rejects other types, enforces 500 KB limit, extracts text | FR-02, NFR-09 |
| `LensSelector` component | Toggles lenses, enforces min 1 selected, reflects active state | FR-03 |
| `ToneSelect` / `LengthSelect` | Renders options, fires onChange | FR-04, FR-05 |
| `TranslateButton` | Disabled when invalid, enabled when valid, shows loading state | FR-06, FR-12 |
| `TranslationCard` | Renders content, supports inline editing, copy works | FR-08, FR-09, FR-10 |
| `DownloadButton` | Generates .docx with correct sections | FR-11 |
| `Toast` component | Renders message, auto-dismisses, supports error variant | FR-13 |
| `useTranslate` hook | Calls API, handles success, handles error, manages loading state | FR-06, FR-13 |
| API `translate` function | Validates input, rejects invalid, constructs prompt correctly, returns structured response, handles OpenAI errors | FR-06, FR-07, NFR-02 |
| `swaAuth` module | Parses SWA user, handles null, produces initials | FR-14 |

### E2E Test Plan

| Test | Journey | Traces to |
|------|---------|-----------|
| Translate pasted text, verify all 3 cards appear | Journey 1 | SC-01, SC-02 |
| Select subset of lenses, verify only selected cards appear | Journey 1 | FR-03 |
| Edit translation inline, copy to clipboard | Journey 1 | FR-09, FR-10, SC-03 |
| Upload .docx file, verify text extracted | Journey 2 | FR-02 |
| Exceed word limit, verify translate button disabled | Journey 1 | FR-01 |
| Download as Word, verify file downloaded | Journey 1 | FR-11 |

### Coverage Targets

- Every functional requirement (FR-01 through FR-14) has at least one test
- Every API validation path tested (happy path + error)
- Every component renders and responds to user interaction
- Both user journeys covered by E2E

### Pass Gate

100% of all tests must pass before implementation is considered complete (per `testing-standards` rule T2).

---

## Deployment

### Local Development

Three-process stack per `identity-auth` skill:

| Process | Port | Command | Purpose |
|---------|------|---------|---------|
| Vite dev server | 5173 | `npm run dev` | Frontend with HMR |
| SWA API (func host) | 7071 | Managed by SWA CLI | API function |
| SWA CLI | 4280 | `npm run swa` | Auth emulation + proxy |

Developer opens `http://localhost:4280` for the full experience with auth emulation.

### Production Deployment

1. `npm run build` — produces Vite static bundle in `dist/`
2. `swa deploy` — deploys frontend (`dist/`) and API (`api/`) to SWA
3. SWA application settings configured with Azure OpenAI credentials

### CI/CD (future)

Azure DevOps pipeline with SWA deploy task. Not in v1 scope — manual `swa deploy` for initial release.

---

## Risks & Mitigations

| Risk | Impact | Likelihood | Mitigation |
|------|--------|-----------|------------|
| Azure OpenAI endpoint not yet known (OQ-01) | Blocks API function testing against real model | Medium | Develop and test with mock responses. Swap in real endpoint when available. |
| GPT-4o response quality varies | Translations may not perfectly match lens guidelines | Low | System prompt is highly prescriptive. Users can edit inline. Iterate on prompt wording post-launch. |
| Token cost for large inputs | High usage could exceed budget | Low | 3,000-word input cap. Monitor usage via Azure OpenAI metrics. |
| .docx parsing edge cases | Complex Word docs may not extract cleanly | Low | mammoth.js handles standard .docx well. Inform users to paste text directly for complex formatting. |

---

## Decision Log

| # | Decision | Options Considered | Choice | Rationale |
|---|----------|-------------------|--------|-----------|
| D1 | HTTP client | axios vs. native fetch | **fetch** | Single endpoint, no interceptors needed. Avoids extra dependency. |
| D2 | .docx parsing | mammoth.js vs. docx-parser vs. server-side | **mammoth.js (client-side)** | Lightweight, browser-native, avoids sending files to server. |
| D3 | Word export | docx npm package vs. server-side generation | **docx npm (client-side)** | No server round-trip. User edits are preserved in export. |
| D4 | State management | Redux/Zustand vs. React state + hooks | **React state + hooks** | Single page, no shared state between routes. Local state is sufficient. |
| D5 | API architecture | Separate App Service vs. SWA managed API | **SWA managed API** | One deployment unit. Single endpoint doesn't justify a separate service. Per PLATFORM.md. |
| D6 | Auth approach | MSAL vs. SWA built-in | **SWA built-in** | Per `identity-auth` skill. Zero client-side auth libraries. Cookie-based, handled by platform. |

---

## Referenced Skills

| Skill | Used for |
|-------|----------|
| `react-standards` | React project structure, component patterns |
| `node-standards` | API function structure |
| `identity-auth` | SWA built-in auth templates, `swaAuth.ts`, `UserProvider.tsx` |
| `design-system` | Seaboard color palette, typography, Premium Visual Quality |
| `testing-standards` | Test framework selection, coverage rules, pass gate |
| `security-architecture` | SC1–SC15 compliance checklist |
